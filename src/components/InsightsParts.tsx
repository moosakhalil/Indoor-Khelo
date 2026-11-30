// Records screen parts (server drawn): section chips, then records, unbeaten runs, partnerships and bowling by phase as tables.
// The figures come from communityRecords(), partnershipPairs() and bowlingByOver() in analytics.ts; this file only lays them out.
import "./ld.css";
import Link from "next/link";
import { IconPair } from "@/components/LdIcons";
import Shirt from "@/components/Shirt";
import { ShortLink, shortNames } from "@/components/R6Names";
import TeamBadge from "@/components/TeamBadge";
import WideTable from "@/components/WideTable";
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

export function RecordTable({ lines, communityId, numberOf }: { lines: RecordLine[]; communityId: string; numberOf: NumberOf }) {
  const short = shortNames(lines.filter((r) => r.holder && r.userId).map((r) => r.holder!));
  return (
    <WideTable className="rec">
      <table aria-label="Community records">
        <thead><tr><th scope="col">Record</th><th scope="col">Player or team</th><th scope="col">Figure</th><th scope="col">Detail</th><th scope="col">Match</th></tr></thead>
        <tbody>
          {lines.map((r) => (
            <tr key={r.title} className={r.holder ? undefined : "dim"}>
              <th scope="row">{r.title}</th>
              <td>
                {!r.holder ? "Nobody yet" : r.userId
                  ? <span className="st-who"><Shirt number={numberOf(r.userId)} size="small" /><Name communityId={communityId} userId={r.userId} name={r.holder} short={short(r.holder)} /></span>
                  : <span className="st-who"><TeamBadge name={r.holder} size="sm" />{r.holder}</span>}
              </td>
              <td className="st-main">{r.figure}</td>
              <td>{r.detail}</td>
              <td>{r.matchId ? <Link href={`/c/${communityId}/matches/${r.matchId}/report`} className="rec-go">See the match</Link> : "–"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </WideTable>
  );
}

export function StreakTable({ streaks }: { streaks: { team: string; length: number; now: number }[] }) {
  if (streaks.length < 2) return null;
  return (
    <section className="stack">
      <h2 className="rec-h">Unbeaten runs by team</h2>
      <WideTable className="rec">
        <table aria-label="Unbeaten runs by team">
          <thead><tr><th scope="col">#</th><th scope="col">Team</th><th scope="col">Longest</th><th scope="col">Now</th></tr></thead>
          <tbody>
            {streaks.map((s, i) => (
              <tr key={s.team}><td>{i + 1}</td><th scope="row"><span className="st-who"><TeamBadge name={s.team} size="sm" />{s.team}</span></th><td className="st-main">{s.length}</td><td>{s.now}</td></tr>
            ))}
          </tbody>
        </table>
      </WideTable>
      <p className="muted small" style={{ margin: 0 }}>Wins and ties in a row. A match with no result neither breaks nor extends a run. Guests are not in records.</p>
    </section>
  );
}

export function PairTable({ rows, communityId, numberOf }: { rows: PairRow[]; communityId: string; numberOf: NumberOf }) {
  if (!rows.length) return <EmptyState icon={<IconPair size={26} />} title="No partnerships yet">No partnerships between members yet.</EmptyState>;
  const short = shortNames(rows.flatMap((p) => [p.nameA, p.nameB]));
  return (
    <WideTable className="st">
      <table aria-label="Best partnerships">
        <thead><tr><th scope="col">#</th><th scope="col">Pair</th><th scope="col">Runs</th><th scope="col">Balls</th><th scope="col">Stands</th><th scope="col">Best</th><th scope="col">Match</th></tr></thead>
        <tbody>
          {rows.slice(0, 20).map((p, i) => (
            <tr key={`${p.userIdA}${p.userIdB}`}>
              <td>{i + 1}</td>
              <td>
                <span className="rec-pair">
                  <Shirt number={numberOf(p.userIdA)} size="small" /><Shirt number={numberOf(p.userIdB)} size="small" />
                  <span><Name communityId={communityId} userId={p.userIdA} name={p.nameA} short={short(p.nameA)} /> &amp; <Name communityId={communityId} userId={p.userIdB} name={p.nameB} short={short(p.nameB)} /></span>
                </span>
              </td>
              <td className="st-main">{p.runs}</td><td>{p.balls}</td><td>{p.partnerships}</td><td>{p.best}</td>
              <td><Link href={`/c/${communityId}/matches/${p.bestMatchId}/report`} className="rec-go">Best match</Link></td>
            </tr>
          ))}
        </tbody>
      </table>
    </WideTable>
  );
}

export function BowlCard({ rows, title, communityId, numberOf }: { rows: OverBowlRow[]; title: string; communityId: string; numberOf: NumberOf }) {
  return (
    <section className="stack">
      <h2 className="rec-h">{title}</h2>
      {rows.length === 0 ? <p className="muted small" style={{ margin: 0 }}>No bowling by members yet.</p> : (
        <WideTable className="st">
          <table aria-label={title}>
            <thead><tr><th scope="col">#</th><th scope="col">Bowler</th><th scope="col">Balls</th><th scope="col">Runs</th><th scope="col">Wkts</th><th scope="col">Econ</th></tr></thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.userId} className={r.ranked ? undefined : "dim"}>
                  <td>{r.ranked ? i + 1 : "–"}</td>
                  <td>
                    <span className="st-who">
                      <Shirt number={numberOf(r.userId)} size="small" />
                      <span><Name communityId={communityId} userId={r.userId} name={r.name} />{!r.ranked && <small>needs {BOWL_BY_OVER_MIN_BALLS} balls to be ranked</small>}</span>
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
