// Series result card and comparison card: the sums, the pictures and the two buttons. No database; the canvas is a stand-in.
// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({ default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a> }));

import CompareCard from "@/components/CompareCard";
import { CompareBoard } from "@/components/CompareParts";
import SeriesCard from "@/components/SeriesCard";
import { compareCareers } from "@/lib/analytics";
import { careerOf } from "@/lib/career";
import { compareCardOf, figuresAhead } from "@/lib/compareCard";
import { drawCompareCard } from "@/lib/comparePicture";
import { seriesStatus, type Row } from "@/lib/series";
import { playerOfSeries, type AwardLine } from "@/lib/seriesAward";
import { mostOf, seriesCardOf, type SeriesCardInput } from "@/lib/seriesCard";
import { drawSeriesCard, seriesLayout } from "@/lib/seriesPicture";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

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

const row = (name: string, won: number, lost: number): Row => ({ name, played: won + lost, won, lost, tied: 0, noResult: 0, points: won * 2 });
const line = (o: Partial<AwardLine> = {}): AwardLine => ({ userId: "h", name: "Hamza Khan", number: 7, matchId: "m1", opponent: "Titans", points: 90, runs: 40, wickets: 2, catches: 0, ...o });
const played = (n: number) => Array.from({ length: n }, (_, i) => ({ when: new Date(`2026-12-${10 + i}T12:00:00Z`), scores: ["86/4", "71/6"], winner: "Falcons", tie: false }));
const input = (o: { rows: Row[]; format?: "open" | "best_of"; bestOf?: number | null; closed?: boolean; matches?: number; lines?: AwardLine[] }): SeriesCardInput => {
  const format = o.format ?? "open", bestOf = o.bestOf ?? null, closed = o.closed ?? false, matches = o.matches ?? 3, lines = o.lines ?? [line()];
  const table = [...o.rows].sort((a, b) => b.points - a.points || b.won - a.won);
  return {
    community: "Sample Indoor", title: "Winter Cup", format, bestOf, closed, rows: o.rows, table,
    status: seriesStatus(format, bestOf, closed, { rows: o.rows, counted: matches, tied: 0, noResult: 0, abandoned: 0, unfinished: 0 }),
    matches: played(matches), award: playerOfSeries(lines), lines, colorOf: () => ({ bg: "#fff", fg: "#000" }), zone: "UTC",
  };
};
const card = (o: Parameters<typeof input>[0]) => seriesCardOf(input(o));

describe("series card", () => {
  it("a decided best-of has winners, a gold edge and the month, even while the series is open", () => {
    const d = card({ rows: [row("Falcons", 2, 1), row("Titans", 1, 2)], format: "best_of", bestOf: 3 });
    expect([d.ribbon, d.gold, d.verdict, d.kind]).toEqual(["Series winners", true, "Falcons won the series", "Best of 3 · December 2026"]);
    expect(d.duel!.wins).toEqual([2, 1]);
    expect(d.award!.label).toBe("Player of the Series");
  });

  it("a running series says so, with no gold edge", () => {
    const d = card({ rows: [row("Falcons", 2, 1), row("Titans", 1, 2)], format: "best_of", bestOf: 5 });
    expect([d.ribbon, d.gold, d.verdict, d.kind]).toEqual(["Series so far", false, "Falcons lead 2–1", "Best of 5"]);
    expect(d.award!.label).toBe("Leading for Player of the Series");
    expect(card({ rows: [row("Falcons", 1, 1), row("Titans", 1, 1)] }).verdict).toBe("Level at 1–1");
    // the side in front is named even when it is listed second
    expect(card({ rows: [row("Falcons", 0, 1), row("Titans", 1, 0)], matches: 1 }).verdict).toBe("Titans lead 1–0");
  });

  it("a drawn series stays drawn", () => {
    const d = card({ rows: [row("Falcons", 1, 1), row("Titans", 1, 1)], closed: true, matches: 2 });
    expect([d.ribbon, d.gold, d.verdict, d.kind]).toEqual(["Series drawn", false, "Drawn 1–1", "2 matches · December 2026"]);
  });

  it("three teams get a points table and no match list", () => {
    const d = card({ rows: [row("Falcons", 2, 2), row("Kings", 3, 1), row("Titans", 1, 3)], closed: true, matches: 6 });
    expect([d.verdict, d.kind, d.duel, d.results.length]).toEqual(["Kings won on points", "3 teams · 6 matches", null, 0]);
    expect(d.table.map((t) => t.name)).toEqual(["Kings", "Falcons", "Titans"]);
  });

  it("shows the last five matches and says how many came before", () => {
    const d = card({ rows: [row("Falcons", 7, 0), row("Titans", 0, 7)], matches: 7 });
    expect(d.results.map((r) => r.no)).toEqual([3, 4, 5, 6, 7]);
    expect(d.earlier).toBe(2);
    expect(seriesLayout(d).height).toBeGreaterThan(seriesLayout(card({ rows: [row("Falcons", 1, 0), row("Titans", 0, 1)], matches: 1 })).height);
  });

  it("most runs and wickets add up over the series, and say when shared", () => {
    const lines = [line(), line({ matchId: "m2" }), line({ userId: "u", name: "Usman Tariq", runs: 80, wickets: 0 })];
    expect(mostOf(lines, "runs")).toBe("Hamza Khan +1 · 80");
    expect(mostOf(lines, "wickets")).toBe("Hamza Khan · 4");
    expect(mostOf([line({ wickets: 0 })], "wickets")).toBeNull();
  });

  it("a shared award names both", () => {
    const d = card({ rows: [row("Falcons", 2, 1), row("Titans", 1, 2)], closed: true, lines: [line(), line({ userId: "u", name: "Usman Tariq", number: 10 })] });
    expect(d.award).toMatchObject({ label: "Players of the Series", name: "Hamza Khan & Usman Tariq", detail: "Equal points share it" });
  });

  it("writes the result on the picture", () => {
    written.length = 0;
    drawSeriesCard(context() as unknown as CanvasRenderingContext2D, card({ rows: [row("Falcons", 2, 1), row("Titans", 1, 2)], format: "best_of", bestOf: 3 }), fonts, path);
    for (const w of ["Winter Cup", "Falcons won the series", "2", "1", "M1", "86/4 v 71/6", "Hamza Khan", "90", "Hamza Khan · 40"]) expect(written).toContain(w);
  });
});

