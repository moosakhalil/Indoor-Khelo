// The invite picture of a planned series: what it says, and that the new time and ground are checked. No database.
import { describe, expect, it } from "vitest";
import { drawInvite, inviteLabel, teamSpots } from "./invitePicture";
import { validateSeries } from "./series";
import { seriesInviteOf, timeText, whenLine, type InviteInput } from "./seriesInvite";

const colorOf = () => ({ bg: "#33D6C5", fg: "#07160E" });
const base: InviteInput["series"] = {
  name: "Friday Showdown", format: "open", best_of: null, starts_on: "2027-01-01", ends_on: null, start_time: "21:00", ground: "City Arena",
  sides: [{ name: "Falcons" }, { name: "Strikers" }], matches: [],
};
const invite = (s: Partial<InviteInput["series"]> = {}) => seriesInviteOf({ community: "Club", series: { ...base, ...s }, colorOf, zone: "Asia/Karachi" });

describe("series invite", () => {
  it("says the teams, date, time, ground and that there is no match limit", () => {
    const d = invite();
    expect(d.details).toEqual([{ label: "Date", value: "Fri 1 Jan" }, { label: "Time", value: "9:00 PM" }, { label: "Ground", value: "City Arena" }]);
    expect([d.kind, d.footer]).toEqual(["Open series", "No match limit"]);
    expect(d.message).toBe("New series: Friday Showdown\nFalcons v Strikers\nStarts Fri 1 Jan, 9:00 PM, City Arena");
    expect(inviteLabel(d)).toContain("Falcons v Strikers");
  });
  it("leaves out what was not filled in", () => {
    const d = invite({ starts_on: null, start_time: null, ground: "" });
    expect(d.details).toEqual([]);
    expect(d.message).toBe("New series: Friday Showdown\nFalcons v Strikers");
  });
  it("takes the first planned match when the series has no date of its own", () => {
    const d = invite({ starts_on: null, start_time: null, ground: "", matches: [{ status: "scheduled", scheduled_at: new Date("2027-01-08T15:30:00Z"), venue: "North Hall" }] });
    expect(d.details.map((x) => x.value)).toEqual(["Fri 8 Jan", "8:30 PM", "North Hall"]);
  });
  it("best of says how many wins take it", () => {
    expect([invite({ format: "best_of", best_of: 3 }).kind, invite({ format: "best_of", best_of: 3 }).footer]).toEqual(["Best of 3", "First to 2 wins"]);
  });
  it("times and the series page line", () => {
    expect([timeText("00:05"), timeText("12:00")]).toEqual(["12:05 AM", "12:00 PM"]);
    expect(whenLine(base)).toBe("Starts Fri 1 Jan · 9:00 PM · City Arena");
    expect(whenLine({ starts_on: null, ends_on: null, start_time: null, ground: "" })).toBeNull();
  });
  it("time and ground are optional, and checked", () => {
    const v = (raw: Record<string, unknown>) => validateSeries({ name: "Weekend", format: "open", ...raw }, [{ name: "Alpha" }, { name: "Bravo" }], new Map());
    expect(v({})).toMatchObject({ ok: true, value: { startTime: null, ground: "" } });
    expect(v({ startsOn: "2027-01-01", startTime: "21:00", ground: " City Arena " })).toMatchObject({ ok: true, value: { startTime: "21:00", ground: "City Arena" } });
    expect(v({ startTime: "21:00" })).toMatchObject({ ok: false, errors: { startTime: expect.any(String) } });
    expect(v({ startsOn: "2027-01-01", startTime: "25:00" })).toMatchObject({ ok: false, errors: { startTime: expect.any(String) } });
    expect(v({ ground: "x".repeat(81) })).toMatchObject({ ok: false, errors: { ground: expect.any(String) } });
  });
  it("every number of teams from 2 to 8 fits beside the cup", () => {
    for (let n = 2; n <= 8; n++) {
      const spots = teamSpots(n);
      expect(spots).toHaveLength(n);
      for (const s of spots) { expect(s.y - s.r).toBeGreaterThanOrEqual(66); expect(s.y + s.r).toBeLessThanOrEqual(214); }
    }
  });
  it("draws the teams and details, with and without the icon", () => {
    const words: string[] = [];
    let images = 0;
    const ctx = new Proxy({} as Record<string, unknown>, {
      get: (t, k: string) => t[k] ?? (k === "fillText" ? (s: string) => words.push(s) : k === "measureText" ? (s: string) => ({ width: s.length * 5 }) : k === "drawImage" ? () => images++ : () => {}),
      set: (t, k: string, v) => { t[k] = v; return true; },
    }) as unknown as CanvasRenderingContext2D;
    const fonts = { body: "sans-serif", score: "sans-serif" };
    drawInvite(ctx, invite(), fonts, null);
    expect(images).toBe(0);
    drawInvite(ctx, invite(), fonts, {} as CanvasImageSource);
    expect(images).toBe(1);
    for (const w of ["FALCONS", "STRIKERS", "FRIDAY SHOWDOWN", "9:00 PM", "City Arena", "Fri 1 Jan"]) expect(words.join("|").replace(/\|(?=.\||.$)/g, "")).toContain(w);
  });
});
