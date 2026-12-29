// The invite picture of a series that has no finished match yet (decided 2026-12-29): the teams, when and where. Pure functions.
import type { Badge, CardTeam } from "@/lib/seriesCard";

export type InviteDetail = { label: "Date" | "Time" | "Ground"; value: string };
export type SeriesInviteData = {
  community: string; title: string;
  /** "Open series" or "Best of 3". */
  kind: string;
  /** "No match limit" or "First to 2 wins". */
  footer: string;
  teams: CardTeam[];
  details: InviteDetail[];
  /** What is sent with the picture, without the address. */
  message: string;
};

/** "2027-01-01" as "Fri 1 Jan". A plain date: read and written in UTC, so no time zone can move it. */
export function dayText(day: string): string {
  const d = new Date(`${day}T00:00:00Z`);
  const part = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { ...o, timeZone: "UTC" }).format(d);
  return `${part({ weekday: "short" })} ${part({ day: "numeric" })} ${part({ month: "short" })}`;
}

/** "21:00" as "9:00 PM". */
export function timeText(time: string): string {
  const [h, m] = time.split(":").map(Number) as [number, number];
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

type When = { starts_on: string | null; ends_on: string | null; start_time: string | null; ground: string };

/** The series page's line about when and where. Null when nothing was filled in. */
export function whenLine(s: When): string | null {
  const range = s.ends_on ? `${s.starts_on ? dayText(s.starts_on) : "…"} to ${dayText(s.ends_on)}` : s.starts_on ? `Starts ${dayText(s.starts_on)}` : "";
  return [range, s.start_time ? timeText(s.start_time) : "", s.ground].filter(Boolean).join(" · ") || null;
}

export type InviteInput = {
  community: string;
  series: When & {
    name: string; format: "open" | "best_of"; best_of: number | null; sides: { name: string }[];
    matches: { status: string; scheduled_at: Date | null; venue: string }[];
  };
  colorOf: (team: string) => Badge;
  zone: string;
};

export function seriesInviteOf({ community, series: s, colorOf, zone }: InviteInput): SeriesInviteData {
  let date = s.starts_on ? dayText(s.starts_on) : "", time = s.start_time ? timeText(s.start_time) : "", ground = s.ground;
  // a series with no date of its own takes the date, time and ground of its first planned match
  const first = s.starts_on ? undefined : s.matches.find((m) => m.scheduled_at && (m.status === "scheduled" || m.status === "draft"));
  if (first?.scheduled_at) {
    const at = new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(first.scheduled_at);
    const part = (t: string) => at.find((p) => p.type === t)!.value;
    date = dayText(`${part("year")}-${part("month")}-${part("day")}`);
    time = timeText(`${part("hour")}:${part("minute")}`);
    ground = ground || first.venue;
  }
  const details = ([["Date", date], ["Time", time], ["Ground", ground]] as const).filter(([, v]) => v).map(([label, value]) => ({ label, value }));
  const best = s.format === "best_of" && s.best_of ? s.best_of : null;
  const teams = s.sides.map((t) => { const c = colorOf(t.name); return { name: t.name, bg: c.bg, fg: c.fg }; });
  const where = [date ? `Starts ${date}` : "", time, ground].filter(Boolean).join(", ");
  return {
    community, title: s.name, teams, details,
    kind: best ? `Best of ${best}` : "Open series",
    footer: best ? (best === 1 ? "One match" : `First to ${Math.floor(best / 2) + 1} wins`) : "No match limit",
    message: [`New series: ${s.name}`, teams.map((t) => t.name).join(" v "), where].filter(Boolean).join("\n"),
  };
}
