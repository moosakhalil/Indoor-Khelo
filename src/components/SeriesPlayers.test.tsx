// Series leaders, the table of every player and the "All players" picture (from really scored balls). No database; the canvas
// is a stand-in.
// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({ default: ({ href, children, replace: _replace, ...rest }: { href: string; children: React.ReactNode; replace?: boolean }) => <a href={href} {...rest}>{children}</a> }));
vi.mock("next/navigation", () => ({ usePathname: () => "/c/c1", useRouter: () => ({ refresh() {}, push() {} }) }));
vi.mock("@/app/actionsF1", () => ({ seriesStatusQuietAction: vi.fn(async () => ({ ok: true })), removeMatchQuietAction: vi.fn(async () => ({ ok: true })) }));
vi.mock("@/app/actionsSeries", () => ({ deleteSeriesAction: vi.fn(async () => undefined) }));

import SeriesPlayersCard from "@/components/SeriesPlayersCard";
import SeriesPlayersTable from "@/components/SeriesPlayersTable";
import SeriesView, { type SeriesViewData } from "@/components/SeriesView";
import { SnackbarProvider } from "@/components/Snackbar";
import type { MatchLine } from "@/lib/career";
import { buildState } from "@/lib/engine/engine";
import type { PlayerEntry, ScoreEvent, ScoreEventBody, Side } from "@/lib/engine/types";
import { DEFAULT_RULES } from "@/lib/matchRules";
import { leaderOf, type SeriesCardData } from "@/lib/seriesCard";
import { seriesMost, seriesPlayers, type SeriesPlayer } from "@/lib/seriesPlayers";
import { drawSeriesPlayers, playersLayout, scoreLineOf } from "@/lib/seriesPlayersPicture";
import { computeMatchStats } from "@/lib/stats";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

const A = (i: number) => `a${i}`;
const B = (i: number) => `b${i}`;
const people: PlayerEntry[] = [
  ...[1, 2, 3, 4, 5, 6].map((i) => ({ id: A(i), side: 1 as Side, name: `Alpha${i} One`, number: i, kind: "member" as const, userId: `ua${i}` })),
  ...[1, 2, 3, 4, 5, 6].map((i) => ({ id: B(i), side: 2 as Side, name: `Bravo${i} Two`, number: i + 10, kind: "member" as const, userId: `ub${i}` })),
];
const ball = (p: object): ScoreEventBody => ({ type: "ball", payload: p } as ScoreEventBody);
const dots = (n: number) => Array.from({ length: n }, () => ball({ runs: 0 }));
const match = (() => {
  const bodies: ScoreEventBody[] = [
    { type: "match_start", payload: { sides: ["Alpha", "Bravo"], overs: 2, playersPerSide: 6, rules: DEFAULT_RULES, players: people, toss: null, battingFirst: 1 } },
    { type: "innings_start", payload: { striker: A(1), nonStriker: A(2), bowler: B(1) } },
    ...Array.from({ length: 6 }, () => ball({ runs: 6 })),
    { type: "bowler", payload: { player: B(2) } }, ball({ runs: 4 }), ...dots(5),
    { type: "innings_start", payload: { striker: B(1), nonStriker: B(2), bowler: A(1) } },
    ball({ runs: 4 }), ball({ wicket: { type: "bowled" } }),
  ];
  const r = buildState(bodies.map((b, i) => ({ ...b, id: `e${i + 1}`, seq: i + 1 }) as ScoreEvent));
  if (!r.ok) throw new Error(`refused at ${r.at}: ${r.error}`);
  return r.state;
})();

/** The saved lines of that match, as the app keeps them. */
const lines = (times = 1) => {
  const out = new Map<string, MatchLine[]>();
  for (let n = 0; n < times; n++) {
    for (const p of computeMatchStats(match).players) {
      const e = match.players[p.entryId]!;
      const line: MatchLine = { ...p, matchId: `m${n}`, when: `2026-12-0${n + 1}`, ballsPerOver: 6, teamName: "", opponent: "", resultText: "", numberUsed: e.number };
      out.set(e.userId!, [...(out.get(e.userId!) ?? []), line]);
    }
  }
  return out;
};
const players = () => seriesPlayers(lines());
const card: SeriesCardData = {
  community: "Sample Indoor", title: "Winter Cup", kind: "", ribbon: "Series so far", gold: false, verdict: "Alpha lead 1–0",
  duel: { teams: [{ name: "Alpha", bg: "#fff", fg: "#000" }, { name: "Bravo", bg: "#eee", fg: "#111" }], wins: [1, 0] },
  table: [], moreTeams: 0, results: [], earlier: 0, award: null, mostRuns: null, mostWickets: null,
};

const written: string[] = [];
const context = () => new Proxy({} as Record<string, unknown>, {
  get: (t, k: string) => k in t ? t[k]
    : k === "fillText" ? (s: string) => written.push(s)
    : k === "measureText" ? (s: string) => ({ width: s.length * 6 })
    : k.startsWith("create") ? () => ({ addColorStop: () => {} })
    : () => {},
  set: (t, k: string, v) => { t[k] = v; return true; },
});
const fonts = { body: "a", score: "b" };
const path = () => ({}) as Path2D;

