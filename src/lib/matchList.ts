// Phase B (UI redesign), Builder 4: the pure rules of the matches list. No database in here, so the page, the cards and the
// tests all use the same plain data. Dates are turned into words on the server and sent as text.
import { NOT_STARTED, formatWhen, type MatchStatus } from "@/lib/matchRules";
import type { CardSummary } from "@/lib/matchSummary";

export type MatchItem = {
  id: string;
  status: MatchStatus;
  side1: string;
  side2: string;
  /** The viewer plays for this side's community team (gold ring on the badge). */
  mine1: boolean;
  mine2: boolean;
  when: string;
  venue: string;
  overs: number;
  /** Only the viewer's own reply. The list card never carries the counts. */
  myAnswer: "in" | "out" | null;
  /** Live: "47/2". Completed or abandoned: "72/4 · 68/6". */
  score: string | null;
  /** Live: "4.2 ov". */
  scoreSub: string | null;
  /** Each team's own total, in the order of the two names. */
  sideScores?: [string, string] | null;
  winner?: 1 | 2 | null;
  pom?: string | null;
  /** Each team's overs, in the order of the two names; the side batting now; the number of a completed match. */
  sideOvers?: [string, string] | null;
  batting?: 1 | 2 | null;
  matchNo?: number | null;
  /** "Sat 28 Nov": the short date of a result row. */
  day?: string;
  /** Live second innings: "Panthers need 12 from 10". */
  chase: string | null;
  /** Completed: "Thunder Strikers won by 6 runs". */
  result: string | null;
  /** Starts within the next 7 days (or today). */
  thisWeek: boolean;
  /** Created by "Plan several" just now. */
  isNew: boolean;
  /** Sort key for the upcoming group (milliseconds, null = no date). */
  at: number | null;
  /** The viewer may cancel or delete this match: they added it, or they are an Admin (lib/ownerRule.ts). Missing means yes. */
  canManage?: boolean;
};

export type Segment = "all" | "live" | "upcoming" | "past";
export type ChipKey = "live" | "reply" | "mine" | "drafts" | "week" | "postponed" | "cancelled";

export const GROUP_OF: Record<MatchStatus, "live" | "upcoming" | "past"> = {
  live: "live", paused: "live",
  draft: "upcoming", scheduled: "upcoming", postponed: "upcoming",
  completed: "past", abandoned: "past", cancelled: "past",
};

export const isNotStarted = (s: MatchStatus) => (NOT_STARTED as readonly string[]).includes(s);

/** "Needs my reply": no reply yet for a draft, scheduled or postponed match. */
export const needsReply = (m: Pick<MatchItem, "status" | "myAnswer">) => isNotStarted(m.status) && !m.myAnswer;

export const titleOf = (m: Pick<MatchItem, "side1" | "side2">) => `${m.side1} v ${m.side2}`;

export function counts(items: MatchItem[]): Record<Segment, number> {
  const c: Record<Segment, number> = { all: items.length, live: 0, upcoming: 0, past: 0 };
  for (const m of items) c[GROUP_OF[m.status]]++;
  return c;
}

export function chipCounts(items: MatchItem[]): Record<ChipKey, number> {
  return {
    live: items.filter((m) => GROUP_OF[m.status] === "live").length,
    postponed: items.filter((m) => m.status === "postponed").length,
    cancelled: items.filter((m) => m.status === "cancelled").length,
    reply: items.filter(needsReply).length,
    mine: items.filter((m) => m.mine1 || m.mine2).length,
    drafts: items.filter((m) => m.status === "draft").length,
    week: items.filter((m) => m.thisWeek && GROUP_OF[m.status] === "upcoming").length,
  };
}

export function filterMatches(items: MatchItem[], f: { segment: Segment; query: string; chips: ChipKey[] }): MatchItem[] {
  const q = f.query.trim().toLowerCase();
  return items.filter((m) => {
    if (f.segment !== "all" && GROUP_OF[m.status] !== f.segment) return false;
    if (q && !`${m.side1} ${m.side2} ${m.venue}`.toLowerCase().includes(q)) return false;
    if (f.chips.includes("live") && GROUP_OF[m.status] !== "live") return false;
    if (f.chips.includes("postponed") && m.status !== "postponed") return false;
    if (f.chips.includes("cancelled") && m.status !== "cancelled") return false;
    if (f.chips.includes("reply") && !needsReply(m)) return false;
    if (f.chips.includes("mine") && !(m.mine1 || m.mine2)) return false;
    if (f.chips.includes("drafts") && m.status !== "draft") return false;
    if (f.chips.includes("week") && !(m.thisWeek && GROUP_OF[m.status] === "upcoming")) return false;
    return true;
  });
}

