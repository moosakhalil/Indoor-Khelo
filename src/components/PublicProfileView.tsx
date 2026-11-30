// The public profile: profile fields and career totals only. A server component with no links into any community.
// As drawn: a player card (gold shirt with the two initials and NO number: the number is private here), the career strip,
// then batting, bowling and fielding as small tables. Nothing new is shown: the same fields and totals as before.
import type { ReactNode } from "react";
import AcIcon from "@/components/AcIcons";
import { Fold, Sec, Strip } from "@/components/Dk";
import { Abbr, FigRow } from "@/components/R6Fig";
import Shirt from "@/components/Shirt";
import { fmt, type Career } from "@/lib/career";
import { oversText } from "@/lib/engine/engine";
import { BATTING_HANDS, BATTING_POSITIONS, BOWLING_STYLES, PLAYING_ROLES, labelOf } from "@/lib/validation";
import "./ac-public.css";
import "./r6.css";

const n1 = (v: number | null) => fmt(v, { decimals: 1 });
const n2 = (v: number | null) => fmt(v, { decimals: 2 });

export default function PublicProfileView({ p, after }: {
  p: { name: string; playing_role: string | null; batting_hand: string | null; batting_position: string | null; bowling_style: string | null; career: Career };
  /** Page-level extras (the call to action and the "shared by the player" note), shown at the end of the stats column. */
  after?: ReactNode;
}) {
  const c = p.career, b = c.batting, w = c.bowling;
  const rows: [string, string | null][] = [
    ["Playing role", labelOf(PLAYING_ROLES, p.playing_role)], ["Batting hand", labelOf(BATTING_HANDS, p.batting_hand)],
    ["Batting position", labelOf(BATTING_POSITIONS, p.batting_position)], ["Bowling style", labelOf(BOWLING_STYLES, p.bowling_style)],
  ];
  const chips = rows.filter(([, v]) => v);
  return (
    <div className="ac-pub-grid r6-pub">
      <div className="ac-pub-side">
        <section className="ac-pcard" aria-label="Player">
          <Shirt size="big" name={p.name} hideNumber />
          <div className="ac-pcard-t">
            <h1>{p.name}</h1>
            <p>Indoor cricket</p>
          </div>
          <ul className="ac-pchips">
            {chips.length === 0 && <li className="ac-pchip quiet">Role not set</li>}
            {chips.map(([k, v]) => <li key={k} className={`ac-pchip${k === "Playing role" ? " role" : ""}`}>{v}</li>)}
          </ul>
        </section>
      </div>

      <div className="ac-pub-main">
        {c.matches === 0 ? (
          <section className="ac-empty span">
            <span className="ac-empty-ic"><AcIcon name="chart" size={26} /></span>
            <b>No finished matches yet</b>
            <p>Records come only from matches scored in Indoor Khelo.</p>
          </section>
        ) : (
          <>
            <Strip label="Career totals" items={[[c.matches, "Matches"], [b.runs, "Runs"], [w.wickets, "Wickets"]]} />
            <Sec title="Batting" />
            <FigRow label="Batting" items={[
              { label: <Abbr short="Avg" full="Average" />, value: b.average === null ? "–" : n2(b.average) }, { label: <Abbr short="SR" full="Strike rate" />, value: n1(b.strikeRate) },
              { label: <Abbr short="HS" full="Highest score" />, value: b.highest ? `${b.highest.score}${b.highest.notOut ? "*" : ""}` : "–" },
              { label: <Abbr short="4s" full="Fours" />, value: b.fours }, { label: <Abbr short="6s" full="Sixes" />, value: b.sixes }, { label: <Abbr short="30+" full="30 or more" />, value: b.thirties },
            ]} />
            <Sec title="Bowling" />
            <FigRow label="Bowling" items={[
              { label: <Abbr short="O" full="Overs" />, value: oversText(w.balls, w.bpo) }, { label: <Abbr short="W" full="Wickets" />, value: w.wickets },
              { label: <Abbr short="Econ" full="Economy" />, value: n2(w.economy) }, { label: "Best", value: w.best ? `${w.best.wickets}/${w.best.runs}` : "–" },
            ]} />
            <Sec title="Fielding and awards" />
            <FigRow label="Fielding and awards" items={[
              { label: "Catches", value: c.fielding.catches + c.fielding.caughtBowled }, { label: "Run outs", value: c.fielding.runOuts },
              { label: "Player of Match", value: c.awards.count },
            ]} />
            {b.last5.length > 0 ? (
              <>
                <Sec title={`Last ${b.last5.length} innings`} />
                <ul className="r6-innings" aria-label={`Last innings: ${b.last5.map((i) => `${i.runs}${i.out ? "" : " not out"}`).join(", ")}`}>
                  {b.last5.map((i, k) => {
                    const duck = i.runs === 0 && i.out, big = i.runs >= 30;
                    return <li key={k} className={duck ? "duck" : big ? "big" : undefined}>{i.runs}{i.out ? "" : "*"}</li>;
                  })}
                </ul>
                <p className="r6-key">Gold: 30 or more. Red ring: Out for a duck. * not out.</p>
              </>
            ) : (
              <>
                <Sec title="Last innings" />
                <p className="ac-quiet">No batting innings yet.</p>
              </>
            )}
          </>
        )}
        <Fold title="Player details">
          <div className="ac-drows">
            {rows.map(([k, v]) => <div key={k} className="ac-drow"><span>{k}</span><b className={v ? "" : "unset"}>{v ?? "Not set"}</b></div>)}
          </div>
        </Fold>
        {after}
      </div>
    </div>
  );
}
