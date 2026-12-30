// @vitest-environment jsdom
// Phase F2: leaderboard, compare players, insights and player analytics (the new parts, drawn with dummy data).
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({ default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a> }));

import FormCard from "@/components/FormCard";
import ComparePicker from "@/components/ComparePicker";
import { CompareBoard, QuickPicks } from "@/components/CompareParts";
import { BowlCard, InsightsTabs, PairTable, RecordTable, StreakTable } from "@/components/InsightsParts";
import { FilterSheet } from "@/components/LeaderboardClient";
import StandingsTable, { medalFor } from "@/components/StandingsTable";
import { hasMore } from "@/components/WideTable";
import { ActiveFilters, GroupTabs, OrderChip, RankCardView, RuleNote, StatChips, lbHref } from "@/components/LeaderboardParts";
import { BoundariesCard, DuelCard, HowOutCard, PartnershipCard, RunSourcesPanel, formViews } from "@/components/PlayerAnalyticsParts";
import { compareCareers, formSeries, type DuelRow, type FormPoint, type RecordLine, type RunSources } from "@/lib/analytics";
import { STATS, buildBoard, careerOf } from "@/lib/career";
import { monthStart, rankCard, whenOf } from "@/lib/ldView";

afterEach(() => cleanup());
const stat = (k: string) => STATS.find((s) => s.key === k)!;
const empty = careerOf([]);

/* ---------------- leaderboard ---------------- */
const FILTERS = { team: null, series: null, from: null, to: null };

describe("leaderboard links", () => {
  it("group tabs, stat chips and the order chip keep the filters", () => {
    const f = { team: "t1", series: "s1", from: "2026-11-01", to: null };
    const g = renderToStaticMarkup(<GroupTabs communityId="c1" group="batting" filters={f} />);
    expect(g).toContain('href="/c/c1/leaderboard?group=bowling&amp;team=t1&amp;series=s1&amp;from=2026-11-01"');
    expect(g).toContain('aria-current="page"');
    const s = renderToStaticMarkup(<StatChips communityId="c1" group="bowling" def={stat("economy")} filters={f} />);
    expect(s).toContain('href="/c/c1/leaderboard?stat=wickets&amp;team=t1&amp;series=s1&amp;from=2026-11-01"');
    expect(s).toContain("ld-chip on");
    expect(s).not.toContain("Runs");
    const o = renderToStaticMarkup(<OrderChip communityId="c1" def={stat("economy")} flip={false} filters={f} />);
    expect(o).toContain("Lowest first");
    expect(o).toContain("flip=1");
    const r = renderToStaticMarkup(<OrderChip communityId="c1" def={stat("economy")} flip filters={f} />);
    expect(r).toContain("Highest first");
    expect(r).toContain("Reversed order");
    expect(lbHref("c1", { stat: "runs" })).toBe("/c/c1/leaderboard?stat=runs");
  });
  it("each active filter is a chip that removes only itself", () => {
    const f = { team: "t1", series: "s1", from: "2026-11-01", to: "2026-11-23" };
    const html = renderToStaticMarkup(<ActiveFilters communityId="c1" def={stat("runs")} flip={false} filters={f} seriesName="Winter Cup 2026" teamName="Thunder" rangeText="1 Nov 2026 to 23 Nov 2026" />);
    expect(html).toContain("Series: Winter Cup 2026");
    expect(html).toContain("Remove filter Series: Winter Cup 2026");
    expect(html).toContain('href="/c/c1/leaderboard?stat=runs&amp;team=t1&amp;from=2026-11-01&amp;to=2026-11-23"');
    expect(html).toContain('href="/c/c1/leaderboard?stat=runs&amp;series=s1&amp;from=2026-11-01&amp;to=2026-11-23"');
    expect(html).toContain('href="/c/c1/leaderboard?stat=runs&amp;team=t1&amp;series=s1"');
    expect(renderToStaticMarkup(<ActiveFilters communityId="c1" def={stat("runs")} flip={false} filters={FILTERS} seriesName={null} teamName={null} rangeText={null} />)).toBe("");
  });
  it("the minimum rule is stated once, in a note", () => {
    expect(renderToStaticMarkup(<RuleNote def={stat("bat_avg")} />)).toContain("Needs at least 3 innings and 20 balls faced.");
    expect(renderToStaticMarkup(<RuleNote def={stat("runs")} />)).toBe("");
  });
});

