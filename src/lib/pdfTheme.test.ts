import { describe, expect, it } from "vitest";
import { renderReportPdf, type Block } from "@/lib/reportPdf";
import { colourFinder, savedTeamColor, teamColor } from "@/lib/teamColors";
import { pdfTheme } from "@/lib/theme";

describe("the PDF follows the app's theme", () => {
  it("takes what the app is showing, an address can ask, and paper is the default", () => {
    expect(pdfTheme(null, "a=1; ik_theme=dark")).toBe("dark");
    expect(pdfTheme(null, "ik_theme=light; b=2")).toBe("light");
    expect(pdfTheme("light", "ik_theme=dark")).toBe("light");
    expect(pdfTheme(null, null)).toBe("light");
    expect(pdfTheme(null, "xik_theme=dark")).toBe("light");
  });
  it("draws in both themes, and they differ", async () => {
    const blocks: Block[] = [{ t: "title", text: "A v B", teams: [{ name: "A", score: "10/0", overs: "1.0", note: "", won: true }, { name: "B", score: "8/0", overs: "1.0", note: "", won: false }] }];
    const light = await renderReportPdf(blocks, { theme: "light" }), dark = await renderReportPdf(blocks, { theme: "dark" });
    expect(Buffer.from(light).subarray(0, 4).toString()).toBe("%PDF");
    expect(Buffer.from(dark).equals(Buffer.from(light))).toBe(false);
  });
  it("uses the community's team colours, and a colour by name for other teams", () => {
    const of = colourFinder(["Team Ali", "Team Kamran"]);
    expect(of("Team Ali")).toEqual(savedTeamColor(0));
    expect(of("team kamran")).toEqual(savedTeamColor(1));
    expect(of("Guests XI")).toEqual(teamColor("Guests XI"));
  });
});

