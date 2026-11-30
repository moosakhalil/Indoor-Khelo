// Phase 6: a player's statistics content: Overview, Batting, Bowling, Fielding, Matches, Form, Runs, Duels. Server component.
// The last three are drawn by PlayerSection (they need the ball-by-ball record) and passed in as `analytics`.
// Phase F5 (UI redesign): segmented tabs, tile rows with the key figure in gold, run mix and "how out" as bars with legends,
// result badges and one-line match rows, the help as an accordion. Every figure still comes from careerOf (src/lib/career.ts).
import Link from "next/link";
import { Fold, Sec, Strip } from "@/components/Dk";
import PfIcon from "@/components/PfIcons";
import { pfDate } from "@/components/PfParts";
import { Abbr, FigList, FigRow } from "@/components/R6Fig";
import TabRow from "@/components/TabRow";
import WideTable from "@/components/WideTable";
import { fmt, type Career, type MatchLine } from "@/lib/career";
import { oversText } from "@/lib/engine/engine";
import "./pf.css";
import "./r6.css";

export const STAT_TABS = [["overview", "Overview"], ["batting", "Batting"], ["bowling", "Bowling"], ["fielding", "Fielding"], ["matches", "Matches"], ["form", "Form"], ["runs", "Runs"], ["duels", "Duels"]] as const;
export type StatTab = (typeof STAT_TABS)[number][0];

const n1 = (v: number | null) => fmt(v, { decimals: 1 });
const n2 = (v: number | null) => fmt(v, { decimals: 2 });

/** Last five innings as bars: a duck is drawn differently, 30 or more is highlighted, with a legend in words. */
function Last5({ items }: { items: { runs: number; out: boolean }[] }) {
  if (!items.length) return null;
  const max = Math.max(10, ...items.map((i) => i.runs));
  return (
    <section className="pf-box">
      <div className="pf-box-head"><h2>Last {items.length} innings</h2></div>
      <div className="bars" role="img" aria-label={`Last innings: ${items.map((i) => `${i.runs}${i.out ? "" : " not out"}`).join(", ")}`}>
        {items.map((i, k) => {
          const duck = i.runs === 0 && i.out, big = i.runs >= 30;
          return (
            <div key={k} className="barcol">
              <span className="barnum">{i.runs}{i.out ? "" : "*"}</span>
              <span className={`bar${duck ? " duck" : big ? " big" : ""}`} style={{ height: `${Math.max(duck ? 6 : 8, (i.runs * 100) / max)}%` }} />
            </div>
          );
        })}
      </div>
      <ul className="pf-legend" aria-label="Key">
        <li><i className="pf-dotc gold" />30 or more</li>
        <li><i className="pf-dotc under" />Under 30</li>
        <li><i className="pf-dotc duck" />Out for a duck</li>
        <li>* not out</li>
      </ul>
    </section>
  );
}

const RESULT: Record<string, [string, string, string]> = { win: ["WON", "won", "W"], loss: ["LOST", "lost", "L"], tie: ["TIED", "tied", "T"] };
const dayText = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "–");

/**
 * One match per row, newest first: number, date, opponent and result, then the figures. The date stays still while the
 * figures swipe. `show` hides the other discipline; `form` is the shorter table under the form chart.
 */
