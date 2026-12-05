import { LogoMark } from "./Logo";
/**
 * Brand artwork slot. No standalone mascot file was supplied with the project, so this renders the GradeFlow logo.
 * To use a mascot: place a transparent PNG at public/brand/gradeflow-mascot.png and render it here.
 */
export type Pose = string; // legacy prop kept so older pages compile; ignored
export default function Mascot({ size = 180 }: { size?: number; pose?: Pose }) {
  return <LogoMark size={size} />;
}
