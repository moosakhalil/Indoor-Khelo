// The match result card: the figures (from really scored balls), the picture and the button. No database; the canvas is a stand-in.
// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import MatchCard from "@/components/MatchCard";
import { buildState } from "@/lib/engine/engine";
import type { PlayerEntry, ScoreEvent, ScoreEventBody, Side } from "@/lib/engine/types";
import { matchCardOf, topBatter, topBowler } from "@/lib/matchCard";
import { drawMatchCard, matchLayout } from "@/lib/matchPicture";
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
const start: ScoreEventBody = { type: "match_start", payload: { sides: ["Alpha", "Bravo"], overs: 2, playersPerSide: 6, rules: DEFAULT_RULES, players, toss: null, battingFirst: 1 } };
const state = (bodies: ScoreEventBody[]) => {
  const r = buildState(bodies.map((b, i) => ({ ...b, id: `e${i + 1}`, seq: i + 1 }) as ScoreEvent));
  if (!r.ok) throw new Error(`refused at ${r.at}: ${r.error}`);
  return r.state;
};
const first: ScoreEventBody[] = [
  start,
  { type: "innings_start", payload: { striker: A(1), nonStriker: A(2), bowler: B(1) } },
  ball({ runs: 4 }), ball({ runs: 1 }), ball({ runs: 6 }), ball({ extra: "wide" }), ball({ runs: 0 }), ball({ wicket: { type: "caught", fielder: B(2) } }),
  { type: "batter_in", payload: { player: A(3), end: "striker" } }, ball({ runs: 2 }),
  { type: "bowler", payload: { player: B(2) } }, ball({ runs: 1 }), ball({ runs: 4 }), ...dots(4),
];
// Bravo chase Alpha's score in five balls.
const chased = state([
  ...first,
  { type: "innings_start", payload: { striker: B(1), nonStriker: B(2), bowler: A(1) } },
  ball({ runs: 6 }), ball({ runs: 6 }), ball({ runs: 6 }), ball({ runs: 1 }), ball({ runs: 1 }), { type: "finish", payload: {} },
]);

const card = (match = chased) => matchCardOf({
  community: "Sample Indoor", match, when: new Date("2026-12-19T12:00:00Z"), venue: "Arena",
  colours: [{ bg: "#fff", fg: "#000" }, { bg: "#eee", fg: "#111" }], zone: "UTC",
});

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
const draw = (d: NonNullable<ReturnType<typeof card>>) => { written.length = 0; drawMatchCard(context() as unknown as CanvasRenderingContext2D, d, fonts, path); };

describe("match card", () => {
  it("has both scores with the overs each side used, and the winner", () => {
    const d = card()!;
    expect(d.when).toBe("19 Dec 2026 · Arena");
    expect(d.teams.map((t) => [t.name, t.score, t.overs, t.won])).toEqual([["Alpha", "19/1", "2 overs", false], ["Bravo", "20/0", "0.5 overs", true]]);
    expect([d.verdict, d.gold]).toEqual([chased.result!.text, true]);
    expect(d.verdict).toContain("Bravo won");
  });

  it("names Player of the Match with shirt and figures, the top batter and the top bowler", () => {
    const d = card()!;
    expect(d.award).toEqual({ label: "Player of the Match", players: [{ name: "Bravo1", number: 11 }], name: "Bravo1", detail: "19 runs · 1 wicket" });
    expect([d.topBat, d.topBowl]).toEqual(["Bravo1 · 19", "Bravo1 · 1/14"]);
    expect([topBatter([]), topBowler([])]).toEqual([null, null]);
  });

  it("a tie has no winner and no gold edge", () => {
    const tied = state([
      ...first,
      { type: "innings_start", payload: { striker: B(1), nonStriker: B(2), bowler: A(1) } },
      ball({ runs: 6 }), ball({ runs: 6 }), ball({ runs: 6 }), ball({ runs: 1 }), ...dots(2),
      { type: "bowler", payload: { player: A(2) } }, ...dots(6),
      { type: "super_over_decision", payload: { play: false } }, { type: "finish", payload: {} },
    ]);
    const d = card(tied)!;
    expect([d.gold, d.teams[0].won, d.teams[1].won]).toEqual([false, false, false]);
    expect(d.verdict).toMatch(/tied/i);
  });

  it("there is no card while the match is still being played, or when it was abandoned", () => {
    expect(card(state(first))).toBeNull();
    expect(card({ ...chased, result: { kind: "abandoned", winner: null, margin: null, text: "Match abandoned" } })).toBeNull();
  });

  it("writes the result on the picture, and is shorter when there is nobody to name", () => {
    const d = card()!;
    draw(d);
    for (const w of ["Alpha", "Bravo", "19/1", "20/0", "(2 overs)", "19 Dec 2026 · Arena", d.verdict, "Bravo1", "19 runs · 1 wicket", "Bravo1 · 19", "Bravo1 · 1/14", "11"]) expect(written).toContain(w);
    const bare = { ...d, award: null, topBat: null, topBowl: null };
    draw(bare);
    expect(written).not.toContain("Bravo1");
    expect(matchLayout(bare).height).toBeLessThan(matchLayout(d).height);
  });

  it("shares a picture named after the two teams", async () => {
    vi.stubGlobal("Path2D", class {});
    HTMLCanvasElement.prototype.getContext = (() => context()) as never;
    HTMLCanvasElement.prototype.toBlob = function (done: BlobCallback) { done(new Blob(["png"], { type: "image/png" })); };
    const share = vi.fn(async () => {});
    vi.stubGlobal("navigator", { canShare: () => true, share });
    render(<MatchCard card={card()!} />);
    await waitFor(() => expect((screen.getByRole("button", { name: "Share picture" }) as HTMLButtonElement).disabled).toBe(false));
    expect(screen.getByRole("img").getAttribute("aria-label")).toContain("Player of the Match: Bravo1");
    fireEvent.click(screen.getByRole("button", { name: "Share picture" }));
    await waitFor(() => expect(share).toHaveBeenCalled());
    expect((share.mock.calls[0] as unknown as [{ files: File[] }])[0].files[0]!.name).toBe("alpha-v-bravo-result.png");
  });
});
