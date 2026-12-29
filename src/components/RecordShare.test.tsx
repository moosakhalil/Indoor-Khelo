// One pair's partnership picture and the five record pictures: the figures (from really scored balls), the drawing and the
// share screens. No database; the canvas is a stand-in.
// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import PairShare from "@/components/PairShare";
import RecordShare from "@/components/RecordShare";
import { communityRecords, partnershipPairs, type StateRow } from "@/lib/analytics";
import { buildState } from "@/lib/engine/engine";
import type { PlayerEntry, ScoreEvent, ScoreEventBody, Side } from "@/lib/engine/types";
import { DEFAULT_RULES } from "@/lib/matchRules";
import { drawPairCard } from "@/lib/pairPicture";
import { drawRecordCard } from "@/lib/recordPicture";
import { RECORD_KEYS, pairCardOf, recordCardOf, type RecordKey } from "@/lib/shareCardData";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

const A = (i: number) => `a${i}`;
const B = (i: number) => `b${i}`;
const players: PlayerEntry[] = [
  ...[1, 2, 3, 4, 5, 6].map((i) => ({ id: A(i), side: 1 as Side, name: `Alpha${i}`, number: i, kind: "member" as const, userId: `ua${i}` })),
  ...[1, 2, 3, 4, 5, 6].map((i) => ({ id: B(i), side: 2 as Side, name: `Bravo${i}`, number: i + 10, kind: "member" as const, userId: `ub${i}` })),
];
const ball = (p: object): ScoreEventBody => ({ type: "ball", payload: p } as ScoreEventBody);
const state = (bodies: ScoreEventBody[]) => {
  const r = buildState(bodies.map((b, i) => ({ ...b, id: `e${i + 1}`, seq: i + 1 }) as ScoreEvent));
  if (!r.ok) throw new Error(`refused at ${r.at}: ${r.error}`);
  r.state.sides = ["Alpha", "Bravo"];
  return r.state;
};
const sixes = (n: number) => Array.from({ length: n }, () => ball({ runs: 6 }));
// Alpha1 makes 54 off 9 balls (nine sixes); Alpha2 is at the other end and takes a single
const match = state([
  { type: "match_start", payload: { sides: ["Alpha", "Bravo"], overs: 2, playersPerSide: 6, rules: DEFAULT_RULES, players, toss: null, battingFirst: 1 } },
  { type: "innings_start", payload: { striker: A(1), nonStriker: A(2), bowler: B(1) } },
  ...sixes(6),
  { type: "bowler", payload: { player: B(2) } },
  ball({ runs: 0 }),                                   // Alpha2 is on strike after the over
  ball({ runs: 1 }),
  ...sixes(3),
]);
const states: StateRow[] = [{ matchId: "m1", when: "2026-12-12T16:00:00.000Z", sides: ["Alpha", "Bravo"], teamIds: [null, null], state: match }];

const members = new Map(players.map((p) => [p.userId!, { name: p.name, number: p.number }] as const));
const member = (id: string) => members.get(id);
const colorOf = () => ({ bg: "#2f6fdb", fg: "#fff" });
const record = (r: RecordKey, rows = states) => recordCardOf({ community: "Sample Indoor", states: rows, record: r, member, colorOf, zone: "UTC" });
const pair = () => pairCardOf({ community: "Sample Indoor", states, a: "ua2", b: "ua1", member, zone: "UTC" })!;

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
const paint = (draw: (ctx: CanvasRenderingContext2D) => void) => { written.length = 0; draw(context() as unknown as CanvasRenderingContext2D); };

describe("partnership picture", () => {
  it("takes the pair's figures from the Partnerships list, whichever way round they are asked for", () => {
    const row = partnershipPairs(states)[0]!;
    const d = pair();
    expect([d.a.name, d.b.name]).toEqual(["Alpha1", "Alpha2"]);
    expect([d.best.runs, d.best.balls, d.all.runs, d.all.balls]).toEqual([row.best, row.balls, row.runs, row.balls]);
    expect(d.all.stands).toEqual(row.stands.map((s) => s.runs));
    expect([d.best.match, d.best.date]).toEqual(["Alpha v Bravo", "12 December 2026"]);
    expect(pairCardOf({ community: "x", states, a: "ua1", b: "ub1", member, zone: "UTC" })).toBeNull();
  });

  it("writes the best stand and all matches", () => {
    paint((c) => drawPairCard(c, pair(), "best", true, fonts, path));
    for (const w of ["Alpha1", "Alpha2", "BEST PARTNERSHIP", "55", "runs together · 11 balls", "Alpha v Bravo · 12 December 2026", "&"]) expect(written).toContain(w);
    paint((c) => drawPairCard(c, pair(), "all", false, fonts, path));
    for (const w of ["PARTNERS, ALL MATCHES", "55"]) expect(written).toContain(w);
    expect(written).toContain("A");                    // the initials stay on the shirts
    expect(written).not.toContain("2");                // Alpha2's shirt number is left off when the switch is off
  });
});

