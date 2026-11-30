// Phase B (UI redesign), Builder 4: what a match card says about the score. Pure functions over the engine's state
// and the saved result, so they can be tested without a database.
import { currentInnings, effectiveTarget, oversText } from "@/lib/engine/engine";
import type { MatchState } from "@/lib/engine/types";

export type CardSummary = {
  score: string | null; scoreSub: string | null; chase: string | null; result: string | null;
  /** Each team's own total (first team, second team); only there once somebody has batted. */
  sideScores?: [string, string];
  /** 1 or 2 when one team won; the Player of the Match by name. */
  winner?: 1 | 2;
  pom?: string;
  /** Each team's overs, in the same order as sideScores ("4.0"; "" before it has batted). */
  sideOvers?: [string, string];
  /** Live: the side batting now. */
  batting?: 1 | 2;
  /** A completed match's number in the community, the same count Home uses. */
  matchNo?: number;
};

const perSide = (innings: { batting: number; runs: number; wickets: number; superOver: boolean }[]): [string, string] => {
  const of = (side: number) => innings.filter((i) => !i.superOver && i.batting === side).map((i) => `${i.runs}/${i.wickets}`).join(" & ");
  return [of(1), of(2)];
};
const oversPerSide = (innings: { batting: number; balls: number; superOver: boolean }[], bpo: number): [string, string] => {
  const of = (side: number) => innings.filter((i) => !i.superOver && i.batting === side).map((i) => oversText(i.balls, bpo)).join(" & ");
  return [of(1), of(2)];
};
export const NO_SUMMARY: CardSummary = { score: null, scoreSub: null, chase: null, result: null };

/** Live or paused: the score of the innings in play and, in a chase, what is still needed. */
export function liveSummary(m: MatchState): CardSummary {
  const inn = currentInnings(m);
  if (!m.started || !inn) return NO_SUMMARY;
  const bpo = m.rules.ballsPerOver;
  const target = effectiveTarget(inn);
  const ballsLeft = Math.max(0, inn.maxOvers * bpo - inn.legalBalls);
  const chase = target !== null && !inn.ended ? `${m.sides[inn.batting - 1]} need ${Math.max(0, target - inn.runs)} from ${ballsLeft}` : null;
  return {
    score: `${inn.runs}/${inn.wickets}`, scoreSub: `${oversText(inn.legalBalls, bpo)} ov`, chase, result: null, sideScores: perSide(m.innings),
    sideOvers: oversPerSide(m.innings.map((i) => ({ batting: i.batting, balls: i.legalBalls, superOver: i.superOver })), bpo), batting: inn.batting,
  };
}

type SavedScores = { innings: number; batting: number; runs: number; wickets: number; balls: number; superOver: boolean }[] | null;

/** Completed or abandoned: the innings totals in order and the saved result sentence. */
export function pastSummary(scores: SavedScores, resultText: string | null, ballsPerOver = 6): CardSummary {
  const regular = (scores ?? []).filter((s) => !s.superOver).sort((a, b) => a.innings - b.innings);
  return {
    score: regular.length ? regular.map((s) => `${s.runs}/${s.wickets}`).join(" · ") : null,
    scoreSub: null,
    chase: null,
    result: resultText && resultText.trim() ? resultText.trim() : null,
    ...(regular.length ? { sideScores: perSide(regular), sideOvers: oversPerSide(regular, ballsPerOver) } : {}),
  };
}
