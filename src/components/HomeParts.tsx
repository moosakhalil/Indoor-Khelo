// The pieces of the Home screen. Plain server markup (no data loading here), so each piece can be tested and
// looked at on its own. src/app/c/[id]/page.tsx loads the data and puts them in order.
import Link from "next/link";
import CommunityLogo from "@/components/CommunityLogo";
import HmIcon, { type HmIconName } from "@/components/HmIcons";
import ReplyBox from "@/components/ReplyBox";
import Shirt from "@/components/Shirt";
import TeamBadge from "@/components/TeamBadge";
import type { LineupEntry, MatchRow } from "@/lib/matches";
import { formatWhen } from "@/lib/matchRules";
import { scoreText, type ScoreLine } from "@/lib/scoreLine";
import type { MyNumbers, TopScorer } from "@/lib/standings";
import "./home.css";
import "./standings.css";
import "./r6.css";
import { PomName } from "@/components/Awards";
import { ShortLink, shortNames } from "@/components/R6Names";

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** "Good evening, Ali" from the hour in the viewer's own time zone. */
export function greetingFor(hour: number, name: string): string {
  const first = name.trim().split(/\s+/)[0] || "there";
  return `${hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening"}, ${first}`;
}

/** "Sat 22 Nov" in the viewer's time zone. */
export function formatDay(d: Date | null, tz: string): string {
  if (!d) return "";
  return new Intl.DateTimeFormat("en-GB", { timeZone: tz, weekday: "short", day: "numeric", month: "short" }).format(d);
}

/* ---------- one notice at most: join requests come first (Admin), otherwise new alerts (the bell shows them too) ---------- */
export function Banners({ id, pending, alerts, isAdmin }: { id: string; pending: number; alerts: number; isAdmin: boolean }) {
  if (isAdmin && pending > 0) {
    return (
      <Link href={`/c/${id}/requests`} className="hm-banner">
        <span className="t grow"><b>{plural(pending, "join request", "join requests")}</b></span>
        <span className="btn gold small" aria-hidden="true">Review</span>
      </Link>
    );
  }
  if (alerts > 0) {
    return (
      <Link href={`/c/${id}/alerts`} className="hm-banner">
        <span className="t grow"><b>{plural(alerts, "new alert", "new alerts")}</b></span>
        <span className="btn ghost small" aria-hidden="true">Open</span>
      </Link>
    );
  }
  return null;
}

/* ---------- live match: a broadcast score bug ---------- */
export function LiveCard({ id, live, line }: { id: string; live: MatchRow; line: ScoreLine | null }) {
  const names = [live.side1_name, live.side2_name] as const;
  return (
    <section className="hm-live-card" aria-label="Live match">
      <div className="row space">
        <span className="hm-livepill"><span className="hm-pulse" aria-hidden="true" /> {live.status === "paused" ? "PAUSED" : "LIVE"}</span>
        <small className="muted hm-trunc">{live.overs} overs{live.venue ? ` · ${live.venue}` : ""}</small>
      </div>
      <div className="hm-lrows">
        {([1, 2] as const).map((pos) => {
          const s = line?.sides[pos - 1];
          const batting = line?.batting === pos;
          return (
            <div key={pos} className={`hm-lrow${batting ? " bat" : ""}`}>
              <TeamBadge name={names[pos - 1]} size="sm" />
              <b className="grow hm-trunc">{names[pos - 1]}{batting && <span className="hm-sr"> (batting)</span>}</b>
              <span className="hm-lscore"><b className="score-num">{s ? scoreText(s) : "–"}</b>{s?.batted && <small className="score-num">{s.overs}</small>}</span>
            </div>
          );
        })}
      </div>
      {line?.chase && <p className="hm-chase">{line.chase}</p>}
      <div className="two" style={{ marginTop: 10 }}>
        <Link href={`/c/${id}/matches/${live.id}/score`} className="btn ghost small hm-fill"><HmIcon name="eye" /> Watch</Link>
        <Link href={`/c/${id}/matches/${live.id}/score`} className="btn gold small hm-fill"><HmIcon name="pencil" /> Score</Link>
      </div>
    </section>
  );
}

/* ---------- next match (not today): both teams, venue, time and the reply ---------- */
export function NextMatchCard({ id, next, tz }: { id: string; next: MatchRow; tz: string }) {
  return (
    <section className="card hm-next" aria-label="Next match">
      <div className="row space">
        <b>Next match</b>
        {!next.my_answer && <span className="hm-badge">Reply needed</span>}
      </div>
      <Link href={`/c/${id}/matches/${next.id}`} className="hm-vs" aria-label={`Open the match: ${next.side1_name} v ${next.side2_name}`}>
        <span className="hm-vs-badges">
          <TeamBadge name={next.side1_name} size="md" /><span className="muted" aria-hidden="true">v</span><TeamBadge name={next.side2_name} size="md" />
        </span>
        <b className="hm-vs-names">{next.side1_name} v {next.side2_name}</b>
        <small className="muted">{formatWhen(next.scheduled_at, tz)}{next.venue ? ` · ${next.venue}` : ""}</small>
      </Link>
      <ReplyBox communityId={id} matchId={next.id} answer={next.my_answer} />
      <Link href={`/c/${id}/matches/${next.id}/score`} className="btn ghost small hm-fill"><HmIcon name="pencil" /> Start scoring</Link>
    </section>
  );
}