/** Live first, then upcoming (new ones, then soonest, no date last), then past (newest first). */
export function groupMatches(items: MatchItem[]): { key: "live" | "upcoming" | "past"; title: string; items: MatchItem[] }[] {
  const live = items.filter((m) => GROUP_OF[m.status] === "live");
  const upcoming = items.filter((m) => GROUP_OF[m.status] === "upcoming")
    .sort((a, b) => Number(b.isNew) - Number(a.isNew) || (a.at ?? Infinity) - (b.at ?? Infinity));
  const past = items.filter((m) => GROUP_OF[m.status] === "past").sort((a, b) => (b.at ?? 0) - (a.at ?? 0));
  return [
    { key: "live" as const, title: "Live now", items: live },
    { key: "upcoming" as const, title: "Upcoming", items: upcoming },
    { key: "past" as const, title: "Results", items: past },
  ].filter((g) => g.items.length > 0);
}

/** "3 matches planned" / "1 match planned". */
export const plannedHeadline = (n: number) => `${n} match${n === 1 ? "" : "es"} planned`;
export const PLANNED_EXPLAIN = "Each one is separate, with its own replies and lineup.";

export const WEEK_MS = 7 * 24 * 3600 * 1000;

/** The actions in a match's menu. Only what the match page can already do, in the states it can do it. */
export function menuFor(status: MatchStatus, canManage = true): { key: "open" | "lineup" | "edit" | "rematch" | "postpone" | "cancel" | "delete"; label: string; danger?: boolean }[] {
  const out: { key: "open" | "lineup" | "edit" | "rematch" | "postpone" | "cancel" | "delete"; label: string; danger?: boolean }[] = [{ key: "open", label: "Open" }];
  if (isNotStarted(status)) {
    out.push({ key: "lineup", label: "Pick lineups" }, { key: "edit", label: "Edit" });
  }
  out.push({ key: "rematch", label: "Rematch" });
  if (status === "scheduled" || status === "draft") out.push({ key: "postpone", label: "Postpone" });
  // Cancel and delete are for the person who added the match, or an Admin (lib/ownerRule.ts); the others do not see them.
  if (canManage && isNotStarted(status)) out.push({ key: "cancel", label: "Cancel", danger: true });
  if (canManage && (isNotStarted(status) || status === "cancelled")) out.push({ key: "delete", label: "Delete", danger: true });
  return out;
}

type RowLike = {
  id: string; status: MatchStatus; scheduled_at: Date | null; venue: string; overs: number;
  side1_name: string; side1_team: string | null; side2_name: string; side2_team: string | null;
  my_answer: "in" | "out" | null; created_at?: Date;
};

/** One database row (and what the server worked out for it) as plain data for the list. */
export function toMatchItem(
  m: RowLike,
  tz: string,
  extra: { myTeams?: ReadonlySet<string>; summary?: CardSummary; isNew?: boolean; now?: Date; canManage?: boolean } = {},
): MatchItem {
  const now = (extra.now ?? new Date()).getTime();
  const at = m.scheduled_at ? m.scheduled_at.getTime() : null;
  return {
    id: m.id, status: m.status, side1: m.side1_name, side2: m.side2_name,
    mine1: !!(m.side1_team && extra.myTeams?.has(m.side1_team)),
    mine2: !!(m.side2_team && extra.myTeams?.has(m.side2_team)),
    when: formatWhen(m.scheduled_at, tz), venue: m.venue, overs: m.overs, myAnswer: m.my_answer,
    sideScores: extra.summary?.sideScores ?? null,
    winner: extra.summary?.winner ?? null,
    pom: extra.summary?.pom ?? null,
    sideOvers: extra.summary?.sideOvers ?? null,
    batting: extra.summary?.batting ?? null,
    matchNo: extra.summary?.matchNo ?? null,
    day: m.scheduled_at ? new Intl.DateTimeFormat("en-GB", { timeZone: tz, weekday: "short", day: "numeric", month: "short" }).format(m.scheduled_at).replace(",", "") : "",
    score: extra.summary?.score ?? null, scoreSub: extra.summary?.scoreSub ?? null, chase: extra.summary?.chase ?? null, result: extra.summary?.result ?? null,
    thisWeek: at !== null && at >= now - 12 * 3600 * 1000 && at <= now + WEEK_MS,
    isNew: !!extra.isNew, at, canManage: extra.canManage ?? true,
  };
}
