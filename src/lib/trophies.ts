// The trophy cabinet and the player card (decided 2026-12-29). Nothing new is scored or stored: the trophies are the three awards
// the app already works out, and the card's figures are the player's career in this community. Pure functions.
import type { Career, MatchLine } from "@/lib/career";
import { monthLabel, type MonthTable } from "@/lib/monthAward";
import type { SeriesAward } from "@/lib/seriesAward";

export const TROPHY_KINDS = ["match", "month", "series"] as const;
export type TrophyKind = (typeof TROPHY_KINDS)[number];
export type TrophyCounts = Record<TrophyKind, number>;
export const TROPHY_NAMES: Record<TrophyKind, string> = { match: "Player of the Match", month: "Player of the Month", series: "Player of the Series" };

export const isTrophyKind = (v: string): v is TrophyKind => (TROPHY_KINDS as readonly string[]).includes(v);

/** One time a trophy was won. Each row opens where it was won. */
export type TrophyWin = { key: string; title: string; sub: string; points: number; href: string };

/** "19 Dec", with the year when it is not this year. */
export function shortDay(iso: string | null, zone: string, now = new Date()): string {
  if (!iso) return "";
  const d = new Date(iso);
  const year = (x: Date) => new Intl.DateTimeFormat("en-GB", { timeZone: zone, year: "numeric" }).format(x);
  return new Intl.DateTimeFormat("en-GB", { timeZone: zone, day: "numeric", month: "short", ...(year(d) === year(now) ? {} : { year: "numeric" }) }).format(d);
}

const many = (n: number, one: string, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;

/** "42 runs, 2 wickets, 1 catch": only what the player actually did. */
export function figuresLine(l: MatchLine): string {
  const runs = l.bat.reduce((a, b) => a + b.runs, 0), wickets = l.bowl.reduce((a, b) => a + b.wickets, 0);
  const catches = l.field.catches + l.field.caughtBowled;
  return [
    l.bat.length ? many(runs, "run") : "",
    wickets ? many(wickets, "wicket") : "",
    catches ? many(catches, "catch", "catches") : "",
    l.field.runOuts ? many(l.field.runOuts, "run-out") : "",
    l.field.stumpings ? many(l.field.stumpings, "stumping") : "",
  ].filter(Boolean).join(", ");
}

export function matchWins(lines: MatchLine[], communityId: string, zone: string): TrophyWin[] {
  return lines.filter((l) => l.pom).sort((a, b) => (b.when ?? "").localeCompare(a.when ?? "")).map((l) => ({
    key: l.matchId, title: `${l.teamName} v ${l.opponent}`, sub: [shortDay(l.when, zone), figuresLine(l)].filter(Boolean).join(" · "),
    points: l.points, href: `/c/${communityId}/matches/${l.matchId}/report`,
  }));
}

/** Finished months only, newest first (the tables already come newest first). */
export function monthWins(tables: MonthTable[], userId: string, nowKey: string, communityId: string): TrophyWin[] {
  return tables.filter((t) => t.month < nowKey).flatMap((t) => {
    const w = t.winners.find((x) => x.userId === userId);
    return w ? [{ key: t.month, title: monthLabel(t.month, nowKey), sub: `${many(w.matches, "match", "matches")} · ${many(w.runs, "run")}, ${many(w.wickets, "wicket")}`, points: w.points, href: `/c/${communityId}/leaderboard/month?m=${t.month}` }] : [];
  });
}

export function seriesWinsOf(awards: { id: string; name: string; award: SeriesAward | null }[], userId: string, communityId: string): TrophyWin[] {
  return awards.flatMap((s) => {
    const w = s.award?.winners.find((x) => x.userId === userId);
    return w ? [{ key: s.id, title: s.name, sub: `${many(w.matches, "match", "matches")} · ${many(w.runs, "run")}, ${many(w.wickets, "wicket")}`, points: w.points, href: `/c/${communityId}/series/${s.id}` }] : [];
  });
}

export type CardFigure = [value: string, label: string];

/** Six figures, chosen by the playing role. A player with no role set gets the all-rounder's. */
export function cardFigures(role: string | null | undefined, c: Career): CardFigure[] {
  const whole = (v: number | null) => (v === null ? "–" : String(Math.round(v)));
  const one = (v: number | null) => (v === null ? "–" : v.toFixed(1));
  const catches = String(c.fielding.catches + c.fielding.caughtBowled);
  const runs: CardFigure = [String(c.batting.runs), "Runs"], wickets: CardFigure = [String(c.bowling.wickets), "Wickets"];
  const matches: CardFigure = [String(c.matches), "Matches"], sr: CardFigure = [whole(c.batting.strikeRate), "Strike rate"];
  const econ: CardFigure = [one(c.bowling.economy), "Economy"], caught: CardFigure = [catches, "Catches"];
  if (role === "batter") {
    const best = c.batting.highest ? `${c.batting.highest.score}${c.batting.highest.notOut ? "*" : ""}` : "–";
    return [runs, [best, "Best score"], matches, sr, [String(c.batting.sixes), "Sixes"], [one(c.batting.average), "Average"]];
  }
  if (role === "bowler") {
    const best = c.bowling.best ? `${c.bowling.best.wickets}/${c.bowling.best.runs}` : "–";
    return [wickets, [best, "Best bowling"], matches, econ, [String(c.bowling.dots), "Dot balls"], caught];
  }
  if (role === "wicket_keeper") return [runs, [catches, "Catches"], matches, sr, [String(c.fielding.stumpings), "Stumpings"], [String(c.fielding.runOuts), "Run-outs"]];
  return [runs, wickets, matches, sr, econ, caught];
}
