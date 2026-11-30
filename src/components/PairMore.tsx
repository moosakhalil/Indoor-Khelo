"use client";
// The View button on a partnership row, and its pop-up: how much of the runs each batter made, in total and in every stand.
import { useState } from "react";
import Link from "next/link";
import LdSheet from "@/components/LdSheet";
import Shirt from "@/components/Shirt";
import type { PairRow } from "@/lib/analytics";

type Split = { runs: number; aRuns: number; bRuns: number };

/** The share of the runs: first batter on the left, extras in the middle, second batter on the right. */
function Bar({ s, nameA, nameB }: { s: Split; nameA: string; nameB: string }) {
  const extras = s.runs - s.aRuns - s.bRuns;
  const label = `${nameA} ${s.aRuns} runs, ${nameB} ${s.bRuns} runs, extras ${extras}`;
  return (
    <div className="pair-bar" role="img" aria-label={label}>
      {([["a", s.aRuns], ["x", extras], ["b", s.bRuns]] as const).map(([k, n]) => (n > 0 ? <i key={k} className={k} style={{ flex: `${n} 1 0` }} /> : null))}
    </div>
  );
}

const pct = (part: number, whole: number) => (whole > 0 ? Math.round((part * 100) / whole) : 0);

export default function PairMore({ communityId, pair, shortA, shortB, numberA, numberB, dates }: {
  communityId: string; pair: PairRow; shortA: string; shortB: string; numberA: number | null; numberB: number | null; dates: string[];
}) {
  const [open, setOpen] = useState(false);
  const extras = pair.runs - pair.aRuns - pair.bRuns;
  return (
    <>
      <button type="button" className="pair-btn" aria-haspopup="dialog" aria-label={`View ${shortA} and ${shortB} partnership`} onClick={() => setOpen(true)}>View</button>
      <LdSheet open={open} onClose={() => setOpen(false)} title="Partnership">
        <p className="pair-total">
          <b>{pair.runs}</b> <span>off {pair.balls} balls</span>
          <small>{pair.partnerships} {pair.partnerships === 1 ? "stand" : "stands"} · best {pair.best}</small>
        </p>
        <div className="pair-heads">
          {([[pair.userIdA, shortA, numberA, pair.aRuns, pair.aBalls], [pair.userIdB, shortB, numberB, pair.bRuns, pair.bBalls]] as const).map(([userId, name, number, runs, balls]) => (
            <span key={userId} className="pair-who">
              <Shirt number={number} size="small" />
              <span>
                <Link href={`/c/${communityId}/players/${userId}`} className="pl"><b>{name}</b></Link>
                <small>{runs} ({balls}) · {pct(runs, pair.runs)}%</small>
              </span>
            </span>
          ))}
        </div>
        <Bar s={pair} nameA={shortA} nameB={shortB} />
        {extras > 0 && <p className="muted small" style={{ margin: 0, textAlign: "center" }}>Extras {extras} (grey)</p>}
        <h3 className="rec-h pair-sub">Each stand</h3>
        <ul className="pair-stands">
          {pair.stands.map((s, i) => (
            <li key={`${s.matchId}-${i}`}>
              <div className="pair-stand-head">
                <span><b>{s.runs}</b> off {s.balls}</span>
                <small>{[dates[i], s.sides.join(" v ")].filter(Boolean).join(" · ")}</small>
              </div>
              <Bar s={s} nameA={shortA} nameB={shortB} />
              <div className="pair-split-row">
                <span><b>{s.aRuns}</b> ({s.aBalls})</span>
                {s.runs - s.aRuns - s.bRuns > 0 && <span className="mid">extras {s.runs - s.aRuns - s.bRuns}</span>}
                <span><b>{s.bRuns}</b> ({s.bBalls})</span>
              </div>
              <Link href={`/c/${communityId}/matches/${s.matchId}/report`} className="rec-go">See the match</Link>
            </li>
          ))}
        </ul>
      </LdSheet>
    </>
  );
}
