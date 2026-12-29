// The figures behind the two new share pictures (decided 2026-12-29): one pair's partnership, and one of the five community
// records. They come from the same functions as the Records screens, so a picture always agrees with the screen. Pure functions.
import { communityRecords, partnershipPairs, type StateRow } from "@/lib/analytics";
import type { InningsState, MatchState } from "@/lib/engine/types";
import { computeMatchStats } from "@/lib/stats";

export type SharePlayer = { name: string; number: number | null };
/** Members as they are now: a member keeps today's name and number; someone who left keeps the name the scorer saved. */
export type MemberOf = (userId: string) => SharePlayer | undefined;

/** "12 December 2026" in the viewer's time zone, or "" for a match with no date. */
export function longDate(iso: string | null, zone: string): string {
  return iso ? new Intl.DateTimeFormat("en-GB", { timeZone: zone, day: "numeric", month: "long", year: "numeric" }).format(new Date(iso)) : "";
}

const who = (member: MemberOf, userId: string, saved: string): SharePlayer => member(userId) ?? { name: saved, number: null };
const many = (n: number, one: string, more = `${one}s`) => (n === 1 ? one : more);
const strike = (runs: number, balls: number) => (balls ? String(Math.round((runs * 100) / balls)) : "–");

/* ---------- one pair ---------- */
export type PairCardData = {
  community: string;
  a: SharePlayer; b: SharePlayer;
  /** The biggest stand the two have had in one match. */
  best: { runs: number; balls: number; aRuns: number; aBalls: number; bRuns: number; bBalls: number; match: string; date: string };
  /** Every stand together. `stands` is each stand's runs, biggest first. */
  all: { runs: number; balls: number; aRuns: number; bRuns: number; stands: number[] };
};

/** Null when the two have never batted together. */
export function pairCardOf(o: { community: string; states: StateRow[]; a: string; b: string; member: MemberOf; zone: string }): PairCardData | null {
  const row = partnershipPairs(o.states).find((p) => (p.userIdA === o.a && p.userIdB === o.b) || (p.userIdA === o.b && p.userIdB === o.a));
  if (!row || !row.stands.length) return null;
  const best = [...row.stands].sort((x, y) => y.runs - x.runs || x.balls - y.balls)[0]!;
  return {
    community: o.community,
    a: who(o.member, row.userIdA, row.nameA), b: who(o.member, row.userIdB, row.nameB),
    best: {
      runs: best.runs, balls: best.balls, aRuns: best.aRuns, aBalls: best.aBalls, bRuns: best.bRuns, bBalls: best.bBalls,
      match: best.sides.join(" v "), date: longDate(best.when, o.zone),
    },
    all: { runs: row.runs, balls: row.balls, aRuns: row.aRuns, bRuns: row.bRuns, stands: row.stands.map((s) => s.runs).sort((x, y) => y - x) },
  };
}

/* ---------- one record ---------- */
export const RECORD_KEYS = ["high", "bowl", "fifty", "sixes", "run"] as const;
export type RecordKey = (typeof RECORD_KEYS)[number];
/** The record's title on the Records screen, and the key of its picture. */
export const RECORD_KEY_OF: Record<string, RecordKey> = {
  "Highest score": "high", "Best bowling": "bowl", "Fastest fifty": "fifty", "Most sixes in a match": "sixes", "Longest unbeaten run": "run",
};
/** A fifty slower than this is shown as figures, not ball by ball. */
export const BALLS_SHOWN = 72;

export type RecordCardData = {
  community: string;
  key: RecordKey;
  label: string;
  /** The player, or the team for the unbeaten run. */
  name: string; number: number | null;
  figure: string;
  /** One or two short lines beside the figure. */
  words: string[];
  foot: string;
  tiles?: [string, string][];
  /** Fastest fifty: the runs off the bat from each ball faced, up to the fifty. */
  balls?: number[];
  /** Most sixes: how many. */
  sixes?: number;
  /** Unbeaten run: the team's colours, the latest results, and how many came before them. */
  team?: { bg: string; fg: string };
  results?: ("W" | "T")[];
};

export type RecordCardInput = {
  community: string;
  states: StateRow[];
  record: RecordKey;
  member: MemberOf;
  colorOf: (team: string) => { bg: string; fg: string };
  zone: string;
};

