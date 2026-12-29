// The duel card (decided 2026-12-29): one batter against one bowler, the same both ways, or one player against everyone.
// The figures are the Duels screen's own (batterVsBowler / bowlerVsBatters), so the picture always agrees with the table.
// Pure functions.
import { shortNames } from "@/components/R6Names";
import { batterVsBowler, bowlerVsBatters, type DuelRow, type StateRow } from "@/lib/analytics";

/** A duel needs this many balls before it can be shared on its own. */
export const DUEL_MIN_BALLS = 6;
export const DUELS_SHOWN = 5;

export type DuelSide = "bat" | "bowl";
export type DuelPlayer = { name: string; short: string; number: number | null };
export type DuelFigures = { balls: number; runs: number; out: number; fours: number; sixes: number; dots: number; strike: number | null; matches: number };

export type OneDuel = {
  kind: "one";
  community: string;
  batter: DuelPlayer; bowler: DuelPlayer;
  first: DuelFigures;
  /** The other way round, when the two have had enough balls that way too. */
  reverse: DuelFigures | null;
};
export type AllDuels = {
  kind: "all";
  community: string;
  player: DuelPlayer; side: DuelSide;
  rows: (DuelPlayer & { balls: number; runs: number; out: number; strike: number | null })[];
  more: number;
};
export type DuelCardData = OneDuel | AllDuels;

/** Who is clearly on top, if anyone: "bat", "bowl", or null for an even contest. */
export function duelEdge(f: DuelFigures): DuelSide | null {
  if (f.balls < DUEL_MIN_BALLS || f.strike === null) return null;
  if (f.out >= 2 && f.strike < 100) return "bowl";
  if (f.out === 0 && f.strike >= 150) return "bat";
  return null;
}

export const duelRows = (states: StateRow[], userId: string, side: DuelSide): DuelRow[] =>
  (side === "bat" ? batterVsBowler : bowlerVsBatters)(states, userId);

/** The opponents a duel can be shared with, most balls first. */
export const duelOptions = (rows: DuelRow[]) => rows.filter((r) => r.balls >= DUEL_MIN_BALLS);

function figures(states: StateRow[], batterId: string, bowlerId: string): DuelFigures | null {
  const row = batterVsBowler(states, batterId).find((r) => r.opponentUserId === bowlerId);
  if (!row) return null;
  return {
    balls: row.balls, runs: row.runs, out: row.dismissals, fours: row.fours, sixes: row.sixes, dots: row.dots, strike: row.strikeRate,
    matches: states.filter((s) => batterVsBowler([s], batterId).some((r) => r.opponentUserId === bowlerId)).length,
  };
}

export type DuelCardInput = {
  community: string;
  states: StateRow[];
  userId: string;
  side: DuelSide;
  /** An opponent's user id, or "all". */
  against: string;
  /** Members as they are now: a member keeps today's name and number; someone who left keeps the name the scorer saved. */
  member: (userId: string) => { name: string; number: number | null } | undefined;
};

/** Null when there is no such duel to share. */
export function duelCardOf(o: DuelCardInput): DuelCardData | null {
  const rows = duelRows(o.states, o.userId, o.side);
  const me = o.member(o.userId);
  if (!me || !rows.length) return null;
  const players = (list: { userId: string; saved: string }[]) => {
    const known = list.map((p) => o.member(p.userId) ?? { name: p.saved, number: null });
    const short = shortNames(known.map((k) => k.name));
    return known.map((k): DuelPlayer => ({ name: k.name, short: short(k.name), number: k.number }));
  };

  if (o.against === "all") {
    const shown = rows.slice(0, DUELS_SHOWN);
    const [player, ...others] = players([{ userId: o.userId, saved: me.name }, ...shown.map((r) => ({ userId: r.opponentUserId, saved: r.name }))]);
    return {
      kind: "all", community: o.community, player: player!, side: o.side,
      rows: shown.map((r, i) => ({ ...others[i]!, balls: r.balls, runs: r.runs, out: r.dismissals, strike: r.strikeRate })),
      more: rows.length - shown.length,
    };
  }

  const opponent = duelOptions(rows).find((r) => r.opponentUserId === o.against);
  if (!opponent) return null;
  const batterId = o.side === "bat" ? o.userId : opponent.opponentUserId;
  const bowlerId = o.side === "bat" ? opponent.opponentUserId : o.userId;
  const [batter, bowler] = players([
    { userId: batterId, saved: o.side === "bat" ? me.name : opponent.name },
    { userId: bowlerId, saved: o.side === "bat" ? opponent.name : me.name },
  ]);
  const reverse = figures(o.states, bowlerId, batterId);
  return {
    kind: "one", community: o.community, batter: batter!, bowler: bowler!,
    first: figures(o.states, batterId, bowlerId)!,
    reverse: reverse && reverse.balls >= DUEL_MIN_BALLS ? reverse : null,
  };
}

/** The lines that say who is on top: none for an even contest, one for a single duel, up to two when both ways are shown. */
export function duelVerdicts(d: OneDuel, both: boolean): string[] {
  const line = (f: DuelFigures, batter: DuelPlayer, bowler: DuelPlayer) => {
    const edge = duelEdge(f);
    if (edge === "bowl") return `${bowler.short} has the upper hand${both ? " with the ball" : ""}`;
    if (edge === "bat") return `${batter.short} is on top${both ? " with the bat" : ""}`;
    return null;
  };
  const lines = [line(d.first, d.batter, d.bowler), both && d.reverse ? line(d.reverse, d.bowler, d.batter) : null];
  return lines.filter((x): x is string => x !== null);
}
