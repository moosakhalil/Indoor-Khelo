# Partnership and record pictures (built 2026-12-29)

Drawings: ../Indoor_Khelo_Partnership_Records.html. No database change.

| Item | Where |
|---|---|
| "Share" on every pair in Stats > Records > Partnerships ("View" stays) | InsightsParts (PairTable) |
| Pair picture, "Best stand" (design A): two shirts on joined diamonds, each batter's runs, split bar, match and date | insights/pair page, pairPicture.ts |
| Pair picture, "All matches" (design D): total, each batter's runs, every stand as a column (biggest 8 when more) | pairPicture.ts |
| Records table is now one card per record, each with "Share" and "See the match" | InsightsParts (RecordTable) |
| The five records only: highest score, best bowling, fastest fifty, most sixes, longest unbeaten run | insights/record page, shareCardData.ts, recordPicture.ts |
| Art: crossed bats; swinging bat and every ball of the fifty; bat and sixes; stumps and ball; team shield and results | recordPicture.ts |
| Show numbers switch (not on the team record, which has no shirt) | PairShare, RecordShare |
| Members only for players; any member can share; no record held = no Share button | pages, InsightsParts |
| Fix: best bowling's overs now follow the match's balls per over (was always 6) | analytics.ts |

Differences from the drawing:
- The team shield shows the app's usual team initials ("Falcons" is F, "Falcon Strikers" is FS).
- Most sixes draws one hexagon per six, up to six of them.
- A fifty that took more than 72 balls shows fours, sixes and strike rate in place of the ball strip.
- An unbeaten run longer than 8 shows the latest 7 and a "+N".

## App logo on every share picture (added 2026-12-29)
The logo sits top right on all of them (player, month, comparison, duel, match, series, series players, series invite, pair, record) in place of the words "INDOOR KHELO". The words show only if the logo cannot load. Drawn by logoMark in pictureKit.ts, from PictureShare.tsx. A long gold label moves down to clear it.

Tests: src/components/RecordShare.test.tsx, Ld.test.tsx (records section).
Not done: a look in the running app with real data, sharing on a real phone, a full test run.
