// Player of the Month and badges on screen. No database.
// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({ default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a> }));

import { AwardTags } from "@/components/Awards";
import { BadgeList, BadgeSummary, NewBadges } from "@/components/Badges";
import { MonthHomeCard, MonthPageView, MonthSoFarCard } from "@/components/MonthParts";
import { badgesOf } from "@/lib/badges";
import type { MonthEntry, MonthTable } from "@/lib/monthAward";

afterEach(cleanup);

const entry = (o: Partial<MonthEntry> & { userId: string; name: string }): MonthEntry => ({ number: 7, points: 214, matches: 6, runs: 128, wickets: 7, catches: 1, pom: 2, rank: 1, ...o });
const hamza = entry({ userId: "h", name: "Hamza Khan" });
const usman = entry({ userId: "u", name: "Usman Tariq", number: 10, points: 188, rank: 2 });
const dec: MonthTable = { month: "2026-12", entries: [hamza, usman], winners: [hamza], matchCount: 6 };
const nov: MonthTable = { month: "2026-11", entries: [usman], winners: [usman], matchCount: 4 };

describe("Player of the Month screens", () => {
  it("Home shows the winner and opens that month", () => {
    render(<MonthHomeCard communityId="c1" table={dec} nowKey="2027-01" />);
    const link = screen.getByRole("link");
    expect(link.getAttribute("href")).toBe("/c/c1/leaderboard/month?m=2026-12");
    expect(link.textContent).toContain("Hamza Khan");
    expect(link.textContent).toContain("128 runs · 7 wickets · 1 catch");
    expect(link.textContent).toContain("December 2026");
  });

  it("Home shows nothing when the month has no winner", () => {
    const { container } = render(<MonthHomeCard communityId="c1" table={{ ...dec, winners: [] }} nowKey="2027-01" />);
    expect(container.innerHTML).toBe("");
  });

  it("both names on a tie", () => {
    render(<MonthHomeCard communityId="c1" table={{ ...dec, winners: [hamza, { ...usman, points: 214 }] }} nowKey="2027-01" />);
    expect(screen.getByRole("link").textContent).toContain("Hamza Khan");
    expect(screen.getByRole("link").textContent).toContain("Usman Tariq");
  });

  it("Stats: the leader and where you stand, or that nothing is finished yet", () => {
    render(<MonthSoFarCard communityId="c1" table={dec} nowKey="2026-12" meId="u" hasHistory />);
    expect(screen.getByRole("region").textContent).toContain("Leading after 6 matches · 214 points");
    expect(screen.getByRole("region").textContent).toContain("You are 2nd, 26 points behind");
    cleanup();
    render(<MonthSoFarCard communityId="c1" table={null} nowKey="2027-02" meId="u" hasHistory />);
    expect(screen.getByRole("region").textContent).toContain("No finished match yet");
    expect(screen.getByRole("link", { name: "All months" })).toBeTruthy();
  });

  it("the month page: chips, the winner, the table and earlier winners", () => {
    render(<MonthPageView communityId="c1" tables={[dec, nov]} selected={dec} nowKey="2027-01" meId="u" members={new Set(["h", "u"])} />);
    expect(within(screen.getByRole("navigation", { name: "Month" })).getAllByRole("link")).toHaveLength(2);
    expect(screen.getByRole("region", { name: "Winner, December 2026" }).textContent).toContain("214 points from 6 matches");
    expect(screen.getByRole("table").querySelector("tr.me")!.textContent).toContain("Usman Tariq");
    expect(screen.getByRole("region", { name: "Earlier winners" }).textContent).toContain("November 2026 · 188 points");
  });

  it("the running month says it is still open", () => {
    render(<MonthPageView communityId="c1" tables={[dec]} selected={dec} nowKey="2026-12" meId="u" members={new Set()} />);
    expect(screen.getByRole("region", { name: "Leading so far, December" })).toBeTruthy();
    expect(screen.queryByRole("link", { name: "Hamza Khan" })).toBeNull();
  });

  it("the month tag on a player", () => {
    const { container } = render(<AwardTags pom={5} series={0} months={["2026-12"]} nowKey="2027-01" />);
    expect(container.textContent).toContain("Month: Dec 2026");
    cleanup();
    expect(render(<AwardTags pom={0} series={0} months={["2026-12", "2026-11"]} nowKey="2026-12" />).container.textContent).toContain("Month ×2");
  });
});

describe("badge screens", () => {
  it("the summary counts them and links to the full list", () => {
    render(<BadgeSummary badges={badgesOf([])} zone="UTC" href="/c/c1/players/h/badges" />);
    expect(screen.getByRole("region", { name: "Badges" }).textContent).toContain("Badges · 0 of 14");
    expect(screen.getByRole("link", { name: "See all" }).getAttribute("href")).toBe("/c/c1/players/h/badges");
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
  });

  it("the full list shows all 14", () => {
    render(<BadgeList badges={badgesOf([])} zone="UTC" />);
    expect(screen.getAllByRole("listitem")).toHaveLength(14);
  });

  it("New badges is left out when there are none", () => {
    expect(render(<NewBadges communityId="c1" rows={[]} members={new Set()} />).container.innerHTML).toBe("");
    cleanup();
    render(<NewBadges communityId="c1" rows={[{ userId: "h", name: "Hamza Khan", number: 7, titles: ["250 runs", "10 catches"] }]} members={new Set(["h"])} />);
    expect(screen.getByRole("link").textContent).toContain("250 runs · 10 catches");
  });
});
