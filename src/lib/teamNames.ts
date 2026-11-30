// A saved team's name as it is today shows on every match that team played. A match-only team keeps the name typed for that
// match. Nothing stored is rewritten: the name saved with the match (and in its ball-by-ball record) stays as it was.
import type { ScoreEvent } from "@/lib/engine/types";

/** SQL for the current name of a side. `alias` is a row of match_side or series_side. */
export const nameNow = (alias: string) => `coalesce((select tn.name from team tn where tn.id = ${alias}.team_id), ${alias}.name)`;

export type NamePair = readonly [saved: string, now: string];

/** A saved result sentence with today's team names ("Old Name won by 4 runs"). */
export function retitle(text: string, pairs: readonly NamePair[]): string {
  const changed = pairs.filter(([saved, now]) => saved && saved !== now).sort((a, b) => b[0].length - a[0].length);
  // two passes through markers, so teams that swapped names do not run into each other
  let out = changed.reduce((t, [saved], i) => t.split(saved).join(`\u0000${i}\u0000`), text);
  changed.forEach(([, now], i) => { out = out.split(`\u0000${i}\u0000`).join(now); });
  return out;
}

/** The ball-by-ball record with today's team names on its start line, so every scorecard built from it shows them. */
export function withSideNames(events: ScoreEvent[], names: readonly string[]): ScoreEvent[] {
  if (names.length !== 2) return events;
  return events.map((e) => (e.type === "match_start" ? { ...e, payload: { ...e.payload, sides: [names[0]!, names[1]!] as [string, string] } } : e));
}
