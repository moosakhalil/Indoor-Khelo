// Trophy cabinet, trophy history and the player card screen. No database; the canvas is a stand-in that notes what was written.
// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({ default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a> }));

import { MonthPageView } from "@/components/MonthParts";
import PlayerCard from "@/components/PlayerCard";
import { TrophyCabinet, TrophyHistory } from "@/components/Trophy";
import { cardOf } from "@/lib/cardData";
import { drawCard, type CardData } from "@/lib/cardPicture";
import type { MonthEntry, MonthTable } from "@/lib/monthAward";

afterEach(cleanup);

describe("trophy cabinet", () => {
  it("shows the three counts and each tile opens its history", () => {
    render(<TrophyCabinet counts={{ match: 5, month: 1, series: 0 }} href="/c/c1/players/h/trophies" />);
    expect(screen.getByRole("region", { name: "Trophy cabinet" }).textContent).toContain("6 won");
    expect(screen.getByRole("link", { name: "Player of the Match: 5 won" }).getAttribute("href")).toBe("/c/c1/players/h/trophies/match");
    expect(screen.getByRole("link", { name: "Player of the Series: 0 won" }).className).toContain("zero");
    expect(screen.getByRole("region").textContent).not.toContain("first trophy");
  });

  it("a player with nothing sees what can be won", () => {
    render(<TrophyCabinet counts={{ match: 0, month: 0, series: 0 }} href="/x" />);
    expect(screen.getAllByRole("link").map((a) => a.textContent)).toEqual(["0Best ina match", "0Best ina month", "0Best ina series"]);
    expect(screen.getByRole("region").textContent).toContain("wins the first trophy");
  });

  it("each trophy has its own gradient", () => {
    const { container } = render(<TrophyCabinet counts={{ match: 1, month: 1, series: 1 }} href="/x" />);
    const ids = [...container.querySelectorAll("linearGradient")].map((g) => g.id);
    expect(new Set(ids).size).toBe(3);
    for (const id of ids) expect(id).toMatch(/^tg[a-zA-Z0-9]*$/);
  });

  it("history: every win is a link, and none says how to win it", () => {
    render(<TrophyHistory kind="match" wins={[{ key: "m1", title: "Falcons v Titans", sub: "19 Dec · 42 runs", points: 78, href: "/c/c1/matches/m1/report" }]} />);
    expect(screen.getByRole("link").getAttribute("href")).toBe("/c/c1/matches/m1/report");
    expect(screen.getByRole("link").textContent).toContain("78 points");
    cleanup();
    render(<TrophyHistory kind="series" wins={[]} />);
    expect(screen.getByText("Not won yet")).toBeTruthy();
    expect(screen.queryByRole("link")).toBeNull();
  });
});

