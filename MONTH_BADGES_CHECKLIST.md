# Player of the Month and badges (built 2026-12-29)

Plan and drawings: ../Indoor_Khelo_Awards_Plan.html. No database change.

| Item | Where |
|---|---|
| Most Player of the Match points per calendar month, ties shared, guests out | src/lib/monthAward.ts |
| Home card with last month's winner (hidden when there is none) | MonthParts, HomeView |
| Stats card "so far", your place, empty text, All months | MonthParts, leaderboard/page |
| Month page: chips, winner, top five, earlier winners | leaderboard/month |
| Month tag on player page, My profile, Account | Awards, PfParts |
| 14 badges, old matches count | src/lib/badges.ts |
| Badges on player page and My stats (Overview tab), also for a new player | PlayerSection |
| All badges page | players/[userId]/badges |
| New badges on the match report (Summary tab) | report/page |

Tests: src/lib/monthBadges.test.ts, src/components/MonthBadges.test.tsx.
Not done: a look in the running app with real data, a real phone, a full test run.
