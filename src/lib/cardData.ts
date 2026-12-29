// What goes on a player card. The same card is used on the card screen (whole career) and on the Player of the Month page
// (that month's figures). Pure functions.
import { badgesOf } from "@/lib/badges";
import { careerOf, type MatchLine } from "@/lib/career";
import type { CardData } from "@/lib/cardPicture";
import { monthLabel, type MonthEntry } from "@/lib/monthAward";
import { cardFigures } from "@/lib/trophies";
import { PLAYING_ROLES, labelOf } from "@/lib/validation";

/** Always with the year: the picture leaves the app and is looked at later. */
const monthName = (month: string) => monthLabel(month, "");

export function cardOf(o: {
  community: string;
  player: { name: string; number: number | null; playingRole: string | null };
  /** All the player's matches in this community. */
  lines: MatchLine[];
  /** Finished months won, newest first. */
  monthsWon: string[];
  series: number;
  /** Set for the month page: the card then shows this month's figures. `running` means the month is not over. */
  month?: { key: string; entry: MonthEntry; running: boolean };
}): CardData {
  const badges = badgesOf(o.lines);
  const m = o.month;
  const award = m ? `${m.running ? "Leading so far" : "Player of the Month"} · ${monthName(m.key)}`
    : o.monthsWon[0] ? `Player of the Month · ${monthName(o.monthsWon[0])}` : undefined;
  return {
    community: o.community, name: o.player.name, number: o.player.number,
    role: labelOf(PLAYING_ROLES, o.player.playingRole) ?? "Player",
    ...(award ? { award } : {}),
    figures: m
      ? [[String(m.entry.points), "Points"], [String(m.entry.matches), "Matches"], [String(m.entry.runs), "Runs"], [String(m.entry.wickets), "Wickets"], [String(m.entry.catches), "Catches"], [String(m.entry.pom), "Best player"]]
      : cardFigures(o.player.playingRole, careerOf(o.lines)),
    trophies: { match: o.lines.filter((l) => l.pom).length, month: o.monthsWon.length, series: o.series },
    badges: { earned: badges.filter((b) => b.earned).length, total: badges.length },
  };
}
