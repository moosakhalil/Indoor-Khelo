import { teamColor, teamKey } from "@/lib/teamColors";
import { initials } from "@/lib/validation";

// A team is shown as a rounded square with its initials, never as a shirt (shirts are for players).
// The colour comes from lib/teamColors.ts, so no database column and no upload are needed.

export type BadgeSize = "sm" | "md" | "lg";

export { TEAM_COLORS, teamColor } from "@/lib/teamColors";

export default function TeamBadge({ name, size = "md", label }: { name: string; size?: BadgeSize; label?: string }) {
  const c = teamColor(name), k = teamKey(name);
  return (
    <span
      className={`team-badge ${size}`}
      style={{ background: `var(--tc-${k}, ${c.bg})`, color: `var(--tf-${k}, ${c.fg})` }}
      role="img"
      aria-label={label ?? `Team ${name}`}
    >
      <span aria-hidden="true">{initials(name)}</span>
    </span>
  );
}
