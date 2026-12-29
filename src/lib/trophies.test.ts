// The trophy cabinet and player card sums. Pure functions, no database.
import { describe, expect, it } from "vitest";
import { careerOf, type MatchLine } from "@/lib/career";
import { cardFigures, figuresLine, isTrophyKind, matchWins, monthWins, seriesWinsOf, shortDay } from "@/lib/trophies";
import type { MonthEntry, MonthTable } from "@/lib/monthAward";
import type { SeriesAward } from "@/lib/seriesAward";

const bat = (runs: number, out: string | null = "bowled") => ({ runs, balls: 20, fours: 2, sixes: 1, freeHitRuns: 0, dots: 4, singles: 0, twos: 0, threes: 0, fives: 0, golden: false, out });
const bowl = (wickets: number, runs: number) => ({ wickets, runs, balls: 12, dots: 5, maidens: 0, wides: 0, noballs: 0, freeHits: 0, fours: 0, sixes: 0, hatTrick: false, byType: { bowled: wickets, caught: 0, caughtBowled: 0, lbw: 0, stumped: 0, hit_wicket: 0 } });
const line = (o: Record<string, unknown> = {}) => ({
  matchId: "m1", when: "2026-12-19T15:00:00.000Z", ballsPerOver: 6, teamName: "Falcons", opponent: "Titans", resultText: "", numberUsed: 7,
  entryId: "e", side: 1, name: "Hamza Khan", result: "win", bat: [bat(42)], bowl: [bowl(2, 11)], field: { catches: 1, caughtBowled: 0, runOuts: 0, stumpings: 0 },
  partnerships: [], points: 78, pom: true, ...o,
}) as unknown as MatchLine;

describe("trophy history", () => {
  it("lists only the Player of the Match matches, newest first, each opening its report", () => {
    const wins = matchWins([line({ matchId: "old", when: "2026-11-28T15:00:00.000Z" }), line(), line({ matchId: "no", pom: false })], "c1", "UTC");
    expect(wins.map((w) => w.key)).toEqual(["m1", "old"]);
    expect(wins[0]).toMatchObject({ title: "Falcons v Titans", points: 78, href: "/c/c1/matches/m1/report" });
    expect(wins[0]!.sub).toContain("42 runs, 2 wickets, 1 catch");
  });

  it("says only what was done, in the singular where it is one", () => {
    expect(figuresLine(line({ bat: [bat(1)], bowl: [bowl(0, 9)], field: { catches: 0, caughtBowled: 0, runOuts: 1, stumpings: 2 } }))).toBe("1 run, 1 run-out, 2 stumpings");
  });

  it("adds the year only when it is not this year", () => {
    const now = new Date("2026-12-29T00:00:00Z");
    expect(shortDay("2026-12-19T15:00:00Z", "UTC", now)).toBe("19 Dec");
    expect(shortDay("2025-12-19T15:00:00Z", "UTC", now)).toContain("2025");
    expect(shortDay(null, "UTC", now)).toBe("");
  });

  it("months: finished ones the player won, never the running one", () => {
    const me = { userId: "h", points: 214, matches: 6, runs: 128, wickets: 7 } as MonthEntry;
    const table = (month: string) => ({ month, entries: [me], winners: [me], matchCount: 6 }) as MonthTable;
    const wins = monthWins([table("2027-01"), table("2026-12")], "h", "2027-01", "c1");
    expect(wins).toEqual([{ key: "2026-12", title: "December 2026", sub: "6 matches · 128 runs, 7 wickets", points: 214, href: "/c/c1/leaderboard/month?m=2026-12" }]);
  });

  it("series: the ones the player won, shared awards included", () => {
    const entry = { userId: "h", points: 90, matches: 1, runs: 1, wickets: 1 };
    const award = { winners: [{ ...entry, userId: "u" }, entry] } as unknown as SeriesAward;
    const wins = seriesWinsOf([{ id: "s1", name: "Winter Cup", award }, { id: "s2", name: "Open", award: null }], "h", "c1");
    expect(wins).toEqual([{ key: "s1", title: "Winter Cup", sub: "1 match · 1 run, 1 wicket", points: 90, href: "/c/c1/series/s1" }]);
  });

  it("knows the three kinds", () => {
    expect(["match", "month", "series"].every(isTrophyKind)).toBe(true);
    expect(isTrophyKind("toString")).toBe(false);
  });
});

describe("card figures by role", () => {
  const c = careerOf([line(), line({ matchId: "m2", bat: [bat(61, null)] })]);
  const labels = (role: string | null) => cardFigures(role, c).map((f) => f[1]);
  it("six for every role, and the all-rounder's when none is set", () => {
    expect(labels("all_rounder")).toEqual(["Runs", "Wickets", "Matches", "Strike rate", "Economy", "Catches"]);
    expect(labels(null)).toEqual(labels("all_rounder"));
    expect(labels("batter")).toEqual(["Runs", "Best score", "Matches", "Strike rate", "Sixes", "Average"]);
    expect(labels("bowler")).toEqual(["Wickets", "Best bowling", "Matches", "Economy", "Dot balls", "Catches"]);
    expect(labels("wicket_keeper")).toEqual(["Runs", "Catches", "Matches", "Strike rate", "Stumpings", "Run-outs"]);
  });
  it("a not out best score keeps its star", () => {
    expect(cardFigures("batter", c)[1]).toEqual(["61*", "Best score"]);
  });
  it("a new player shows dashes, not zeros, for rates", () => {
    const none = cardFigures("all_rounder", careerOf([]));
    expect(none.map((f) => f[0])).toEqual(["0", "0", "0", "–", "–", "0"]);
  });
});
