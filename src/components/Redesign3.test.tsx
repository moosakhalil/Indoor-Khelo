// @vitest-environment jsdom
// Redesign stage 3: "Same as last match", and the Player of the Match and winner on match cards.
import { cleanup } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({ default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a> }));
vi.mock("@/app/actions4", () => ({ createMatchAction: vi.fn(), setAvailabilityAction: vi.fn(), cancelAction: vi.fn(), deleteMatchAction: vi.fn(), postponeAction: vi.fn() }));

import MatchItemCard from "@/components/MatchItemCard";
import { sameAsLast, type LastMatch } from "@/components/MatchWizard";
import { entriesOf } from "@/lib/crSetup";
import { toMatchItem } from "@/lib/matchList";
import { DEFAULT_RULES } from "@/lib/matchRules";

afterEach(() => cleanup());
const last: LastMatch = { title: "A v Guests", sideA: { teamId: "t1", name: "A" }, sideB: { teamId: null, name: "Guests" }, venue: "Hall", overs: 7, playersPerSide: 4, rules: { ...DEFAULT_RULES, freeHit: !DEFAULT_RULES.freeHit } };

describe("same as last match", () => {
  it("copies teams, venue, overs, players and rules onto the suggested date", () => {
    const v = sameAsLast(last, [{ id: "t1", name: "A", captain: null, vice: null, squad: 4, mine: false }], "2026-12-01T20:00");
    const sent = Object.fromEntries(entriesOf(v, "create"));
    expect(sent.sideATeam).toBe("t1");
    expect(sent.sideBName).toBe("Guests");
    expect(v.when).toBe("2026-12-01T20:00");
    expect([v.venue, v.oversPreset, v.oversCustom, v.playersPerSide]).toEqual(["Hall", "custom", "7", "4"]);
    expect(v.flags.freeHit).toBe(!DEFAULT_RULES.freeHit);
  });
  it("a team that has since gone becomes a match-only name", () => {
    expect(sameAsLast(last, [], "").modeA).toBe("own");
    expect(sameAsLast(last, [], "").nameA).toBe("A");
  });
});

describe("a finished match card", () => {
  it("marks the winner and names the Player of the Match", () => {
    const row = { id: "x", status: "completed" as const, scheduled_at: new Date("2026-11-28T14:00:00Z"), venue: "", overs: 4, side1_name: "A", side1_team: null, side2_name: "B", side2_team: null, my_answer: null };
    const m = toMatchItem(row, "UTC", { summary: { score: "10/0 · 12/0", scoreSub: null, chase: null, result: "B won", sideScores: ["10/0", "12/0"], winner: 2, pom: "Zain" } });
    const html = renderToStaticMarkup(<MatchItemCard communityId="c1" m={m} />);
    expect(html.match(/ml-line won/g)).toHaveLength(1);
    expect(html).toContain("Player of the Match: Zain");
  });
});