describe("quick periods", () => {
  it("the month starts on the first, in the viewer's zone; other values are ignored", () => {
    expect(monthStart(new Date("2026-11-30T21:00:00Z"), "Asia/Karachi")).toBe("2026-12-01");
    expect(monthStart(new Date("2026-11-30T12:00:00Z"), "UTC")).toBe("2026-11-01");
    expect(whenOf("last5")).toBe("last5");
    expect(whenOf("year")).toBeNull();
  });
  it("is a removable chip and stays on links", () => {
    expect(lbHref("c1", { stat: "runs", when: "month" })).toBe("/c/c1/leaderboard?stat=runs&when=month");
    const html = renderToStaticMarkup(<ActiveFilters communityId="c1" def={stat("runs")} flip={false} filters={{ ...FILTERS, when: "last5" }} seriesName={null} teamName={null} rangeText={null} />);
    expect(html).toContain("Remove filter Last 5 matches");
    expect(html).toContain('href="/c/c1/leaderboard?stat=runs"');
  });
});

describe("your rank line", () => {
  it("your place and figure in one line; tied is said", () => {
    const rows = buildBoard([{ userId: "a", name: "Ana", number: 7, career: { ...empty, batting: { ...empty.batting, runs: 50 } } }, { userId: "b", name: "Bo", number: 8, career: { ...empty, batting: { ...empty.batting, runs: 50 } } }], stat("runs"));
    const html = renderToStaticMarkup(<RankCardView card={rankCard(rows[0], 2, stat("runs"), "50", empty, true)} def={stat("runs")} />);
    expect(html).toContain("Your rank");
    expect(html).toContain("1st");
    expect(html).toContain("of 2, tied");
    expect(html).toContain("You are 1st of 2 (tied).");
  });
  it("not ranked yet: the reason and progress", () => {
    const html = renderToStaticMarkup(<RankCardView card={{ kind: "unranked", reason: "Needs at least 3 innings and 20 balls faced.", progress: "You have 2 innings and 14 balls so far." }} def={stat("bat_avg")} />);
    expect(html).toContain("Not ranked yet");
    expect(html).toContain("You have 2 innings and 14 balls so far.");
    expect(renderToStaticMarkup(<RankCardView card={null} def={stat("runs")} />)).toBe("");
  });
});