/* ---------- match day: one big button; the lineups are on the match page ---------- */
export function MatchDayCard({ id, today, lineup, tz, mySide }: { id: string; today: MatchRow; lineup: LineupEntry[]; tz: string; mySide: 1 | 2 | null }) {
  return (
    <section className="card gold hm-day" aria-label="Match day">
      <div className="row space"><b>Match day</b><span className="hm-badge">Today</span></div>
      <h2 className="hm-day-title">{today.side1_name} <span className="muted">v</span> {today.side2_name}</h2>
      <small className="muted" style={{ display: "block" }}>{formatWhen(today.scheduled_at, tz)}{today.venue ? ` · ${today.venue}` : ""} · {today.overs} overs · {today.players_per_side} a side</small>
      <div className="hm-sides">
        {([1, 2] as const).map((pos) => {
          const name = pos === 1 ? today.side1_name : today.side2_name;
          const count = lineup.filter((l) => l.position === pos).length;
          const mine = mySide === pos;
          return (
            <div key={pos} className="row hm-side">
              <span className={`hm-ringwrap${mine ? " mine" : ""}`}><TeamBadge name={name} size="sm" label={mine ? `Team ${name}, your team` : undefined} /></span>
              <b className="grow hm-trunc">{name}{mine && <small className="muted"> · your team</small>}</b>
              <small className="muted">{count ? plural(count, "player", "players") : "No lineup yet"}</small>
            </div>
          );
        })}
      </div>
      <Link href={`/c/${id}/matches/${today.id}/score`} className="btn gold hm-fill"><HmIcon name="pencil" /> Start scoring</Link>
      <div className="hm-three">
        <Link href={`/c/${id}/matches/${today.id}#toss`} className="btn ghost small"><HmIcon name="coin" /> Toss the coin</Link>
        <Link href={`/c/${id}/matches/${today.id}/lineup`} className="btn ghost small"><HmIcon name="list" /> Pick lineups</Link>
        <Link href={`/c/${id}/matches/${today.id}`} className="btn ghost small"><HmIcon name="eye" /> Match page</Link>
      </div>
    </section>
  );
}

/* ---------- empty state: no match planned ---------- */
export function NoMatchCard({ id }: { id: string }) {
  return (
    <section className="card hm-none" aria-label="No match planned">
      <span className="t grow"><b>No match planned</b><small className="muted">Everyone is asked when you create one</small></span>
      <Link href={`/c/${id}/matches/new`} className="btn gold small"><HmIcon name="plus" /> New match</Link>
    </section>
  );
}

/* ---------- recent results with both scores and a three-dots menu ---------- */
export type ResultItem = { id: string; n1: string; n2: string; text: string; when: Date | null; line: ScoreLine | null; pom?: string | null; overs?: number; winner?: number | null; matchNo?: number };

export function ResultsCard({ id, results, tz }: { id: string; results: ResultItem[]; tz: string }) {
  return (
    <section className="hm-results" aria-label="Recent results">
      <div className="hm-sec"><h2>Results</h2>{results.length > 0 && <Link href={`/c/${id}/matches`}>All matches</Link>}</div>
      {results.length === 0 ? (
        <div className="card hm-noresults"><b>No results yet</b><small className="muted">Finished matches show up here with both scores.</small></div>
      ) : (
        <MatchRows id={id} results={results} tz={tz} />
      )}
    </section>
  );
}

/** The match rows themselves (Home, and the Matches tab of a team and of a series). */
export function MatchRows({ id, results, tz }: { id: string; results: ResultItem[]; tz: string }) {
  return (
    <div className="hm-mlist">
      {results.map((r) => (
        <Link key={r.id} href={`/c/${id}/matches/${r.id}/report`} className="hm-mrow" aria-label={`${r.n1} v ${r.n2}${r.text ? `, ${r.text}` : ""}. Open the report`}>
          <small>{[formatDay(r.when, tz), r.overs ? `${r.overs} overs` : "", r.matchNo ? `Match ${r.matchNo}` : ""].filter(Boolean).join(" · ")}</small>
          {([r.n1, r.n2] as const).map((n, i) => {
            const s = r.line?.sides[i];
            return (
              <span key={i} className={`hm-mteam${r.winner === i + 1 ? " win" : ""}`}>
                <TeamBadge name={n} size="sm" />
                <span className="grow">{n}</span>
                <b>{s ? scoreText(s) : ""}</b>
                <em>{s?.batted ? s.overs : ""}</em>
              </span>
            );
          })}
          <span className="hm-mres">{r.text}</span>
          {r.pom && <PomName name={r.pom} />}
        </Link>
      ))}
    </div>
  );
}

