// Milestone badges on screen: the summary on a player, the full list and "New badges" on a match report. Plain server markup.
import Link from "next/link";
import Shirt from "@/components/Shirt";
import { badgeNote, badgePercent, latestEarned, nextBadges, type Badge, type BadgeGroup, type NewBadgeRow } from "@/lib/badges";
import "./month.css";

/** "12 Dec", with the year when it is not this year. */
function earnedDay(iso: string | null, zone: string): string {
  if (!iso) return "Earned";
  const d = new Date(iso);
  const year = (x: Date) => new Intl.DateTimeFormat("en-GB", { timeZone: zone, year: "numeric" }).format(x);
  return new Intl.DateTimeFormat("en-GB", { timeZone: zone, day: "numeric", month: "short", ...(year(d) === year(new Date()) ? {} : { year: "numeric" }) }).format(d);
}

export function BadgeTile({ badge, zone }: { badge: Badge; zone: string }) {
  const pct = badge.earned ? null : badgePercent(badge);
  return (
    <li className={`bd${badge.earned ? "" : " off"}`}>
      <svg viewBox="0 0 46 50" aria-hidden="true"><path d="M23 2L43 9V26C43 38 34 45 23 48C12 45 3 38 3 26V9Z" /><text x="23" y="30" textAnchor="middle">{badge.mark}</text></svg>
      <span>{badge.title}</span>
      <small>{badge.earned ? earnedDay(badge.earned.when, zone) : badgeNote(badge)}</small>
      {pct !== null && <span className="bd-bar" aria-hidden="true"><i style={{ width: `${pct}%` }} /></span>}
    </li>
  );
}

const grid = (list: Badge[], zone: string) => <ul className="bd-grid">{list.map((b) => <BadgeTile key={b.key} badge={b} zone={zone} />)}</ul>;

/** On a player: how many are earned, the newest three and the three closest to come. */
export function BadgeSummary({ badges, zone, href }: { badges: Badge[]; zone: string; href: string }) {
  const latest = latestEarned(badges), next = nextBadges(badges);
  return (
    <section className="bd-block" aria-label="Badges">
      <div>
        <div className="mo-sec"><h2>Badges · {badges.filter((b) => b.earned).length} of {badges.length}</h2><Link href={href} className="mo-link">See all</Link></div>
        {latest.length > 0 && grid(latest, zone)}
      </div>
      {next.length > 0 && (
        <div>
          <div className="mo-sec"><h2>Next</h2></div>
          {grid(next, zone)}
        </div>
      )}
    </section>
  );
}

const GROUPS: [string, BadgeGroup[]][] = [["Batting", ["Batting"]], ["Bowling", ["Bowling"]], ["Fielding and playing", ["Fielding", "Playing"]]];

export function BadgeList({ badges, zone }: { badges: Badge[]; zone: string }) {
  return (
    <div className="bd-block">
      {GROUPS.map(([title, groups]) => (
        <section key={title} aria-label={title}>
          <div className="mo-sec"><h2>{title}</h2></div>
          {grid(badges.filter((b) => groups.includes(b.group)), zone)}
        </section>
      ))}
    </div>
  );
}

export function NewBadges({ communityId, rows, members }: { communityId: string; rows: NewBadgeRow[]; members: ReadonlySet<string> }) {
  if (rows.length === 0) return null;
  return (
    <section className="mo-card" aria-label="New badges">
      <b>New badges</b>
      {rows.map((r) => {
        const body = (<><Shirt number={r.number} size="small" /><span className="t"><b>{r.name}</b><small>{r.titles.join(" · ")}</small></span></>);
        return members.has(r.userId)
          ? <Link key={r.userId} href={`/c/${communityId}/players/${r.userId}/badges`} className="bd-new">{body}</Link>
          : <div key={r.userId} className="bd-new">{body}</div>;
      })}
    </section>
  );
}
