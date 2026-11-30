// The row of tabs at the top of a bottom-bar area, so every page that left the old menus stays one tap away.
import Link from "next/link";
import "./section-tabs.css";

export const SECTIONS = {
  matches: [["matches", "Matches", "/matches"], ["series", "Series", "/series"]],
  stats: [["players", "Players", "/leaderboard"], ["duels", "Duels", "/duels"], ["records", "Records", "/insights"], ["compare", "Compare", "/compare"]],
  community: [["members", "Members", "/members"], ["teams", "Teams", "/teams"], ["payments", "Payments", "/payments"], ["about", "About", "/community"]],
} as const;

const LABELS = { matches: "Matches and series", stats: "Stats pages", community: "Community pages" } as const;

export default function SectionTabs<S extends keyof typeof SECTIONS>({ communityId, section, current }: { communityId: string; section: S; current: (typeof SECTIONS)[S][number][0] }) {
  return (
    <nav className="sec-tabs" aria-label={LABELS[section]}>
      {SECTIONS[section].map(([key, text, path]) => (
        <Link key={key} href={`/c/${communityId}${path}`} aria-current={key === current ? "page" : undefined}>{text}</Link>
      ))}
    </nav>
  );
}
