-- GradeFlow LMS: teacher and student accounts, classes, tests and results.
-- Additive only: no existing table, column or row is changed or removed.
-- Run in the Supabase SQL Editor after 0001 to 0008.

-- 1. Account type. Existing users become students. Users cannot change it later
--    (the column is not in the profiles update grant from 0001).
alter table profiles add column if not exists account_type text not null default 'student'
  check (account_type in ('student', 'teacher'));

-- 2. Tables
create table if not exists classes (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references profiles(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  subject text check (subject is null or char_length(subject) <= 60),
  description text check (description is null or char_length(description) <= 500),
  join_code text not null unique default upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6)),
  archived boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists classes_teacher_idx on classes (teacher_id);

create table if not exists class_members (
  class_id uuid not null references classes(id) on delete cascade,
  student_id uuid not null references profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (class_id, student_id)
);
create index if not exists class_members_student_idx on class_members (student_id);

create table if not exists lms_tests (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references classes(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  description text check (description is null or char_length(description) <= 500),
  duration_minutes int check (duration_minutes is null or duration_minutes between 1 and 240),
  status text not null default 'draft' check (status in ('draft', 'published')),
  created_at timestamptz not null default now()
);
create index if not exists lms_tests_class_idx on lms_tests (class_id);

create table if not exists lms_questions (
  id uuid primary key default gen_random_uuid(),
  test_id uuid not null references lms_tests(id) on delete cascade,
  position int not null default 0,
  prompt text not null check (char_length(prompt) between 1 and 500),
  options jsonb not null check (jsonb_typeof(options) = 'array' and jsonb_array_length(options) between 2 and 6),
  correct_index int not null check (correct_index >= 0),
  check (correct_index < jsonb_array_length(options))
);
create index if not exists lms_questions_test_idx on lms_questions (test_id, position);

create table if not exists lms_attempts (
  id uuid primary key default gen_random_uuid(),
  test_id uuid not null references lms_tests(id) on delete cascade,
  student_id uuid not null references profiles(id) on delete cascade,
  score int not null, total int not null, percent int not null,
  answers jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (test_id, student_id)           -- one graded attempt per student per test
);
create index if not exists lms_attempts_student_idx on lms_attempts (student_id);

alter table classes enable row level security;
alter table class_members enable row level security;
alter table lms_tests enable row level security;
alter table lms_questions enable row level security;
alter table lms_attempts enable row level security;

-- 3. Helper functions (security definer so policies never recurse into each other)
create or replace function lms_is_teacher() returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from profiles where id = auth.uid() and account_type = 'teacher') $$;
create or replace function lms_owns_class(cid uuid) returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from classes where id = cid and teacher_id = auth.uid()) $$;
create or replace function lms_in_class(cid uuid) returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from class_members where class_id = cid and student_id = auth.uid()) $$;
create or replace function lms_owns_test(tid uuid) returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from lms_tests t join classes c on c.id = t.class_id where t.id = tid and c.teacher_id = auth.uid()) $$;
create or replace function lms_shares_class(pid uuid) returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from class_members m join classes c on c.id = m.class_id
   where (c.teacher_id = auth.uid() and m.student_id = pid) or (m.student_id = auth.uid() and c.teacher_id = pid)) $$;

-- 4. Row level security
-- Teachers see names of students in their classes; students see their teacher's name.
drop policy if exists profiles_select_lms on profiles;
create policy profiles_select_lms on profiles for select using (lms_shares_class(id));

drop policy if exists classes_select on classes;
drop policy if exists classes_insert on classes;
drop policy if exists classes_update on classes;
drop policy if exists classes_delete on classes;
create policy classes_select on classes for select using (teacher_id = auth.uid() or lms_in_class(id));
create policy classes_insert on classes for insert with check (teacher_id = auth.uid() and lms_is_teacher());
create policy classes_update on classes for update using (teacher_id = auth.uid()) with check (teacher_id = auth.uid());
create policy classes_delete on classes for delete using (teacher_id = auth.uid());

