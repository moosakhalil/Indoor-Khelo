# Redesign stage 4: scoring and live view

Design pages 19 to 30. Built 2026-11-30. Scoring rules and saved balls are unchanged (the recorded-event tests match).
DONE = covered by a screen test. Nothing here has been looked at in a running app by Claude: that is the owner's practice match.

## Features the app already had (all still there)

| # | Feature | Status |
|---|---------|--------|
| 1 | Start: coin toss, toss by hand, batting first, openers, bowler, progress, what is missing | DONE |
| 2 | Keys 0 to 6, Wide, No ball (armed, "Just the wide", Cancel), Wicket, Run out, Undo with what it takes back | DONE |
| 3 | Free hit, paused and resume, batting alone, next batter, new bowler prompts | DONE |
| 4 | Pop-ups: how out, run out, byes and leg-byes, penalty, bowler, batter, retire, late player or guest, correct batters, batting order, substitute fielder | DONE |
| 5 | Change overs, players per side, bowler limit, revised target, end innings, end or abandon match, hand over | DONE |
| 6 | History and edit a ball, full scorecard, guide | DONE |
| 7 | Save states, offline, signed out, refused balls (send again or discard), storage warnings | DONE |
| 8 | Super over question, finish match, final screen, report link | DONE |
| 9 | Who is scoring: start, take over, ask, cancel request, Admin take over, reason and Pick lineups | DONE |
| 10 | Live view: score, free hit, batters, bowler, this over, partnership, rates, chase bar, scorer, updates by itself | DONE |

## New in this stage

| # | Item | Status |
|---|------|--------|
| N1 | "Swap striker" on the scoring screen; tapping the non-striker also gives the strike | DONE |
| N2 | Undo at the innings break (the app had none) with the last over shown | DONE |
| N3 | Undo inside the next batter and new bowler pop-ups | DONE |
| N4 | "Finish and rematch" and a Rematch button on the final screen (opens once every ball is sent) | DONE |
| N5 | Penalty runs reachable from the byes pop-up; timeline of changes inside History | DONE |
| N6 | "Start with no toss" folded away | DONE |
| N7 | Tighter scoring screen | DONE (check it fits your phone) |
| N8 | Live view tabs: Scorecard (one innings at a time), Balls, Timeline; names open players | DONE |
| N9 | While someone else scores, "Ask to score" sits under the scorecard | DONE |

## Kept as in the app, though drawn differently

| Design | App |
|--------|-----|
| Scoring header shows the score | Shows the teams and over (the score card is right below) |
| Openers as large tiles | Name chips with shirts |
| Button "Start match" | "Start scoring" |
| Live view single hint line | The existing numbers card |
