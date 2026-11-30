"use client";
// Phase F4 (UI redesign, payments): "Link matches to a booking". Posts to the SAME action as before (linkMatchesAction): one `match`
// value per ticked match. Saving with nothing ticked clears the links. Linking never changes a score or a statistic.
import Link from "next/link";
import { useState } from "react";
import { linkMatchesAction } from "@/app/actions7";
import { Fold, Foot } from "@/components/Dk";
import PbIcon from "@/components/PbIcons";
import "./pb.css";
import "./pay6.css";

export type LinkMatch = { id: string; name: string; status: string; statusLabel: string; when: string };
type Tab = "all" | "scheduled" | "completed";

export default function LinkMatchesForm({ communityId, bookingId, matches, linked, createHref }: {
  communityId: string; bookingId: string; matches: LinkMatch[]; linked: string[]; createHref: string;
}) {
  const [picked, setPicked] = useState<Set<string>>(() => new Set(linked));
  const [tab, setTab] = useState<Tab>("all");
  const counts = { all: matches.length, scheduled: matches.filter((m) => m.status === "scheduled").length, completed: matches.filter((m) => m.status === "completed").length };
  const shown = matches.filter((m) => tab === "all" || m.status === tab);
  const toggle = (id: string) => setPicked((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const n = picked.size;

  return (
    <form action={linkMatchesAction} className="dk-form pay-narrow">
      <input type="hidden" name="communityId" value={communityId} /><input type="hidden" name="bookingId" value={bookingId} />
      {Array.from(picked).map((id) => <input key={id} type="hidden" name="match" value={id} />)}

      {matches.length === 0 ? (
        <div className="card pb-empty">
          <PbIcon name="calendar" size={28} />
          <p><b>No matches yet.</b> Create a match first, then link it here.</p>
          <Link href={createHref} className="btn gold small"><PbIcon name="plus" size={16} />Create a match</Link>
        </div>
      ) : (
        <>
          <div className="dk-chips" role="tablist" aria-label="Filter matches">
            {(["all", "scheduled", "completed"] as const).map((t) => (
              <button key={t} type="button" role="tab" aria-selected={tab === t} className={`dk-chip${tab === t ? " on" : ""}`} onClick={() => setTab(t)}>
                {t === "all" ? "All" : t === "scheduled" ? "Scheduled" : "Completed"} {counts[t]}
              </button>
            ))}
          </div>
          {shown.length === 0 ? <small className="muted">No {tab} matches.</small> : (
            <div className="dk-list">
              {shown.map((m) => {
                const on = picked.has(m.id);
                return (
                  <label key={m.id} className={`dk-row pay-pick${on ? " on" : ""}`}>
                    <input type="checkbox" checked={on} onChange={() => toggle(m.id)} />
                    <span className="dk-grow"><b>{m.name}</b><small>{m.when} · {m.statusLabel}</small></span>
                    <span className="dk-tick" aria-hidden="true"><PbIcon name="check" size={15} /></span>
                  </label>
                );
              })}
            </div>
          )}
        </>
      )}

      <small className="muted" aria-live="polite">{n} linked</small>
      <Fold title="About linking">
        <small className="muted">Choose the matches played in this booking: one, or several (for example three on a Saturday).</small>
        <small className="muted">{n === 0 ? "Saving with nothing ticked clears the links. " : ""}Linking never changes a score or statistic.</small>
      </Fold>
      <Foot><button className="btn gold">Save</button></Foot>
    </form>
  );
}
