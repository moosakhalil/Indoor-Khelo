import { describe, expect, it } from "vitest";
import { nameNow, retitle, withSideNames } from "@/lib/teamNames";
import type { ScoreEvent } from "@/lib/engine/types";

describe("a renamed team shows on old matches", () => {
  it("looks the team up and falls back to the name saved with the match", () => {
    expect(nameNow("s1")).toBe("coalesce((select tn.name from team tn where tn.id = s1.team_id), s1.name)");
  });
  it("rewrites the saved result sentence, also when one name contains the other or the two swap", () => {
    expect(retitle("Team Challengers won by 18 runs", [["Team Challengers", "Team Kamran"], ["Team Strikers", "Team Ali"]])).toBe("Team Kamran won by 18 runs");
    expect(retitle("A XI won, A lost", [["A", "Bee"], ["A XI", "Cee"]])).toBe("Cee won, Bee lost");
    expect(retitle("Red beat Blue", [["Red", "Blue"], ["Blue", "Red"]])).toBe("Blue beat Red");
    expect(retitle("Match tied", [["", "X"]])).toBe("Match tied");
  });
  it("changes only the start line of the ball-by-ball record, without touching the original", () => {
    const start = { id: "a", seq: 1, type: "match_start", payload: { sides: ["Old", "Other"], overs: 2 } } as unknown as ScoreEvent;
    const out = withSideNames([start], ["New", "Other"]);
    expect((out[0] as unknown as { payload: { sides: string[] } }).payload.sides).toEqual(["New", "Other"]);
    expect((start as unknown as { payload: { sides: string[] } }).payload.sides).toEqual(["Old", "Other"]);
    expect(withSideNames([start], [])).toEqual([start]);
  });
});