drop policy if exists cm_select on class_members;
drop policy if exists cm_delete on class_members;
create policy cm_select on class_members for select using (student_id = auth.uid() or lms_owns_class(class_id));
create policy cm_delete on class_members for delete using (student_id = auth.uid() or lms_owns_class(class_id));
-- no insert policy: students join only through join_class()

drop policy if exists tests_select on lms_tests;
drop policy if exists tests_insert on lms_tests;
drop policy if exists tests_update on lms_tests;
drop policy if exists tests_delete on lms_tests;
create policy tests_select on lms_tests for select using (lms_owns_class(class_id) or (status = 'published' and lms_in_class(class_id)));
create policy tests_insert on lms_tests for insert with check (lms_owns_class(class_id));
create policy tests_update on lms_tests for update using (lms_owns_class(class_id)) with check (lms_owns_class(class_id));
create policy tests_delete on lms_tests for delete using (lms_owns_class(class_id));

-- questions (with the answer key) are readable only by the owning teacher; students get them via lms_test_questions()
drop policy if exists q_all on lms_questions;
create policy q_all on lms_questions for all using (lms_owns_test(test_id)) with check (lms_owns_test(test_id));

drop policy if exists att_select on lms_attempts;
create policy att_select on lms_attempts for select using (student_id = auth.uid() or lms_owns_test(test_id));
-- no insert policy: attempts are written only by lms_submit_test()

-- 5. Functions called from the app
create or replace function join_class(p_code text) returns uuid language plpgsql security definer set search_path = public as $$
declare cid uuid;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  if lms_is_teacher() then raise exception 'teacher accounts cannot join classes'; end if;
  select id into cid from classes where join_code = upper(trim(p_code)) and not archived;
  if cid is null then raise exception 'invalid class code'; end if;
  insert into class_members(class_id, student_id) values (cid, auth.uid()) on conflict do nothing;
  return cid;
end $$;

create or replace function lms_test_questions(p_test uuid)
returns table (id uuid, "position" int, prompt text, options jsonb) language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from lms_tests t where t.id = p_test and (lms_owns_class(t.class_id) or (t.status = 'published' and lms_in_class(t.class_id)))) then
    raise exception 'test not available';
  end if;
  return query select q.id, q."position", q.prompt, q.options from lms_questions q where q.test_id = p_test order by q."position", q.id;
end $$;

create or replace function lms_submit_test(p_test uuid, p_answers jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare q record; sc int := 0; tot int := 0; sel int; aid uuid; review jsonb := '[]'::jsonb;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  if not exists (select 1 from lms_tests t where t.id = p_test and t.status = 'published' and lms_in_class(t.class_id)) then
    raise exception 'test not available';
  end if;
  if exists (select 1 from lms_attempts where test_id = p_test and student_id = auth.uid()) then
    raise exception 'already submitted';
  end if;
  for q in select * from lms_questions where test_id = p_test order by "position", id loop
    tot := tot + 1;
    sel := case when jsonb_typeof(p_answers -> q.id::text) = 'number' then (p_answers ->> q.id::text)::int else null end;
    if sel is not distinct from q.correct_index then sc := sc + 1; end if;
    review := review || jsonb_build_object('question_id', q.id, 'selected', sel, 'correct', q.correct_index);
  end loop;
  if tot = 0 then raise exception 'test has no questions'; end if;
  insert into lms_attempts(test_id, student_id, score, total, percent, answers)
    values (p_test, auth.uid(), sc, tot, round(sc * 100.0 / tot)::int, p_answers) returning id into aid;
  return jsonb_build_object('attempt_id', aid, 'score', sc, 'total', tot, 'percent', round(sc * 100.0 / tot)::int, 'review', review);
end $$;

-- 6. Privileges
revoke all on classes, class_members, lms_tests, lms_questions, lms_attempts from anon;
grant select, insert, update, delete on classes, lms_tests, lms_questions to authenticated;
grant select, delete on class_members to authenticated;
grant select on lms_attempts to authenticated;
revoke all on function join_class(text), lms_test_questions(uuid), lms_submit_test(uuid, jsonb) from public;
grant execute on function join_class(text), lms_test_questions(uuid), lms_submit_test(uuid, jsonb) to authenticated;
