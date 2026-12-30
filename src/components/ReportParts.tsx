// Phase 6 and Phase D3: the pieces of a finished match's report. Server components (no hooks); the few things that react to a
// tap live in ReportClient.tsx. The same pieces draw the member report and the public report: `communityId === null` means the
// public view (no links into the community, nothing the public page did not show before).
import Link from "next/link";
import PdfActions from "@/components/PdfActions";
import { OversChart, WinView, WormView } from "@/components/ReportCharts";
import { BallBubble, BallsView, InningsTabs, PomSheet, type BallRow, type InningsGroup } from "@/components/ReportClient";
import { AwardTags } from "@/components/Awards";
import { AwardIcons } from "@/components/AwardIcons";
import { Strip } from "@/components/Dk";
import { You, shortNames } from "@/components/R6Names";
import RpIcon, { type RpIconName } from "@/components/RpIcons";
import Shirt from "@/components/Shirt";
import TeamBadge from "@/components/TeamBadge";
import WideTable from "@/components/WideTable";
import { dismissalText, economy, oversText, runRate, strikeRate, totalExtras } from "@/lib/engine/engine";
import type { BallRecord, InningsState, MatchState, Side } from "@/lib/engine/types";
import type { CorrectionRecord } from "@/lib/corrections";
import { formatWhen } from "@/lib/matchRules";
import { POM_POINTS, computeMatchStats, matchFigures, oversSummary, partnershipsOf } from "@/lib/stats";
import { initials } from "@/lib/validation";
import "./rp.css";
import "./r6.css";

type Common = { m: MatchState; communityId: string | null; matchId?: string };   // null = public view: no links into the community

/** The eight tabs of the report, in order. The same on the member page and the public page. */
export const REPORT_TABS = [["summary", "Summary"], ["scorecard", "Scorecard"], ["balls", "Balls"], ["overs", "Overs"], ["stats", "Stats"], ["worm", "Worm"], ["win", "Chance"], ["changes", "Changes"]] as const;
export type ReportTab = (typeof REPORT_TABS)[number][0];
export const reportTab = (raw: string | undefined): ReportTab => (REPORT_TABS.find(([k]) => k === raw)?.[0] ?? "summary");

/**
 * A shirt number is new on the public page (it showed names only before). It is shown because every player is a gold shirt
 * (locked design rule). Set this to false to leave shirts off the public page again; nothing else needs to change.
 */
export const PUBLIC_SHIRT_NUMBERS = true;

const side = (m: MatchState, s: Side) => m.sides[s - 1];

/* ---------- people ---------- */
export function PlayerName({ m, id, communityId, matchId, short }: { m: MatchState; id: string; communityId: string | null; matchId?: string; short?: (full: string) => string }) {
  const p = m.players[id];
  if (!p) return <>Player</>;
  const shown = short ? short(p.name) : p.name;
  const full = shown === p.name ? {} : { "aria-label": p.name, title: p.name };
  if (p.userId && communityId) return <Link href={`/c/${communityId}/players/${p.userId}${matchId ? `?match=${matchId}` : ""}`} className="rp-plink pl" {...full}>{shown}</Link>;
  return <><span title={shown === p.name ? undefined : p.name}>{shown}</span>{p.kind === "guest" && <span className="rp-guest">Guest</span>}</>;
}

/** The short names of everyone in this match (kept full where two would read the same). */
const shortsOf = (m: MatchState) => shortNames(Object.values(m.players).map((p) => p.name));

/** The gold shirt of a player (grey and a dash for a guest). Nothing at all on the public page when PUBLIC_SHIRT_NUMBERS is off. */
export function PlayerShirt({ m, id, size = "small", communityId }: { m: MatchState; id: string; size?: "small" | "normal"; communityId: string | null }) {
  const p = m.players[id];
  if (!p || (communityId === null && !PUBLIC_SHIRT_NUMBERS)) return null;
  return <Shirt number={p.kind === "guest" ? null : p.number} size={size} label={p.kind === "guest" ? "Guest, no shirt number" : p.number === null ? "No shirt number" : `Shirt number ${p.number}`} />;
}

/* ---------- the score header on top of every tab ---------- */
type Status = { word: string; tone: "green" | "blue" | "red" | "grey" };
function statusOf(m: MatchState): Status {
  switch (m.result?.kind) {
    case "tie": return { word: "Tied", tone: "blue" };
    case "abandoned": return { word: "Abandoned", tone: "red" };
    case "no_result": return { word: "No result", tone: "grey" };
    default: return { word: "Completed", tone: "green" };
  }
}

