"use client";
// Rematch, as drawn (in the pop-up on the match page and on its own page): the one decision (when), the series choice, what is
// copied, and the two buttons. Posts to the SAME server action with the SAME fields as before (rematchAction: communityId,
// matchId, tz, when, makeSeries).
import "./sv.css";
import Link from "next/link";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { rematchAction } from "@/app/actions4";
import type { FormState } from "@/app/actions";
import { SvCheck, SvInfo } from "@/components/C2Icons";
import DateTimeFields from "@/components/DateTimeFields";
import { Fold, Foot } from "@/components/Dk";
import { SvBanner, SvErr, TzField } from "@/components/SvBits";
import { fmtLocal, quickDates, rematchBanner, rematchButton, soonDates } from "@/lib/c2";

const initial: FormState = {};

export default function RematchPlan({ communityId, matchId, sourceIso, openSeriesName, seriesClosed, canMakeSeries, facts, who, inSheet }: {
  communityId: string; matchId: string;
  /** When the first match was played, as an ISO instant (null when it had no date). */
  sourceIso: string | null;
  /** The name of the OPEN series the first match belongs to (the rematch joins it). */
  openSeriesName?: string | null;
  /** The first match belongs to a series that is finished or closed. */
  seriesClosed?: boolean;
  /** The first match is in no series at all, so "Make this a series" can be offered. */
  canMakeSeries?: boolean;
  /** The "Teams / Format / Venue" list, and the fold that says who is copied. */
  facts?: React.ReactNode; who?: React.ReactNode;
  /** In the pop-up the buttons sit at the end of the sheet; on the page they are pinned to the foot. */
  inSheet?: boolean;
}) {
  const [state, action, pending] = useActionState(rematchAction, initial);
  const [when, setWhen] = useState("");
  const [make, setMake] = useState(false);
  const [dismissed, setDismissed] = useState<FormState | null>(null);
  const [chips, setChips] = useState<ReturnType<typeof quickDates> | null>(null);
  const [soon, setSoon] = useState<{ label: string; value: string }[]>([]);
  const [exact, setExact] = useState(false);   // once an error opened the exact fields, they stay open
  const lastFd = useRef<FormData | null>(null);
  const fe = state.fieldErrors ?? {};
  const whenErr = dismissed === state ? undefined : fe.when;
  useEffect(() => { if (whenErr) setExact(true); }, [whenErr]);
  const banner = rematchBanner(state.error, !!state.fieldErrors);
  const inSeries = !!openSeriesName;

  // The chips use the clock of this phone (the same zone the form sends), so they are made after the page loads.
  useEffect(() => {
    const now = new Date();
    setChips(quickDates(sourceIso, now));
    setSoon(soonDates(now));
  }, [sourceIso]);

  const setValue = (v: string) => { setWhen(v); setDismissed(state); };
  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (pending) return;
    const fd = new FormData(e.currentTarget);
    lastFd.current = fd;
    startTransition(() => action(fd));
  };
  const retry = () => { if (lastFd.current) startTransition(() => action(lastFd.current!)); };

  /** A short word on the chip, the full date and time for screen readers. */
  const chip = (short: string, full: string, value: string) => (
    <button key={full} type="button" className={`dk-chip${when === value ? " on" : ""}`} aria-pressed={when === value} aria-label={full} onClick={() => setValue(value)}>{short}</button>
  );
  const buttons = (
    <>
      <Link href={`/c/${communityId}/matches/new`} className="btn">Change teams or rules</Link>
      <button className="btn gold" disabled={pending}>{rematchButton(false, make && !!canMakeSeries, pending)}</button>
    </>
  );

  return (
    <form className={`sv-when${inSheet ? "" : " dk-form"}`} onSubmit={submit} noValidate>
      <input type="hidden" name="communityId" value={communityId} />
      <input type="hidden" name="matchId" value={matchId} />
      <input type="hidden" name="when" value={when} />
      <TzField />
      <fieldset className="sv-fs" disabled={pending}>
        <h2 className="sv-sr">When is the rematch?</h2>
        {banner && <SvBanner banner={banner} planHref={`/c/${communityId}/matches/new`} onRetry={retry} busy={pending} />}

        {chips && (
          <div className="dk-chips" role="group" aria-label="When is the rematch?">
            {soon.map((s) => chip(s.label.split(",")[0]!, s.label, s.value))}
            {chip("Tomorrow", chips.tomorrow.label, chips.tomorrow.value)}
            {chips.nextWeek && chip("Next week, same time", chips.nextWeek.label, chips.nextWeek.value)}
          </div>
        )}
        {when && <p className="sv-picked" role="status">Rematch on <b>{fmtLocal(when)}</b></p>}
        <SvErr text={whenErr} />

        {inSeries && (
          <>
            <div className="dk-chips"><span className="dk-chip on"><SvCheck size={14} /> Add to the same series</span></div>
            <p className="sv-help">Part of the series {openSeriesName}. The new match joins it. Series table and fixtures update.</p>
          </>
        )}
        {seriesClosed && (
          <p className="sv-seriesbox blue" role="note">
            <SvInfo size={18} />
            <span><b>This match’s series is finished</b><span className="sv-sd">The rematch is a normal match. Start a new series from the Series page.</span></span>
          </p>
        )}
        {canMakeSeries && (
          <>
            <label className={`dk-chip sv-make${make ? " on" : ""}`}>
              <input type="checkbox" name="makeSeries" className="sv-sr" checked={make} onChange={(e) => setMake(e.target.checked)} />
              {make && <SvCheck size={14} />}Make this a series
            </label>
            <p className="sv-help">The first match and this rematch become a series between the same two teams. You can keep playing more.</p>
          </>
        )}

        {facts}
        <Fold title="Exact date and time" open={exact || !!whenErr}>
          <DateTimeFields id="rm-when" value={when} onChange={setValue} bad={!!whenErr} fallbackTime="18:00" label="of the rematch" />
        </Fold>
        {who}

        {inSheet ? <div className="sv-btns">{buttons}</div> : <Foot>{buttons}</Foot>}
      </fieldset>
    </form>
  );
}