/** Balls faced by one batter up to the fifty, the same count as ballsToFifty. */
function fiftyBalls(inn: InningsState, entryId: string): number[] {
  const out: number[] = [];
  let runs = 0;
  for (const r of inn.balls) {
    if (r.striker !== entryId || r.extra === "wide") continue;
    out.push(r.batRuns);
    runs += r.batRuns;
    if (runs >= 50) break;
  }
  return out;
}

/** Null when nobody holds the record yet. */
export function recordCardOf(o: RecordCardInput): RecordCardData | null {
  const { lines, best } = communityRecords(o.states);
  const line = lines.find((l) => RECORD_KEY_OF[l.title] === o.record);
  if (!line?.holder) return null;
  const base = { community: o.community, key: o.record, label: line.title };

  if (o.record === "run") {
    const run = best.run;
    if (!run) return null;
    const n = run.results.length;
    return {
      ...base, name: run.team, number: null, figure: String(n), words: [many(n, "match", "matches"), "without a loss"],
      foot: run.now ? "Wins and ties in a row · still going" : "Wins and ties in a row",
      team: o.colorOf(run.team), results: run.results.map((r) => (r === "win" ? "W" : "T")),
    };
  }

  const at = best[o.record];
  const row = at && o.states.find((s) => s.matchId === at.matchId);
  if (!at || !row) return null;
  const m: MatchState = row.state;
  const date = longDate(row.when, o.zone);
  const foot = (against: string) => [`Against ${against}`, date].filter(Boolean).join(" · ");
  const player = who(o.member, line.userId!, line.holder);
  const card = { ...base, name: player.name, number: player.number };

  if (o.record === "sixes") {
    const userId = best.sixes!.userId;
    const mine = m.innings.filter((i) => !i.superOver).flatMap((inn) => Object.values(inn.batters).filter((b) => m.players[b.id]?.userId === userId).map((b) => ({ inn, b })));
    const runs = mine.reduce((a, x) => a + x.b.runs, 0), balls = mine.reduce((a, x) => a + x.b.balls, 0), n = mine.reduce((a, x) => a + x.b.sixes, 0);
    return {
      ...card, figure: String(n), words: [`${many(n, "six", "sixes")} in one match`], sixes: n,
      tiles: [[String(runs), "Runs"], [String(balls), "Balls"], [strike(runs, balls), "Strike"]],
      foot: foot(m.sides[mine[0]!.inn.bowling - 1]!),
    };
  }

  const at1 = at as { matchId: string; entryId: string; innings: number };
  const inn = m.innings.find((i) => i.index === at1.innings)!;

  if (o.record === "bowl") {
    const w = inn.bowlers[at1.entryId]!;
    const figures = computeMatchStats(m).players.find((p) => p.entryId === at1.entryId)!.bowl.find((x) => x.innings === inn.index)!;
    const per = m.rules.ballsPerOver;
    const overs = `${Math.floor(w.legalBalls / per)}${w.legalBalls % per ? `.${w.legalBalls % per}` : ""}`;
    return {
      ...card, figure: line.figure, words: ["wickets for runs", `in ${overs} ${overs === "1" ? "over" : "overs"}`],
      tiles: [[String(figures.dots), "Dot balls"], [((w.runs * per) / w.legalBalls).toFixed(2), "Economy"], [String(figures.maidens), many(figures.maidens, "Maiden")]],
      foot: foot(m.sides[inn.batting - 1]!),
    };
  }

  const b = inn.batters[at1.entryId]!;
  const tiles: [string, string][] = [[String(b.fours), "Fours"], [String(b.sixes), "Sixes"], [strike(b.runs, b.balls), "Strike"]];
  if (o.record === "high") {
    return {
      ...card, figure: line.figure, words: [`runs off ${b.balls} ${many(b.balls, "ball")}`, ...(b.status !== "out" ? ["not out"] : [])],
      tiles, foot: foot(m.sides[inn.bowling - 1]!),
    };
  }
  const balls = fiftyBalls(inn, at1.entryId);
  return {
    ...card, figure: String(balls.length), words: ["balls to fifty", `went on to ${b.runs}`],
    ...(balls.length > BALLS_SHOWN ? { tiles } : { balls }),
    foot: foot(m.sides[inn.bowling - 1]!),
  };
}
