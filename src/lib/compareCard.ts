// The comparison card (decided 2026-12-29): two players, eight figures. The figures and which one is better are the Compare
// screen's own rows; the score on the card counts only the eight shown.
import type { CompareRow } from "@/lib/analytics";
import { PLAYING_ROLES, labelOf } from "@/lib/validation";

const SHOWN: [key: string, label: string][] = [["played", "Matches"], ["runs", "Runs"], ["bat_avg", "Average"], ["bat_sr", "Strike rate"], ["wickets", "Wickets"], ["economy", "Economy"], ["catches", "Catches"], ["pom", "Best player"]];

export type ComparePerson = { name: string; number: number | null; role: string };
export type CompareCardData = {
  community: string; a: ComparePerson; b: ComparePerson;
  rows: { label: string; a: string; b: string; better: "a" | "b" | null }[];
};

export function compareCardOf(o: {
  community: string;
  a: { name: string; player_number: number | null; playing_role: string | null };
  b: { name: string; player_number: number | null; playing_role: string | null };
  rows: CompareRow[];
}): CompareCardData {
  const person = (p: typeof o.a): ComparePerson => ({ name: p.name, number: p.player_number, role: labelOf(PLAYING_ROLES, p.playing_role) ?? "Player" });
  return {
    community: o.community, a: person(o.a), b: person(o.b),
    rows: SHOWN.flatMap(([key, label]) => { const r = o.rows.find((x) => x.key === key); return r ? [{ label, a: r.fa, b: r.fb, better: r.better }] : []; }),
  };
}

/** How many of the card's figures each player is ahead in. */
export const figuresAhead = (d: CompareCardData): [number, number] => [d.rows.filter((r) => r.better === "a").length, d.rows.filter((r) => r.better === "b").length];
