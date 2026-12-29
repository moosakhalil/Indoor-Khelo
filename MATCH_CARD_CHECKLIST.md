# Match result card (built 2026-12-29)

No database change.

| Item | Where |
|---|---|
| "Share match card" on a finished match and on its report (Summary) | matches/[matchId]/page, report/page |
| Date, venue, both teams, scores, overs each side used, result sentence | matchCard.ts, matchPicture.ts |
| Player of the Match with shirt (shared awards name both), top batter, top bowler | matchCard.ts |
| Tie or no result: says so, no winner, no gold edge | matchCard.ts |
| Abandoned match: no button, the card page goes back to the match | match page, card page |
| Share picture; saved to the phone when the browser cannot share files | PictureShare |
| Any member can open and share it | card page |

Shared drawing parts are in src/lib/pictureKit.ts.

Tests: src/components/MatchCard.test.tsx.
Not done: a look in the running app with real data, sharing on a real phone, a full test run.
