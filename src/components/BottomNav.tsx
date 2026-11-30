"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ICONS: Record<string, React.ReactNode> = {
  home: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11l9-8 9 8M5 10v10h14V10" /></svg>,
  matches: <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M5 8c4 2 10 2 14 0M5 16c4-2 10-2 14 0" /></svg>,
  community: <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3" /><circle cx="17" cy="9" r="2.5" /><path d="M3 20c0-4 3-6 6-6s6 2 6 6M15 14c3 0 6 2 6 6" /></svg>,
  stats: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 20V11M12 20V4M19 20v-6" /></svg>,
  profile: <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21c0-5 4-7 8-7s8 2 8 7" /></svg>,
};

// The same five tabs on every screen size, never an icon without a label:
//   phone (under 640 px)  bar at the bottom
//   tablet (640 px up)    narrow rail on the left, icons with small labels
//   desktop (1024 px up)  sidebar with the app name, full labels and a "More" list
export const MAIN_TABS = [
  { key: "home", label: "Home", path: "" },
  { key: "matches", label: "Matches", path: "/matches" },
  { key: "stats", label: "Stats", path: "/leaderboard" },
  { key: "community", label: "Community", path: "/community" },
  { key: "profile", label: "Profile", path: "/profile" },
] as const;

// Only shown in the sidebar (on a phone they are reached through the tabs and the bell).
export const MORE_LINKS = [
  { label: "Teams", path: "/teams" },
  { label: "Payments", path: "/payments" },
  { label: "Series", path: "/series" },
  { label: "Members", path: "/members" },
  { label: "Alerts", path: "/alerts" },
] as const;

// The pages that belong to each tab, so exactly one tab is lit on every page of a community.
const TAB_PAGES: Record<(typeof MAIN_TABS)[number]["key"], readonly string[]> = {
  home: ["/alerts"],
  matches: ["/matches", "/series"],
  stats: ["/leaderboard", "/duels", "/insights", "/compare", "/players"],
  community: ["/community", "/members", "/teams", "/payments", "/invite", "/requests", "/settings", "/numbers", "/number", "/leave", "/delete"],
  profile: ["/profile"],
};

/** Which tab a page belongs to. */
export function activeTab(path: string, base: string): (typeof MAIN_TABS)[number]["key"] | null {
  if (path === base || path === `${base}/`) return "home";
  for (const t of MAIN_TABS) if (TAB_PAGES[t.key].some((p) => path === `${base}${p}` || path.startsWith(`${base}${p}/`))) return t.key;
  return null;
}

/**
 * The navigation. The four optional slots hold small server pieces (see ShellParts.tsx) and are all optional:
 * `header` is the community switcher at the top of the sidebar, `footer` is who you are, `matchesSlot` is the live dot
 * on the Matches tab and `alertsSlot` is the unread count beside Alerts in the sidebar list.
 */
export default function BottomNav({
  communityId, header, footer, matchesSlot, alertsSlot,
}: { communityId: string; header?: React.ReactNode; footer?: React.ReactNode; matchesSlot?: React.ReactNode; alertsSlot?: React.ReactNode }) {
  const path = usePathname();
  const base = `/c/${communityId}`;
  const current = activeTab(path, base);
  return (
    <nav className="nav" aria-label="Main">
      <Link href={base} className="nav-brand" tabIndex={-1} aria-hidden="true">
        <span className="logo-mark">IK</span>
        <b>Indoor Khelo</b>
      </Link>
      {header && <div className="hm-nav-head">{header}</div>}
      <ul>
        {MAIN_TABS.map((t) => {
          const href = `${base}${t.path}`;
          const active = current === t.key;
          return (
            <li key={t.key} className="hm-nav-li">
              <Link href={href} aria-current={active ? "page" : undefined}>
                {ICONS[t.key]}
                <span>{t.label}</span>
              </Link>
              {t.key === "matches" && matchesSlot}
            </li>
          );
        })}
      </ul>
      <div className="nav-more">
        <p className="nav-more-h">More</p>
        <ul>
          {MORE_LINKS.map((l) => {
            const href = `${base}${l.path}`;
            return (
              <li key={l.path} className="hm-nav-li">
                <Link href={href} aria-current={path.startsWith(href) ? "page" : undefined}>{l.label}</Link>
                {l.path === "/alerts" && alertsSlot}
              </li>
            );
          })}
          <li><Link href="/switch">Switch community</Link></li>
        </ul>
      </div>
      {footer && <div className="hm-nav-foot">{footer}</div>}
    </nav>
  );
}
