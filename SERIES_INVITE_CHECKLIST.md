# Series invite (2026-12-29)

Share a planned series on WhatsApp before the first match is finished.

| Requirement | Where | State |
|---|---|---|
| Open series with only teams, no number of matches | already there (`src/components/FormsSeries.tsx`) | done before |
| Optional first match time and ground, on create and edit | `db/012_series_time_ground.sql`, `src/lib/series.ts`, `src/lib/seriesDb.ts`, `FormsSeries.tsx` | done |
| Start date moved out of the folded part, next to the time | `FormsSeries.tsx` | done |
| A time needs a start date; ground at most 80 characters | `validateSeries` | done, tested |
| Series page says "Starts Fri 1 Jan · 9:00 PM · City Arena" | `whenLine` in `src/lib/seriesInvite.ts` | done, tested |
| "Share on WhatsApp" on an open series with no finished match | series page, `SeriesView.tsx` | done |
| Geometric card with cup, teams, app icon | `src/lib/invitePicture.ts` | done, looked at in a browser with 2, 3 and 6 teams |
| Message and series link sent with the picture | `SeriesInviteCard.tsx`, `PictureShare.tsx` | done, not tried on a phone |
| A series with no date uses its first planned match (date, time, ground) | `seriesInviteOf` | done, tested |
| Best of shows "First to N wins" | `seriesInviteOf` | done, tested |
| After the first finished match, the result card takes over | card page | done |

Database: the two columns were added to Neon `main` on 2026-12-29 (the 3 series that existed were not changed).

Checked: type check; 136 related tests passed. Not run: database tests, the full test run, `next build`, a real phone.

Not pushed.