export function ScoreHeader({ m, whenText, venue, overs, mySide }: { m: MatchState; whenText: string; venue?: string | null; overs: number; mySide?: Side | null }) {
  const st = statusOf(m);
  const regular = m.innings.filter((i) => !i.superOver);
  const bpo = m.rules.ballsPerOver;
  const kind = m.result?.kind;
  const rows: { side: Side; score: InningsState | null }[] = regular.length ? regular.map((i) => ({ side: i.batting, score: i })) : ([1, 2] as Side[]).map((s) => ({ side: s, score: null }));
  const decided = kind === "win" || kind === "innings";
  return (
    <section className="rp-head" aria-label="Result">
      <div className="rp-head-meta">
        <span className={`rp-status ${st.tone}`}>{st.word}</span>
        <span className="muted small">{overs} overs · {whenText}{venue ? ` · ${venue}` : ""}</span>
      </div>
      <div className="rp-teams">
        {rows.map(({ side: s, score }) => {
          const won = decided && m.result?.winner === s;
          const me = mySide === s;
          return (
            <div key={s} className={`rp-team${won ? " won" : ""}${me ? " me" : ""}`}>
              <TeamBadge name={side(m, s)} size="sm" />
              <span className="rp-team-name">
                <b>{side(m, s)}</b>
                {won && <><RpIcon name="trophy" size={15} className="rp-trophy" /><span className="rp-sr"> (won)</span></>}
                {me && <small className="rp-mine">Your team</small>}
              </span>
              {score ? (
                <span className="rp-team-score" aria-label={`${score.runs} for ${score.wickets} in ${oversText(score.legalBalls, bpo)} overs`}>
                  <b className="score-num rp-score">{score.runs}/{score.wickets}</b>
                  <small>{oversText(score.legalBalls, bpo)}</small>
                </span>
              ) : <span className="muted small">No score</span>}
            </div>
          );
        })}
      </div>
      {m.result && <p className={`rp-result ${kind === "tie" ? "tie" : decided ? "win" : "neutral"}`} role="status">{!decided && <RpIcon name={kind === "tie" ? "equal" : "info"} size={15} />} <b>{m.result.text}</b></p>}
      {m.toss && <p className="muted small rp-toss">{side(m, m.toss.winner)} won the toss and chose to {m.toss.decision}</p>}
    </section>
  );
}

/* ---------- Player of the Match ---------- */
export function PomCard({ m, communityId, matchId, compact }: Common & {
  /** On the match page: the winner and points only, with the reasons folded under "Why this player". */
  compact?: boolean;
}) {
  const { pom, players } = computeMatchStats(m);
  if (!pom || pom.winners.length === 0) {   // (no winners: points level and nobody to separate them; shown as no award rather than an empty card)
    return (
      <section className="rp-card rp-pom-none">
        <span className="rp-empty-ic small"><RpIcon name="trophy" size={22} /></span>
        <div>
          <b>Player of the Match</b>
          <p className="muted small" style={{ margin: "2px 0 0" }}>{m.result?.kind === "abandoned" ? "An abandoned match has no Player of the Match." : "No Player of the Match for this result."}</p>
        </div>
      </section>
    );
  }
  const winners = players.filter((p) => pom.winners.includes(p.entryId));
  const why = (id: string) => (
    <div className="rp-chips">
      {(pom.breakdown[id] ?? []).map((x, i) => <span key={i} className="rp-chip">{x.label} <b>{x.points > 0 ? "+" : ""}{x.points}</b></span>)}
    </div>
  );
  const foot = (
    <div className="rp-pom-foot">
      <p className="small"><b>Top three:</b> {pom.top.map((t, i) => `${i + 1}. ${t.name} ${t.points}`).join(" · ")}</p>
      <p className="muted small">Worked out from the balls scored. Nobody picks the winner.</p>
      <div style={{ marginTop: 8 }}>
        <PomSheet>
          <p className="muted small" style={{ margin: "0 0 8px" }}>The app adds up points from the balls scored in this match. Nobody picks the winner.</p>
          <dl className="rp-rules">
            <div><dt>Batting runs</dt><dd>{POM_POINTS.run} per run</dd></div>
            <div><dt>Boundaries</dt><dd>+{POM_POINTS.four} per four, +{POM_POINTS.six} per six</dd></div>
            <div><dt>Strike-rate bonus</dt><dd>6 or more balls faced: 120+ +3, 150+ +6, 200+ +10</dd></div>
            <div><dt>Wickets</dt><dd>{POM_POINTS.wicket} each (not run-outs)</dd></div>
            <div><dt>Dot balls</dt><dd>+{POM_POINTS.dot} each</dd></div>
            <div><dt>Maidens</dt><dd>+{POM_POINTS.maiden} each</dd></div>
            <div><dt>Economy bonus</dt><dd>1 over or more: 6 or less +6, 4 or less +12</dd></div>
            <div><dt>Fielding</dt><dd>+{POM_POINTS.fielding} per catch, stumping or run-out</dd></div>
            <div><dt>Winning side</dt><dd>+{POM_POINTS.win} (+{POM_POINTS.tie} each in a tie)</dd></div>
          </dl>
          <p className="small" style={{ margin: "10px 0 4px" }}><b>Top three:</b> {pom.top.map((t, i) => `${i + 1}. ${t.name} ${t.points}`).join(" · ")}</p>
          <p className="muted small" style={{ margin: 0 }}>If points are level: the player on the winning side, then more runs, then more wickets, then the better economy. If still level, the award is shared. If the match is corrected later, the award is worked out again by itself.</p>
        </PomSheet>
      </div>
    </div>
  );
  return (
    <div className="r6-pom">
      <section className="rp-card rp-pom" aria-label="Player of the Match">
        {winners.map((w) => {
          const p = m.players[w.entryId];
          return (
            <div key={w.entryId} className="rp-pom-win">
              <div className="rp-pom-top">
                {p && (communityId !== null || PUBLIC_SHIRT_NUMBERS) && <Shirt number={p.kind === "guest" ? null : p.number} size="small" label={`${p.name}, ${p.kind === "guest" ? "guest" : p.number === null ? "no shirt number" : `shirt number ${p.number}`}`} />}
                <div className="grow">
                  <small className="muted">Player of the Match{winners.length > 1 ? " (shared)" : ""} · {side(m, w.side)}</small>
                  <b className="rp-pom-name"><PlayerName m={m} id={w.entryId} communityId={communityId} matchId={matchId} /><AwardTags pom={1} series={0} /></b>
                  {p?.kind === "guest" && <small className="muted">Guest (shown here; not counted in a career unless linked)</small>}
                </div>
                <div className="rp-pom-pts">
                  <span className="rp-sr">{w.points} points</span>
                  <span aria-hidden="true"><b className="score-num">{w.points}</b><small>pts</small></span>
                </div>
              </div>
              {!compact && why(w.entryId)}
            </div>
          );
        })}
        {!compact && foot}
      </section>
      {compact && (
        <details className="rp-more rp-why">
          <summary>Why this player</summary>
          {winners.map((w) => <div key={w.entryId}>{why(w.entryId)}</div>)}
          {foot}
        </details>
      )}
    </div>
  );
}

