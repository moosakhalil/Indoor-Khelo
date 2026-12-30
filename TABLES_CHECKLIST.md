# Tables redesign (approved and built 2026-12-30)

Design page: `../Indoor_Khelo_Tables.html`. Shared pieces: `src/components/WideTable.tsx`, `glass-table.css`, `AwardIcons.tsx`.

## Rules
- [x] Swipe sideways; column headings and the first column (or two) stay in place
- [x] Full player names, two lines when long
- [x] Glass: slanted reflection on title bars, shine on headings and top three, bright rim
- [x] Dark and light only
- [x] Medals on the Stats tables only
- [x] Trophy cabinet icons for awards, number only when more than once, key under Stats
- [x] Existing tabs, Rank by, Filters and tap-a-heading ranking unchanged

## Tables
| Screen | Tables | Done |
| --- | --- | --- |
| Stats | Batting, bowling, fielding, awards, matches | [x] |
| Home | Top scorers | [x] |
| Month | Top five | [x] |
| Teams | Team table, head to head, player contributions | [x] |
| Series | Points table, every player | [x] |
| Records | Unbeaten runs, bowling at the start and at the end | [x] |
| Player page | Batting, bowling, results, figures, how out, wickets by type, every match, runs by source, duels | [x] |
| Compare | Comparison | [x] glass headings and full names; nothing to swipe |
| Match report | Batting, bowling, top batters and bowlers, all points, over by over, side by side, partnerships, corrections | [x] |
| Live | Live page and scorer's score sheet | [x] |
| Members | Members, member numbers | [x] |
| Payments | Who shares the cost | [x] |

The tables in `AnalyticsParts.tsx` are not shown on any screen, so they were left as they are.

## Checked
- [x] Type check and production build
- [x] Screen tests that need no database (those expecting short names or "★ PoM" were updated)
- [x] Screenshots from the real components with made-up data
- [ ] On a real phone
- [ ] With real data
- [ ] Database tests (not run)
