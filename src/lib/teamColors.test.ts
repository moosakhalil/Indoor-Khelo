import { describe, expect, it } from "vitest";
import { TEAM_COLORS, savedTeamColor, teamColorCss, teamKey } from "@/lib/teamColors";

describe("team colours", () => {
  it("the first twelve saved teams all differ", () => {
    expect(new Set(Array.from({ length: 12 }, (_, i) => savedTeamColor(i).bg)).size).toBe(TEAM_COLORS.length);
  });
  it("each saved team gets its own colour, whatever the names are", () => {
    const css = teamColorCss(["Team Kamran", "Team Ali"]);
    expect(css).toContain(`--tc-${teamKey("Team Kamran")}:${savedTeamColor(0).bg};`);
    expect(css).toContain(`--tc-${teamKey("Team Ali")}:${savedTeamColor(1).bg};`);
    expect(savedTeamColor(0).bg).not.toBe(savedTeamColor(1).bg);
  });
  it("a team name never reaches the style text", () => {
    expect(teamColorCss(["</style><b>x"])).toMatch(/^:root\{--tc-[a-z0-9]+:#[0-9A-F]{6};--tf-[a-z0-9]+:#[0-9A-F]{6};\}$/);
  });
});
