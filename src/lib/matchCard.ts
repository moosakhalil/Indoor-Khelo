// The match result card (decided 2026-12-29). Nothing new is scored or stored: the scores are the ones the match report shows,
// and Player of the Match is worked out from the same balls. Pure functions.
import type { MatchState } from "@/lib/engine/types";
import { scoreLineFromState, scoreText, type SideScore } from "@/lib/scoreLine";
import type { CardTeam } from "@/lib/seriesCard";
import { computeMatchStats, type PlayerMatch } from "@/lib/stats";

export type MatchCardTeam = CardTeam & {
  score: string;
  /** "6 overs", "5.2 overs", or "" when the side did not bat. */
  overs: string;
  won: boolean;
};

export type MatchCardData = {
  community: string;
  /** "19 Dec 2026 · Indoor Arena" */
  when: string;
  teams: [MatchCardTeam, MatchCardTeam];
  /** The result sentence of the match, as the report words it. */
  verdict: string;
  /** A gold edge: somebody won. */
  gold: boolean;
  award: { label: string; players: { name: string; number: number | null }[]; name: string; detail: string } | null;
  topBat: string | null; topBowl: string | null;
};

const many = (n: number, one: string, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;

export function oversLine(side: SideScore): string {
  if (!side.batted) return "";
  const overs = side.overs.replace(/\.0$/, "");
  return `${overs} ${overs === "1" ? "over" : "overs"}`;
}

const sum = <T,>(list: T[], of: (x: T) => number) => list.reduce((a, x) => a + of(x), 0);
const runsOf = (p: PlayerMatch) => sum(p.bat, (b) => b.runs);
const wicketsOf = (p: PlayerMatch) => sum(p.bowl, (b) => b.wickets);
const concededOf = (p: PlayerMatch) => sum(p.bowl, (b) => b.runs);
const fieldingOf = (p: PlayerMatch) => p.field.catches + p.field.caughtBowled + p.field.stumpings + p.field.runOuts;

/** "Name · figure", with "+1" when somebody else has the very same figures. */
const named = (best: PlayerMatch[], figure: string) => `${best[0]!.name}${best.length > 1 ? ` +${best.length - 1}` : ""} · ${figure}`;

export function topBatter(players: PlayerMatch[]): string | null {
  const most = Math.max(0, ...players.map(runsOf));
  return most ? named(players.filter((p) => runsOf(p) === most), String(most)) : null;
}

/** Most wickets, then fewest runs given: "3/12". */
export function topBowler(players: PlayerMatch[]): string | null {
  const most = Math.max(0, ...players.map(wicketsOf));
  if (!most) return null;
  const takers = players.filter((p) => wicketsOf(p) === most);
  const fewest = Math.min(...takers.map(concededOf));
  return named(takers.filter((p) => concededOf(p) === fewest), `${most}/${fewest}`);
}

/** What the player did: runs, wickets and fielding, leaving out what they did not do. */
function didWhat(p: PlayerMatch): string {
  const runs = runsOf(p), wickets = wicketsOf(p), fielding = fieldingOf(p);
  return [
    runs ? many(runs, "run") : "", wickets ? many(wickets, "wicket") : "", fielding ? many(fielding, "fielding wicket") : "",
  ].filter(Boolean).join(" · ") || many(p.points, "point");
}

export type MatchCardInput = {
  community: string;
  match: MatchState;
  when: Date | null; venue: string | null;
  /** The colour of each side, first side first. */
  colours: [{ bg: string; fg: string }, { bg: string; fg: string }];
  zone: string;
};

/** Null when there is no result to share: not started, still playing, or abandoned. */
export function matchCardOf(o: MatchCardInput): MatchCardData | null {
  const m = o.match, result = m.result, line = scoreLineFromState(m);
  if (!result || result.kind === "abandoned" || !line) return null;
  const { players, pom } = computeMatchStats(m);
  const winners = pom ? players.filter((p) => pom.winners.includes(p.entryId)) : [];
  const shared = winners.length > 1;
  const team = (i: 0 | 1): MatchCardTeam => ({
    name: m.sides[i], ...o.colours[i], score: scoreText(line.sides[i]), overs: oversLine(line.sides[i]), won: result.winner === i + 1,
  });
  const day = o.when ? new Intl.DateTimeFormat("en-GB", { timeZone: o.zone, day: "numeric", month: "short", year: "numeric" }).format(o.when) : "";
  return {
    community: o.community,
    when: [day, o.venue ?? ""].filter(Boolean).join(" · "),
    teams: [team(0), team(1)],
    verdict: result.text,
    gold: !!result.winner,
    award: winners.length ? {
      label: shared ? "Players of the Match" : "Player of the Match",
      players: winners.slice(0, 2).map((p) => ({ name: p.name, number: m.players[p.entryId]?.number ?? null })),
      name: winners.map((p) => p.name).join(" & "),
      detail: shared ? "Equal points share it" : didWhat(winners[0]!),
    } : null,
    topBat: topBatter(players), topBowl: topBowler(players),
  };
}
