// One match in the list, as drawn. Live: a red-edged card with both scores. Upcoming: a tag with the time, the two teams
// on one line and the viewer's own reply. Results: a compact row (date · overs, both scores, the result in gold).
// The list is deliberately quiet: it shows only YOUR reply, never how many people said yes, no or nothing.
import "./b4.css";
import "./standings.css";
import "./m6.css";
import Link from "next/link";
import { setAvailabilityAction } from "@/app/actions4";
import { IconCheck, IconCross } from "@/components/B4Icons";
import MatchRowMenu from "@/components/MatchRowMenu";
import { PomName } from "@/components/Awards";
import TeamBadge from "@/components/TeamBadge";
import { STATUS_LABEL } from "@/lib/matchRules";
import { GROUP_OF, isNotStarted, titleOf, type MatchItem } from "@/lib/matchList";

export function ReplyLine({ communityId, m }: { communityId: string; m: MatchItem }) {
  if (!isNotStarted(m.status)) return null;
  const buttons = (
    <form action={setAvailabilityAction} className="ml-reply-btns">
      <input type="hidden" name="communityId" value={communityId} />
      <input type="hidden" name="matchId" value={m.id} />
      <input type="hidden" name="next" value="list" />
      <button name="answer" value="in" className="btn gold small" aria-label={`I’m in for ${titleOf(m)}`}>I’m in</button>
      <button name="answer" value="out" className="btn small" aria-label={`Can’t make it to ${titleOf(m)}`}>Can’t make it</button>
    </form>
  );
  if (!m.myAnswer) {
    return (
      <div className="ml-reply">
        {buttons}
        <small className="m6-noreply">{"You have not replied"}</small>
      </div>
    );
  }
  const text = `You: ${m.myAnswer === "in" ? "I’m in" : "Can’t make it"}`;
  return (
    <details className="ml-reply">
      <summary>
        <span className={`ml-pill ${m.myAnswer}`}>{m.myAnswer === "in" ? <IconCheck size={14} /> : <IconCross size={14} />}<span>{text}</span></span>
        <span className="ml-change">Change</span>
      </summary>
      {buttons}
    </details>
  );
}

export default function MatchItemCard({ communityId, m, showVenue }: {
  communityId: string; m: MatchItem;
  /** Result rows show the venue only while searching (otherwise it is on the match page). */
  showVenue?: boolean;
}) {
  const title = titleOf(m);
  const group = GROUP_OF[m.status];
  const live = group === "live";
  const past = group === "past";
  const upcoming = group === "upcoming";
  const overs = `${m.overs} overs`;

  // The small line on top: what it says depends on the group.
  let tag: React.ReactNode = null;
  let line: string;
  if (live) {
    tag = <span className="m6-tag red">{m.status === "paused" ? "PAUSED" : "LIVE"}<span className="m6-sr"> {STATUS_LABEL[m.status]}</span></span>;
    line = [overs, m.venue].filter(Boolean).join(" · ");
  } else if (upcoming) {
    const scheduled = m.status === "scheduled";
    tag = <span className={`m6-tag${m.status === "postponed" ? " orange" : ""}`}>{scheduled ? <><span className="m6-sr">{STATUS_LABEL[m.status]} </span>{m.when}</> : STATUS_LABEL[m.status]}</span>;
    line = [scheduled ? "" : m.when, overs, m.venue].filter(Boolean).join(" · ");
  } else {
    if (m.status !== "completed") tag = <span className="m6-tag out">{STATUS_LABEL[m.status]}</span>;
    line = [m.day || m.when, overs, m.matchNo ? `Match ${m.matchNo}` : "", showVenue ? m.venue : ""].filter(Boolean).join(" · ");
  }

  const mineRing = (own: boolean, name: string) => (
    <span className={own ? "ml-mine" : undefined}><TeamBadge name={name} size="sm" label={own ? `Team ${name}, your team` : undefined} /></span>
  );
  const side = (pos: 1 | 2) => {
    const name = pos === 1 ? m.side1 : m.side2;
    const own = pos === 1 ? m.mine1 : m.mine2;
    const score = m.sideScores?.[pos - 1];
    const strong = live ? m.batting === pos : m.winner === pos;
    const dim = live ? !!m.batting && m.batting !== pos : !!m.winner && m.winner !== pos;
    return (
      <span className={`ml-line${m.winner === pos ? " won" : strong ? " bat" : ""}${dim ? " dim" : ""}`}>
        {mineRing(own, name)}
        <span className="ml-team">{name}</span>
        {score ? <b className="ml-fig">{score}</b> : null}
        {m.sideScores ? <em>{m.sideOvers?.[pos - 1] ?? ""}</em> : null}
      </span>
    );
  };

  return (
    <article className={`ml-card m6-${group}${m.mine1 || m.mine2 ? " mine" : ""}`} data-status={m.status}>
      <div className="ml-head">
        <div className="ml-meta">
          {tag}
          {m.isNew && <span className="m6-tag gold">New</span>}
          <small className="ml-when">{line}</small>
        </div>
        <MatchRowMenu communityId={communityId} matchId={m.id} status={m.status} side1={m.side1} side2={m.side2} canManage={m.canManage} />
      </div>
      <Link href={`/c/${communityId}/matches/${m.id}`} className={`ml-title${upcoming || m.status === "cancelled" ? " m6-vs" : ""}`} aria-label={title}>
        {upcoming || m.status === "cancelled" ? (
          <>
            {mineRing(m.mine1, m.side1)}<span className="ml-team">{m.side1}</span>
            <span className="m6-v" aria-hidden="true">v</span>
            <span className="ml-team">{m.side2}</span>{mineRing(m.mine2, m.side2)}
          </>
        ) : (
          <>{side(1)}{side(2)}</>
        )}
      </Link>
      {live && !m.sideScores && m.score && <div className="ml-score"><b>{m.score}</b>{m.scoreSub && <small>{m.scoreSub}</small>}</div>}
      {live && m.chase && <p className="ml-result">{m.chase}</p>}
      {past && !m.sideScores && m.score && <div className="ml-score"><b>{m.score}</b></div>}
      {past && m.result && <p className="ml-result">{m.result}</p>}
      {past && m.pom && <PomName name={m.pom} className="ml-pom" />}
      {m.status === "draft" && <small className="ml-when">Nobody is told until you set a date.</small>}
      <ReplyLine communityId={communityId} m={m} />
    </article>
  );
}
