// The agreed order of standings, with ties split: runs then strike rate; wickets then bowling average then economy.
import { STATS, buildBoard, type Career } from "@/lib/career";

export type Entrant = { userId: string; name: string; number: number | null; career: Career };

const order = <T extends Entrant>(rows: T[], key: string): T[] => {
  const board = buildBoard(rows, STATS.find((s) => s.key === key)!);
  return board.map((b) => rows.find((r) => r.userId === b.userId)!);
};
export const battingOrder = <T extends Entrant>(rows: T[]): T[] => order(rows, "runs");
export const bowlingOrder = <T extends Entrant>(rows: T[]): T[] => order(rows, "wickets");

export type MyNumbers = { runs: number; battingRank: number | null; wickets: number; bowlingRank: number | null };
export type TopScorer = { userId: string; name: string; number: number | null; runs: number; strikeRate: number | null; wickets: number };

/** What Home shows about the signed-in player. No rank until they have played. */
export function myNumbers(rows: Entrant[], userId: string): MyNumbers {
  const me = rows.find((r) => r.userId === userId);
  const played = !!me && me.career.matches > 0;
  // the same ranks the Stats table shows
  const position = (key: string) => (played ? buildBoard(rows, STATS.find((s) => s.key === key)!).find((r) => r.userId === userId)?.rank ?? null : null);
  return { runs: me?.career.batting.runs ?? 0, battingRank: position("runs"), wickets: me?.career.bowling.wickets ?? 0, bowlingRank: position("wickets") };
}

export const topScorers = (rows: Entrant[], count = 5): TopScorer[] =>
  battingOrder(rows.filter((r) => r.career.matches > 0)).slice(0, count)
    .map((r) => ({ userId: r.userId, name: r.name, number: r.number, runs: r.career.batting.runs, strikeRate: r.career.batting.strikeRate, wickets: r.career.bowling.wickets }));
