// Milestone badges (decided 2026-12-29): 14 badges, worked out from a member's finished matches in this community.
// Pure functions, nothing stored: old matches count, and a corrected match changes them by itself.
import type { MatchLine } from "@/lib/career";

export type BadgeGroup = "Batting" | "Bowling" | "Fielding" | "Playing";
/** Totals add up over matches; "innRuns", "innWickets" and "hatTrick" are the best single innings. */
type BadgeStat = "runs" | "wickets" | "catches" | "matches" | "innRuns" | "innWickets" | "hatTrick";
type BadgeDef = { key: string; group: BadgeGroup; mark: string; title: string; stat: BadgeStat; target: number };

export const BADGES: readonly BadgeDef[] = [
  { key: "first30", group: "Batting", mark: "30", title: "First 30", stat: "innRuns", target: 30 },
  { key: "first50", group: "Batting", mark: "50", title: "First fifty", stat: "innRuns", target: 50 },
  { key: "runs100", group: "Batting", mark: "100", title: "100 runs", stat: "runs", target: 100 },
  { key: "runs250", group: "Batting", mark: "250", title: "250 runs", stat: "runs", target: 250 },
  { key: "runs500", group: "Batting", mark: "500", title: "500 runs", stat: "runs", target: 500 },
  { key: "threew", group: "Bowling", mark: "3W", title: "3 in an innings", stat: "innWickets", target: 3 },
  { key: "hattrick", group: "Bowling", mark: "HT", title: "Hat-trick", stat: "hatTrick", target: 1 },
  { key: "wk10", group: "Bowling", mark: "10", title: "10 wickets", stat: "wickets", target: 10 },
  { key: "wk25", group: "Bowling", mark: "25", title: "25 wickets", stat: "wickets", target: 25 },
  { key: "wk50", group: "Bowling", mark: "50", title: "50 wickets", stat: "wickets", target: 50 },
  { key: "ct10", group: "Fielding", mark: "10C", title: "10 catches", stat: "catches", target: 10 },
  { key: "m10", group: "Playing", mark: "10M", title: "10 matches", stat: "matches", target: 10 },
  { key: "m25", group: "Playing", mark: "25M", title: "25 matches", stat: "matches", target: 25 },
  { key: "m50", group: "Playing", mark: "50M", title: "50 matches", stat: "matches", target: 50 },
];

export type Badge = BadgeDef & {
  /** The match that earned it, or null while it is still to come. */
  earned: { matchId: string; when: string | null } | null;
  /** The total so far, or the best single innings. */
  current: number;
};

const SINGLE: readonly BadgeStat[] = ["innRuns", "innWickets", "hatTrick"];

export function badgesOf(lines: MatchLine[]): Badge[] {
  const sorted = [...lines].sort((a, b) => (a.when ?? "").localeCompare(b.when ?? ""));
  const now: Record<BadgeStat, number> = { runs: 0, wickets: 0, catches: 0, matches: 0, innRuns: 0, innWickets: 0, hatTrick: 0 };
  const earned = new Map<string, NonNullable<Badge["earned"]>>();
  for (const l of sorted) {
    now.matches += 1;
    for (const b of l.bat) { now.runs += b.runs; now.innRuns = Math.max(now.innRuns, b.runs); }
    for (const b of l.bowl) { now.wickets += b.wickets; now.innWickets = Math.max(now.innWickets, b.wickets); if (b.hatTrick) now.hatTrick = 1; }
    now.catches += l.field.catches + l.field.caughtBowled;
    for (const d of BADGES) if (!earned.has(d.key) && now[d.stat] >= d.target) earned.set(d.key, { matchId: l.matchId, when: l.when });
  }
  return BADGES.map((d) => ({ ...d, earned: earned.get(d.key) ?? null, current: now[d.stat] }));
}

/** What a badge still needs, in a few words. */
export function badgeNote(b: Badge): string {
  if (b.stat === "hatTrick") return "Not yet";
  if (SINGLE.includes(b.stat)) return `Best: ${b.current}`;
  return `${Math.max(0, b.target - b.current)} to go`;
}

/** 0 to 100, or null where a bar would mean nothing (a hat-trick). */
export function badgePercent(b: Badge): number | null {
  return b.stat === "hatTrick" ? null : Math.min(100, Math.round((b.current * 100) / b.target));
}

/** The newest badges first. */
export function latestEarned(badges: Badge[], count = 3): Badge[] {
  return badges.map((b, i) => ({ b, i })).filter((x) => x.b.earned)
    .sort((a, z) => (z.b.earned!.when ?? "").localeCompare(a.b.earned!.when ?? "") || z.i - a.i)
    .slice(0, count).map((x) => x.b);
}

/** The closest badges still to come: only the next step of each ladder, and never the hat-trick. */
export function nextBadges(badges: Badge[], count = 3): Badge[] {
  const seen = new Set<BadgeStat>();
  return badges.filter((b) => {
    if (b.earned || b.stat === "hatTrick" || seen.has(b.stat)) return false;
    seen.add(b.stat);
    return true;
  }).sort((a, b) => badgePercent(b)! - badgePercent(a)!).slice(0, count);
}

export type NewBadgeRow = { userId: string; name: string; number: number | null; titles: string[] };

/** Who earned a badge in this match. */
export function newInMatch(lines: Map<string, MatchLine[]>, people: Map<string, { name: string; number: number | null }>, matchId: string): NewBadgeRow[] {
  const out: NewBadgeRow[] = [];
  for (const [userId, own] of lines) {
    const line = own.find((l) => l.matchId === matchId);
    if (!line) continue;
    const titles = badgesOf(own).filter((b) => b.earned?.matchId === matchId).map((b) => b.title);
    const p = people.get(userId);
    if (titles.length) out.push({ userId, name: p?.name ?? line.name, number: p ? p.number : line.numberUsed, titles });
  }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}