const card: CardData = {
  community: "Sample Indoor", name: "Hamza Khan", role: "All-rounder", number: 7,
  figures: [["412", "Runs"], ["19", "Wickets"], ["22", "Matches"], ["168", "Strike rate"], ["7.4", "Economy"], ["8", "Catches"]],
  trophies: { match: 5, month: 1, series: 0 }, badges: { earned: 7, total: 14 },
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
/** The words of the last drawing, with spaced capitals joined back together. */
const words = () => written.join("");

describe("player card picture", () => {
  const draw = (d: CardData, show: boolean) => { written.length = 0; drawCard(context() as unknown as CanvasRenderingContext2D, d, show, { body: "a", score: "b" }, () => ({}) as Path2D); };

  it("writes the name, role, figures, trophies and badges", () => {
    draw(card, true);
    for (const w of ["SAMPLE INDOOR", "INDOOR KHELO", "Hamza Khan", "ALL-ROUNDER", "412", "Strike rate", "×5", "×1", "7/14 badges"]) expect(words()).toContain(w);
    expect(written).toContain("7");
    expect(words()).not.toContain("×0");   // Series appears once it has been won
  });

  it("leaves the number off when it is hidden or not set", () => {
    draw(card, false);
    expect(written).not.toContain("7");
    expect(written).toContain("HK");
    draw({ ...card, number: null }, true);
    expect(written).not.toContain("null");
    expect(written).toContain("HK");
  });
});

describe("player card screen", () => {
  beforeEach(() => {
    written.length = 0;
    vi.stubGlobal("Path2D", class {});
    HTMLCanvasElement.prototype.getContext = (() => context()) as never;
    HTMLCanvasElement.prototype.toBlob = function (done: BlobCallback) { done(new Blob(["png"], { type: "image/png" })); };
  });
  afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });
  const ready = () => waitFor(() => expect((screen.getByRole("button", { name: "Share picture" }) as HTMLButtonElement).disabled).toBe(false));
  const nav = (o: Record<string, unknown>) => vi.stubGlobal("navigator", o);

  it("shares the picture as a PNG file", async () => {
    const share = vi.fn(async () => {});
    nav({ canShare: () => true, share });
    render(<PlayerCard card={card} />);
    await ready();
    fireEvent.click(screen.getByRole("button", { name: "Share picture" }));
    await waitFor(() => expect(share).toHaveBeenCalled());
    const file = (share.mock.calls[0] as unknown as [{ files: File[] }])[0].files[0]!;
    expect([file.name, file.type]).toEqual(["hamza-khan-card.png", "image/png"]);
  });

  it("the switch hides the number from the picture and from its description", async () => {
    nav({});
    render(<PlayerCard card={card} />);
    await ready();
    expect(screen.getByRole("img").getAttribute("aria-label")).toContain("number 7");
    written.length = 0;
    fireEvent.click(screen.getByRole("switch"));
    await ready();
    expect(screen.getByRole("switch").getAttribute("aria-checked")).toBe("false");
    expect(screen.getByRole("img").getAttribute("aria-label")).not.toContain("number");
    expect(written).not.toContain("7");
  });

  it("saves the picture when the browser cannot share it, and says so", async () => {
    nav({});
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    URL.createObjectURL = () => "blob:x";
    URL.revokeObjectURL = () => {};
    render(<PlayerCard card={card} />);
    await ready();
    fireEvent.click(screen.getByRole("button", { name: "Share picture" }));
    expect(click).toHaveBeenCalled();
    expect((await screen.findByRole("status")).textContent).toContain("it was saved");
  });

  it("says nothing when the person closes the share sheet", async () => {
    const share = vi.fn(async () => { throw Object.assign(new Error("closed"), { name: "AbortError" }); });
    nav({ canShare: () => true, share });
    render(<PlayerCard card={card} />);
    await ready();
    fireEvent.click(screen.getByRole("button", { name: "Share picture" }));
    await waitFor(() => expect(share).toHaveBeenCalled());
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("no switch for a player without a number", async () => {
    nav({});
    render(<PlayerCard card={{ ...card, number: null }} />);
    await ready();
    expect(screen.queryByRole("switch")).toBeNull();
  });
});

describe("Player of the Month card", () => {
  const entry: MonthEntry = { userId: "h", name: "Hamza Khan", number: 7, points: 214, matches: 6, runs: 128, wickets: 7, catches: 1, pom: 2, rank: 1 };
  const base = { community: "Sample Indoor", player: { name: "Hamza Khan", number: 7, playingRole: "all_rounder" }, lines: [], series: 0 };
  const month = (running: boolean) => cardOf({ ...base, monthsWon: [], month: { key: "2026-12", entry, running } });

  it("shows that month's figures, and names the month with its year", () => {
    expect(month(false).award).toBe("Player of the Month · December 2026");
    expect(month(false).figures.map((f) => f.join(" "))).toEqual(["214 Points", "6 Matches", "128 Runs", "7 Wickets", "1 Catches", "2 Best player"]);
  });

  it("a month that is not over is not called an award", () => {
    expect(month(true).award).toBe("Leading so far · December 2026");
  });

  it("the everyday card names the latest month won, and has no ribbon without one", () => {
    expect(cardOf({ ...base, monthsWon: ["2026-11", "2026-09"] }).award).toBe("Player of the Month · November 2026");
    expect(cardOf({ ...base, monthsWon: [] }).award).toBeUndefined();
  });

  it("the ribbon is written on the picture", () => {
    written.length = 0;
    drawCard(context() as unknown as CanvasRenderingContext2D, month(false), true, { body: "a", score: "b" }, () => ({}) as Path2D);
    expect(written).toContain("PLAYER OF THE MONTH · DECEMBER 2026");
  });

  it("the month page shows the winner as a card to share", () => {
    HTMLCanvasElement.prototype.getContext = (() => context()) as never;
    HTMLCanvasElement.prototype.toBlob = function (done: BlobCallback) { done(new Blob(["png"])); };
    const table: MonthTable = { month: "2026-12", entries: [entry], winners: [entry], matchCount: 6 };
    render(<MonthPageView communityId="c1" tables={[table]} selected={table} nowKey="2027-01" meId="h" members={new Set(["h"])} cards={new Map([["h", month(false)]])} />);
    const winner = screen.getByRole("region", { name: "Winner, December 2026" });
    expect(winner.querySelector("canvas")!.getAttribute("aria-label")).toContain("Player of the Month · December 2026");
    expect(winner.textContent).toContain("See Hamza Khan’s profile");
    expect(winner.querySelector('button[role="switch"]')).toBeTruthy();
  });
});
