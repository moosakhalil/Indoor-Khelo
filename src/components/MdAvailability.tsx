"use client";
// "Are you coming?" on the Match page, as drawn: two reply buttons, the three counts (they are also the tabs), and everyone who
// answered that way (gold shirt, the name as a link to the player, the answer). "Remind" for matches that are scheduled.
// It shows what the page showed before: the same counts and the same names, to every member. Replies are guidance only.
// The buttons post to the existing setAvailabilityAction, the reminder to remindAction (same checks, same redirects).
import Link from "next/link";
import { useId, useState } from "react";
import { remindAction, setAvailabilityAction } from "@/app/actions4";
import { IconCheck } from "@/components/B4Icons";
import { IconBell } from "@/components/CrIcons";
import Shirt from "@/components/Shirt";
import "./md.css";
import "./dk.css";

export type ReplyPerson = { id: string; name: string; number: number | null; answer: "in" | "out" | null };
type Tab = "in" | "out" | "none";
const WORD: Record<Tab, string> = { in: "In", out: "Can’t", none: "No reply" };

export default function MdAvailability({ communityId, matchId, mine, replies, remindCount }: {
  communityId: string; matchId: string; mine: "in" | "out" | null; replies: ReplyPerson[];
  /** How many have not replied, when a reminder can be sent (scheduled match, at least one); otherwise 0. */
  remindCount: number;
}) {
  const [tab, setTab] = useState<Tab>("in");
  const uid = useId();
  const lists: Record<Tab, ReplyPerson[]> = {
    in: replies.filter((p) => p.answer === "in"),
    out: replies.filter((p) => p.answer === "out"),
    none: replies.filter((p) => p.answer === null),
  };
  // Arrow keys move between the tabs (a tab list is one stop for the keyboard).
  const order: Tab[] = ["in", "out", "none"];
  const onTabKey = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const next = order[(order.indexOf(tab) + (e.key === "ArrowRight" ? 1 : order.length - 1)) % order.length]!;
    setTab(next);
    document.getElementById(`${uid}-${next}`)?.focus();
  };
  return (
    <section className="md-avail" aria-label="Are you coming?">
      <div className="md-card md-ask">
        <h2 className="md-h">Are you coming?</h2>
        <form action={setAvailabilityAction} className="md-reply">
          <input type="hidden" name="communityId" value={communityId} />
          <input type="hidden" name="matchId" value={matchId} />
          <button name="answer" value="in" className={`md-rbtn${mine === "in" ? " on-in" : mine === null ? " ask" : ""}`} aria-pressed={mine === "in"}>
            {mine === "in" && <IconCheck size={18} />}I’m in
          </button>
          <button name="answer" value="out" className={`md-rbtn${mine === "out" ? " on-out" : ""}`} aria-pressed={mine === "out"}>
            {mine === "out" && <IconCheck size={18} />}Can’t make it
          </button>
        </form>
      </div>
      <div className="md-tabs" role="tablist" aria-label="Who replied" onKeyDown={onTabKey}>
        {order.map((k) => (
          <button key={k} type="button" role="tab" id={`${uid}-${k}`} aria-label={`${WORD[k]} ${lists[k].length}`} aria-selected={tab === k} aria-controls={`${uid}-panel`} tabIndex={tab === k ? 0 : -1} className={tab === k ? "on" : undefined} onClick={() => setTab(k)}>
            <b>{lists[k].length}</b><small>{WORD[k]}</small>
          </button>
        ))}
      </div>
      <div id={`${uid}-panel`} role="tabpanel" aria-labelledby={`${uid}-${tab}`} className="dk-list">
        {lists[tab].length === 0 && <div className="dk-row"><span className="muted small">nobody</span></div>}
        {lists[tab].map((p) => (
          <div key={p.id} className="dk-row md-person">
            <Shirt number={p.number} size="small" />
            <span className="dk-grow"><Link href={`/c/${communityId}/players/${p.id}`} className="md-plink">{p.name}</Link></span>
            <small>{WORD[tab]}</small>
          </div>
        ))}
      </div>
      {remindCount > 0 && (
        <form action={remindAction}>
          <input type="hidden" name="communityId" value={communityId} />
          <input type="hidden" name="matchId" value={matchId} />
          <button className="md-remind"><IconBell size={18} />Remind the {remindCount} who have not replied</button>
        </form>
      )}
      <p className="md-help">Replies are only guidance: anyone can be picked. You can change your reply until the match starts.</p>
    </section>
  );
}