export function MatchTable({ lines, numbered, communityId, show = "all", form, label }: {
  lines: MatchLine[]; /** Every match of the player, oldest first: the number in the first column. */ numbered: MatchLine[];
  communityId: string; show?: "all" | "bat" | "bowl"; form?: boolean; label: string;
}) {
  if (!lines.length) return null;
  const bat = show !== "bowl", bowl = show !== "bat" && !form;
  return (
    <WideTable className="r6-tbl r6-log">
      <table aria-label={label}>
        <thead><tr><th scope="col">#</th><th scope="col">Date</th><th scope="col">Against</th>{bat && <th scope="col">Bat</th>}{bowl && <th scope="col">Bowl</th>}{!form && <th scope="col"><Abbr short="Ct" full="Catches" /></th>}<th scope="col"><Abbr short="No." full="Shirt number worn" /></th><th scope="col"><Abbr short="Pts" full="Player of the Match points" /></th></tr></thead>
        <tbody>
          {lines.map((l) => {
            const [word, cls, letter] = RESULT[l.result] ?? ["No result", "none", "NR"];
            const catches = l.field.catches + l.field.caughtBowled;
            return (
              <tr key={l.matchId}>
                <td>{numbered.findIndex((x) => x.matchId === l.matchId) + 1}</td>
                <td title={pfDate(l.when)}>{dayText(l.when)}</td>
                <td>
                  <Link href={`/c/${communityId}/matches/${l.matchId}/report`} className="r6-against" aria-label={`${l.teamName} v ${l.opponent}, ${word}, ${pfDate(l.when)}. Open the report`}>
                    {l.opponent} <abbr className={`r6-res ${cls}`} title={word}>{letter}</abbr>
                  </Link>
                </td>
                {bat && <td>{l.bat.length ? l.bat.map((x) => `${x.runs}${x.out ? "" : "*"} (${x.balls})`).join(", ") : <span title="did not bat">–</span>}</td>}
                {bowl && <td>{l.bowl.length ? l.bowl.map((x) => `${x.wickets}/${x.runs}`).join(", ") : <span title="did not bowl">–</span>}</td>}
                {!form && <td>{catches > 0 ? catches : "–"}</td>}
                <td title={l.numberUsed !== null ? `wore #${l.numberUsed}` : undefined}>{l.numberUsed ?? "–"}</td>
                <td>{l.points}{l.pom && <span className="r6-star" title="Player of the Match"><span aria-hidden="true"> ★</span><span className="r6-sr"> Player of the Match</span></span>}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </WideTable>
  );
}

const RESULTS_KEY = "W won · L lost · T tied · NR no result";

/** Player of the Match: the three figures, then each award as a row that opens its match. */
function PomBlock({ c, lines, communityId }: { c: Career; lines: MatchLine[]; communityId: string }) {
  return (
    <>
      <Sec title="Player of the Series" />
      <Strip label="Player of the Series" items={[[c.awards.series, "Series awards"]]} />
      <Sec title="Player of the Match" />
      <Strip label="Player of the Match" items={[[c.awards.count, "Awards"], [c.awards.points, "Award points"], [n1(c.awards.averagePoints), "Avg points a match"]]} />
      {c.awards.list.length > 0 && (
        <ul className="r6-awards">
          {c.awards.list.map((a) => {
            const l = lines.find((x) => x.matchId === a.matchId);
            return (
              <li key={a.matchId}><Link href={`/c/${communityId}/matches/${a.matchId}/report`}><span><b>v {a.opponent}</b>{l?.when && <small>{pfDate(l.when)}</small>}</span><strong>{a.points}<span className="r6-sr"> points</span></strong></Link></li>
            );
          })}
        </ul>
      )}
    </>
  );
}

/** The "What the numbers mean" accordion, closed by default, at the end of every tab. */
export function PfHelp() {
  return (
    <details className="pf-help">
      <summary><PfIcon name="info" size={18} /><b>What the numbers mean</b><PfIcon name="chevdown" size={18} /></summary>
      <ul>
        <li><b>Batting average</b> = runs ÷ times out. Not outs are not counted as outs. If never out, it shows a dash.</li>
        <li><b>Strike rate</b> = runs ÷ balls faced × 100. A wide is not a ball faced. A no ball is a ball faced.</li>
        <li><b>Dot ball (batting):</b> a legal ball faced with no runs off the bat. <b>Dot ball (bowling):</b> a legal ball with no runs conceded by the bowler; byes and leg-byes count as dots for the bowler.</li>
        <li><b>Economy</b> = runs conceded ÷ overs bowled, counting wides and no balls but not byes or leg-byes. <b>Bowling average</b> = runs ÷ wickets. <b>Bowling strike rate</b> = balls ÷ wickets.</li>
        <li><b>Bowler wickets</b> are bowled, caught (including caught and bowled), LBW, stumped and hit wicket. Run-outs and retirements are not credited to the bowler.</li>
        <li><b>Maiden:</b> a full over by one bowler with no runs conceded. A wide or a no ball breaks a maiden.</li>
        <li><b>Fielding</b> counts only where the scorer named the fielder.</li>
        <li>Only finished matches count. Abandoned matches and super-over balls are left out. A guest&rsquo;s figures count only once the guest is linked to a member.</li>
      </ul>
    </details>
  );
}

export default function PlayerStats({ c, lines, tab, base, linesFilter, communityId, analytics, title = "Career in this community" }: {
  c: Career; lines: MatchLine[]; tab: StatTab; base: string; linesFilter: "all" | "bat" | "bowl"; communityId: string;
  /** The content of the Form, Runs and Duels tabs. */
  analytics?: React.ReactNode;
  /** The heading over the Overview figures. */
  title?: string;
}) {
  const link = (t: StatTab, extra = "") => `${base}${base.includes("?") ? "&" : "?"}tab=${t}${extra}`;
  const b = c.batting, w = c.bowling, f = c.fielding;
  const bpo = w.bpo;
  const avg = b.average === null ? "–" : n2(b.average);
  const highest = b.highest ? `${b.highest.score}${b.highest.notOut ? "*" : ""}` : "–";
  const best = w.best ? `${w.best.wickets}/${w.best.runs}` : "–";
  const pct = (v: number | null) => (v === null ? "–" : `${n1(v)}%`);
  const newest = [...lines].reverse();
  const shownLines = newest.filter((l) => (linesFilter === "bat" ? l.bat.length : linesFilter === "bowl" ? l.bowl.length : true));
  const mix: [string, string, number][] = [["dots", "Dots", b.dots], ["singles", "Singles", b.singles], ["twos", "Twos", b.twos], ["threes", "Threes", b.threes], ["fours", "Fours", b.fours], ["fives", "Fives", b.fives], ["sixes", "Sixes", b.sixes]];

  return (
    <div className="stack pf-stats">
      <TabRow className="pf-tabs" label="Statistics sections" current={tab}>
        {STAT_TABS.map(([k, label]) => <Link key={k} href={link(k)} className={tab === k ? "on" : ""} aria-current={tab === k ? "page" : undefined}>{label}</Link>)}
      </TabRow>

      {tab === "overview" && (
        <>
          <h2 className={title === "Career in this community" ? "pf-career r6-sr" : "pf-career"}>{title}</h2>
          <Sec title="Batting" />
          <FigRow label="Batting" items={[{ label: <Abbr short="M" full="Matches" />, value: c.matches }, { label: <Abbr short="R" full="Runs" />, value: b.runs }, { label: "Avg", value: avg }, { label: "SR", value: n1(b.strikeRate) }, { label: "HS", value: highest }]} />
          <Sec title="Bowling" />
          <FigRow label="Bowling" items={[{ label: <Abbr short="O" full="Overs" />, value: oversText(w.balls, bpo) }, { label: <Abbr short="W" full="Wickets" />, value: w.wickets }, { label: "Econ", value: n2(w.economy) }, { label: "Avg", value: n2(w.average) }, { label: "Best", value: best }]} />
          <Strip label="Matches and awards" items={[[c.record.won, "Matches won"], [c.awards.count, "Player of Match"], [c.awards.points, "Award points"]]} />
          <PomBlock c={c} lines={lines} communityId={communityId} />
          <Fold title="Results">
            <FigRow label="Results" items={[{ label: "Won", value: c.record.won }, { label: "Lost", value: c.record.lost }, { label: "Tied", value: c.record.tied }, { label: "Win %", value: pct(c.record.winPercent) }]} />
          </Fold>
          {b.last5.length > 0 && <Fold title={`Last ${b.last5.length} innings`}><Last5 items={b.last5} /></Fold>}
          <Sec title="Recent matches"><Link href={link("matches")}>All matches</Link></Sec>
          <MatchTable label="Recent matches" lines={newest.slice(0, 5)} numbered={lines} communityId={communityId} />
          <p className="r6-key">{RESULTS_KEY}</p>
        </>
      )}

      {tab === "batting" && (
        <>
          <FigList label="Batting figures" items={[
            { label: "Matches", value: c.matches }, { label: "Innings", value: b.innings }, { label: "Not outs", value: b.notOuts }, { label: "Runs", value: b.runs }, { label: "Balls faced", value: b.balls },
            { label: "Average", value: avg }, { label: "Strike rate", value: n1(b.strikeRate) }, { label: "Best strike rate (6+ balls)", value: n1(b.bestStrikeRate) }, { label: "Highest score", value: highest },
            { label: "Dot balls", value: b.dotPercent === null ? b.dots : `${b.dots} (${pct(b.dotPercent)})` }, { label: "Singles", value: b.singles }, { label: "Twos", value: b.twos }, { label: "Threes", value: b.threes }, { label: "Fives", value: b.fives },
            { label: "Fours", value: b.fours }, { label: "Sixes", value: b.sixes }, { label: "Runs in boundaries", value: b.boundaryPercent === null ? b.boundaryRuns : `${b.boundaryRuns} (${pct(b.boundaryPercent)})` },
            { label: "Balls per boundary", value: n1(b.ballsPerBoundary) }, { label: "Runs on free hits", value: b.freeHitRuns }, { label: "Scores of 30 or more", value: b.thirties }, { label: "Ducks", value: b.ducks }, { label: "Golden ducks", value: b.goldenDucks },
            ...(b.bestPartnership ? [{ label: "Best partnership", value: `${b.bestPartnership.runs} runs · ${b.bestPartnership.balls} balls with ${b.bestPartnership.withName}` }] : []),
          ]} />
          <Sec title="How out" />
          <FigList label="How out" head={["How", "Times"]} items={([["Not out", "not_out"], ["Bowled", "bowled"], ["Caught", "caught"], ["LBW", "lbw"], ["Stumped", "stumped"], ["Hit wicket", "hit_wicket"], ["Run out", "run_out"], ["Retired out", "retired_out"]] as const).map(([label, k]) => ({ label, value: b.howOut[k] ?? 0 }))} />
          <Fold title="How the runs were scored">
            <div className="stackedbar" role="img" aria-label={`Run mix: ${mix.map(([, l, v]) => `${l} ${v}`).join(", ")}`}>
              {mix.map(([k, , v]) => <span key={k} className={`seg ${k}`} style={{ flexGrow: v || 0 }} />)}
            </div>
            <ul className="pf-legend wide" aria-label="Run mix legend">
              {mix.map(([k, l, v]) => <li key={k}><i className={`pf-dotc ${k}`} />{l} <b>{v}</b></li>)}
            </ul>
          </Fold>
          {b.last5.length > 0 && <Fold title={`Last ${b.last5.length} innings`}><Last5 items={b.last5} /></Fold>}
        </>
      )}

      {tab === "bowling" && (
        <>
          <FigList label="Bowling figures" items={[
            { label: "Innings bowled", value: w.innings }, { label: "Overs", value: oversText(w.balls, bpo) }, { label: "Runs conceded", value: w.runs }, { label: "Wickets", value: w.wickets },
            { label: "Economy", value: n2(w.economy) }, { label: "Best economy", value: n2(w.bestEconomy) }, { label: "Worst economy", value: n2(w.worstEconomy) }, { label: "Average", value: n2(w.average) }, { label: "Strike rate", value: n1(w.strikeRate) }, { label: "Best bowling", value: best },
            { label: "Dot balls", value: w.dotPercent === null ? w.dots : `${w.dots} (${pct(w.dotPercent)})` }, { label: "Fours given", value: w.fours }, { label: "Sixes given", value: w.sixes }, { label: "Runs from boundaries", value: w.fours * 4 + w.sixes * 6 },
            { label: "Wides", value: w.wides }, { label: "No balls", value: w.noballs }, { label: "Free hits given", value: w.freeHits }, { label: "Maidens", value: w.maidens },
            { label: "2+ wickets", value: w.twoWicketHauls }, { label: "3+ wickets", value: w.threeWicketHauls }, { label: "Hat-tricks", value: w.hatTricks },
          ]} />
          <Sec title="Wickets by type" />
          <FigList label="Wickets by type" head={["Type", "Wickets"]} items={[
            { label: "Bowled", value: w.byType.bowled }, { label: "Caught", value: w.byType.caught }, { label: "Caught & bowled", value: w.byType.caughtBowled }, { label: "LBW", value: w.byType.lbw }, { label: "Stumped", value: w.byType.stumped }, { label: "Hit wicket", value: w.byType.hit_wicket },
          ]} />
          {w.dotPercent !== null && (
            <Fold title="Dot ball chart">
              <div className="pf-gaugerow"><span className="pf-gauge" role="img" aria-label={`Dot ball ${n1(w.dotPercent)} percent`}><span style={{ width: `${Math.min(100, w.dotPercent)}%` }} /></span><b>{n1(w.dotPercent)}%</b></div>
            </Fold>
          )}
        </>
      )}

      {tab === "fielding" && (
        <>
          <FigList label="Fielding figures" items={[
            { label: "Catches", value: f.catches }, { label: "Caught & bowled", value: f.caughtBowled }, { label: "Run-outs", value: f.runOuts }, { label: "Stumpings", value: f.stumpings }, { label: "All dismissals", value: f.total }, { label: "Matches with a fielder recorded", value: f.matchesRecorded },
          ]} />
          <p className="pf-note"><PfIcon name="info" size={18} /><span>Fielding counts only where the scorer named the fielder. Dropped catches and misfields are not recorded.</span></p>
        </>
      )}

      {tab === "matches" && (
        <>
          <Strip label="Team record while this player played" items={[[c.record.played, "Played"], [c.record.won, "Won"], [c.record.lost, "Lost"], [c.record.tied, "Tied"], [c.record.winPercent === null ? "–" : `${Math.round(c.record.winPercent)}%`, "Win"]]} />
          <PomBlock c={c} lines={lines} communityId={communityId} />
          <Fold title="Team record while this player played">
            <div className="pf-record" role="img" aria-label={`Won ${c.record.won}, tied ${c.record.tied}, lost ${c.record.lost}`}>
              <span className="won" style={{ flexGrow: c.record.won }} /><span className="tied" style={{ flexGrow: c.record.tied }} /><span className="lost" style={{ flexGrow: c.record.lost }} />
            </div>
            <ul className="pf-legend" aria-label="Record legend">
              <li><i className="pf-dotc won" />Won {c.record.won}</li><li><i className="pf-dotc tied" />Tied {c.record.tied}</li><li><i className="pf-dotc lost" />Lost {c.record.lost}</li>
            </ul>
          </Fold>
          <Sec title="Every match"><span className="pf-count-shown">{shownLines.length} shown</span></Sec>
          <div className="pf-seg" role="group" aria-label="Show">
            {([["all", "All"], ["bat", "Batting"], ["bowl", "Bowling"]] as const).map(([k, t]) => <Link key={k} href={link("matches", `&lines=${k}`)} className={linesFilter === k ? "on" : ""} aria-current={linesFilter === k ? "true" : undefined}>{t}</Link>)}
          </div>
          <MatchTable label="Every match" lines={shownLines} numbered={lines} communityId={communityId} show={linesFilter} />
          <p className="r6-key">Catches per match are filled in by the app. {RESULTS_KEY}</p>
        </>
      )}

      {(tab === "form" || tab === "runs" || tab === "duels") && <div className="stack ld-page pf-wide">{analytics}</div>}
      <PfHelp />
    </div>
  );
}
