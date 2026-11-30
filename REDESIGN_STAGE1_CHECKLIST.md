# Redesign stage 1: navigation, themes, Home, community pop-up, alerts

Inventory taken from the code on 2026-11-30, before any change. Status: TODO, DONE, PARTLY, NOT DONE.

Updated 2026-11-30: built and checked by screen tests and phone pictures. Not yet approved by the owner; database tests run at the end.

## Existing features that must survive
| # | Feature (today) | File | New place | Status |
|---|---|---|---|---|
| 1 | Greeting and community switcher in Home header | app/c/[id]/page.tsx, Frame | Header | DONE |
| 2 | Alerts bell with unread count on every page | ShellParts | Header | DONE |
| 3 | Offline banner with "New match with no signal" | OfflineBanner | Home top | DONE |
| 4 | Admin join-request banner with Review | HomeParts Banners | Home notice | DONE |
| 5 | New alerts banner with Open | HomeParts Banners | Home notice | DONE |
| 6 | Live card: LIVE or PAUSED, overs, venue, scores, batting, chase, Watch, Score | HomeParts LiveCard | Home top | DONE |
| 7 | Match day card: teams, when, venue, overs, a side, your team, Start scoring, Pick lineups, Toss | HomeParts MatchDayCard | Home hero (lineups removed, agreed) | DONE |
| 8 | Next match card: Reply needed, open match, when, venue, I'm in / Can't make it | NextMatchCard, ReplyBox | Home hero | DONE |
| 9 | No match planned with New match | NoMatchCard | Home hero | DONE |
| 10 | Start / Continue scoring for the live or next match | QuickActions | Hero or live card | DONE |
| 11 | New match button | QuickActions, FAB | One button on Home | DONE |
| 12 | Invite friends | QuickActions, LinkList | Community | DONE |
| 13 | Recent results: date, result, both scores, open report, menu Open report / View PDF, See all, empty state | ResultsCard | Home | DONE |
| 14 | Community card: name, members of cap, location, description, my number, Admin, Community button | CommunityCard | Community > About | DONE |
| 15 | Links: Invite, Members, Alerts, Join requests (Admin) | LinkList | Community tab, header bell | DONE |
| 16 | Roster saved for offline use | CacheRoster | unchanged | DONE |
| 17 | Switcher: list with role, number, members, current; Create another; Join another; Escape, focus trap | CommunitySwitcher | Pop-up | DONE |
| 18 | Switcher links: Series, Leaderboard, Insights, Members, Alerts, Community | CommunitySwitcher | Bottom bar and tabs | DONE |
| 19 | Bottom bar / rail / sidebar with live dot, More links, switcher, who you are | BottomNav, ShellParts | Home, Matches, Stats, Community, Profile | DONE |
| 20 | Teams reachable | tab | Community > Teams | DONE |
| 21 | Payments reachable | tab | Community > Payments | DONE |
| 22 | Alerts: filters, counts, mark all read with undo, day groups, kind badge, unread, time, match date, open match or payment, no longer available, menu, reply buttons, empty and filtered empty states, errors, footnote | AlertsList | Alerts | DONE |

## New in this stage
| # | Item | Status |
|---|---|---|
| N1 | Black dark theme | DONE |
| N2 | Light theme | DONE |
| N3 | Follows the phone by default; header button switches; remembered on the phone; no flash | DONE |
| N4 | Account: Follow phone / Light / Dark | DONE |
| N5 | Status bar colour follows the theme | DONE |
| N6 | Home: your numbers (runs, batting rank, wickets, bowling rank) | DONE |
| N7 | Home: top scorers table | DONE |
| N8 | Home: at most one notice | DONE |
| N9 | Stats tab with Players, Records, Compare rows (Duels in stage 2) | DONE |
| N10 | Community tab with Members, Teams, Payments, About | DONE |
| N11 | Matches tab with Matches, Series | DONE |
| N12 | Scroll-down arrow on long pages, not covering buttons | DONE |
| N13 | No visible scroll bars | DONE |
