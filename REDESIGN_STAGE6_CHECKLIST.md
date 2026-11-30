# Redesign stage 6 and full comparison (2026-11-30)

Design pages 62 to 103 built, and the other screens brought closer to the drawing. Nothing is uploaded.

## Checks

| Check | Result |
|---|---|
| Full test run (on a throwaway database) | 1,713 passed, 1 failed (a keyboard check on two pop-ups; fixed, rerun passed) |
| Pressing through new forms (team, series, booking, payment, approve request, profile, settings, new match, reply, edit match) | 30 of 30 passed |
| Practice match: rematch, toss, openers, swap striker, wide, wicket, bowler, innings break with Undo, live view | Passed (before and after the last changes) |
| Screen pictures next to the drawing | About 100 of 150 drawing pages, light; a sample in dark |
| Type check | Passed |

Some old checks were rewritten where the layout or wording changed on purpose.

## Not tried

Real phone, scoring with no internet, install, Google sign-in (a local stand-in was used), PDF appearance, tablet and desktop widths.

## Not compared with the drawing

Scoring pop-ups (20a to 20g, 21, 21a, 23, 26, 27 to 27m, 28a, 29), state and pop-up pages (2, 2b, 5a, 16a, 18a, 31a, 38a, 39, 39a, 40a, 46, 46a, 50a, 51a, 52a to 52c, 84a, 99, 102a), and 36, 37, 42, 43, 45, 48, 49, 54, 55, 58, 59, 69a, 70a.

## Still different from the drawing

| Where | Difference |
|---|---|
| PDF | Not the design font (needs `pnpm add @pdf-lib/fontkit`); the in-app dark PDF preview screen is not built |
| Scoring pad | Keys taller than drawn, so they are easy to tap; top bar and live view close, not exact |
| Sign-in, install, waiting | The real app icon instead of the drawn "IK" square |
| Pick lineups | "Use last lineups" is not built (the app has no such function) |
| Finished match page | Scorecard has a tab per innings; the drawing stacks both |
| Stats | No filter icon in the top bar (the Filters button is there) |
| Player, Runs tab | No "Times" column |
| Terms | "Open communities" row reads "Members can create and score"; the drawn wording is untrue when approval is on |
| Result rows | Player of the Match in full on its own line (decided by the owner) |
| Everywhere | Features the drawing does not show are kept, mostly in fold-out sections |

## Behaviour that changed (check these)

1. New booking goes straight to "Who shares" after creating.
2. Deleting a booking asks for the venue name to be typed.
3. Booking status is changed on Edit booking.
4. Undo after changing a member's Admin role lasts only while that pop-up is open.
5. Delete my account opens its own screen (`/account?delete=1`).
6. Saved offline copy version raised (`public/sw.js` v2): phones will offer "Refresh" after publishing.

## Test data

Cleaned on 2026-11-30:
- Both test databases deleted (throwaway and `redesign-test`).
- `.env.development.local`, `.env.test.local`, `.env.production.local`, the build folder and temporary screenshots deleted.
- Kept: the live database and the backup `backup-before-redesign-2026-11-30`.

**The laptop app now uses the live database. Do not run tests (`pnpm test`, vitest) until a new test copy is set up: the database tests would write into live data.**
