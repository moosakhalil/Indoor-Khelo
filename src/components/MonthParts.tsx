// Player of the Month on screen: the Home card, the Stats card and the parts of the month page. Plain server markup.
import Link from "next/link";
import PlayerCard from "@/components/PlayerCard";
import Shirt from "@/components/Shirt";
import WideTable from "@/components/WideTable";
import type { CardData } from "@/lib/cardPicture";
import { monthLabel, myStanding, type MonthEntry, type MonthTable } from "@/lib/monthAward";
import "./month.css";

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const monthHref = (communityId: string, month?: string) => `/c/${communityId}/leaderboard/month${month ? `?m=${month}` : ""}`;
const figures = (e: MonthEntry) => `${plural(e.runs, "run", "runs")} · ${plural(e.wickets, "wicket", "wickets")} · ${plural(e.catches, "catch", "catches")}`;

/** Home: last month's winner (or winners, when the totals are equal). */
export function MonthHomeCard({ communityId, table, nowKey }: { communityId: string; table: MonthTable; nowKey: string }) {
  if (table.winners.length === 0) return null;
  const label = monthLabel(table.month, nowKey);
  return (
    <Link href={monthHref(communityId, table.month)} className="mo-card" aria-label={`Player of the Month, ${label}: ${table.winners.map((w) => w.name).join(" and ")}. Open`}>
      <span className="mo-head"><b>Player of the Month</b><small>{label}</small></span>
      {table.winners.map((w) => (
        <span key={w.userId} className="mo-row">
          <Shirt number={w.number} />
          <span className="t"><b>{w.name}</b><small>{table.winners.length > 1 ? `${w.points} points` : figures(w)}</small></span>
          <span className="mo-link" aria-hidden="true">View</span>
        </span>
      ))}
    </Link>
  );
}

/** Stats: who leads the current month. `table` is null until a match of this month is finished. */
export function MonthSoFarCard({ communityId, table, nowKey, meId, hasHistory }: { communityId: string; table: MonthTable | null; nowKey: string; meId: string; hasHistory: boolean }) {
  const label = monthLabel(nowKey, nowKey);
  const leaders = table?.winners ?? [];
  return (
    <section className={`mo-card${leaders.length ? "" : " mo-plain"}`} aria-label={`Player of the Month, ${label} so far`}>
      <div className="mo-head">
        <b>{label} so far</b>
        {hasHistory && <Link href={monthHref(communityId)} className="mo-link">All months</Link>}
      </div>
      {!table || leaders.length === 0 ? (
        <p className="mo-foot">No finished match yet. The leader appears after the first one.</p>
      ) : (
        <>
          {leaders.map((w) => (
            <div key={w.userId} className="mo-row">
              <Shirt number={w.number} />
              <span className="t"><b>{w.name}</b><small>Leading after {plural(table.matchCount, "match", "matches")} · {plural(w.points, "point", "points")}</small></span>
            </div>
          ))}
          <p className="mo-foot">{myStanding(table, meId)}</p>
        </>
      )}
    </section>
  );
}

/** The month page: one chip per month, the winner's card to share, the top five and the earlier winners. */
export function MonthPageView({ communityId, tables, selected, nowKey, meId, members, cards }: {
  communityId: string; tables: MonthTable[]; selected: MonthTable | null; nowKey: string; meId: string;
  /** Only these have a player page to open. */
  members: ReadonlySet<string>;
  /** The winners' cards with this month's figures. A winner who has left the community has none. */
  cards?: ReadonlyMap<string, CardData>;
}) {
  if (!selected) {
    return <div className="mo-card mo-plain"><b>No finished match yet</b><p className="mo-foot">The first Player of the Month appears after a match is finished.</p></div>;
  }
  const open = selected.month === nowKey;
  const label = monthLabel(selected.month, nowKey);
  const earlier = tables.filter((t) => t.month < selected.month && t.month < nowKey && t.winners.length > 0);
  const name = (e: MonthEntry) => (members.has(e.userId) ? <Link href={`/c/${communityId}/players/${e.userId}`}>{e.name}</Link> : e.name);
  return (
    <>
      <nav className="mo-chips" aria-label="Month">
        {tables.map((t) => (
          <Link key={t.month} href={monthHref(communityId, t.month)} className={t.month === selected.month ? "on" : undefined} aria-current={t.month === selected.month ? "page" : undefined}>{monthLabel(t.month, nowKey)}</Link>
        ))}
      </nav>

      {selected.winners.map((w) => {
        const card = cards?.get(w.userId);
        const about = `${open ? "Leading so far" : "Winner"}, ${label}`;
        if (card) {
          return (
            <section key={w.userId} className="mo-win" aria-label={about}>
              <PlayerCard card={card} />
              <Link href={`/c/${communityId}/players/${w.userId}`} className="mo-link">See {w.name}’s profile</Link>
            </section>
          );
        }
        return (
          <section key={w.userId} className="mo-hero" aria-label={about}>
            <Shirt number={w.number} size="big" name={w.name} />
            <h2>{name(w)}</h2>
            <p>{open ? "Leading so far · " : ""}{plural(w.points, "point", "points")} from {plural(w.matches, "match", "matches")}</p>
            <dl className="mo-nums">
              <div><dd>{w.runs}</dd><dt>Runs</dt></div>
              <div><dd>{w.wickets}</dd><dt>Wickets</dt></div>
              <div><dd>{w.catches}</dd><dt>Catches</dt></div>
              <div><dd>{w.pom}</dd><dt>★ PoM</dt></div>
            </dl>
          </section>
        );
      })}

      <WideTable className="mo-box" keep={2} bar={<><h2>Top five</h2><small>{label}</small></>}>
        <table className="mo-table" aria-label={`Top five, ${label}`}>
          <thead><tr><th scope="col">#</th><th scope="col">Player</th><th scope="col"><abbr title="Matches">M</abbr></th><th scope="col"><abbr title="Points">Pts</abbr></th></tr></thead>
          <tbody>
            {selected.entries.slice(0, 5).map((e) => (
              <tr key={e.userId} className={e.userId === meId ? "me" : undefined}>
                <td>{e.rank}</td>
                <td><span className="mo-who"><Shirt number={e.number} size="small" /><span className="gt-nm">{name(e)}</span></span></td>
                <td>{e.matches}</td>
                <td><b>{e.points}</b></td>
              </tr>
            ))}
          </tbody>
        </table>
      </WideTable>

      {earlier.length > 0 && (
        <section aria-label="Earlier winners">
          <div className="mo-sec"><h2>Earlier winners</h2></div>
          <div className="stack">
            {earlier.map((t) => (
              <Link key={t.month} href={monthHref(communityId, t.month)} className="mo-card mo-plain">
                {t.winners.map((w) => (
                  <span key={w.userId} className="mo-row">
                    <Shirt number={w.number} />
                    <span className="t"><b>{w.name}</b><small>{monthLabel(t.month, nowKey)} · {plural(w.points, "point", "points")}</small></span>
                  </span>
                ))}
              </Link>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
