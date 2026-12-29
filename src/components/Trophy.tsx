// The glass trophies on screen: one trophy, the cabinet of three, and the list of every time one was won. Plain server markup.
import { useId } from "react";
import Link from "next/link";
import { TROPHY_KINDS, TROPHY_NAMES, type TrophyCounts, type TrophyKind, type TrophyWin } from "@/lib/trophies";
import { TROPHY_BASE, TROPHY_HANDLES, TROPHY_INK, TROPHY_OFF, TROPHY_SHAPES, TROPHY_STAR } from "@/lib/trophyArt";
import "./month.css";
import "./trophies.css";

/** A trophy drawing. `off` is the grey outline of one not won yet. It is decoration: the words beside it say what it is. */
export function Trophy({ kind, off }: { kind: TrophyKind; off?: boolean }) {
  // the id is used inside url(#…), so only plain characters are kept
  const grad = `tg${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const shape = TROPHY_SHAPES[kind];
  const [light, deep] = TROPHY_INK[kind];
  if (off) {
    return (
      <svg viewBox="0 0 80 96" aria-hidden="true" fill="none" stroke={TROPHY_OFF} strokeWidth="1.6" strokeLinejoin="round">
        <path d={shape.foot} /><path d={shape.body} />{kind === "series" && <path d={TROPHY_HANDLES} />}<path d={TROPHY_BASE} />
      </svg>
    );
  }
  const fill = `url(#${grad})`;
  return (
    <svg viewBox="0 0 80 96" aria-hidden="true">
      <defs>
        <linearGradient id={grad} x1="0" y1="0" x2=".4" y2="1">
          <stop offset="0" stopColor={light} stopOpacity=".62" /><stop offset="1" stopColor={deep} stopOpacity=".88" />
        </linearGradient>
      </defs>
      {kind === "series" && <path d={TROPHY_HANDLES} fill="none" stroke={fill} strokeWidth="4" strokeLinecap="round" />}
      <g fill={fill} stroke="#fff" strokeWidth="1.6" strokeLinejoin="round"><path d={shape.foot} /><path d={shape.body} /><path d={TROPHY_BASE} /></g>
      <path d={shape.shine} fill="#fff" fillOpacity=".26" />
      {kind === "month" && <path d={TROPHY_STAR} fill="#fff" fillOpacity=".9" />}
    </svg>
  );
}

const NEW_LABELS: Record<TrophyKind, string> = { match: "a match", month: "a month", series: "a series" };

/** Three tiles, one for each award. Each opens every time it was won. `href` is the player's trophies address. */
export function TrophyCabinet({ counts, href }: { counts: TrophyCounts; href: string }) {
  const total = counts.match + counts.month + counts.series;
  return (
    <section aria-label="Trophy cabinet">
      <div className="mo-sec"><h2>Trophy cabinet</h2><span className="tr-won">{total} won</span></div>
      <ul className="tr-cab">
        {TROPHY_KINDS.map((k) => (
          <li key={k}>
            <Link href={`${href}/${k}`} className={`tr-tile ${k}${counts[k] ? "" : " zero"}`} aria-label={`${TROPHY_NAMES[k]}: ${counts[k]} won`}>
              <Trophy kind={k} off={!counts[k]} />
              <b>{counts[k]}</b>
              {/* a player with nothing yet is shown what can be won */}
              <span>{total ? <>Player of<br />{TROPHY_NAMES[k].slice("Player of ".length)}</> : <>Best in<br />{NEW_LABELS[k]}</>}</span>
            </Link>
          </li>
        ))}
      </ul>
      {total === 0 && <p className="tr-foot">The best player of each match wins the first trophy.</p>}
    </section>
  );
}

const EMPTY: Record<TrophyKind, string> = {
  match: "The best player of a finished match wins this one.",
  month: "The most Player of the Match points in a calendar month wins this one. It is given when the month ends.",
  series: "The most Player of the Match points in a series wins this one. It is given when the series is decided.",
};

/** The big trophy with the count, then every time it was won. */
export function TrophyHistory({ kind, wins }: { kind: TrophyKind; wins: TrophyWin[] }) {
  return (
    <>
      <div className={`tr-tile big ${kind}${wins.length ? "" : " zero"}`}>
        <Trophy kind={kind} off={!wins.length} />
        <b>×{wins.length}</b>
      </div>
      {wins.length === 0 ? (
        <div className="card"><b>Not won yet</b><p className="tr-empty">{EMPTY[kind]}</p></div>
      ) : (
        <ul className="tr-list" aria-label="Every time it was won">
          {wins.map((w) => (
            <li key={w.key}>
              <Link href={w.href}>
                <Trophy kind={kind} />
                <span className="t"><b>{w.title}</b><small>{w.sub}</small></span>
                <span className="p">{w.points}<span className="tr-sr"> points</span></span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