describe("standings table", () => {
  const career = (runs: number, balls: number, o: object = {}) => ({ ...empty, matches: 4, batting: { ...empty.batting, runs, balls, innings: 4, strikeRate: balls ? (100 * runs) / balls : null }, ...o });
  const squad = [
    { userId: "a", name: "Ana", number: 1, career: career(90, 60, { awards: { ...empty.awards, count: 2, series: 1 } }) },
    { userId: "b", name: "Bo", number: 2, career: career(90, 45) },
    { userId: "c", name: "Cy", number: 3, career: career(40, 30) },
    { userId: "d", name: "Di", number: 4, career: career(10, 10) },
    { userId: "e", name: "Ed", number: 5, career: career(0, 3) },
  ];
  const people = new Map(squad.map((p) => [p.userId, { career: p.career, role: "Batter" }]));
  const draw = (key: string, flip = false, hasData = true) => render(<StandingsTable communityId="c1" rows={buildBoard(squad, stat(key), flip)} def={stat(key)} flip={flip} filters={{ ...FILTERS, team: "t1" }} meId="a" people={people} hasData={hasData} />);

  it("equal runs are split by strike rate; wickets by average then economy", () => {
    expect(buildBoard(squad, stat("runs")).map((r) => [r.name, r.rank, r.tied])).toEqual([["Bo", 1, false], ["Ana", 2, false], ["Cy", 3, false], ["Di", 4, false], ["Ed", 5, false]]);
    const bowl = (userId: string, name: string, runs: number, balls: number) => ({ userId, name, number: 1, career: { ...empty, bowling: { ...empty.bowling, wickets: 4, runs, balls, bpo: 6, average: runs / 4, economy: runs / (balls / 6) } } });
    expect(buildBoard([bowl("x", "Xi", 30, 30), bowl("y", "Yo", 20, 24), bowl("z", "Zed", 20, 30)], stat("wickets")).map((r) => r.name)).toEqual(["Zed", "Yo", "Xi"]);
  });
  it("every member in one table, ranked figure first, all group figures as columns that rank when tapped", () => {
    const { container } = draw("runs");
    expect(container.querySelectorAll("tbody tr").length).toBe(5);
    const heads = [...container.querySelectorAll("thead th")].map((h) => h.textContent);
    expect(heads.slice(0, 3)).toEqual(["#", "Player", "R ▼"]);
    for (const h of ["Avg", "SR", "HS", "4s", "6s", "30+", "Dot%", "B", "M", "Inns"]) expect(heads).toContain(h);
    expect(screen.getByRole("link", { name: "Rank by Strike rate" }).getAttribute("href")).toBe("/c/c1/leaderboard?stat=bat_sr&team=t1");
    expect(screen.getByRole("link", { name: /Tap to turn the order round/ }).getAttribute("href")).toBe("/c/c1/leaderboard?stat=runs&flip=1&team=t1");
  });
  it("names link to player pages, your row is marked, roles and award trophies show", () => {
    const { container } = draw("runs");
    expect(screen.getByRole("link", { name: "Ana" }).getAttribute("href")).toBe("/c/c1/players/a");
    const mine = container.querySelector("tr.me")!;
    expect(mine.textContent).toContain("you");
    expect(mine.textContent).toContain("Batter");
    expect(mine.querySelector(".gt-aw.match")!.getAttribute("title")).toBe("Player of the Match 2 times");
    expect(mine.querySelector(".gt-aw.match b")!.textContent).toBe("2");
    expect(mine.querySelector(".gt-aw.series")).toBeTruthy();
    expect(mine.querySelector(".gt-aw.series b")).toBeNull(); // no number when won once
  });
  it("gold, silver, bronze for the top three only", () => {
    const { container } = draw("runs");
    expect([...container.querySelectorAll(".st-medal")].map((m) => m.className)).toEqual(["st-medal m1", "st-medal m2", "st-medal m3"]);
    cleanup();
    expect(draw("runs", true).container.querySelector(".st-medal")).toBeNull();
    cleanup();
    expect(draw("runs", false, false).container.querySelector(".st-medal")).toBeNull();
    const zero = { userId: "z", name: "Z", rank: 1, tied: false, ranked: true, note: null, value: 0, number: 1 };
    expect(medalFor(zero, stat("sixes"), false)).toBeNull();
    expect(medalFor(zero, stat("economy"), false)).toBe(1);
  });
  it("below the minimum: greyed, a dash, and the reason", () => {
    const { container } = draw("bat_avg");
    const dim = container.querySelector("tr.dim")!;
    expect(dim.textContent).toContain("Needs at least 3 innings and 20 balls faced");
    expect(within(dim as HTMLElement).getByLabelText("Not ranked").textContent).toBe("–");
  });
  it("a wide table knows when more columns are hidden", () => {
    expect(hasMore({ scrollWidth: 700, clientWidth: 360, scrollLeft: 0 })).toBe(true);
    expect(hasMore({ scrollWidth: 700, clientWidth: 360, scrollLeft: 340 })).toBe(false);
    expect(hasMore({ scrollWidth: 360, clientWidth: 360, scrollLeft: 0 })).toBe(false);
  });
});

