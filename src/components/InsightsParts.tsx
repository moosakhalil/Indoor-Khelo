// Records screen parts (server drawn): section chips, then records, unbeaten runs, partnerships and bowling by phase as tables.
// The figures come from communityRecords(), partnershipPairs() and bowlingByOver() in analytics.ts; this file only lays them out.
import "./ld.css";
import Link from "next/link";
import { IconPair } from "@/components/LdIcons";
import Shirt from "@/components/Shirt";
import { ShortLink, shortNames } from "@/components/R6Names";
import TeamBadge from "@/components/TeamBadge";
import WideTable from "@/components/WideTable";
import PairMore from "@/components/PairMore";
import { RECORD_KEY_OF } from "@/lib/shareCardData";
import { shortDate } from "@/lib/communityUi";
import "./standings.css";
import { BOWL_BY_OVER_MIN_BALLS, type OverBowlRow, type PairRow, type RecordLine } from "@/lib/analytics";

export type NumberOf = (userId: string) => number | null;

export function InsightsTabs({ communityId, tab, tabs }: { communityId: string; tab: string; tabs: readonly (readonly [string, string])[] }) {
  return (
    <nav className="ld-chips" aria-label="Records sections">
      {tabs.map(([k, label]) => (
        <Link key={k} href={`/c/${communityId}/insights?tab=${k}`} className={`ld-chip${tab === k ? " on" : ""}`} aria-current={tab === k ? "page" : undefined}>{label}</Link>
      ))}
    </nav>
  );
}

export function EmptyState({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <section className="card ld-empty dashed">
      <span className="ld-empty-ic" aria-hidden="true">{icon}</span>
      <b>{title}</b>
      <p className="muted small" style={{ margin: 0 }}>{children}</p>
    </section>
  );
}

const Name = ({ communityId, userId, name, short }: { communityId: string; userId: string; name: string; short?: string }) => <ShortLink href={`/c/${communityId}/players/${userId}`} className="st-name" name={name} short={short ?? name} />;

// One card for each record, with a Share button under it (cards in place of the old table, so no button is off the screen).
export function RecordTable({ lines, communityId, numberOf }: { lines: RecordLine[]; communityId: string; numberOf: NumberOf }) {
  return (
    <ul className="rec-list" aria-label="Community records">
      {lines.map((r) => (
        <li key={r.title} className={`rec-card${r.holder ? "" : " dim"}`}>
          <div className="rec-top">
            {r.holder && (r.userId ? <Shirt number={numberOf(r.userId)} size="small" /> : <TeamBadge name={r.holder} size="sm" />)}
            <div className="rec-who">
              <small>{r.title}</small>
              {!r.holder ? <b>Nobody yet</b> : r.userId ? <span><Name communityId={communityId} userId={r.userId} name={r.holder} /></span> : <b>{r.holder}</b>}
              <em>{r.detail}</em>
            </div>
            <b className="rec-fig">{r.figure}</b>
          </div>
          {r.holder && (
            <div className="rec-acts">
              {r.matchId && <Link href={`/c/${communityId}/matches/${r.matchId}/report`} className="rec-act">See the match</Link>}
              <Link href={`/c/${communityId}/insights/record?r=${RECORD_KEY_OF[r.title]}`} className="rec-act share" aria-label={`Share ${r.title}`}>Share</Link>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

export function StreakTable({ streaks }: { streaks: { team: string; length: number; now: number }[] }) {
  if (streaks.length < 2) return null;
  return (
    <section className="stack">
      <WideTable className="rec" keep={2} bar={<h2 className="rec-h">Unbeaten runs by team</h2>}>
        <table aria-label="Unbeaten runs by team">
          <thead><tr><th scope="col">#</th><th scope="col">Team</th><th scope="col">Longest</th><th scope="col">Now</th></tr></thead>
          <tbody>
            {streaks.map((s, i) => (
              <tr key={s.team}><td>{i + 1}</td><th scope="row"><span className="st-who"><TeamBadge name={s.team} size="sm" /><span className="gt-nm">{s.team}</span></span></th><td className="st-main">{s.length}</td><td>{s.now}</td></tr>
            ))}
          </tbody>
        </table>
      </WideTable>
      <p className="muted small" style={{ margin: 0 }}>Wins and ties in a row. A match with no result neither breaks nor extends a run. Guests are not in records.</p>
    </section>
  );
}

export function PairTable({ rows, communityId, numberOf, zone = "UTC" }: { rows: PairRow[]; communityId: string; numberOf: NumberOf; zone?: string }) {
  if (!rows.length) return <EmptyState icon={<IconPair size={26} />} title="No partnerships yet">No partnerships between members yet.</EmptyState>;
  const short = shortNames(rows.flatMap((p) => [p.nameA, p.nameB]));
  return (
    <ol className="pair-list" aria-label="Best partnerships">
      {rows.slice(0, 20).map((p, i) => (
        <li key={`${p.userIdA}${p.userIdB}`} className="pair-row">
          <span className="pair-rank">{i + 1}</span>
          <span className="pair-names">
            {([[p.userIdA, p.nameA], [p.userIdB, p.nameB]] as const).map(([userId, name]) => (
              <span key={userId} className="pair-mate"><Shirt number={numberOf(userId)} size="small" /><Name communityId={communityId} userId={userId} name={name} short={short(name)} /></span>
            ))}
          </span>
          <span className="pair-fig"><b>{p.runs}</b><small>off {p.balls}</small></span>
          <span className="pair-acts">
            <PairMore
              communityId={communityId} pair={p} shortA={short(p.nameA)} shortB={short(p.nameB)} numberA={numberOf(p.userIdA)} numberB={numberOf(p.userIdB)}
              dates={p.stands.map((s) => (s.when ? shortDate(new Date(s.when), zone) : ""))}
            />
            <Link href={`/c/${communityId}/insights/pair?a=${p.userIdA}&b=${p.userIdB}`} className="pair-btn share" aria-label={`Share ${short(p.nameA)} and ${short(p.nameB)} partnership`}>Share</Link>
          </span>
        </li>
      ))}
    </ol>
  );
}

export function BowlCard({ rows, title, communityId, numberOf }: { rows: OverBowlRow[]; title: string; communityId: string; numberOf: NumberOf }) {
  return (
    <section className="stack">
      {rows.length === 0 ? <><h2 className="rec-h">{title}</h2><p className="muted small" style={{ margin: 0 }}>No bowling by members yet.</p></> : (
        <WideTable className="st" keep={2} bar={<h2 className="rec-h">{title}</h2>}>
          <table aria-label={title}>
            <thead><tr><th scope="col">#</th><th scope="col">Bowler</th><th scope="col">Balls</th><th scope="col">Runs</th><th scope="col">Wkts</th><th scope="col">Econ</th></tr></thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.userId} className={r.ranked ? undefined : "dim"}>
                  <td>{r.ranked ? i + 1 : "–"}</td>
                  <td>
                    <span className="st-who">
                      <Shirt number={numberOf(r.userId)} size="small" />
                      <span><span className="gt-nm"><Name communityId={communityId} userId={r.userId} name={r.name} /></span>{!r.ranked && <small>needs {BOWL_BY_OVER_MIN_BALLS} balls to be ranked</small>}</span>
                    </span>
                  </td>
                  <td>{r.balls}</td><td>{r.runs}</td><td>{r.wickets}</td><td className="st-main">{r.economy === null ? "–" : r.economy.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </WideTable>
      )}
    </section>
  );
}
