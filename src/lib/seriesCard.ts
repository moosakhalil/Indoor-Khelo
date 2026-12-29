// The series result card (decided 2026-12-29). Nothing new is scored or stored: the score, the table and Player of the Series are
// the ones the series page shows. Pure functions.
import { monthKey, monthLabel } from "@/lib/monthAward";
import type { AwardLine, SeriesAward } from "@/lib/seriesAward";
import type { Row, Status } from "@/lib/series";

export type Badge = { bg: string; fg: string };
export type CardTeam = { name: string } & Badge;
/** One finished match on the card: the two scores and who took it. */
export type CardResult = { no: number; score: string; winner: string };

export type SeriesCardData = {
  community: string; title: string; kind: string; ribbon: string;
  /** A gold edge: the series is decided and has a winner. */
  gold: boolean;
  verdict: string;
  /** Two teams: the score between them. More: null, and `table` is filled. */
  duel: { teams: [CardTeam, CardTeam]; wins: [number, number] } | null;
  table: (CardTeam & { played: number; won: number; lost: number; points: number })[];
  moreTeams: number;
  results: CardResult[]; earlier: number;
  award: { label: string; players: { name: string; number: number | null }[]; name: string; detail: string; points: number } | null;
  mostRuns: string | null; mostWickets: string | null;
};

export const RESULTS_SHOWN = 5, TEAMS_SHOWN = 5;

const many = (n: number, one: string, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;

/** Who has the most runs or wickets (the first by name when shared). Members only, like Player of the Series. */
export function leaderOf(lines: AwardLine[], what: "runs" | "wickets"): { userId: string; name: string; total: number; others: number } | null {
  const by = new Map<string, { userId: string; name: string; total: number }>();
  for (const l of lines) {
    const e = by.get(l.userId) ?? { userId: l.userId, name: l.name, total: 0 };
    e.name = l.name; e.total += l[what];
    by.set(l.userId, e);
  }
  const all = [...by.values()].sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
  const best = all[0]?.total ?? 0;
  return best > 0 ? { ...all[0]!, others: all.filter((x) => x.total === best).length - 1 } : null;
}

/** "Usman Tariq · 104", or "Usman Tariq +1 · 104" when the best figure is shared. */
export function mostOf(lines: AwardLine[], what: "runs" | "wickets"): string | null {
  const x = leaderOf(lines, what);
  return x ? `${x.name}${x.others ? ` +${x.others}` : ""} · ${x.total}` : null;
}

function awardOf(a: SeriesAward | null, final: boolean): SeriesCardData["award"] {
  if (!a) return null;
  const shared = a.winners.length > 1;
  const first = a.winners[0]!;
  return {
    label: final ? (shared ? "Players of the Series" : "Player of the Series") : shared ? "Level for Player of the Series" : "Leading for Player of the Series",
    players: a.winners.slice(0, 2).map((w) => ({ name: w.name, number: w.number })),
    name: a.winners.map((w) => w.name).join(" & "),
    detail: shared ? "Equal points share it" : `${many(first.runs, "run")} · ${many(first.wickets, "wicket")}`,
    points: first.points,
  };
}

export type SeriesCardInput = {
  community: string; title: string;
  format: "open" | "best_of"; bestOf: number | null; closed: boolean;
  status: Status;
  /** The series tally, in the order the series page shows the teams. */
  rows: Row[];
  /** The points table, best first. */
  table: Row[];
  /** Finished matches that count, oldest first. `scores` and `winner` are by series team. */
  matches: { when: Date | null; scores: string[]; winner: string | null; tie: boolean }[];
  award: SeriesAward | null; lines: AwardLine[];
  colorOf: (team: string) => Badge;
  zone: string;
};

export function seriesCardOf(o: SeriesCardInput): SeriesCardData {
  // decided the same way as the series trophies: closed by someone, or the result can no longer change
  const final = o.closed || o.status.clinched;
  const two = o.rows.length === 2;
  const team = (name: string): CardTeam => { const c = o.colorOf(name); return { name, bg: c.bg, fg: c.fg }; };
  const [a, b] = o.rows;
  const level = two ? a!.won === b!.won : o.table.length > 1 && o.table[0]!.points === o.table[1]!.points;
  const leader = two ? (level ? null : a!.won > b!.won ? a! : b!) : level ? null : o.table[0] ?? null;
  const drawn = final && !o.status.winner;
  const high = two ? Math.max(a!.won, b!.won) : 0, low = two ? Math.min(a!.won, b!.won) : 0;
  const verdict = final
    ? drawn ? (two ? `Drawn ${a!.won}–${b!.won}` : "Drawn") : two ? `${o.status.winner} won the series` : `${o.status.winner} won on points`
    : !leader ? (two ? `Level at ${a!.won}–${b!.won}` : "Level at the top") : two ? `${leader.name} lead ${high}–${low}` : `${leader.name} lead on points`;

  const last = o.matches.at(-1)?.when;
  const kind = [
    o.format === "best_of" && o.bestOf ? `Best of ${o.bestOf}` : "",
    two ? (o.format === "best_of" ? "" : many(o.matches.length, "match", "matches")) : `${o.rows.length} teams · ${many(o.matches.length, "match", "matches")}`,
    final && two && last ? monthLabel(monthKey(last, o.zone), "") : "",
  ].filter(Boolean).join(" · ");

  const numbered = o.matches.map((m, i) => ({ no: i + 1, score: m.scores.join(" v "), winner: m.winner ?? (m.tie ? "Tie" : "No result") }));
  return {
    community: o.community, title: o.title, kind, verdict,
    ribbon: !final ? "Series so far" : drawn ? "Series drawn" : "Series winners",
    gold: final && !drawn,
    duel: two ? { teams: [team(a!.name), team(b!.name)], wins: [a!.won, b!.won] } : null,
    table: two ? [] : o.table.slice(0, TEAMS_SHOWN).map((r) => ({ ...team(r.name), played: r.played, won: r.won, lost: r.lost, points: r.points })),
    moreTeams: two ? 0 : Math.max(0, o.table.length - TEAMS_SHOWN),
    results: two ? numbered.slice(-RESULTS_SHOWN) : [],
    earlier: two ? Math.max(0, numbered.length - RESULTS_SHOWN) : 0,
    award: awardOf(o.award, final),
    mostRuns: mostOf(o.lines, "runs"), mostWickets: mostOf(o.lines, "wickets"),
  };
}
