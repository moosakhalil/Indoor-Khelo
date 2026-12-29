// The duel card: the figures (from really scored balls), who is on top, the picture, the switches and the button on the
// duel tables. No database; the canvas is a stand-in.
// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({ default: ({ href, children, replace: _replace, ...rest }: { href: string; children: React.ReactNode; replace?: boolean }) => <a href={href} {...rest}>{children}</a> }));

import DuelShare from "@/components/DuelShare";
import { DuelCard } from "@/components/PlayerAnalyticsParts";
import { batterVsBowler, type StateRow } from "@/lib/analytics";
import { duelCardOf, duelEdge, duelVerdicts, type DuelSide, type OneDuel } from "@/lib/duelCard";
import { drawDuelCard, duelLayout } from "@/lib/duelPicture";
import { buildState } from "@/lib/engine/engine";
import type { PlayerEntry, ScoreEvent, ScoreEventBody, Side } from "@/lib/engine/types";
import { DEFAULT_RULES } from "@/lib/matchRules";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

const A = (i: number) => `a${i}`;
const B = (i: number) => `b${i}`;
const players: PlayerEntry[] = [
  ...[1, 2, 3, 4, 5, 6].map((i) => ({ id: A(i), side: 1 as Side, name: `Alpha${i}`, number: i, kind: "member" as const, userId: `ua${i}` })),
  ...[1, 2, 3, 4, 5, 6].map((i) => ({ id: B(i), side: 2 as Side, name: `Bravo${i}`, number: i + 10, kind: "member" as const, userId: `ub${i}` })),
];
const ball = (p: object): ScoreEventBody => ({ type: "ball", payload: p } as ScoreEventBody);
const dots = (n: number) => Array.from({ length: n }, () => ball({ runs: 0 }));
const sixes = (n: number) => Array.from({ length: n }, () => ball({ runs: 6 }));
const state = (bodies: ScoreEventBody[]) => {
  const r = buildState(bodies.map((b, i) => ({ ...b, id: `e${i + 1}`, seq: i + 1 }) as ScoreEvent));
  if (!r.ok) throw new Error(`refused at ${r.at}: ${r.error}`);
  return r.state;
};
// Alpha1 takes 36 off Bravo1's over without getting out; then Bravo1 bats against Alpha1.
const match = state([
  { type: "match_start", payload: { sides: ["Alpha", "Bravo"], overs: 2, playersPerSide: 6, rules: DEFAULT_RULES, players, toss: null, battingFirst: 1 } },
  { type: "innings_start", payload: { striker: A(1), nonStriker: A(2), bowler: B(1) } },
  ...sixes(6),
  { type: "bowler", payload: { player: B(2) } }, ...dots(6),
  { type: "innings_start", payload: { striker: B(1), nonStriker: B(2), bowler: A(1) } },
  ball({ runs: 4 }), ...dots(5),
]);
const states: StateRow[] = [{ matchId: "m1", when: "2026-12-01", sides: ["Alpha", "Bravo"], teamIds: [null, null], state: match }];

const members = new Map(players.map((p) => [p.userId!, { name: p.name, number: p.number }] as const));
const card = (userId: string, side: DuelSide, against: string) =>
  duelCardOf({ community: "Sample Indoor", states, userId, side, against, member: (x) => members.get(x) });
const one = () => card("ua1", "bat", "ub1") as OneDuel;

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
const draw = (d: Parameters<typeof drawDuelCard>[1], both = false, show = true) => { written.length = 0; drawDuelCard(context() as unknown as CanvasRenderingContext2D, d, both, show, fonts, path); };

describe("duel card figures", () => {
  it("agrees with the duel table, and counts the matches", () => {
    const d = one();
    const row = batterVsBowler(states, "ua1").find((r) => r.opponentUserId === "ub1")!;
    expect([d.batter.name, d.bowler.name]).toEqual(["Alpha1", "Bravo1"]);
    expect(d.first).toEqual({ balls: row.balls, runs: row.runs, out: row.dismissals, fours: row.fours, sixes: row.sixes, dots: row.dots, strike: row.strikeRate, matches: 1 });
    expect([d.first.runs, d.first.balls, d.reverse!.runs, d.reverse!.balls]).toEqual([36, 6, 4, 6]);
  });

  it("is the same card when opened from the bowler's table", () => {
    const d = card("ub1", "bowl", "ua1") as OneDuel;
    expect([d.batter.name, d.bowler.name, d.first.runs]).toEqual(["Alpha1", "Bravo1", 36]);
  });

  it("names who is on top only in clear cases", () => {
    const f = (o: Partial<OneDuel["first"]>) => ({ balls: 20, runs: 20, out: 0, fours: 0, sixes: 0, dots: 0, strike: 100, matches: 1, ...o });
    expect(duelEdge(f({ out: 2, strike: 99 }))).toBe("bowl");
    expect(duelEdge(f({ out: 2, strike: 100 }))).toBeNull();
    expect(duelEdge(f({ out: 1, strike: 50 }))).toBeNull();
    expect(duelEdge(f({ strike: 150 }))).toBe("bat");
    expect(duelEdge(f({ out: 1, strike: 200 }))).toBeNull();
    expect(duelEdge(f({ strike: 200, balls: 5 }))).toBeNull();
    expect(duelVerdicts(one(), false)).toEqual(["Alpha1 is on top"]);
    expect(duelVerdicts(one(), true)).toEqual(["Alpha1 is on top with the bat"]);   // the way back was even
  });

  it("has no duel under six balls, and lists everyone under \"all\"", () => {
    expect(card("ua1", "bat", "ub2")).toBeNull();              // never faced
    expect(card("ua1", "bat", "nobody")).toBeNull();
    expect(card("ua3", "bat", "all")).toBeNull();              // did not bat
    expect(card("ua1", "bat", "all")).toMatchObject({ kind: "all", more: 0, rows: [{ name: "Bravo1", balls: 6, runs: 36, out: 0 }] });
  });
});

