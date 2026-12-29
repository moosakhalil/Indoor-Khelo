// Player of the Month and milestone badges: the pure rules. No database.
import { describe, expect, it } from "vitest";
import { badgeNote, badgesOf, latestEarned, newInMatch, nextBadges } from "@/lib/badges";
import type { MatchLine } from "@/lib/career";
import { monthKey, monthLabel, monthTables, monthsWonBy, myStanding, previousMonth } from "@/lib/monthAward";

type Opts = { id: string; when?: string; points?: number; runs?: number; wickets?: number; catches?: number; caughtBowled?: number; hatTrick?: boolean; pom?: boolean };
const line = (o: Opts): MatchLine => ({
  entryId: "e", side: 1, name: "Old Name", result: "win", points: o.points ?? 0, pom: o.pom ?? false, partnerships: [],
  bat: [{ innings: 0, runs: o.runs ?? 0, balls: 10, fours: 0, sixes: 0, dots: 0, singles: 0, twos: 0, threes: 0, fives: 0, freeHitRuns: 0, out: null, golden: false }],
  bowl: [{ innings: 1, balls: 6, runs: 5, wickets: o.wickets ?? 0, maidens: 0, dots: 0, wides: 0, noballs: 0, freeHits: 0, fours: 0, sixes: 0, byType: { bowled: 0, caught: 0, caughtBowled: 0, lbw: 0, stumped: 0, hit_wicket: 0 }, hatTrick: o.hatTrick ?? false }],
  field: { catches: o.catches ?? 0, caughtBowled: o.caughtBowled ?? 0, stumpings: 0, runOuts: 0 },
  matchId: o.id, when: o.when ?? "2026-12-10T12:00:00.000Z", ballsPerOver: 6, teamName: "A", opponent: "B", resultText: "", numberUsed: 9,
});
const people = new Map([["a", { name: "Ali", number: 18 }], ["b", { name: "Bilal", number: 3 }]]);

describe("months", () => {
  it("counts a month where the viewer is", () => {
    expect(monthKey("2026-12-31T20:00:00Z", "UTC")).toBe("2026-12");
    expect(monthKey("2026-12-31T20:00:00Z", "Asia/Karachi")).toBe("2027-01");
    expect(previousMonth("2027-01")).toBe("2026-12");
    expect(previousMonth("2026-12")).toBe("2026-11");
    expect(monthLabel("2026-12", "2026-12")).toBe("December");
    expect(monthLabel("2026-12", "2027-01")).toBe("December 2026");
    expect(monthLabel("2027-01", "2027-02", true)).toBe("Jan");
  });

  it("the most points wins the month, newest month first", () => {
    const tables = monthTables(new Map([
      ["a", [line({ id: "m1", points: 40, runs: 30, pom: true }), line({ id: "m2", points: 10, catches: 1, caughtBowled: 1 })]],
      ["b", [line({ id: "m1", points: 45, wickets: 2 }), line({ id: "m0", points: 99, when: "2026-11-05T12:00:00Z" })]],
    ]), people, "UTC");
    expect(tables.map((t) => t.month)).toEqual(["2026-12", "2026-11"]);
    const dec = tables[0]!;
    expect(dec.matchCount).toBe(2);
    expect(dec.winners.map((w) => [w.name, w.number, w.points, w.matches, w.runs, w.catches, w.pom])).toEqual([["Ali", 18, 50, 2, 30, 2, 1]]);
    expect(dec.entries.map((e) => e.rank)).toEqual([1, 2]);
    expect(myStanding(dec, "a")).toBe("You are leading");
    expect(myStanding(dec, "b")).toBe("You are 2nd, 5 points behind");
    expect(myStanding(dec, "z")).toBe("You have not played this month");
    // the current month is never "won"
    expect(monthsWonBy(tables, "a", "2026-12")).toEqual([]);
    expect(monthsWonBy(tables, "a", "2027-01")).toEqual(["2026-12"]);
    expect(monthsWonBy(tables, "b", "2027-01")).toEqual(["2026-11"]);
  });

  it("equal points are shared, and no points means no winner", () => {
    const tie = monthTables(new Map([["a", [line({ id: "m1", points: 20 })]], ["b", [line({ id: "m1", points: 20 })]]]), people, "UTC")[0]!;
    expect(tie.winners.map((w) => w.userId).sort()).toEqual(["a", "b"]);
    expect(myStanding(tie, "a")).toBe("You are level at the top");
    expect(monthTables(new Map([["a", [line({ id: "m1" })]]]), people, "UTC")[0]!.winners).toEqual([]);
  });

  it("someone no longer a member keeps the name and number from the match", () => {
    const t = monthTables(new Map([["gone", [line({ id: "m1", points: 5 })]]]), people, "UTC")[0]!;
    expect([t.winners[0]!.name, t.winners[0]!.number]).toEqual(["Old Name", 9]);
  });
});