describe("record pictures", () => {
  it("agrees with the Records screen for all five", () => {
    const lines = communityRecords(states).lines;
    expect(record("high")!.figure).toBe(lines[0]!.figure);
    expect(record("bowl")!.figure).toBe(lines[1]!.figure);
    expect([record("fifty")!.name, record("fifty")!.figure, record("fifty")!.balls!.length]).toEqual(["Alpha1", "9", 9]);
    expect(record("fifty")!.balls!.reduce((a, b) => a + b, 0)).toBeGreaterThanOrEqual(50);
    expect(record("sixes")).toMatchObject({ name: "Alpha1", sixes: 9, figure: "9" });
    expect(record("run")).toBeNull();                  // no result yet
    for (const k of RECORD_KEYS) expect(record(k, [])).toBeNull();
  });

  it("draws each one, the team run with its results and no shirt", () => {
    for (const k of ["high", "bowl", "fifty", "sixes"] as const) {
      const d = record(k)!;
      paint((c) => drawRecordCard(c, d, true, fonts, path));
      for (const w of [d.name, d.figure, ...d.words, d.foot]) expect(written).toContain(w);
    }
    const run = { community: "x", key: "run" as const, label: "Longest unbeaten run", name: "Alpha", number: null, figure: "11", words: ["matches", "without a loss"], foot: "Wins and ties in a row", team: colorOf(), results: [..."WWWWWTWWWWW"] as ("W" | "T")[] };
    paint((c) => drawRecordCard(c, run, true, fonts, path));
    for (const w of ["A", "+4", "T", "11"]) expect(written).toContain(w);
  });
});

describe("share screens", () => {
  const ready = () => waitFor(() => expect((screen.getByRole("button", { name: "Share picture" }) as HTMLButtonElement).disabled).toBe(false));
  const canvas = () => {
    vi.stubGlobal("Path2D", class {});
    HTMLCanvasElement.prototype.getContext = (() => context()) as never;
    HTMLCanvasElement.prototype.toBlob = function (done: BlobCallback) { done(new Blob(["png"], { type: "image/png" })); };
  };
  const shared = (share: ReturnType<typeof vi.fn>) => (share.mock.calls[0] as unknown as [{ files: File[] }])[0].files[0]!.name;

  it("changes between best stand and all matches, and shares the one on screen", async () => {
    canvas();
    const share = vi.fn(async () => {});
    vi.stubGlobal("navigator", { canShare: () => true, share });
    render(<PairShare card={pair()} />);
    await ready();
    expect(screen.getByRole("img").getAttribute("aria-label")).toContain("Best partnership");
    fireEvent.click(screen.getByRole("button", { name: "All matches" }));
    await ready();
    expect(screen.getByRole("img").getAttribute("aria-label")).toContain("Partners, all matches");
    fireEvent.click(screen.getByRole("button", { name: "Share picture" }));
    await waitFor(() => expect(share).toHaveBeenCalled());
    expect(shared(share)).toBe("alpha1-and-alpha2-partnership.png");
  });

  it("puts the app's logo top right once the icon has loaded", async () => {
    canvas();
    const drawn: unknown[][] = [];
    const ctx = context();
    ctx.drawImage = (...a: unknown[]) => drawn.push(a);
    HTMLCanvasElement.prototype.getContext = (() => ctx) as never;
    vi.stubGlobal("Image", class { src = ""; decode() { return Promise.resolve(); } });
    render(<RecordShare card={record("high")!} />);
    await ready();
    expect(drawn.map((a) => [(a[0] as { src: string }).src, ...a.slice(1)])).toEqual([["/icons/icon-192.png", 262, 10, 42, 42]]);
  });

  it("shares a record under its holder's name, and the numbers can be left off", async () => {
    canvas();
    const share = vi.fn(async () => {});
    vi.stubGlobal("navigator", { canShare: () => true, share });
    render(<RecordShare card={record("high")!} />);
    await ready();
    expect(screen.getByRole("img").getAttribute("aria-label")).toContain("number 1");
    fireEvent.click(screen.getByRole("switch", { name: /Show numbers/ }));
    await ready();
    expect(screen.getByRole("img").getAttribute("aria-label")).not.toContain("number");
    fireEvent.click(screen.getByRole("button", { name: "Share picture" }));
    await waitFor(() => expect(share).toHaveBeenCalled());
    expect(shared(share)).toBe("alpha1-highest-score.png");
  });
});
