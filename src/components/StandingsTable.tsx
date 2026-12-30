// The standings as one plain table: rank (gold, silver, bronze for the top three), shirt, name, then every figure of the
// group, with the ranked figure first. Tap a column heading to rank by it; tap it again to turn the order round.
import Link from "next/link";
import { AwardIcons, AwardKey } from "@/components/AwardIcons";
import { lbHref, type LbFilters } from "@/components/LeaderboardParts";
import Shirt from "@/components/Shirt";
import WideTable from "@/components/WideTable";
import { GROUPS, STATS, fmt, type BoardRow, type Career, type StatDef } from "@/lib/career";
import "./ld.css";
import "./standings.css";

/** Short column headings; the full name is read out and shown in "Rank by". */
export const SHORT: Record<string, string> = {
  runs: "R", bat_avg: "Avg", bat_sr: "SR", hs: "HS", fours: "4s", sixes: "6s", thirties: "30+", bat_dot: "Dot%",
  wickets: "W", economy: "Econ", bowl_avg: "Avg", bowl_sr: "SR", bowl_dots: "Dots", maidens: "Mdn", threew: "3W", best: "Best",
  catches: "Ct", runouts: "RO", stumpings: "St", dismissals: "All", pom: "PoM", pom_points: "Points", pos: "PoS", won: "Won", played: "M", win_pct: "Win%",
};
const overs = (c: Career) => `${Math.floor(c.bowling.balls / c.bowling.bpo)}.${c.bowling.balls % c.bowling.bpo}`;
const dec = (v: number | null) => (v === null ? "–" : v.toFixed(1));
/** Figures shown beside the ranked ones; you cannot rank by these. */
export const EXTRAS: Record<StatDef["group"], [string, (c: Career) => string | number][]> = {
  batting: [["B", (c) => c.batting.balls], ["M", (c) => c.matches], ["Inns", (c) => c.batting.innings]],
  bowling: [["O", overs], ["Runs", (c) => c.bowling.runs], ["4s", (c) => c.bowling.fours], ["6s", (c) => c.bowling.sixes]],
  fielding: [["C&B", (c) => c.fielding.caughtBowled]],
  awards: [["Avg pts", (c) => dec(c.awards.averagePoints)]],
  matches: [["Lost", (c) => c.record.lost], ["Tied", (c) => c.record.tied]],
};

const cell = (s: StatDef, c: Career): string => {
  if (s.key === "best") return c.bowling.best ? `${c.bowling.best.wickets}/${c.bowling.best.runs}` : "–";
  const v = s.value(c);
  return v === null ? "–" : fmt(v, s);
};

/** Medals go to the best three only: not when the order is turned round, not before the minimum, not for a zero where more is better. */
export const medalFor = (r: BoardRow, def: StatDef, flip: boolean): 1 | 2 | 3 | null =>
  !flip && r.ranked && r.rank !== null && r.rank <= 3 && (def.lowerIsBetter || (r.value ?? 0) > 0) ? (r.rank as 1 | 2 | 3) : null;

export type StandingsPerson = { career: Career; role: string; /** Finished months won, newest first. */ months?: string[] };

const METAL = ["#f5c542", "#c3ccd7", "#d98c52"];
/** A medal on its ribbon, for the top three. The words are on the span around it. */
const Medal = ({ place, rank }: { place: 1 | 2 | 3; rank: number }) => (
  <svg viewBox="0 0 28 34" aria-hidden="true">
    <path d="M5 0h7l5 13h-7z" fill="#2a5bd7" /><path d="M23 0h-7l-5 13h7z" fill="#d6393e" />
    <circle cx="14" cy="22" r="11.5" fill={METAL[place - 1]} />
    <circle cx="14" cy="22" r="8.4" fill="none" stroke="#fff" strokeOpacity=".65" />
    <path d="M4.6 18.4A10.6 10.6 0 0 1 23.4 18.4C18 21.4 10 21.4 4.6 18.4Z" fill="#fff" fillOpacity=".38" />
    <text x="14" y="26.6" textAnchor="middle" fontWeight="800" fontSize="13" fill="#1b1408">{rank}</text>
  </svg>
);

export default function StandingsTable({ communityId, rows, def, flip, filters, meId, people, hasData, nowKey = "" }: {
  communityId: string; rows: BoardRow[]; def: StatDef; flip: boolean; filters: LbFilters; meId: string; people: Map<string, StandingsPerson>; hasData: boolean; nowKey?: string;
}) {
  const columns = [def, ...STATS.filter((s) => s.group === def.group && s.key !== def.key)];
  const lowFirst = (def.lowerIsBetter ?? false) !== flip;
  return (
    <WideTable className="st" keep={2} bar={<><h2>{GROUPS.find((g) => g.key === def.group)?.label}</h2><small>Tap a heading to rank</small></>} foot={<AwardKey />}>
      <table aria-label={`${def.label} standings`}>
        <thead>
          <tr>
            <th scope="col">#</th>
            <th scope="col">Player</th>
            {columns.map((s) => {
              const on = s.key === def.key;
              return (
                <th key={s.key} scope="col" aria-sort={on ? (lowFirst ? "ascending" : "descending") : undefined}>
                  <Link href={lbHref(communityId, { stat: s.key, flip: on ? !flip : false, ...filters })} className={on ? "on" : undefined} aria-label={on ? `${s.label}. Tap to turn the order round` : `Rank by ${s.label}`}>
                    {SHORT[s.key] ?? s.label}{on ? (lowFirst ? " ▲" : " ▼") : ""}
                  </Link>
                </th>
              );
            })}
            {EXTRAS[def.group].map(([label]) => <th key={label} scope="col">{label}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const person = people.get(r.userId)!;
            const me = r.userId === meId;
            const medal = hasData ? medalFor(r, def, flip) : null;
            const rank = hasData && r.rank !== null ? r.rank : null;
            return (
              <tr key={r.userId} className={[me && "me", !r.ranked && "dim", medal && `r${medal}`].filter(Boolean).join(" ") || undefined}>
                <td>
                  {rank === null ? <span aria-label="Not ranked">–</span> : medal ? <span className={`st-medal m${medal}`} aria-label={`Rank ${rank}, ${["gold", "silver", "bronze"][medal - 1]}${r.tied ? ", tied" : ""}`}><Medal place={medal} rank={rank} /></span> : <span aria-label={`Rank ${rank}${r.tied ? ", tied" : ""}`}>{rank}{r.tied ? "=" : ""}</span>}
                </td>
                <td>
                  <span className="st-who">
                    <Shirt number={r.number} size="small" />
                    <span>
                      <Link href={`/c/${communityId}/players/${r.userId}`} className="pl st-name">{r.name}</Link>
                      {me && <i className="st-you"> you</i>}
                      <span className="st-role">
                        <small>{!r.ranked && r.note ? r.note : person.role}</small>
                        <AwardIcons pom={person.career.awards.count} series={person.career.awards.series} months={person.months} nowKey={nowKey} />
                      </span>
                    </span>
                  </span>
                </td>
                {columns.map((s) => <td key={s.key} className={s.key === def.key ? "st-main" : undefined}>{s.key === def.key && !r.ranked ? "–" : cell(s, person.career)}</td>)}
                {EXTRAS[def.group].map(([label, get]) => <td key={label}>{get(person.career)}</td>)}
              </tr>
            );
          })}
        </tbody>
      </table>
    </WideTable>
  );
}
