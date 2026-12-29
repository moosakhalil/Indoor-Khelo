# Series result card and comparison card (built 2026-12-29)

Drawings: ../Indoor_Khelo_Share_Cards.html. No database change.

| Item | Where |
|---|---|
| "Share result card" on the series page, once a match is finished | SeriesView, series/[seriesId]/page |
| Winner and score (two teams), or points table (three or more, top 5) | seriesCard.ts, seriesPicture.ts |
| Match list, last 5, "+N earlier matches" (two teams) | seriesCard.ts |
| Series winners / Series drawn / Series so far; gold edge only for winners | seriesCard.ts |
| Player of the Series (shared awards name both), most runs, most wickets (members only) | seriesCard.ts |
| "Share comparison card" on Compare once two players are chosen | CompareParts, compare/page |
| Eight figures, better one in gold; the score counts those eight only | compareCard.ts, comparePicture.ts |
| Show numbers switch (comparison card) | CompareCard |
| Share picture; saved to the phone when the browser cannot share files | PictureShare (also used by the player card) |
| Any member can open and share either card | the two card pages |

Shared drawing parts are in src/lib/pictureKit.ts. Team badges use the app's team colours and initials.

Tests: src/components/ShareCards.test.tsx.
Not done: a look in the running app with real data, sharing on a real phone, a full test run.
