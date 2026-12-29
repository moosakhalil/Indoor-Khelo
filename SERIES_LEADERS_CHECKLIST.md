# Series leaders, all players and their picture (built 2026-12-29)

Drawings: ../Indoor_Khelo_Series_Leaders.html. No database change.

| Item | Where |
|---|---|
| "Series leaders" card under the score: award, most runs, most wickets | SeriesView (replaces the award line) |
| "See all": every member who played, with matches, runs, wickets, catches, points | series/[seriesId]/players, SeriesPlayersTable |
| "Share this table" and "Full leaderboard" buttons | players page |
| Share screen: Result or All players | series/[seriesId]/card |
| Picture: runs, fours, sixes, wickets, dot balls, points; nine "most" boxes | seriesPlayers.ts, seriesPlayersPicture.ts |
| 4 wide by 5 tall or shorter for WhatsApp; top 9 players, "+N more" | seriesPlayersPicture.ts |
| Strike rate box needs 12 balls faced; dots are dot balls bowled | seriesPlayers.ts |
| Members only | communityLines |

Tests: src/components/SeriesPlayers.test.tsx.
Not done: a look in the running app with real data, sharing on a real phone, a full test run.
Not asked for: bigger text on the older share cards.