describe("series players", () => {
  it("adds up each member's figures over the series, highest points first", () => {
    const all = seriesPlayers(lines(2));
    expect(all).toHaveLength(12);
    const star = all[0]!;
    expect(star).toMatchObject({ name: "Alpha1 One", number: 1, matches: 2, runs: 72, sixes: 12, fours: 0, wickets: 2, high: 36 });
    expect(all.every((p, i) => !i || all[i - 1]!.points >= p.points)).toBe(true);
  });

  it("names who had the most of each, and shows a dash when there is nothing", () => {
    const most = new Map(seriesMost(players()).map((m) => [m.label, m]));
    expect(most.size).toBe(9);
    expect(most.get("Most sixes")).toMatchObject({ value: "6", names: ["Alpha1 One"] });
    expect(most.get("Most wickets")).toMatchObject({ value: "1", names: ["Alpha1 One"] });
    expect(most.get("Best bowling")!.value).toBe("1/4");
    expect(most.get("Most dots")!.names).toEqual(["Bravo2 Two"]);
    expect(most.get("Most catches")).toEqual({ label: "Most catches", value: "–", names: [] });
    expect(most.get("Strike rate")).toEqual({ label: "Strike rate", value: "–", names: [] });   // nobody has faced 12 balls
    expect(seriesMost(seriesPlayers(lines(2))).at(-1)).toMatchObject({ value: "600", names: ["Alpha1 One"] });
  });

  it("the table lists everyone, with a link to each player", () => {
    render(<SeriesPlayersTable communityId="c1" players={players()} meId="ub1" />);
    const table = screen.getByRole("table", { name: "Every player in this series" });
    expect(within(table).getAllByRole("row")).toHaveLength(13);
    expect(within(table).getByRole("link", { name: "Alpha1 One" }).getAttribute("href")).toBe("/c/c1/players/ua1");
    expect(within(table).getByRole("link", { name: "Bravo1 Two" }).closest("tr")!.className).toBe("me");
  });
});

describe("all players picture", () => {
  const many = (n: number): SeriesPlayer[] => Array.from({ length: n }, (_, i) => ({ ...players()[0]!, userId: `u${i}`, name: `Player${i} X`, points: 100 - i }));

  it("stays 4 wide by 5 tall or shorter, however many played", () => {
    for (const n of [2, 9, 10, 30]) expect(playersLayout(many(n)).height).toBeLessThanOrEqual(400);
  });

  it("writes the figures and the most boxes, and says how many are left out", () => {
    written.length = 0;
    drawSeriesPlayers(context() as unknown as CanvasRenderingContext2D, card, players(), fonts, path);
    for (const w of ["Winter Cup", "Alpha 1 – 0 Bravo · so far", "Alpha1 O.", "36", "MOST SIXES", "BEST BOWLING", "1/4", "+3 more players"]) expect(written).toContain(w);
    expect(scoreLineOf({ ...card, ribbon: "Series winners" })).toBe("Alpha 1 – 0 Bravo");
    expect(scoreLineOf({ ...card, duel: null, verdict: "Kings lead on points" })).toBe("Kings lead on points · so far");
  });

  it("shares a picture named after the series", async () => {
    vi.stubGlobal("Path2D", class {});
    HTMLCanvasElement.prototype.getContext = (() => context()) as never;
    HTMLCanvasElement.prototype.toBlob = function (done: BlobCallback) { done(new Blob(["png"], { type: "image/png" })); };
    const share = vi.fn(async () => {});
    vi.stubGlobal("navigator", { canShare: () => true, share });
    render(<SeriesPlayersCard card={card} players={players()} />);
    await waitFor(() => expect((screen.getByRole("button", { name: "Share picture" }) as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(screen.getByRole("button", { name: "Share picture" }));
    await waitFor(() => expect(share).toHaveBeenCalled());
    expect((share.mock.calls[0] as unknown as [{ files: File[] }])[0].files[0]!.name).toBe("winter-cup-players.png");
  });
});

describe("Series leaders card", () => {
  const data = (over: Partial<SeriesViewData>): SeriesViewData => ({
    id: "s1", name: "Alpha v Bravo", open: true, matchCount: 1,
    hero: { open: true, sides: [{ name: "Alpha", teamId: null, mine: false }, { name: "Bravo", teamId: null, mine: false }], wins: [1, 0], counted: 1, format: "open", bestOf: null, status: { text: "Alpha leads 1–0", winner: null, drawn: false, clinched: false, inProgress: true }, state: { kind: "in_progress", label: "In progress", tone: "green" }, matchCount: 1, abandoned: 0, dates: null },
    latestId: "m1", clinchedWinner: null, drawn: false, showTable: true, table: [], fixtures: [], results: [], notes: "", createdBy: "Ali", changedBy: "Ali", changedAt: "today", created: false, error: null, ...over,
  });
  const lead = { userId: "ua1", name: "Alpha1 One", total: 36, others: 1 };

  it("shows most runs and wickets with a way to see everyone, and is absent with no figures", () => {
    const { unmount } = render(<SnackbarProvider><SeriesView communityId="c1" d={data({ leaders: { runs: lead, wickets: null } })} /></SnackbarProvider>);
    const box = screen.getByRole("region", { name: "Series leaders" });
    expect(box.textContent).toContain("Most runsAlpha1 One +1 · 36");
    expect(box.textContent).not.toContain("Most wickets");
    expect(within(box).getByRole("link", { name: "See all ›" }).getAttribute("href")).toBe("/c/c1/series/s1/players");
    unmount();
    render(<SnackbarProvider><SeriesView communityId="c1" d={data({ leaders: { runs: null, wickets: null } })} /></SnackbarProvider>);
    expect(screen.queryByRole("region", { name: "Series leaders" })).toBeNull();
  });

  it("the leader is found from the same lines as the award", () => {
    const l = (userId: string, name: string, runs: number) => ({ userId, name, number: 1, matchId: "m", opponent: "x", points: 1, runs, wickets: 0, catches: 0 });
    expect(leaderOf([l("a", "Ali", 10), l("b", "Bilal", 30), l("a", "Ali", 20)], "runs")).toEqual({ userId: "a", name: "Ali", total: 30, others: 1 });
    expect(leaderOf([l("a", "Ali", 10)], "wickets")).toBeNull();
  });
});
