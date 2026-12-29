# Duel card (built 2026-12-29)

Drawings: ../Indoor_Khelo_Duel_Card.html. No database change.

| Item | Where |
|---|---|
| "Share a duel" under each table, on Stats > Duels and on the player's Duels tab (also Profile) | PlayerAnalyticsParts, duels/page, PlayerSection |
| Under 6 balls: no button, one line says why | PlayerAnalyticsParts |
| Choose the opponent, or "All bowlers" / "All batters" | duels/card page |
| One duel: runs, balls, matches, out, strike rate, fours, sixes, dots | duelCard.ts, duelPicture.ts |
| Both ways switch, only when each has had 6 balls against the other | DuelShare |
| Everyone: top 5 by balls, "+N more" | duelCard.ts |
| Line for who is on top, only when clear: bowler = out 2+ and strike rate under 100; batter = never out and 150+ | duelCard.ts |
| Show numbers switch | DuelShare |
| Members only; any member can share | card page |

The figures come from the same functions as the duel tables, over all finished matches of the community
(the player page's date filters do not change the card).

Tests: src/components/DuelShare.test.tsx.
Not done: a look in the running app with real data, sharing on a real phone, a full test run.
