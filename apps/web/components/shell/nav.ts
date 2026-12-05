import { LayoutDashboard, Route, ClipboardCheck, Dumbbell, BarChart3, Download, UserCog, School, ClipboardList, type LucideIcon } from "lucide-react";
import type { Role } from "../../lib/auth";

export type NavItem = { key: string; label: string; href: string; icon: LucideIcon; match: (p: string) => boolean; tab?: boolean; tabLabel?: string; roles: Role[] };

/** Only routes that exist and have working backend support are listed. */
export const NAV: NavItem[] = [
  { key: "home", label: "Dashboard", href: "/dashboard", icon: LayoutDashboard, match: p => p === "/dashboard", tab: true, tabLabel: "Home", roles: ["student", "teacher"] },
  { key: "classes", label: "Classes", href: "/classes", icon: School, match: p => p.startsWith("/classes"), tab: true, roles: ["student", "teacher"] },
  { key: "tests", label: "Tests", href: "/tests", icon: ClipboardList, match: p => p.startsWith("/tests"), tab: true, roles: ["student", "teacher"] },
  { key: "journey", label: "Journey", href: "/journey", icon: Route, match: p => p.startsWith("/journey") || p.startsWith("/unit"), roles: ["student"] },
  { key: "mega", label: "Mega Test", href: "/exam", icon: ClipboardCheck, match: p => p.startsWith("/exam"), roles: ["student"] },
  { key: "practice", label: "Practice", href: "/practice", icon: Dumbbell, match: p => /^\/(practice|learn|games|placement)/.test(p), roles: ["student"] },
  { key: "progress", label: "Progress", href: "/progress", icon: BarChart3, match: p => p.startsWith("/progress") || p.startsWith("/congratulations"), tab: true, roles: ["student"] },
  { key: "downloads", label: "Downloads", href: "/downloads", icon: Download, match: p => p.startsWith("/downloads"), roles: ["student"] },
  { key: "profile", label: "Profile", href: "/profile", icon: UserCog, match: p => p.startsWith("/profile"), tab: true, roles: ["student", "teacher"] },
];
export const navFor = (role: Role) => NAV.filter(n => n.roles.includes(role));
export const PUBLIC_PATHS = ["/", "/privacy", "/terms"];
