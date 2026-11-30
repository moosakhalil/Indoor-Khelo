// @vitest-environment jsdom
// Redesign stage 1: themes, the tab rows, the scroll arrow and the standings used on Home.
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({ default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a> }));
let PATH = "/c/c1";
vi.mock("next/navigation", () => ({ usePathname: () => PATH }));

import ScrollArrow, { arrowState, liftFor, LONG_BY } from "@/components/ScrollArrow";
import SectionTabs from "@/components/SectionTabs";
import ThemeChoice from "@/components/ThemeChoice";
import ThemeToggle from "@/components/ThemeToggle";
import { careerOf, type Career } from "@/lib/career";
import { battingOrder, bowlingOrder, myNumbers, topScorers } from "@/lib/standings";
import { applyTheme, storedChoice, THEME_KEY, THEME_SCRIPT } from "@/lib/theme";

const root = document.documentElement;
const phone = (light: boolean) => Object.defineProperty(window, "matchMedia", { value: (q: string) => ({ matches: light && q.includes("light") }), configurable: true });
afterEach(() => { cleanup(); window.localStorage.clear(); root.removeAttribute("data-theme"); document.head.innerHTML = ""; document.body.removeAttribute("data-arrow"); PATH = "/c/c1"; });

describe("theme", () => {
  it("follows the phone by default: nothing is stored and nothing is forced", () => {
    expect(storedChoice()).toBe("system");
    new Function(THEME_SCRIPT)();
    expect(root.getAttribute("data-theme")).toBeNull();
  });
  it("a stored choice is applied before painting, with the matching status bar colour", () => {
    document.head.innerHTML = '<meta name="theme-color" content="#000000">';
    window.localStorage.setItem(THEME_KEY, "light");
    new Function(THEME_SCRIPT)();
    expect(root.getAttribute("data-theme")).toBe("light");
    expect(document.querySelector("meta")!.getAttribute("content")).toBe("#ffffff");
  });
  it("the header button switches from what is on screen and remembers it", () => {
    phone(false);
    render(<ThemeToggle />);
    const b = screen.getByRole("button", { name: "Switch light or dark theme" });
    fireEvent.click(b);
    expect(root.getAttribute("data-theme")).toBe("light");
    expect(storedChoice()).toBe("light");
    fireEvent.click(b);
    expect(storedChoice()).toBe("dark");
  });
  it("on a light phone the first press goes dark", () => {
    phone(true);
    render(<ThemeToggle />);
    fireEvent.click(screen.getByRole("button", { name: "Switch light or dark theme" }));
    expect(storedChoice()).toBe("dark");
  });
  it("Account offers Follow phone, Light and Dark; Follow phone forgets the choice; the header button keeps it in step", () => {
    phone(false);
    render(<><ThemeToggle /><ThemeChoice /></>);
    expect(screen.getByRole("radio", { name: "Follow phone" }).getAttribute("aria-checked")).toBe("true");
    fireEvent.click(screen.getByRole("radio", { name: "Light" }));
    expect(root.getAttribute("data-theme")).toBe("light");
    act(() => applyTheme("dark"));
    expect(screen.getByRole("radio", { name: "Dark" }).getAttribute("aria-checked")).toBe("true");
    fireEvent.click(screen.getByRole("radio", { name: "Follow phone" }));
    expect(root.getAttribute("data-theme")).toBeNull();
    expect(window.localStorage.getItem(THEME_KEY)).toBeNull();
  });
});

describe("tab rows", () => {
  it.each([
    ["matches", "series", ["/matches", "/series"]],
    ["stats", "records", ["/leaderboard", "/duels", "/insights", "/compare"]],
    ["community", "teams", ["/members", "/teams", "/payments", "/community"]],
  ] as const)("%s tabs link to every page and mark the current one", (section, current, paths) => {
    render(<SectionTabs communityId="c1" section={section} current={current as never} />);
    const links = screen.getAllByRole("link");
    expect(links.map((a) => a.getAttribute("href"))).toEqual(paths.map((p) => `/c/c1${p}`));
    expect(links.filter((a) => a.getAttribute("aria-current") === "page")).toHaveLength(1);
  });
});