/* ---------- small shared pieces ---------- */
function Tiles({ m }: { m: MatchState }) {
  const f = matchFigures(m);
  const extras = f.extras.wide + f.extras.noball + f.extras.bye + f.extras.legbye + f.extras.penalty;
  return <Strip label="Match figures" items={[[f.fours, "Fours"], [f.sixes, "Sixes"], [`${f.dotPercent}%`, "Dot balls"], [extras, "Extras"]]} />;
}

/** A small table of players: rank, shirt and short name (opens the player) and the figures. */
function PlayerTable({ m, communityId, matchId, label, who, head, rows, pom, meId, bar }: Common & { bar?: React.ReactNode; label: string; who: string; head: string[]; rows: { id: string; cells: React.ReactNode[] }[]; pom?: ReadonlySet<string>; meId?: string | null }) {
  if (!rows.length) return null;
  return (
    <WideTable className="r6-tbl r6-lead" keep={2} bar={bar}>
      <table className="rp-tbl" aria-label={label}>
        <thead><tr><th scope="col">#</th><th scope="col">{who}</th>{head.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.id} className={meId === r.id ? "me" : undefined}>
              <td>{i + 1}</td>
              <td><div className="rp-who"><PlayerShirt m={m} id={r.id} communityId={communityId} /><span className="gt-nm"><b><PlayerName m={m} id={r.id} communityId={communityId} matchId={matchId} />{meId === r.id && <You />}</b>{pom?.has(r.id) && <AwardIcons pom={1} series={0} />}</span></div></td>
              {r.cells.map((c, k) => <td key={k}>{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </WideTable>
  );
}

function Performers({ m, communityId, matchId, meId }: Common & { meId?: string | null }) {
  const f = matchFigures(m), bpo = m.rules.ballsPerOver;
  const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
  return (
    <>
      <PlayerTable bar={<h2 className="r6-sec">Top batters</h2>} m={m} communityId={communityId} matchId={matchId} meId={meId} label="Top batters" who="Batter" head={["R", "B"]}
        rows={f.topBatters.map((p) => ({ id: p.entryId, cells: [<b key="r">{sum(p.bat.map((x) => x.runs))}</b>, sum(p.bat.map((x) => x.balls))] }))} />
      <PlayerTable bar={<h2 className="r6-sec">Top bowlers</h2>} m={m} communityId={communityId} matchId={matchId} meId={meId} label="Top bowlers" who="Bowler" head={["O", "R", "W"]}
        rows={f.topBowlers.map((p) => ({ id: p.entryId, cells: [oversText(sum(p.bowl.map((x) => x.balls)), bpo), sum(p.bowl.map((x) => x.runs)), <b key="w">{sum(p.bowl.map((x) => x.wickets))}</b>] }))} />
    </>
  );
}

/* ---------- Summary ---------- */
export function SummaryTab({ m, communityId, matchId, scorers, createdBy, showResult = true, meId, after }: Common & {
  scorers: { name: string; balls: number }[]; createdBy: string | null; showResult?: boolean;
  /** The viewer's entry in this match (member report only). */
  meId?: string | null;
  /** Drawn between the folded points and the "Created by" line (the share fold of the member report). */
  after?: React.ReactNode;
}) {
  const { players, pom } = computeMatchStats(m);
  const winners = new Set(pom?.winners ?? []);
  const ranked = [...players].sort((a, b) => b.points - a.points || a.name.localeCompare(b.name));
  return (
    <div className="stack">
      {showResult && m.result && <div className="banner green" role="status"><b style={{ fontSize: "1.05rem" }}>{m.result.text}</b></div>}
      <PomCard m={m} communityId={communityId} matchId={matchId} compact />
      <Tiles m={m} />
      <Performers m={m} communityId={communityId} matchId={matchId} meId={meId} />
      {ranked.length > 0 && (
        <details className="rp-more">
          <summary>All player points</summary>
          <PlayerTable m={m} communityId={communityId} matchId={matchId} meId={meId} label="All player points" who="Player" head={["Pts"]} pom={winners}
            rows={ranked.map((p) => ({ id: p.entryId, cells: [<b key="p">{p.points}</b>] }))} />
        </details>
      )}
      {after}
      <p className="rp-by muted small">
        Created by <b>{createdBy ?? "—"}</b>
        {scorers.length > 0 && <> · Scored by <b>{scorers.map((s) => `${s.name} (${s.balls} ball${s.balls === 1 ? "" : "s"})`).join(", ")}</b></>}
      </p>
    </div>
  );
}

/* ---------- Scorecard ---------- */
function InningsCard({ m, inn, communityId, matchId, pom, meId }: { m: MatchState; inn: InningsState; communityId: string | null; matchId?: string; pom: ReadonlySet<string>; meId?: string | null }) {
  // a dot: a legal ball faced with no runs off the bat
  const dots = (id: string) => inn.balls.filter((r) => r.striker === id && r.counted && r.batRuns === 0).length;
  const bpo = m.rules.ballsPerOver;
  const team = side(m, inn.batting);
  const batted = Object.values(inn.batters).sort((a, b) => a.order - b.order);
  const dnb = Object.values(m.players).filter((p) => p.side === inn.batting && !inn.batters[p.id] && !m.gone[p.id]);
  const bowlers = Object.values(inn.bowlers);
  const label = inn.superOver ? "Super over" : `Innings ${inn.index + 1}`;
  const name = inn.superOver ? `Super over: ${team}` : `${team}, innings ${inn.index + 1}`;
  const short = shortsOf(m);
  // the bowler's dot balls, fours and sixes given (members only: the shared report keeps the columns it had)
  const stats = communityId === null ? null : computeMatchStats(m).players;
  const given = (id: string) => stats?.find((p) => p.entryId === id)?.bowl.find((x) => x.innings === inn.index);
  return (
    <section className="rp-innings">
      <p className="rp-inn-meta">{inn.superOver ? <span className="rp-so">Super over</span> : label} · run rate {runRate(inn, bpo).toFixed(2)}</p>
      <div className="rp-inn-head">
        <TeamBadge name={team} size="sm" />
        <div className="rp-inn-title"><b>{team}</b></div>
        <div className="rp-inn-score"><b className="score-num">{inn.runs}/{inn.wickets}</b> <small className="muted">{oversText(inn.legalBalls, bpo)} ov</small></div>
      </div>
      <WideTable className="r6-tbl r6-card" keep={1}>
        <table className="rp-tbl" aria-label={`${name} batting`}>
          <thead><tr><th scope="col">Batter</th><th scope="col">R</th><th scope="col">B</th><th scope="col">4s</th><th scope="col">6s</th><th scope="col">0s</th><th scope="col">SR</th></tr></thead>
          <tbody>
            {batted.map((b) => (
              <tr key={b.id} className={meId === b.id ? "me" : undefined}>
                <td>
                  <div className="rp-who">
                    <PlayerShirt m={m} id={b.id} communityId={communityId} />
                    <span className="gt-nm"><b><PlayerName m={m} id={b.id} communityId={communityId} matchId={matchId} />{b.status === "batting" && <span className="rp-star" aria-hidden="true">*</span>}{meId === b.id && <You />}{pom.has(b.id) && <AwardIcons pom={1} series={0} />}</b><small className="muted">{dismissalText(m, b)}</small></span>
                  </div>
                </td>
                <td className={b.runs >= 30 ? "hi" : undefined}><b>{b.runs}</b></td><td>{b.balls}</td><td>{b.fours}</td><td>{b.sixes}</td><td>{dots(b.id)}</td><td>{strikeRate(b).toFixed(1)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </WideTable>
      {dnb.length > 0 && <p className="muted small rp-line">Did not bat: {dnb.map((p) => p.name).join(", ")}</p>}
      <p className="small rp-line"><span className="muted">Extras</span> <b>{totalExtras(inn)}</b> <span className="muted">(wides {inn.extras.wide}, no balls {inn.extras.noball}, byes {inn.extras.bye}, leg-byes {inn.extras.legbye}, penalty {inn.extras.penalty})</span></p>
      {inn.fow.length > 0 && (
        <p className="muted small rp-line">Fall of wickets: {inn.fow.map((w, i) => <span key={w.n}>{i > 0 && ", "}{w.n}-{w.runs} (<PlayerName m={m} id={w.player} communityId={communityId} matchId={matchId} short={short} />, {w.over})</span>)}</p>
      )}
      <WideTable className="r6-tbl r6-lead r6-one" keep={1}>
        <table className="rp-tbl" aria-label={`${name} bowling`}>
          <thead><tr><th scope="col">Bowler</th><th scope="col">O</th><th scope="col">M</th><th scope="col">R</th><th scope="col">W</th>{stats && <><th scope="col">0s</th><th scope="col">4s</th><th scope="col">6s</th></>}<th scope="col">Econ</th></tr></thead>
          <tbody>
            {bowlers.map((b) => {
              const g = given(b.id);
              return (
                <tr key={b.id} className={meId === b.id ? "me" : undefined}>
                  <td><div className="rp-who"><PlayerShirt m={m} id={b.id} communityId={communityId} /><span className="gt-nm"><b><PlayerName m={m} id={b.id} communityId={communityId} matchId={matchId} />{meId === b.id && <You />}</b></span></div></td>
                  <td>{oversText(b.legalBalls, bpo)}</td><td>{b.maidens}</td><td>{b.runs}</td><td className={b.wickets > 0 ? "hi" : undefined}><b>{b.wickets}</b></td>
                  {stats && <><td>{g?.dots ?? "–"}</td><td>{g?.fours ?? "–"}</td><td>{g?.sixes ?? "–"}</td></>}
                  <td>{economy(b, bpo).toFixed(1)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </WideTable>
    </section>
  );
}

function PartnershipCard({ m, inn, communityId, matchId }: { m: MatchState; inn: InningsState; communityId: string | null; matchId?: string }) {
  const parts = partnershipsOf(inn);
  if (!parts.length) return null;
  const max = Math.max(1, ...parts.map((p) => p.runs));
  const best = Math.max(...parts.map((p) => p.runs));
  return (
    <section>
      <b className="rp-sr">Partnerships: {inn.superOver ? "super over" : `innings ${inn.index + 1}`}</b>
      <ul className="rp-parts">
        {parts.map((p, i) => (
          <li key={i}>
            <div className="rp-part-top">
              <span><PlayerName m={m} id={p.a} communityId={communityId} matchId={matchId} />{p.b && <> &amp; <PlayerName m={m} id={p.b} communityId={communityId} matchId={matchId} /></>}</span>
              <b>{p.runs} <small className="muted">({p.balls})</small></b>
            </div>
            <span className="rp-bar" aria-hidden="true"><span className={p.runs === best && best > 0 ? "gold" : ""} style={{ width: `${Math.max(3, (p.runs * 100) / max)}%` }} /></span>
          </li>
        ))}
      </ul>
    </section>
  );
}

const inningsTab = (m: MatchState, i: InningsState) => `${i.superOver ? "Super over · " : ""}${side(m, i.batting)} ${i.runs}/${i.wickets}`;
/** The words on an innings tab: the team's initials, as drawn (the full names when both teams share them). */
const shortTab = (m: MatchState, team: string, score: string, superOver: boolean) => `${superOver ? "Super over · " : ""}${initials(m.sides[0]) === initials(m.sides[1]) ? team : initials(team)} ${score}`;
const tabOf = (m: MatchState, i: InningsState) => ({ label: shortTab(m, side(m, i.batting), `${i.runs}/${i.wickets}`, !!i.superOver), name: inningsTab(m, i) });

/** One innings at a time, as a cricket score site does. */
export function ScorecardTab({ m, communityId, matchId, meId }: Common & { meId?: string | null }) {
  const pom = new Set(computeMatchStats(m).pom?.winners ?? []);
  const one = (inn: InningsState) => (
    <div className="stack">
      <InningsCard m={m} inn={inn} communityId={communityId} matchId={matchId} pom={pom} meId={meId} />
      {partnershipsOf(inn).length > 0 && (
        <details className="rp-more"><summary>Partnerships</summary><PartnershipCard m={m} inn={inn} communityId={communityId} matchId={matchId} /></details>
      )}
    </div>
  );
  if (m.innings.length < 2) return m.innings[0] ? one(m.innings[0]) : null;
  return <InningsTabs tabs={m.innings.map((i) => ({ key: `inn${i.index}`, ...tabOf(m, i), content: one(i) }))} />;
}

/* ---------- Ball by ball ---------- */
function kindOf(b: BallRecord): BallRow["kind"] {
  if (b.wicket) return "wicket";
  if (b.extra) return "extra";
  if (b.batRuns === 6) return "six";
  if (b.batRuns === 4) return "four";
  return b.teamRuns === 0 ? "dot" : "run";
}

/** The balls of every innings, grouped by over (exported so the grouping can be tested). */
export function ballGroups(m: MatchState): InningsGroup[] {
  return m.innings.map((inn) => {
    const byOver = new Map<number, BallRecord[]>();
    for (const b of inn.balls) (byOver.get(b.over) ?? byOver.set(b.over, []).get(b.over)!).push(b);
    return {
      key: `i${inn.index}`,
      label: inn.superOver ? "SUPER OVER" : `INNINGS ${inn.index + 1}`,
      team: side(m, inn.batting),
      score: `${inn.runs}/${inn.wickets}`,
      overs: Array.from(byOver.entries()).sort((a, b) => a[0] - b[0]).map(([over, balls]) => ({
        key: `i${inn.index}o${over}`,
        number: over + 1,
        bowler: m.players[balls[0]!.bowler]?.name ?? "Bowler",
        runs: balls.reduce((a, b) => a + b.teamRuns, 0),
        wickets: balls.filter((b) => b.wicket).length,
        balls: balls.map((b) => ({
          id: b.eventId, label: b.label, text: b.text, over: b.over, ball: b.ball, kind: kindOf(b),
          boundary: (b.extra === null || b.extra === "noball") && (b.batRuns === 4 || b.batRuns === 6), extra: b.extra !== null, wicket: b.wicket,
        })),
      })),
    };
  });
}

/** Every delivery in order, grouped by over, with the over and ball, who bowled to whom and what happened. */
export function BallsTab({ m, communityId, matchId }: Common & { matchId: string }) {
  const short = shortsOf(m);
  const groups = ballGroups(m).map((g, i) => ({
    ...g, tab: shortTab(m, g.team, g.score, !!m.innings[i]?.superOver),
    overs: g.overs.map((o) => ({ ...o, short: short(o.bowler) })),
  }));
  return (
    <div className="stack">
      <BallsView innings={groups} communityId={communityId} matchId={matchId} />
      {communityId && <p className="muted small" style={{ margin: 0 }}>Every delivery, in order. Spotted a mistake? Tap the pencil on that ball: any member can, and the change is logged with their name.</p>}
    </div>
  );
}

/* ---------- Over by over ---------- */
export function OversTab({ m, communityId = null, matchId }: { m: MatchState; communityId?: string | null; matchId?: string }) {
  const all = oversSummary(m);
  const one = (inn: InningsState) => {
    let total = 0;
    const groups = ballGroups(m).find((g) => g.key === `i${inn.index}`)!;
    const overs = all.filter((o) => o.innings === inn.index);
    return (
      <div className="stack">
        <OversChart team={side(m, inn.batting)} overs={overs} />
        <WideTable className="r6-tbl r6-lead" keep={2}>
          <table className="rp-tbl rp-overtbl" aria-label={`Overs, ${inningsTab(m, inn)}`}>
            <thead><tr><th scope="col"><abbr title="Over">Ov</abbr></th><th scope="col">Bowler</th><th scope="col">R</th><th scope="col">W</th><th scope="col">Total</th><th scope="col">Balls</th></tr></thead>
            <tbody>
              {overs.map((o) => {
                total += o.runs;
                const balls = groups.overs.find((g) => g.number === o.over + 1)?.balls ?? [];
                return (
                  <tr key={o.over} aria-label={`Over ${o.over + 1}`}>
                    <td>{o.over + 1}</td><td><span className="gt-nm"><PlayerName m={m} id={o.bowler} communityId={communityId} matchId={matchId} /></span></td><td><b>{o.runs}</b></td>
                    <td className={o.wickets ? "rp-wk" : undefined}>{o.wickets}</td><td>{total}</td>
                    <td><span className="rp-overballs">{balls.map((b) => <BallBubble key={b.id} b={b} />)}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </WideTable>
      </div>
    );
  };
  if (m.innings.length < 2) return m.innings[0] ? one(m.innings[0]) : null;
  return <InningsTabs tabs={m.innings.map((i) => ({ key: `ov${i.index}`, ...tabOf(m, i), content: one(i) }))} />;
}

/* ---------- Match stats ---------- */
export function StatsTab({ m, communityId, matchId, meId }: Common & { meId?: string | null }) {
  const f = matchFigures(m);
  const bpo = m.rules.ballsPerOver;
  const sides = [1, 2] as const;
  const of = (s: Side) => m.innings.filter((i) => !i.superOver && i.batting === s);
  const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
  const figures = sides.map((s) => {
    const inns = of(s), balls = inns.flatMap((i) => i.balls), legal = balls.filter((b) => b.counted);
    const bat = balls.filter((b) => b.extra === null || b.extra === "noball");
    const runs = sum(inns.map((i) => i.runs)), faced = sum(inns.map((i) => i.legalBalls));
    const dots = legal.filter((b) => b.teamRuns === 0).length;
    const extra = (k: "wide" | "noball" | "bye" | "legbye" | "penalty") => sum(inns.map((i) => i.extras[k]));
    return {
      score: inns.map((i) => `${i.runs}/${i.wickets}`).join(" & ") || "–", overs: oversText(faced, bpo), rate: faced ? ((runs * bpo) / faced).toFixed(2) : "–",
      fours: bat.filter((b) => b.batRuns === 4).length, sixes: bat.filter((b) => b.batRuns === 6).length, dots, dotPct: legal.length ? `${Math.round((dots * 100) / legal.length)}%` : "–",
      extras: sum(inns.map(totalExtras)), wide: extra("wide"), noball: extra("noball"), bye: extra("bye"), legbye: extra("legbye"), penalty: extra("penalty"),
    };
  });
  const table = (label: string, rows: [string, keyof (typeof figures)[number]][]) => (
    <WideTable className="r6-tbl" keep={1}>
      <table className="rp-tbl rp-cmp" aria-label={label}>
        <thead><tr><th scope="col">Measure</th>{sides.map((s) => <th key={s} scope="col">{side(m, s)}</th>)}</tr></thead>
        <tbody>{rows.map(([name, key]) => <tr key={name}><td>{name}</td>{figures.map((x, i) => <td key={i}>{x[key]}</td>)}</tr>)}</tbody>
      </table>
    </WideTable>
  );
  return (
    <div className="stack">
      <Tiles m={m} />
      {table("The teams side by side", [["Score", "score"], ["Overs", "overs"], ["Run rate", "rate"], ["Fours", "fours"], ["Sixes", "sixes"], ["Dot balls", "dots"], ["Dot ball %", "dotPct"], ["Extras", "extras"]])}
      <details className="rp-more">
        <summary>Extras in detail</summary>
        {table("Extras in detail", [["Wides", "wide"], ["No balls", "noball"], ["Byes", "bye"], ["Leg-byes", "legbye"], ["Penalty", "penalty"]])}
      </details>
      <details className="rp-more">
        <summary>Best partnerships</summary>
        <WideTable className="r6-tbl r6-wrap">
          <table className="rp-tbl r6-pairs" aria-label="Best partnerships">
            <thead><tr><th scope="col">#</th><th scope="col">Partnership</th><th scope="col">Runs</th><th scope="col">Balls</th></tr></thead>
            <tbody>
              {f.bestPartnerships.map((x, i) => (
                <tr key={i}>
                  <td>{i + 1}</td>
                  <td><PlayerName m={m} id={x.a} communityId={communityId} matchId={matchId} />{x.b && <> &amp; <PlayerName m={m} id={x.b} communityId={communityId} matchId={matchId} /></>}</td>
                  <td><b>{x.runs}</b></td><td>{x.balls}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </WideTable>
      </details>
      <details className="rp-more">
        <summary>Top batters and bowlers</summary>
        <div className="stack"><Performers m={m} communityId={communityId} matchId={matchId} meId={meId} /></div>
      </details>
    </div>
  );
}

/* ---------- Worm and Win chance (drawn in ReportCharts) ---------- */
export function WormPanel({ m }: { m: MatchState }) { return <WormView m={m} />; }
export function WinPanel({ m }: { m: MatchState }) { return <WinView m={m} />; }

/* ---------- Changes ---------- */
const CORRECTED = "A delivery was corrected";

function iconFor(m: MatchState, text: string): RpIconName {
  if (/^A delivery was corrected/.test(text)) return "pencil";
  if (/^Match started/.test(text)) return "flag";
  if (/^(Innings|Super over)/.test(text)) return "bat";
  if (/ joined /.test(text)) return "userplus";
  if (/^Match (paused|resumed)/.test(text)) return "pause";
  if (m.result && text === m.result.text) return m.result.kind === "win" || m.result.kind === "innings" ? "trophy" : "info";
  return "dot";
}

function Correction({ c, tz, by }: { c: CorrectionRecord; tz?: string; by?: string | null }) {
  const saved = tz && c.at ? when(c.at, tz) : "";
  return (
    <section className="rp-card rp-corr" aria-label="Correction">
      <span className="rp-corr-tag">Correction</span>
      {c.ballText && <p className="rp-corr-ball"><b>{c.inningsLabel ? `${c.inningsLabel} · ` : ""}{c.ballText}</b></p>}
      {c.changes.length === 0 && <p className="rp-corr-ba"><span className="muted">Was</span> {c.before} <RpIcon name="swap" size={14} /> <span className="muted">Now</span> <b>{c.after}</b></p>}
      {(c.changes.length > 0 || c.scores.length > 0 || (c.resultBefore && c.resultAfter && c.resultBefore !== c.resultAfter) || c.pomBefore !== c.pomAfter) && (
        <WideTable className="r6-tbl r6-wrap" keep={1}>
          <table className="rp-tbl rp-corr-tbl" aria-label="What the correction changed">
            <thead><tr><th scope="col">Field</th><th scope="col">Was</th><th scope="col">Now</th></tr></thead>
            <tbody>
              {[
                ...c.changes.map((x) => [x.label, x.from, x.to] as const),
                ...c.scores.map((x) => [x.label, x.before, x.after] as const),
                ...(c.resultBefore && c.resultAfter && c.resultBefore !== c.resultAfter ? [["Result", c.resultBefore, c.resultAfter] as const] : []),
                ...(c.pomBefore !== c.pomAfter ? [["Player of the Match", c.pomBefore ?? "none", c.pomAfter ?? "none"] as const] : []),
              ].map(([label, was, now], i) => <tr key={i}><td>{label}</td><td>{was}</td><td><b>{now}</b></td></tr>)}
            </tbody>
          </table>
        </WideTable>
      )}
      <p className="muted small rp-corr-why">{[c.reason ? `Reason: ${c.reason}` : "", by ? `by ${by}` : "", saved ? `Saved ${saved}` : ""].filter(Boolean).join(" · ")}</p>
    </section>
  );
}

function when(iso: string, tz: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : formatWhen(d, tz);
}

/**
 * The match log: what happened, who did it, and every correction made after the match. `corrections` (member report only)
 * adds what each correction changed (drawn above the list); without it the list is the plain log, exactly the facts the
 * public report always showed.
 */
export function ChangesTab({ m, corrections, tz }: { m: MatchState; corrections?: CorrectionRecord[]; tz?: string }) {
  let next = 0;
  const details: { c: CorrectionRecord; by?: string | null }[] = [];
  for (const t of m.timeline) {
    if (!t.text.startsWith(CORRECTED) || !corrections) continue;
    const c = corrections[next++];
    if (c) details.push({ c, by: t.by });
  }
  return (
    <div className="stack">
      <h2 className="rp-sr">Changes during the match, and corrections after it</h2>
      {details.map((d, i) => <Correction key={i} c={d.c} tz={tz} by={d.by} />)}
      {m.timeline.length === 0 ? <p className="rp-info">Nothing was changed.</p> : (
        <ol className="rp-tl">
          {m.timeline.map((t, i) => {
            const isCorr = t.text.startsWith(CORRECTED);
            const shownTime = tz && !isCorr && t.at ? when(t.at, tz) : "";
            return (
              <li key={i} className={`rp-tl-item${isCorr ? " corr" : ""}`}>
                <span className="rp-tl-ic"><RpIcon name={iconFor(m, t.text)} size={16} /></span>
                <div className="rp-tl-body">
                  <b>{t.text}</b>
                  {(t.by || shownTime) && <small className="muted">{[t.by ? `by ${t.by}` : "", shownTime].filter(Boolean).join(" · ")}</small>}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

/* ---------- cards at the end of the page ---------- */
export function PdfCard({ pdfBase, shareUrl, title, fileName, idSuffix = "", bare }: { pdfBase: string; shareUrl: string; title: string; fileName: string; idSuffix?: string; /** Inside a fold that already says "PDF report". */ bare?: boolean }) {
  return (
    <section className={bare ? "rp-pdf" : "rp-card rp-pdf"} id={`pdf${idSuffix}`}>
      {!bare && <div className="rp-card-head"><b><RpIcon name="doc" size={18} /> PDF report</b></div>}
      <p className="muted small" style={{ margin: "4px 0 10px" }}>Open it, save it, or send it to WhatsApp or another app.</p>
      <PdfActions pdfBase={pdfBase} shareUrl={shareUrl} title={title} fileName={fileName} />
    </section>
  );
}

/** The call to action of the public report. */
export function AppPromoCard() {
  return (
    <section className="rp-promo" aria-label="Indoor Khelo">
      <Link href="/" className="btn gold">Open in Indoor Khelo</Link>
      <p className="muted small">Scored with Indoor Khelo: live scoring, stats and leaderboards for your own indoor cricket matches.</p>
    </section>
  );
}
