# Trophy cabinet and player card (built 2026-12-29)

Drawings: ../Indoor_Khelo_Trophies_Card.html. No database change.

| Item (screen in the drawings) | Where |
|---|---|
| "My player card" button under my name (1) | profile/page |
| "Player card" button on any player (4) | players/[userId]/page |
| Trophy cabinet above the badges, Overview tab, player page and My stats (1, 4) | Trophy, PlayerSection, playerView |
| Cabinet counts the whole community career; the page's filters do not change it | playerView |
| Quiet glass tiles: purple Match, gold Month, teal Series; grey outline when not won | trophies.css, trophyArt |
| New player: empty trophies, "Best in a match / month / series" (7) | Trophy |
| Tap a trophy: every time it was won, each row opens the match, month or series (6) | players/[userId]/trophies/[kind] |
| Player card, glass style; the screen shows the very picture that is shared (2, 5) | PlayerCard, cardPicture |
| Any member can share any player's card | players/[userId]/card |
| Show number switch, set by the person sharing; off shows initials (3) | PlayerCard |
| Share picture; saved to the phone when the browser cannot share files | PlayerCard |
| Figures by playing role | trophies.ts cardFigures |

Added the same day (user asked):

| Item | Where |
|---|---|
| Player of the Month page shows each winner as a card, with that month's figures, Show number and Share | leaderboard/month, MonthParts, cardData |
| Running month: the leader's card says "Leading so far", not "Player of the Month" | cardData |
| Everyday player card carries a gold "Player of the Month · month" ribbon (latest month won) | cardData, cardPicture |

The card is not on the match report or Compare (the user removed those).
The bottom bar marks Stats on these pages, as on other player pages (the drawing marks Profile on my own card).

Tests: src/lib/trophies.test.ts, src/components/Trophies.test.tsx.
Not done: a look in the running app with real data, sharing on a real phone, a full test run.
