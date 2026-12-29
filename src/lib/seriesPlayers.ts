// Everyone who played in one series, and who had the most of each figure (decided 2026-12-29). Worked out from the same saved
// match lines as the leaderboards, so nothing here can disagree with them. Members only. Pure functions.
import { careerOf, type MatchLine } from "@/lib/career";

export type SeriesPlayer = {
  userId: string; name: string; number: number | null;
  matches: number; runs: number; balls: number; fours: number; sixes: number;
  wickets: number; dots: number; catches: number; points: number;
  high: number | null;
  best: { wickets: number; runs: number } | null;
};

/** "Strike rate" is only given to someone who has faced this many balls in the series. */
export const STRIKE_MIN_BALLS = 12;

/** Highest points first, then runs, then wickets. The name and number are those of the latest match. */
export function seriesPlayers(lines: Map<string, MatchLine[]>): SeriesPlayer[] {
  const out: SeriesPlayer[] = [];
  for (const [userId, mine] of lines) {
    if (!mine.length) continue;
    const c = careerOf(mine);
    const latest = [...mine].sort((a, b) => (a.when ?? "").localeCompare(b.when ?? "")).at(-1)!;
    out.push({
      userId, name: latest.name, number: latest.numberUsed, matches: c.matches,
      runs: c.batting.runs, balls: c.batting.balls, fours: c.batting.fours, sixes: c.batting.sixes,
      wickets: c.bowling.wickets, dots: c.bowling.dots, catches: c.fielding.catches + c.fielding.caughtBowled,
      points: mine.reduce((a, l) => a + l.points, 0),
      high: c.batting.highest?.score ?? null,
      best: c.bowling.best,
    });
  }
  return out.sort((a, b) => b.points - a.points || b.runs - a.runs || b.wickets - a.wickets || a.name.localeCompare(b.name));
}

/** One "most" box: the figure, and who (several when it is shared). Nobody, and "–", when there is nothing yet. */
export type Most = { label: string; value: string; names: string[] };

function mostBy(label: string, players: SeriesPlayer[], of: (p: SeriesPlayer) => number, show: (v: number) => string = String): Most {
  const best = Math.max(0, ...players.map(of));
  return best > 0 ? { label, value: show(best), names: players.filter((p) => of(p) === best).map((p) => p.name) } : { label, value: "–", names: [] };
}

/** Most wickets in one innings, then fewest runs given. */
function bestBowling(players: SeriesPlayer[]): Most {
  const bowlers = players.filter((p) => (p.best?.wickets ?? 0) > 0).sort((a, b) => b.best!.wickets - a.best!.wickets || a.best!.runs - b.best!.runs);
  const top = bowlers[0]?.best;
  return top
    ? { label: "Best bowling", value: `${top.wickets}/${top.runs}`, names: bowlers.filter((p) => p.best!.wickets === top.wickets && p.best!.runs === top.runs).map((p) => p.name) }
    : { label: "Best bowling", value: "–", names: [] };
}

export function seriesMost(players: SeriesPlayer[]): Most[] {
  return [
    mostBy("Most runs", players, (p) => p.runs),
    mostBy("Most fours", players, (p) => p.fours),
    mostBy("Most sixes", players, (p) => p.sixes),
    mostBy("Most wickets", players, (p) => p.wickets),
    mostBy("Most dots", players, (p) => p.dots),
    mostBy("Most catches", players, (p) => p.catches),
    mostBy("Highest score", players, (p) => p.high ?? 0),
    bestBowling(players),
    mostBy("Strike rate", players, (p) => (p.balls >= STRIKE_MIN_BALLS ? Math.round((p.runs * 100) / p.balls) : 0)),
  ];
}