describe("duel card picture", () => {
  it("writes one duel, both ways and everyone", () => {
    draw(one());
    for (const w of ["Alpha1", "Bravo1", "VS", "36", "runs off 6 balls · 1 match", "Alpha1 is on top"]) expect(written).toContain(w);
    draw(one(), true);
    for (const w of ["Alpha1 v Bravo1", "(6)", "36", "4", "batting against Bravo1", "batting against Alpha1", "Never out"]) expect(written).toContain(w);
    expect(duelLayout(one(), true).height).not.toBe(duelLayout(one(), false).height);
    draw(card("ua1", "bat", "all")!);
    for (const w of ["Bowler", "Balls", "Bravo1", "36"]) expect(written).toContain(w);
  });

  it("leaves the shirt numbers off when asked", () => {
    draw(one(), false, true);
    expect(written).toContain("11");
    draw(one(), false, false);
    expect(written).not.toContain("11");
  });
});

describe("duel card screens", () => {
  const ready = () => waitFor(() => expect((screen.getByRole("button", { name: "Share picture" }) as HTMLButtonElement).disabled).toBe(false));
  const canvas = () => {
    vi.stubGlobal("Path2D", class {});
    HTMLCanvasElement.prototype.getContext = (() => context()) as never;
    HTMLCanvasElement.prototype.toBlob = function (done: BlobCallback) { done(new Blob(["png"], { type: "image/png" })); };
  };

  it("has both switches, and shares a picture named after the two", async () => {
    canvas();
    const share = vi.fn(async () => {});
    vi.stubGlobal("navigator", { canShare: () => true, share });
    render(<DuelShare card={one()} />);
    await ready();
    expect(screen.getByRole("img").getAttribute("aria-label")).not.toContain("Bravo1, number 11 batting");
    fireEvent.click(screen.getByRole("switch", { name: /Both ways/ }));
    await ready();
    expect(screen.getByRole("img").getAttribute("aria-label")).toContain("Bravo1, number 11 batting against Alpha1");
    fireEvent.click(screen.getByRole("switch", { name: /Show numbers/ }));
    await ready();
    expect(screen.getByRole("img").getAttribute("aria-label")).not.toContain("number");
    fireEvent.click(screen.getByRole("button", { name: "Share picture" }));
    await waitFor(() => expect(share).toHaveBeenCalled());
    expect((share.mock.calls[0] as unknown as [{ files: File[] }])[0].files[0]!.name).toBe("alpha1-v-bravo1-duel.png");
  });

  it("the all-bowlers card has no Both ways switch", async () => {
    canvas();
    render(<DuelShare card={card("ua1", "bat", "all")!} />);
    await ready();
    expect(screen.queryByRole("switch", { name: /Both ways/ })).toBeNull();
  });

  it("the duel table offers the button after six balls, and says why before that", () => {
    const rows = batterVsBowler(states, "ua1");
    const table = (r: typeof rows) => <DuelCard rows={r} kind="bat" communityId="c1" title="x" numberOf={() => 1} shareHref="/c/c1/duels/card?u=ua1&side=bat" />;
    render(table(rows));
    expect(screen.getByRole("link", { name: "Share a duel" }).getAttribute("href")).toBe("/c/c1/duels/card?u=ua1&side=bat");
    cleanup();
    render(table(rows.map((r) => ({ ...r, balls: 5 }))));
    expect(screen.queryByRole("link", { name: "Share a duel" })).toBeNull();
    expect(screen.getByText("A duel can be shared once the two have had 6 balls.")).toBeTruthy();
    cleanup();
    render(table([]));
    expect(screen.queryByRole("link", { name: "Share a duel" })).toBeNull();
  });
});
