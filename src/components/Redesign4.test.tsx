// @vitest-environment jsdom
// Redesign stage 4: Swap striker on the scoring board, Undo at the innings break, and the live view tabs.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({ default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a> }));

import { LiveTabs } from "@/components/LiveView";
import PadBoard from "@/components/PadBoard";
import { LastOver } from "@/components/PadStart";
import { buildState } from "@/lib/engine/engine";
import type { PlayerEntry, ScoreEvent, ScoreEventBody, Side } from "@/lib/engine/types";
import { DEFAULT_RULES } from "@/lib/matchRules";

afterEach(() => cleanup());
const A = (i: number) => `a${i}`, B = (i: number) => `b${i}`;
const players: PlayerEntry[] = [
  ...[1, 2, 3].map((i) => ({ id: A(i), side: 1 as Side, name: `Alpha${i}`, number: i, kind: "member" as const, userId: `ua${i}` })),
  ...[1, 2, 3].map((i) => ({ id: B(i), side: 2 as Side, name: `Bravo${i}`, number: i + 10, kind: "member" as const, userId: `ub${i}` })),
];
const run = (extra: ScoreEventBody[], overs = 1) => {
  const bodies: ScoreEventBody[] = [
    { type: "match_start", payload: { sides: ["Alpha", "Bravo"], overs, playersPerSide: 3, rules: DEFAULT_RULES, players, toss: null, battingFirst: 1 } },
    { type: "innings_start", payload: { striker: A(1), nonStriker: A(2), bowler: B(1) } },
    ...extra,
  ];
  const built = buildState(bodies.map((b, i) => ({ ...b, id: `e${i}`, seq: i + 1 }) as ScoreEvent));
  if (!built.ok) throw new Error(built.error);
  return built.state;
};
const ball = (runs: number) => ({ type: "ball", payload: { runs } }) as ScoreEventBody;
const pre = { sides: ["Alpha", "Bravo"] as [string, string], overs: 1, playersPerSide: 3 };

describe("swap striker on the board", () => {
  it("a button and the non-striker row both give the strike; without the right to score there is neither", () => {
    const swap = vi.fn();
    render(<PadBoard m={run([])} pre={pre} onSwap={swap} />);
    fireEvent.click(screen.getByRole("button", { name: "Swap striker" }));
    fireEvent.click(screen.getByRole("button", { name: "Give the strike to Alpha2" }));
    expect(swap).toHaveBeenCalledTimes(2);
    cleanup();
    render(<PadBoard m={run([])} pre={pre} />);
    expect(screen.queryByRole("button", { name: "Swap striker" })).toBeNull();
    expect(screen.getByText("NON-STRIKER")).toBeTruthy();
  });
  it("the swap is the same saved action as before: the other batter is on strike", () => {
    expect(run([{ type: "swap_strike", payload: {} }]).innings[0]!.striker).toBe(A(2));
  });
});

describe("innings break", () => {
  it("shows the last over, and undoing the last ball goes back to the innings", () => {
    const six = [1, 0, 0, 0, 0, 4].map(ball);
    const m = run(six);
    expect(m.phase).toBe("need_innings");
    const { container } = render(<LastOver m={m} />);
    expect(container.textContent).toContain("Alpha 5/0");
    expect(container.querySelectorAll(".pp-ball")).toHaveLength(6);
    const undone = run([...six, { type: "undo", payload: {} }]);
    expect(undone.phase).toBe("scoring");
    expect(undone.innings[0]!.runs).toBe(1);
  });
});

describe("live view tabs", () => {
  it("Scorecard, Balls and Timeline; names open player pages", () => {
    render(<LiveTabs m={run([ball(4), ball(1)])} communityId="c1" />);
    expect(screen.getAllByRole("tab").map((t) => t.textContent)).toEqual(["Scorecard", "Balls", "Timeline"]);
    expect(screen.getAllByRole("link", { name: "Alpha1" })[0]!.getAttribute("href")).toBe("/c/c1/players/ua1");
    fireEvent.click(screen.getByRole("tab", { name: "Balls" }));
    expect(screen.getByLabelText("Balls, Alpha 5/0").querySelectorAll("li")).toHaveLength(2);
  });
});