const person = (name: string, player_number: number | null) => ({ name, player_number, playing_role: "batter" });
const match = (runs: number) => ({
  matchId: "m", when: "2026-12-01T12:00:00Z", ballsPerOver: 6, teamName: "Falcons", opponent: "Titans", resultText: "", numberUsed: 7,
  entryId: "e", side: 1, name: "x", result: "win", bat: [{ runs, balls: 20, fours: 0, sixes: 0, freeHitRuns: 0, dots: 0, singles: 0, twos: 0, threes: 0, fives: 0, golden: false, out: "bowled" }],
  bowl: [], field: { catches: 0, caughtBowled: 0, runOuts: 0, stumpings: 0 }, partnerships: [], points: 1, pom: false,
});
const compare = compareCardOf({
  community: "Sample Indoor", a: person("Hamza Khan", 7), b: person("Usman Tariq", 10),
  rows: compareCareers(careerOf([match(40) as never]), careerOf([match(60) as never])),
});

describe("comparison card", () => {
  it("shows eight figures and counts only those", () => {
    expect(compare.rows.map((r) => r.label)).toEqual(["Matches", "Runs", "Average", "Strike rate", "Wickets", "Economy", "Catches", "Best player"]);
    expect(figuresAhead(compare)).toEqual([0, 3]);   // runs, average and strike rate
    expect(compare.rows.find((r) => r.label === "Economy")).toMatchObject({ a: "–", better: null });
  });

  it("writes both names, and leaves the numbers off when asked", () => {
    const draw = (show: boolean) => { written.length = 0; drawCompareCard(context() as unknown as CanvasRenderingContext2D, compare, show, fonts, path); };
    draw(true);
    for (const w of ["Hamza Khan", "Usman Tariq", "VS", "Runs", "7", "10"]) expect(written).toContain(w);
    draw(false);
    expect(written).not.toContain("10");
    expect(written).toContain("UT");
  });
});

describe("the screens", () => {
  const ready = () => waitFor(() => expect((screen.getByRole("button", { name: "Share picture" }) as HTMLButtonElement).disabled).toBe(false));
  const canvas = () => {
    vi.stubGlobal("Path2D", class {});
    HTMLCanvasElement.prototype.getContext = (() => context()) as never;
    HTMLCanvasElement.prototype.toBlob = function (done: BlobCallback) { done(new Blob(["png"], { type: "image/png" })); };
  };

  it("the series card shares a named picture and has no number switch", async () => {
    canvas();
    const share = vi.fn(async () => {});
    vi.stubGlobal("navigator", { canShare: () => true, share });
    render(<SeriesCard card={card({ rows: [row("Falcons", 2, 1), row("Titans", 1, 2)] })} />);
    await ready();
    expect(screen.queryByRole("switch")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Share picture" }));
    await waitFor(() => expect(share).toHaveBeenCalled());
    expect((share.mock.calls[0] as unknown as [{ files: File[] }])[0].files[0]!.name).toBe("winter-cup-result.png");
  });

  it("the comparison card has the switch, and the description follows it", async () => {
    canvas();
    render(<CompareCard card={compare} />);
    await ready();
    expect(screen.getByRole("img").getAttribute("aria-label")).toContain("number 10");
    fireEvent.click(screen.getByRole("switch"));
    await ready();
    expect(screen.getByRole("img").getAttribute("aria-label")).not.toContain("number");
  });

  it("Compare has the share button only when a card address is given", () => {
    const props = { rows: [], aName: "A", bName: "B", aMatches: 1, bMatches: 1 };
    render(<CompareBoard {...props} shareHref="/c/c1/compare/card?a=1&b=2" />);
    expect(screen.getByRole("link", { name: "Share comparison card" }).getAttribute("href")).toBe("/c/c1/compare/card?a=1&b=2");
    cleanup();
    render(<CompareBoard {...props} />);
    expect(screen.queryByRole("link", { name: "Share comparison card" })).toBeNull();
  });
});
