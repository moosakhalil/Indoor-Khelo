// Compare players: the result (score of the comparison, then Batting, Bowling, Fielding, Awards, Matches as cards) and the quick picks.
// All numbers are the rows compareCareers() already produced; nothing is recomputed here except counting the marks.
import "./ld.css";
import "./r6.css";
import Link from "next/link";
import { Strip } from "@/components/Dk";
import { IconInfo, IconSwap } from "@/components/LdIcons";
import { shortNames } from "@/components/R6Names";
import type { CompareRow } from "@/lib/analytics";
import { LOWER_IS_BETTER_KEYS, compareHref, compareScore, type QuickPick } from "@/lib/ldView";

const GROUPS = ["batting", "bowling", "fielding", "awards", "matches"] as const;
const TITLE = { batting: "Batting", bowling: "Bowling", fielding: "Fielding", awards: "Awards", matches: "Matches" };

export function QuickPicks({ communityId, picks }: { communityId: string; picks: QuickPick[] }) {
  if (!picks.length) return null;
  return (
    <div className="ld-quick">
      <span className="muted small" id="ld-quick-h">Quick picks</span>
      <ul aria-labelledby="ld-quick-h">
        {picks.map((p) => (
          <li key={`${p.a}-${p.b}`}><Link href={compareHref(communityId, p.a, p.b)} className="ld-chipbtn" aria-label={`Compare ${p.aName} and ${p.bName}`}><IconSwap size={14} /> {p.label}</Link></li>
        ))}
      </ul>
    </div>
  );
}

export function CompareBoard({ rows, aName, bName, aMatches, bMatches, aHref, bHref, shareHref }: { rows: CompareRow[]; aName: string; bName: string; aMatches: number; bMatches: number; aHref?: string; bHref?: string; /** The comparison card to share. */ shareHref?: string }) {
  const short = shortNames([aName, bName]);
  const named = (name: string, href?: string) => (href
    ? <Link href={href} className="pl ld-score-name" {...(short(name) === name ? {} : { "aria-label": name, title: name })}>{short(name)}</Link>
    : <span title={name}>{short(name)}</span>);
  const s = compareScore(rows);
  const none = [aMatches === 0 ? aName : null, bMatches === 0 ? bName : null].filter((x): x is string => !!x);
  const groups = GROUPS.map((g) => ({ g, list: rows.filter((r) => r.group === g) })).filter((x) => x.list.length > 0);
  return (
    <div className="stack">
      <section aria-label="Score of the comparison">
        <h2 className="ld-sr">ROWS WON</h2>
        <Strip items={[[s.a, `${short(aName)} ahead`], [s.level, "Level"], [s.b, `${short(bName)} ahead`]]} />
        <p className="ld-sr">{aName} is ahead in {s.a} row{s.a === 1 ? "" : "s"}, {bName} in {s.b}; {s.level} {s.level === 1 ? "is" : "are"} level.</p>
      </section>
      {shareHref && <Link href={shareHref} className="btn gold">Share comparison card</Link>}
      {none.length > 0 && (
        <div className="ld-note" role="note">
          <IconInfo size={18} />
          <span>{none.join(" and ")} {none.length === 1 ? "has" : "have"} no finished matches yet. Counts show 0, rates show – and a row with a missing number is never marked better.</span>
        </div>
      )}
      <div className="r6-cmp">
        {groups.map(({ g, list }, i) => (
          <table key={g} className="ld-cmp" aria-label={`${TITLE[g]} comparison`}>
            <thead className={i > 0 ? "r6-quiet" : undefined}>
              <tr>
                <th scope="col">{i > 0 ? <span className="ld-sr">{aName}</span> : named(aName, aHref)}</th>
                <th scope="col"><span className="ld-sr">Measure</span></th>
                <th scope="col">{i > 0 ? <span className="ld-sr">{bName}</span> : named(bName, bHref)}</th>
              </tr>
            </thead>
            <tbody>
              {list.map((r) => (
                <tr key={r.key}>
                  <td className={`ld-cv${r.better === "a" ? " best" : ""}`}><span>{r.fa}</span>{r.better === "a" && <small className="ld-sr">Better</small>}</td>
                  <th scope="row" className="ld-cl">
                    {r.label}
                    {LOWER_IS_BETTER_KEYS.has(r.key) && <> (lower is better)</>}
                    {r.lowSample && <span className="ld-sample"> · Small sample</span>}
                  </th>
                  <td className={`ld-cv${r.better === "b" ? " best" : ""}`}><span>{r.fb}</span>{r.better === "b" && <small className="ld-sr">Better</small>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ))}
      </div>
      <p className="muted small" style={{ margin: 0 }}>Finished matches only. The better figure is gold; a tie, or a missing number, marks neither. Economy, bowling average, bowling strike rate and batting dot-ball percentage are better when lower. “Small sample” means a player is below the ranking minimum.</p>
    </div>
  );
}
