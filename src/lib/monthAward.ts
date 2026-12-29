// Player of the Month (decided 2026-12-29). No new scoring rules: it adds up the Player of the Match points each member earned
// in the finished matches of ONE calendar month, and the highest total wins. Equal totals share the award.
// Months are counted where the viewer is. Pure functions, nothing stored: a corrected match changes it by itself.
import type { MatchLine } from "@/lib/career";

export type MonthPerson = { name: string; number: number | null };
export type MonthEntry = {
  userId: string; name: string; number: number | null; points: number; matches: number;
  runs: number; wickets: number; catches: number; pom: number;
  /** Equal points share a rank. */
  rank: number;
};
export type MonthTable = {
  /** "2026-12" */
  month: string;
  entries: MonthEntry[];
  /** One person, or more than one when the totals are equal; empty when nobody earned a point. */
  winners: MonthEntry[];
  matchCount: number;
};

export function monthKey(when: string | Date, zone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit" }).formatToParts(new Date(when));
  const get = (t: string) => parts.find((p) => p.type === t)!.value;
  return `${get("year")}-${get("month")}`;
}

export function previousMonth(key: string): string {
  const [y, m] = key.split("-").map(Number) as [number, number];
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
}

/** "December", with the year added when it is not this year ("December 2026"). `short` gives "Dec". */
export function monthLabel(key: string, nowKey: string, short = false): string {
  const name = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", month: short ? "short" : "long" }).format(new Date(`${key}-15T12:00:00Z`));
  return key.slice(0, 4) === nowKey.slice(0, 4) ? name : `${name} ${key.slice(0, 4)}`;
}

const sum = <T,>(xs: T[], f: (x: T) => number) => xs.reduce((a, x) => a + f(x), 0);

/** Every month that has a finished match, newest first. */
export function monthTables(lines: Map<string, MatchLine[]>, people: Map<string, MonthPerson>, zone: string): MonthTable[] {
  const months = new Map<string, { matches: Set<string>; users: Map<string, MatchLine[]> }>();
  for (const [userId, own] of lines) {
    for (const l of own) {
      if (!l.when) continue;
      const key = monthKey(l.when, zone);
      const m = months.get(key) ?? months.set(key, { matches: new Set(), users: new Map() }).get(key)!;
      m.matches.add(l.matchId);
      (m.users.get(userId) ?? m.users.set(userId, []).get(userId)!).push(l);
    }
  }
  return [...months.entries()].sort((a, b) => b[0].localeCompare(a[0])).map(([month, m]) => {
    const rows = [...m.users.entries()].map(([userId, own]) => {
      const last = [...own].sort((a, b) => a.when!.localeCompare(b.when!)).at(-1)!;
      const p = people.get(userId);
      return {
        userId, name: p?.name ?? last.name, number: p ? p.number : last.numberUsed,
        points: sum(own, (l) => l.points), matches: own.length,
        runs: sum(own, (l) => sum(l.bat, (b) => b.runs)), wickets: sum(own, (l) => sum(l.bowl, (b) => b.wickets)),
        catches: sum(own, (l) => l.field.catches + l.field.caughtBowled), pom: own.filter((l) => l.pom).length, rank: 0,
      };
    }).sort((a, b) => b.points - a.points || b.runs - a.runs || b.wickets - a.wickets || a.name.localeCompare(b.name));
    for (const r of rows) r.rank = 1 + rows.filter((x) => x.points > r.points).length;
    const best = rows[0]?.points ?? 0;
    return { month, entries: rows, winners: best > 0 ? rows.filter((r) => r.points === best) : [], matchCount: m.matches.size };
  });
}

/** The finished months (never the current one) this player won, newest first. */
export function monthsWonBy(tables: MonthTable[], userId: string, nowKey: string): string[] {
  return tables.filter((t) => t.month < nowKey && t.winners.some((w) => w.userId === userId)).map((t) => t.month);
}

/** The line under the leader on Stats: where the viewer stands this month. */
export function myStanding(table: MonthTable, userId: string): string {
  const me = table.entries.find((e) => e.userId === userId);
  if (!me) return "You have not played this month";
  const best = table.entries[0]!.points;
  if (me.points === best && best > 0) return table.winners.length > 1 ? "You are level at the top" : "You are leading";
  const behind = best - me.points;
  const s = ["th", "st", "nd", "rd"], v = me.rank % 100;
  return `You are ${me.rank}${s[(v - 20) % 10] ?? s[v] ?? s[0]}, ${behind} point${behind === 1 ? "" : "s"} behind`;
}