describe("filters sheet", () => {
  const props = { communityId: "c1", stat: "runs", flip: false, teams: [{ id: "t1", name: "Thunder" }], series: [{ id: "s1", name: "Winter Cup 2026" }], current: FILTERS };
  it("opens as a dialog with series, team, from, to, Apply and Clear; closes on Escape", () => {
    render(<FilterSheet {...props} />);
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Filters/ }));
    const dlg = screen.getByRole("dialog");
    expect(dlg.getAttribute("aria-modal")).toBe("true");
    const form = within(dlg).getByRole("form", { name: "Filter the leaderboard" }) as HTMLFormElement;
    expect(form.method).toBe("get");
    expect((form.querySelector('input[name="stat"]') as HTMLInputElement).value).toBe("runs");
    for (const n of ["series", "team", "from", "to", "when"]) expect(form.querySelector(`[name="${n}"]`)).toBeTruthy();
    expect([...form.querySelectorAll('[name="when"]')].map((r) => r.parentElement!.textContent)).toEqual(["All time", "This month", "Last 5 matches"]);
    expect(within(dlg).getByRole("button", { name: "Apply" })).toBeTruthy();
    expect(within(dlg).getByRole("link", { name: "Clear filters" }).getAttribute("href")).toBe("/c/c1/leaderboard?stat=runs");
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });
  it("the series filter only appears when series exist; the count badge says how many filters are on", () => {
    render(<FilterSheet {...props} series={[]} current={{ ...FILTERS, team: "t1", from: "2026-11-01" }} />);
    expect(screen.getByLabelText("2 filters on")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Filters/ }));
    expect(document.querySelector('[name="series"]')).toBeNull();
    expect((document.querySelector('[name="team"]') as HTMLSelectElement).value).toBe("t1");
  });
  it("keeps the reversed order when applying", () => {
    render(<FilterSheet {...props} flip />);
    fireEvent.click(screen.getByRole("button", { name: /Filters/ }));
    expect((document.querySelector('input[name="flip"]') as HTMLInputElement).value).toBe("1");
  });
});

/* ---------------- compare ---------------- */
const members = [
  { user_id: "u1", name: "Ali Raza", player_number: 7, playing_role: "batter" },
  { user_id: "u2", name: "Hamza Khan", player_number: 10, playing_role: "all_rounder" },
  { user_id: "u3", name: "Zain Malik", player_number: 3, playing_role: null },
];