describe("scroll arrow", () => {
  it("shows only on long pages, down until the end, then up", () => {
    expect(arrowState(800, 800, 0)).toBe("none");
    expect(arrowState(800 + LONG_BY, 800, 0)).toBe("none");
    expect(arrowState(2000, 800, 0)).toBe("down");
    expect(arrowState(2000, 800, 1200)).toBe("up");
  });
  it("moves above a bar or floating button at the bottom, and ignores ones higher up or hidden", () => {
    expect(liftFor([], 800)).toBe(0);
    expect(liftFor([{ top: 600, bottom: 800, height: 200 }], 800)).toBe(210);
    expect(liftFor([{ top: 100, bottom: 160, height: 60 }, { top: 700, bottom: 700, height: 0 }], 800)).toBe(0);
    expect(liftFor([{ top: 656, bottom: 704, height: 48 }, { top: 720, bottom: 800, height: 80 }], 800)).toBe(154);
  });
  const size = (page: number) => { Object.defineProperty(root, "scrollHeight", { value: page, configurable: true }); Object.defineProperty(window, "innerHeight", { value: 800, configurable: true }); };
  it("scrolls most of a screen down", () => {
    size(3000);
    const by = vi.fn(); window.scrollBy = by as never;
    render(<ScrollArrow />);
    fireEvent.click(screen.getByRole("button", { name: "Scroll down" }));
    expect(by).toHaveBeenCalledWith({ top: 600, behavior: "smooth" });
    expect(document.body.hasAttribute("data-arrow")).toBe(true);
  });
  it("stays off the scoring pad and away while a pop-up is open", () => {
    size(3000);
    PATH = "/c/c1/matches/m1/score";
    render(<ScrollArrow />);
    expect(screen.queryByRole("button")).toBeNull();
    cleanup();
    PATH = "/c/c1";
    const dialog = document.createElement("div"); dialog.setAttribute("aria-modal", "true"); document.body.appendChild(dialog);
    render(<ScrollArrow />);
    expect(screen.queryByRole("button", { name: "Scroll down" })).toBeNull();
    dialog.remove();
  });
});

describe("standings used on Home", () => {
  const career = (bat: Partial<Career["batting"]>, bowl: Partial<Career["bowling"]> = {}, matches = 1): Career => { const c = careerOf([]); return { ...c, matches, batting: { ...c.batting, ...bat }, bowling: { ...c.bowling, ...bowl } }; };
  const p = (userId: string, c: Career) => ({ userId, name: userId, number: 1, career: c });
  const rows = [
    p("a", career({ runs: 50, strikeRate: 100 }, { wickets: 1, average: 20, economy: 9 })),
    p("b", career({ runs: 50, strikeRate: 150 }, { wickets: 1, average: 10, economy: 12 })),
    p("c", career({ runs: 80, strikeRate: 90 }, { wickets: 1, average: 10, economy: 8 })),
    p("d", career({}, {}, 0)),
  ];
  it("equal runs are split by strike rate", () => expect(battingOrder(rows).map((r) => r.userId)).toEqual(["c", "b", "a", "d"]));
  it("equal wickets are split by bowling average, then economy", () => expect(bowlingOrder(rows).map((r) => r.userId)).toEqual(["c", "b", "a", "d"]));
  it("gives your ranks, no rank before your first match, and lists only players who played", () => {
    expect(myNumbers(rows, "a")).toEqual({ runs: 50, battingRank: 3, wickets: 1, bowlingRank: 3 });
    expect(myNumbers(rows, "d")).toEqual({ runs: 0, battingRank: null, wickets: 0, bowlingRank: null });
    expect(topScorers(rows, 2).map((r) => r.userId)).toEqual(["c", "b"]);
    expect(topScorers(rows).map((r) => r.userId)).not.toContain("d");
  });
});
