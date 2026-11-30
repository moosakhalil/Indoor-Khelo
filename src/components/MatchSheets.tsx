"use client";
// The two things people do after a match, each as a short pop-up: Rematch, and Add this match to a series.
import Link from "next/link";
import { useActionState, useState } from "react";
import { addMatchesF1Action, type SeriesPickState } from "@/app/actionsF1";
import { Fold, Kv } from "@/components/Dk";
import LdSheet from "@/components/LdSheet";
import RematchPlan from "@/components/RematchPlan";
import Shirt from "@/components/Shirt";
import "./panel-tabs.css";

type PlanProps = Omit<React.ComponentProps<typeof RematchPlan>, "facts" | "who" | "inSheet">;
export type CopyPlayer = { name: string; number: number | null; side: string; guest: boolean };

export function RematchSheet({ label, ofText, facts, players, plan }: { label: string; ofText: string; facts: [string, string][]; players: CopyPlayer[]; plan: PlanProps }) {
  const [open, setOpen] = useState(false);
  const who = (
    <Fold title={`See who is copied (${players.length})`}>
      {players.length ? (
        <ul className="ms-who">
          {players.map((p, i) => (
            <li key={`${i}-${p.name}`}><Shirt number={p.guest ? null : p.number} size="small" label={p.guest ? "Guest, no player number" : undefined} /><span>{p.name} ({p.side})</span></li>
          ))}
        </ul>
      ) : <p className="muted small">No lineups to copy.</p>}
      <p className="muted small">Members who left are skipped. Replies, toss and scores are not copied.</p>
    </Fold>
  );
  return (
    <>
      <button type="button" className="btn gold" aria-haspopup="dialog" onClick={() => setOpen(true)}>{label}</button>
      <LdSheet open={open} onClose={() => setOpen(false)} title="Rematch" hint={ofText}>
        <RematchPlan {...plan} inSheet facts={<Kv rows={facts} />} who={who} />
      </LdSheet>
    </>
  );
}

const initial: SeriesPickState = {};

export function AddToSeriesSheet({ communityId, matchId, series }: { communityId: string; matchId: string; series: { id: string; name: string; matches: number }[] }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(addMatchesF1Action, initial);
  const [pick, setPick] = useState(series[0]?.id ?? "");
  const start = `/c/${communityId}/series/new?tab=group&match=${matchId}`;
  return (
    <>
      <button type="button" className="btn ghost" aria-haspopup="dialog" onClick={() => setOpen(true)}>Add to series</button>
      <LdSheet open={open} onClose={() => setOpen(false)} title="Add to series">
        <form action={action} className="stack">
          <input type="hidden" name="communityId" value={communityId} />
          <input type="hidden" name="match" value={matchId} />
          {series.length === 0 && <p className="muted">No open series has these two teams. Start a new one with this match.</p>}
          {series.map((s) => (
            <label key={s.id} className="ms-pick">
              <input type="radio" name="seriesId" value={s.id} checked={pick === s.id} onChange={() => setPick(s.id)} />
              <span><b>{s.name}</b><small>Open · {s.matches} match{s.matches === 1 ? "" : "es"}</small></span>
            </label>
          ))}
          {state.error && <p className="banner red" role="alert">{state.error}</p>}
          <div className="ms-row">
            <Link href={start} className="btn ghost">New series</Link>
            {series.length > 0 && <button className="btn gold" disabled={pending || !pick}>{pending ? "Saving…" : "Add match"}</button>}
          </div>
        </form>
      </LdSheet>
    </>
  );
}