/* ---------- the community card and the link list (in the page, and in the side panel on very wide screens) ---------- */
export function CommunityCard({ id, name, members, cap, location, description, number, isAdmin }: {
  id: string; name: string; members: number; cap: number; location: string | null; description: string | null; number: number | null; isAdmin: boolean;
}) {
  return (
    <section className="card hm-comm" aria-label="Community">
      <div className="row">
        <CommunityLogo name={name} />
        <span className="t grow"><b>{name}</b><small className="muted">{members} of {cap} members{location ? ` · ${location}` : ""}</small></span>
      </div>
      {description && <p className="muted small" style={{ margin: "10px 0 0" }}>{description}</p>}
      <div className="row hm-me">
        <Shirt number={number} size="normal" />
        <span className="muted grow">Your number{isAdmin ? " · Admin" : ""}</span>
        <Link href={`/c/${id}/community`} className="btn small ghost" aria-label={`Open the community page for ${name}`}>Community</Link>
      </div>
    </section>
  );
}

function LinkRow({ href, icon, title, sub }: { href: string; icon: HmIconName; title: string; sub: string }) {
  return (
    <Link href={href} className="item hm-link">
      <span className="hm-link-ic"><HmIcon name={icon} size={20} /></span>
      <span className="t grow"><b>{title}</b><small>{sub}</small></span>
      <HmIcon name="right" size={18} />
    </Link>
  );
}

export function LinkList({ id, members, alerts, pending, isAdmin }: { id: string; members: number; alerts: number; pending: number; isAdmin: boolean }) {
  return (
    <section className="card list hm-links" aria-label="More">
      <LinkRow href={`/c/${id}/invite`} icon="userplus" title="Invite friends" sub="Link, code and QR" />
      <LinkRow href={`/c/${id}/members`} icon="people" title="Members" sub={plural(members, "player", "players")} />
      <LinkRow href={`/c/${id}/alerts`} icon="bell" title="Alerts" sub={alerts ? `${alerts} unread` : "Nothing new"} />
      {isAdmin && <LinkRow href={`/c/${id}/requests`} icon="shield" title="Join requests" sub={pending ? `${pending} waiting` : "None waiting"} />}
    </section>
  );
}

/** The one New match button, under a live or planned match (the empty card has its own). */
export function NewMatchButton({ id }: { id: string }) {
  return <Link href={`/c/${id}/matches/new`} className="btn ghost hm-new"><HmIcon name="plus" /> New match</Link>;
}

/* ---------- your own figures ---------- */
export function NumbersCard({ id, mine }: { id: string; mine: MyNumbers }) {
  const rank = (n: number | null) => (n === null ? "–" : `#${n}`);
  return (
    <section className="hm-numbers" aria-label="Your numbers">
      <div className="hm-sec"><h2>Your numbers</h2><Link href={`/c/${id}/profile`}>My profile</Link></div>
      <dl className="card hm-nums">
        <div><dd>{mine.runs}</dd><dt>Runs</dt></div>
        <div><dd>{rank(mine.battingRank)}</dd><dt>Batting rank</dt></div>
        <div><dd>{mine.wickets}</dd><dt>Wickets</dt></div>
        <div><dd>{rank(mine.bowlingRank)}</dd><dt>Bowling rank</dt></div>
      </dl>
    </section>
  );
}

/* ---------- top scorers as a plain table, your row highlighted ---------- */
export function TopScorers({ id, rows, meId }: { id: string; rows: TopScorer[]; meId: string }) {
  if (rows.length === 0) return null;
  const short = shortNames(rows.map((r) => r.name));
  return (
    <section className="hm-top" aria-label="Top scorers">
      <div className="hm-sec"><h2>Top scorers</h2><Link href={`/c/${id}/leaderboard`}>All stats</Link></div>
      <div className="hm-tablebox">
        <table className="hm-table">
          <thead><tr><th scope="col">#</th><th scope="col">Player</th><th scope="col"><abbr title="Runs">R</abbr></th><th scope="col"><abbr title="Strike rate">SR</abbr></th><th scope="col"><abbr title="Wickets">W</abbr></th></tr></thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.userId} className={r.userId === meId ? "me" : undefined}>
                <td>{i + 1}</td>
                <td><span className="hm-who"><Shirt number={r.number} size="small" /><span><ShortLink href={`/c/${id}/players/${r.userId}`} name={r.name} short={short(r.name)} />{r.userId === meId && <i> you</i>}</span></span></td>
                <td><b>{r.runs}</b></td>
                <td>{r.strikeRate === null ? "–" : r.strikeRate.toFixed(1)}</td>
                <td>{r.wickets}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