describe("badges", () => {
  const get = (lines: MatchLine[], key: string) => badgesOf(lines).find((b) => b.key === key)!;

  it("there are 14, none earned without a match", () => {
    const all = badgesOf([]);
    expect(all).toHaveLength(14);
    expect(all.filter((b) => b.earned)).toEqual([]);
    expect(nextBadges(all)).toHaveLength(3);
  });

  it("records the match that first reached each one, in date order whatever order the lines come in", () => {
    const lines = [
      line({ id: "later", when: "2026-12-12T12:00:00Z", runs: 60, wickets: 1 }),
      line({ id: "first", when: "2026-12-01T12:00:00Z", runs: 45, wickets: 3, catches: 9 }),
      line({ id: "third", when: "2026-12-20T12:00:00Z", runs: 10, caughtBowled: 1, hatTrick: true }),
    ];
    expect(get(lines, "first30").earned!.matchId).toBe("first");
    expect(get(lines, "first50").earned!.matchId).toBe("later");
    expect(get(lines, "runs100").earned!.matchId).toBe("later");
    expect(get(lines, "threew").earned!.matchId).toBe("first");
    expect(get(lines, "hattrick").earned!.matchId).toBe("third");
    expect(get(lines, "ct10").earned!.matchId).toBe("third");
    expect(get(lines, "runs250").earned).toBeNull();
    expect(badgeNote(get(lines, "runs250"))).toBe("135 to go");
    expect(latestEarned(badgesOf(lines), 2).map((b) => b.earned!.matchId)).toEqual(["third", "third"]);
  });

  it("words what is left: totals count down, single innings show the best", () => {
    const lines = [line({ id: "m1", runs: 8, wickets: 1 })];
    expect(badgeNote(get(lines, "first30"))).toBe("Best: 8");
    expect(badgeNote(get(lines, "threew"))).toBe("Best: 1");
    expect(badgeNote(get(lines, "hattrick"))).toBe("Not yet");
    expect(badgeNote(get(lines, "m10"))).toBe("9 to go");
  });

  it("shows only the next step of a ladder, never the hat-trick", () => {
    const next = nextBadges(badgesOf([line({ id: "m1", runs: 90, wickets: 9 })]), 9).map((b) => b.key);
    expect(next).toContain("runs100");
    expect(next).not.toContain("runs250");
    expect(next).not.toContain("wk25");
    expect(next).not.toContain("hattrick");
    expect(next[0]).toBe("runs100");
  });

  it("lists who earned a badge in one match", () => {
    const by = new Map([
      ["a", [line({ id: "m1", when: "2026-12-01T12:00:00Z", runs: 31 }), line({ id: "m2", when: "2026-12-02T12:00:00Z", runs: 70 })]],
      ["b", [line({ id: "m1", runs: 2 })]],
    ]);
    expect(newInMatch(by, people, "m2")).toEqual([{ userId: "a", name: "Ali", number: 18, titles: ["First fifty", "100 runs"] }]);
    expect(newInMatch(by, people, "nothing")).toEqual([]);
  });
});