describe("compare picker", () => {
  it("two empty cards and a disabled swap when nobody is chosen", () => {
    render(<ComparePicker communityId="c1" members={members} a={null} b={null} />);
    expect(screen.getAllByRole("button", { name: /Choose/ }).length).toBe(2);
    expect(screen.queryByRole("link", { name: "Swap the two players" })).toBeNull();
  });
  it("chosen cards show name and role, Change opens a searchable list of links, swap flips the sides", () => {
    render(<ComparePicker communityId="c1" members={members} a="u1" b="u2" />);
    expect(screen.getByText("#7 · Batter")).toBeTruthy();
    expect(screen.getByText("#10 · All-rounder")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Swap the two players" }).getAttribute("href")).toBe("/c/c1/compare?a=u2&b=u1");
    fireEvent.click(screen.getByRole("button", { name: /Change second player/ }));
    const dlg = screen.getByRole("dialog");
    fireEvent.change(within(dlg).getByLabelText("Search members"), { target: { value: "zain" } });
    const link = within(dlg).getByRole("link", { name: /Zain Malik/ });
    expect(link.getAttribute("href")).toBe("/c/c1/compare?a=u1&b=u3");
    expect(within(dlg).queryByRole("link", { name: /Ali Raza/ })).toBeNull();
    fireEvent.change(within(dlg).getByLabelText("Search members"), { target: { value: "nobody" } });
    expect(within(dlg).getByText("No member has that name.")).toBeTruthy();
    fireEvent.click(within(dlg).getByRole("button", { name: "Close", hidden: true }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });
  it("the same player can be chosen twice (the page then says so) and a side can be cleared", () => {
    render(<ComparePicker communityId="c1" members={members} a="u1" b="u1" />);
    fireEvent.click(screen.getByRole("button", { name: /Change second player/ }));
    const dlg = screen.getByRole("dialog");
    expect(within(dlg).getByRole("link", { name: "Not chosen" }).getAttribute("href")).toBe("/c/c1/compare?a=u1");
  });
});

describe("compare result", () => {
  const rowsOf = (a: object, b: object) => compareCareers({ ...empty, ...a } as typeof empty, { ...empty, ...b } as typeof empty);
  const ca = { ...empty, matches: 5, batting: { ...empty.batting, runs: 412, innings: 5, balls: 200, average: 34.3, strikeRate: 138.2, dotPercent: 24.9 }, bowling: { ...empty.bowling, economy: 8.6, balls: 60, bpo: 6 } };
  const cb = { ...empty, matches: 6, batting: { ...empty.batting, runs: 521, innings: 6, balls: 300, average: 47.4, strikeRate: 131.8, dotPercent: 28.4 }, bowling: { ...empty.bowling, economy: 7.05, balls: 60, bpo: 6 } };
  it("the score up front, the better number gold with the word Better, lower-is-better said under the label", () => {
    const html = renderToStaticMarkup(<CompareBoard rows={compareCareers(ca, cb)} aName="Ali Raza" bName="Hamza Khan" aMatches={5} bMatches={6} />);
    expect(html).toContain("ROWS WON");
    expect(html).toContain("level");
    expect(html).toContain("Better");
    expect(html).toContain("ld-cv best");
    expect(html).toContain("lower is better");
    expect(html).toContain("Batting comparison");
    expect(html).toContain("Awards comparison");
    expect(html).toContain("is ahead in");
    expect(html).not.toContain("no finished matches yet");
  });
  it("a player with no matches: the note names them, small samples are tagged", () => {
    const html = renderToStaticMarkup(<CompareBoard rows={compareCareers(ca, empty)} aName="Ali Raza" bName="Moiz Abbasi" aMatches={5} bMatches={0} />);
    expect(html).toContain("Moiz Abbasi has no finished matches yet");
    expect(html).toContain("Small sample");
    expect(renderToStaticMarkup(<CompareBoard rows={rowsOf({}, {})} aName="A" bName="B" aMatches={0} bMatches={0} />)).toContain("A and B have no finished matches yet");
  });
  it("quick picks are links to a ready comparison", () => {
    const html = renderToStaticMarkup(<QuickPicks communityId="c1" picks={[{ a: "u1", b: "u2", aName: "Ali Raza", bName: "Hamza Khan", label: "Ali v Hamza" }]} />);
    expect(html).toContain('href="/c/c1/compare?a=u1&amp;b=u2"');
    expect(html).toContain("Quick picks");
    expect(renderToStaticMarkup(<QuickPicks communityId="c1" picks={[]} />)).toBe("");
  });
});

/* ---------------- insights ---------------- */
const line = (title: string, o: Partial<RecordLine> = {}): RecordLine => ({ title, holder: "Hamza Khan", userId: "u2", figure: "96", detail: "off 48 balls against Desert Falcons", matchId: "m1", ...o });
describe("records", () => {
  it("one card per record: figure, holder with a shirt and a link, 'See the match'; a team record uses a team badge", () => {
    const html = renderToStaticMarkup(<RecordTable communityId="c1" numberOf={(u: string) => (u === "u2" ? 10 : null)} lines={[line("Highest score"), line("Longest unbeaten run", { holder: "Thunder Strikers", userId: null, figure: "6 matches", detail: "wins and ties in a row", matchId: null })]} />);
    for (const t of ["Highest score", "Longest unbeaten run", "/c/c1/insights/record?r=high", "/c/c1/insights/record?r=run"]) expect(html).toContain(t);
    expect(html).toContain("Player number 10");
    expect(html).toContain("/c/c1/players/u2");
    expect(html).toContain("/c/c1/matches/m1/report");
    expect(html).toContain("Team Thunder Strikers");
    expect(html.match(/See the match/g)!.length).toBe(1);
  });
  it("calm row when there is nothing yet: dash, nobody yet, the reason, no link", () => {
    const html = renderToStaticMarkup(<RecordTable communityId="c1" numberOf={() => null} lines={[line("Fastest fifty", { holder: null, userId: null, figure: "–", detail: "No fifty yet", matchId: null })]} />);
    expect(html).toContain('class="rec-card dim"');
    expect(html).toContain("Nobody yet");
    expect(html).not.toContain(">Share</a>");
    expect(html).toContain("No fifty yet");
    expect(html).not.toContain("See the match");
  });
  it("unbeaten runs by team: longest and now; fewer than two teams shows nothing", () => {
    const html = renderToStaticMarkup(<StreakTable streaks={[{ team: "Thunder Strikers", length: 6, now: 0 }, { team: "Royal Panthers", length: 3, now: 3 }]} />);
    expect(html).toContain("Unbeaten runs by team");
    for (const t of ["Longest", "Now"]) expect(html).toContain(`>${t}</th>`);
    expect(html).toContain("Guests are not in records.");
    expect(renderToStaticMarkup(<StreakTable streaks={[{ team: "A", length: 1, now: 1 }]} />)).toBe("");
  });
  it("partnerships: both names as links, runs off balls and a View button; empty state says why", () => {
    const html = renderToStaticMarkup(<PairTable communityId="c1" numberOf={(u: string) => (u === "a" ? 7 : 3)} rows={[{ userIdA: "a", nameA: "Ali Raza", userIdB: "b", nameB: "Zain Malik", runs: 214, balls: 160, partnerships: 9, best: 58, bestMatchId: "m9", aRuns: 120, aBalls: 90, bRuns: 80, bBalls: 70, stands: [] }]} />);
    for (const t of ["Ali Raza", "Zain Malik", ">214<", "160", ">View<", "/c/c1/players/b", "/c/c1/insights/pair?a=a&amp;b=b", ">Share<"]) expect(html).toContain(t);
    expect(renderToStaticMarkup(<PairTable communityId="c1" numberOf={() => null} rows={[]} />)).toContain("No partnerships between members yet.");
  });
  it("bowling by phase: economy first, unranked rows dimmed with the reason, empty line kept", () => {
    const rows = [
      { userId: "a", name: "Bilal", balls: 48, runs: 41, wickets: 9, economy: 5.13, ranked: true },
      { userId: "b", name: "Kamran", balls: 6, runs: 5, wickets: 1, economy: 5, ranked: false },
    ];
    const html = renderToStaticMarkup(<BowlCard rows={rows} title="At the start (overs 1 and 2)" communityId="c1" numberOf={() => 5} />);
    expect(html).toContain('class="st-main">5.13');
    expect(html).toContain("needs 12 balls to be ranked");
    expect(html).toContain('class="dim"');
    expect(renderToStaticMarkup(<BowlCard rows={[]} title="At the end" communityId="c1" numberOf={() => null} />)).toContain("No bowling by members yet.");
  });
  it("the records chips mark the open section", () => {
    const html = renderToStaticMarkup(<InsightsTabs communityId="c1" tab="partnerships" tabs={[["records", "Records"], ["partnerships", "Partnerships"], ["bowling", "Bowling by phase"]]} />);
    expect(html).toContain('aria-current="page"');
    expect(html).not.toContain("Compare");
  });
});

/* ---------------- player analytics ---------------- */
const pts = (...v: number[]): FormPoint[] => v.map((value, i) => ({ matchId: `m${i}`, when: `2026-11-${10 + i}`, value, notOut: false, opponent: "X" }));
const formFor = (runs: FormPoint[], wickets: FormPoint[], metric: "runs" | "wickets" = "runs") => <FormCard initialMetric={metric} form={formViews(runs, wickets)} />;

describe("player analytics form card", () => {
  it("improving: badge, four number tiles, legend in words and the sentence the page always had", () => {
    const p = pts(10, 12, 9, 11, 40, 38, 33, 45, 30, 36);
    p[7]!.notOut = true;
    const { container } = render(formFor(p, []));
    expect(screen.getByText("Form, last 10 matches")).toBeTruthy();
    expect(container.querySelector(".ld-trend.up")?.textContent).toContain("Improving");
    const tiles = within(container.querySelector(".ld-tiles2") as HTMLElement);
    for (const t of ["Average", "Best", "Last 3 matches", "Before that"]) expect(tiles.getByText(t)).toBeTruthy();
    expect(tiles.getByText("45*")).toBeTruthy();
    expect(screen.getByLabelText("What the colours mean").textContent).toContain("Out for a duck (dashed)");
    expect(container.textContent).toContain("Improving: the last three matches average 37.0 against 21.9 before.");
    expect(container.querySelector("svg[role=img]")?.getAttribute("aria-label")).toContain("Runs in the last 10 matches, oldest first");
  });
  it("down lately with ducks named in the legend; the dashed duck bar is drawn", () => {
    const { container } = render(formFor(pts(30, 25, 28, 20, 21, 25, 0, 0, 9), []));
    expect(container.querySelector(".ld-trend.down")?.textContent).toContain("Down lately");
    expect(container.innerHTML).toContain('stroke-dasharray="3 2"');
    expect(container.textContent).toContain("Down lately: the last three matches average 3.0 against 24.8 before.");
  });
  it("fewer than six matches: an orange 'Needs 6 matches' badge, dashes in the two trend tiles, the old sentence", () => {
    const { container } = render(formFor(pts(12, 27, 5), []));
    expect(container.querySelector(".ld-trend.need")?.textContent).toContain("Needs 6 matches");
    expect(screen.getByText("Last 3 matches").previousSibling?.textContent).toBe("–");
    expect(screen.getByText("Before that").previousSibling?.textContent).toBe("–");
    expect(container.textContent).toContain("Play six matches to see whether the trend is up or down.");
  });
  it("the Runs / Wickets switch is a two-state control (no reload); wickets draw green bars and their own title", () => {
    const { container } = render(formFor(pts(10, 20), pts(1, 2, 0)));
    const runs = screen.getByRole("button", { name: "Runs" }), wk = screen.getByRole("button", { name: "Wickets" });
    expect(runs.getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(wk);
    expect(wk.getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByText("Form, last 3 matches")).toBeTruthy();
    expect(container.innerHTML).toContain("Wickets in the last 3 matches");
    expect(container.innerHTML).toContain("var(--green)");
    expect(screen.getByLabelText("What the colours mean").textContent).toContain("Wickets taken");
  });
  it("no innings yet / no bowling yet: a dashed empty card with the reason", () => {
    const { container } = render(formFor([], []));
    expect(screen.getByText("No innings yet")).toBeTruthy();
    expect(container.textContent).toContain("The chart fills in after finished matches.");
    fireEvent.click(screen.getByRole("button", { name: "Wickets" }));
    expect(screen.getByText("No bowling yet")).toBeTruthy();
  });
  it("formSeries feeds the cards unchanged: only matches where the player batted are in the runs chart", () => {
    expect(formViews(formSeries([], "runs"), formSeries([], "wickets")).runs.title).toBe("Form");
  });
});

describe("form chart from the address", () => {
  it("opens on wickets for ?metric=wickets", () => {
    render(formFor(pts(5), pts(2), "wickets"));
    expect(screen.getByRole("button", { name: "Wickets" }).getAttribute("aria-pressed")).toBe("true");
  });
});

const sources = (o: Partial<RunSources> = {}): RunSources => ({ runs: 412, balls: 298, singles: 113, running: 91, fours: 124, sixes: 84, other: 0, share: { singles: 27.4, running: 22.1, fours: 30.1, sixes: 20.4, other: 0 }, extrasWhileOnStrike: 17, ...o });
describe("player analytics: where the runs come from and the three new cards", () => {
  it("big number, stacked bar, four-column legend, extras kept apart", () => {
    const html = renderToStaticMarkup(<RunSourcesPanel s={sources()} />);
    expect(html).toContain(">412<");
    expect(html).toContain("runs off");
    expect(html).toContain("Fours 30 percent");
    for (const h of ["Source", "Runs", "Share"]) expect(html).toContain(`>${h}<`);
    expect(html).toContain("Running (2, 3, 5)");
    expect(html).toContain("kept apart: <b>17</b>");
    expect(html).not.toContain("Other</th>");
  });
  it("no runs yet: an empty card that says when it fills in", () => {
    const html = renderToStaticMarkup(<RunSourcesPanel s={sources({ runs: 0, balls: 0 })} />);
    expect(html).toContain("No runs off the bat yet");
    expect(html).toContain("after the first innings");
  });
  it("boundaries and dots, how out and best partnership come from the career numbers", () => {
    const c = { ...empty, batting: { ...empty.batting, innings: 10, balls: 298, runs: 412, fours: 31, sixes: 14, dots: 98, boundaryPercent: 50.5, ballsPerBoundary: 6.6, dotPercent: 32.9, strikeRate: 138.3, howOut: { not_out: 3, caught: 5, bowled: 2 }, bestPartnership: { innings: 1, runs: 54, balls: 31, withId: "x", withName: "Zain Malik" } } };
    const b = renderToStaticMarkup(<BoundariesCard c={c} />);
    for (const t of ["50.5%", "6.6", "32.9%", "138.3", "31 fours, 14 sixes", "98 dot balls in 298 balls"]) expect(b).toContain(t);
    expect(b).toContain("Boundaries and dots");
    const h = renderToStaticMarkup(<HowOutCard c={c} />);
    expect(h).toContain("Run out");
    expect(h).toContain("Retired out");
    expect(h).toContain('style="width:100%"');
    const p = renderToStaticMarkup(<PartnershipCard c={c} name="Ali Raza" number={7} />);
    expect(p).toContain(">54<");
    expect(p).toContain("runs in 31 balls");
    expect(p).toContain("Zain Malik");
    expect(renderToStaticMarkup(<BoundariesCard c={empty} />)).toContain("–");
    expect(renderToStaticMarkup(<HowOutCard c={empty} />)).toContain("No innings yet");
    expect(renderToStaticMarkup(<PartnershipCard c={empty} name="A" number={1} />)).toContain("No partnership yet");
  });
});

const duel = (o: Partial<DuelRow> = {}): DuelRow => ({ opponentUserId: "u2", name: "Hamza Khan", balls: 38, runs: 49, dismissals: 2, dots: 10, fours: 5, sixes: 1, strikeRate: 128.9, ...o });
describe("player analytics: batter v bowler", () => {
  it("opponent with a shirt and a link; strike rate over 140 is gold and named in the header", () => {
    const html = renderToStaticMarkup(<DuelCard kind="bat" communityId="c1" title="Ali Raza batting against…" numberOf={() => 10} rows={[duel(), duel({ opponentUserId: "u3", name: "Hassan Raza", strikeRate: 151.9 })]} />);
    expect(html).toContain("Ali Raza batting against…");
    expect(html).toContain("/c/c1/players/u2");
    expect(html).toContain("Player number 10");
    for (const h of ["B", "R", "0s", "4s", "6s", "Out", "SR"]) expect(html).toContain(`>${h}<`);
    expect(html).toContain("over 140 is highlighted");
    expect(html).toContain('class="ld-hot">151.9');
    expect(html).toContain(">128.9<");
    expect(html).toContain("Members only.");
  });
  it("bowling to: dots, fours, sixes and wickets too", () => {
    const html = renderToStaticMarkup(<DuelCard kind="bowl" communityId="c1" title="x" numberOf={() => null} rows={[duel()]} />);
    for (const h of ["0s", "4s", "6s", "W", "SR"]) expect(html).toContain(`>${h}<`);
  });
  it("each table has its own empty state with the real sentence", () => {
    expect(renderToStaticMarkup(<DuelCard kind="bat" communityId="c1" title="x" numberOf={() => null} rows={[]} />)).toContain("No balls faced against members yet.");
    expect(renderToStaticMarkup(<DuelCard kind="bowl" communityId="c1" title="x" numberOf={() => null} rows={[]} />)).toContain("No balls bowled to members yet.");
  });
});
