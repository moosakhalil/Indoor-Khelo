// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import PanelTabs, { showTab } from "@/components/PanelTabs";
import { soonDates } from "@/lib/c2";

afterEach(() => { cleanup(); window.location.hash = ""; });
const tabs = [{ key: "reply", label: "Reply", content: <p>R</p> }, { key: "toss", label: "Toss", content: <input aria-label="t" /> }, { key: "details", label: "Details", content: <p>D</p> }];
const open = () => screen.getAllByRole("tab").filter((t) => t.getAttribute("aria-selected") === "true").map((t) => t.textContent);

describe("match page tabs", () => {
  it("the first tab is open; tapping and arrow keys change it; what was typed stays", () => {
    render(<PanelTabs tabs={tabs} label="x" />);
    expect(open()).toEqual(["Reply"]);
    fireEvent.click(screen.getByRole("tab", { name: "Toss" }));
    fireEvent.change(screen.getByLabelText("t"), { target: { value: "abc" } });
    fireEvent.keyDown(screen.getByRole("tab", { name: "Toss" }), { key: "ArrowRight" });
    expect(open()).toEqual(["Details"]);
    fireEvent.click(screen.getByRole("tab", { name: "Toss" }));
    expect((screen.getByLabelText("t") as HTMLInputElement).value).toBe("abc");
  });
  it("the address (#toss) and another button can bring a tab forward; unknown names are ignored", () => {
    window.location.hash = "#toss";
    render(<PanelTabs tabs={tabs} label="x" />);
    expect(open()).toEqual(["Toss"]);
    act(() => showTab("details"));
    expect(open()).toEqual(["Details"]);
    act(() => showTab("nothing"));
    expect(open()).toEqual(["Details"]);
  });
});

describe("rematch quick times", () => {
  it("Now always; Tonight only before 8 pm", () => {
    expect(soonDates(new Date(2026, 10, 30, 15, 5)).map((x) => x.label)).toEqual(["Now", "Tonight, 8:00 pm"]);
    expect(soonDates(new Date(2026, 10, 30, 21, 0)).map((x) => x.label)).toEqual(["Now"]);
    expect(soonDates(new Date(2026, 10, 30, 15, 5))[0]!.value).toBe("2026-11-30T15:05");
  });
});
