// The three glass trophies, drawn on an 80 x 96 board. One source for the screen (Trophy.tsx) and for the shared card picture.
import type { TrophyKind } from "@/lib/trophies";

/** The light and the deep end of each trophy's colour: purple for Match, gold for Month, teal for Series. */
export const TROPHY_INK: Record<TrophyKind, readonly [string, string]> = {
  match: ["#b99bff", "#6d42d8"],
  month: ["#ffd66b", "#c88a06"],
  series: ["#72dbcf", "#0e8c81"],
};

export const TROPHY_SHAPES: Record<TrophyKind, { body: string; foot: string; shine: string }> = {
  match: { body: "M40 8l9 18 20 3-14.5 14 3.5 20L40 53.5 22 63l3.5-20L11 29l20-3z", foot: "M36 55h8v18h-8z", shine: "M40 14v34L27 55l3-15-11-10 15-2.5z" },
  month: { body: "M40 7l26 9v24c0 17-10 27-26 33-16-6-26-16-26-33V16z", foot: "M36 72h8v4h-8z", shine: "M40 13l-20 7v20c0 11 5 19 13 25z" },
  series: { body: "M22 10h36v24c0 14-8 22-18 22s-18-8-18-22z", foot: "M36 55h8v19h-8z", shine: "M27 14h9v38c-6-3-9-9-9-18z" },
};

/** The base every trophy stands on: x 22, y 76, 36 by 12, corners 4. */
export const TROPHY_BASE = "M26 76h28a4 4 0 0 1 4 4v4a4 4 0 0 1-4 4H26a4 4 0 0 1-4-4v-4a4 4 0 0 1 4-4z";
export const TROPHY_HANDLES = "M22 16H12c0 14 6 22 15 24M58 16h10c0 14-6 22-15 24";
/** The small white star on the Month shield. */
export const TROPHY_STAR = "M40 27l4 8.5 9 1-7 6.5 2 9-8-5-8 5 2-9-7-6.5 9-1z";
/** The outline of a trophy not won yet. */
export const TROPHY_OFF = "#a6adbd";
