"use client";
// Phase F3: the booking form for New booking and Edit booking. Same server actions, same field names and same validation as BookingForm in
// Forms7.tsx (venueId, when, durationMinutes, totalCost, reference, notes, tz). Laid out as drawn (pages 83 and 85): venue, date and time,
// minute chips, cost, an example split, then reference and notes folded; the buttons sit at the bottom. Edit adds the status, "What this
// changes", a confirm before a cost change that affects the people sharing, and a folded "Cancel or delete".
import Link from "next/link";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { createBookingAction, updateBookingAction } from "@/app/actions7";
import type { FormState } from "@/app/actions";
import { CancelBooking, DeleteBooking, StatusControl } from "@/components/BookingActions";
import ConfirmDialog from "@/components/ConfirmDialog";
import { DkList, DkRow, Fold, Foot, Note, Sec } from "@/components/Dk";
import { AlertBanner, FieldError, StepBar } from "@/components/PvParts";
import { money, type BookingStatus } from "@/lib/payments";
import { costEffect, DURATION_CHIPS, isPresetDuration, parseCost, splitExample } from "@/lib/pv";
import "./pv.css";
import "./pay6.css";

const initial: FormState = {};
export type PvVenueOption = { id: string; name: string; address: string };
export type PvBookingDefaults = { venueId: string; when: string; durationMinutes: number; totalCost: number; reference: string; notes: string };
/** What the edit screen needs for the status chips and "Cancel or delete". */
export type PvManage = { status: BookingStatus; payments: number; canDelete: boolean; addedBy: string | null; venue: string; when: string };

const draftKey = (communityId: string) => `pv-booking-draft-${communityId}`;

function TzField() {
  const [tz, setTz] = useState("");
  useEffect(() => { try { setTz(Intl.DateTimeFormat().resolvedOptions().timeZone); } catch { setTz(""); } }, []);
  return <input type="hidden" name="tz" value={tz} />;
}

export default function PvBookingForm({ mode, communityId, bookingId, venues, defaults, people = 0, cancelHref, manage }: {
  mode: "create" | "edit"; communityId: string; bookingId?: string; venues: PvVenueOption[]; defaults?: PvBookingDefaults; people?: number; cancelHref: string; manage?: PvManage;
}) {
  const [state, action, pending] = useActionState(mode === "create" ? createBookingAction : updateBookingAction, initial);
  const fe = state.fieldErrors ?? {};
  const create = mode === "create";
  const [venueId, setVenueId] = useState(defaults?.venueId ?? "");
  const [when, setWhen] = useState(defaults?.when ?? "");
  const [dur, setDur] = useState(String(defaults?.durationMinutes ?? 60));
  const [other, setOther] = useState(defaults ? !isPresetDuration(String(defaults.durationMinutes)) : false);
  const [cost, setCost] = useState(defaults ? String(defaults.totalCost) : "");
  const [reference, setReference] = useState(defaults?.reference ?? "");
  const [notes, setNotes] = useState(defaults?.notes ?? "");
  const [confirm, setConfirm] = useState<{ fd: FormData; to: number } | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const seen = useRef(state);

  // Coming back from "Add another venue": put back what was typed (kept only for that one round trip).
  useEffect(() => {
    if (mode !== "create") return;
    try {
      const raw = sessionStorage.getItem(draftKey(communityId));
      if (!raw) return;
      sessionStorage.removeItem(draftKey(communityId));
      const d = JSON.parse(raw) as Record<string, string>;
      if (typeof d.venueId === "string" && venues.some((v) => v.id === d.venueId)) setVenueId(d.venueId);
      if (typeof d.when === "string") setWhen(d.when);
      if (typeof d.dur === "string") { setDur(d.dur); setOther(d.other === "1" || !isPresetDuration(d.dur)); }
      if (typeof d.cost === "string") setCost(d.cost);
      if (typeof d.reference === "string") setReference(d.reference);
      if (typeof d.notes === "string") setNotes(d.notes);
    } catch { /* storage can be blocked: the form simply starts empty */ }
  }, [mode, communityId, venues]);

  // After a refusal, move to the summary so it is not missed (the keyboard may have closed).
  useEffect(() => {
    if (state === seen.current) return;
    seen.current = state;
    const el = root.current?.querySelector<HTMLElement>("[data-pv-summary]");
    el?.focus();
  }, [state]);

  const saveDraft = () => {
    try { sessionStorage.setItem(draftKey(communityId), JSON.stringify({ venueId, when, dur, other: other ? "1" : "0", cost, reference, notes })); } catch { /* ignore */ }
  };

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (pending) return;
    const fd = new FormData(e.currentTarget);
    if (mode === "edit" && people > 0 && defaults) {
      const to = parseCost(cost);
      if (to !== null && to !== defaults.totalCost) { setConfirm({ fd, to }); return; }
    }
    startTransition(() => action(fd));
  };

  const example = splitExample(cost);
  const showExample = create || people === 0;
  const effect = defaults ? costEffect(defaults.totalCost, parseCost(cost), people) : null;
  const hasFieldErrors = Object.keys(fe).length > 0;
  const tzFail = !!state.error && state.error.startsWith("We could not read");
  const dirty = !!defaults && (venueId !== defaults.venueId || when !== defaults.when || dur !== String(defaults.durationMinutes) || cost !== String(defaults.totalCost) || reference !== defaults.reference || notes !== defaults.notes);
  const venuesHref = `/c/${communityId}/payments/venues`;

  return (
    <div className="pv-formroot dk-form pay-narrow" ref={root}>
      {create && <StepBar now={1} />}
      {(state.error || hasFieldErrors) && (
        <AlertBanner retry={tzFail ? <button type="button" className="btn ghost small" onClick={() => window.location.reload()}>Reload page</button> : undefined}>
          <b>{hasFieldErrors ? "Please fix the highlighted fields." : state.error}</b>
        </AlertBanner>
      )}
      <form onSubmit={submit} noValidate className="dk-form">
        <input type="hidden" name="communityId" value={communityId} />
        {bookingId && <input type="hidden" name="bookingId" value={bookingId} />}
        <TzField />
        <input type="hidden" name="durationMinutes" value={dur} />

        <div className="pay-fields">
          <div className="dk-field">
            <label htmlFor="pv-venue">Venue</label>
            <select id="pv-venue" name="venueId" className={`field${fe.venueId ? " bad" : ""}`} value={venueId} onChange={(e) => setVenueId(e.target.value)} aria-invalid={!!fe.venueId || undefined} aria-describedby={fe.venueId ? "pv-e-venue" : undefined}>
              <option value="">Choose a venue</option>
              {venues.map((v) => <option key={v.id} value={v.id}>{create ? `${v.name} · ${v.address || "No address"}` : v.name}</option>)}
            </select>
            <FieldError id="pv-e-venue" text={fe.venueId} />
          </div>
          {create && <Link href={venuesHref} className="btn" onClick={saveDraft}>Add another venue</Link>}

          <div className="dk-field">
            <label htmlFor="pv-when">Date and time</label>
            <input id="pv-when" name="when" type="datetime-local" className={`field${fe.when ? " bad" : ""}`} value={when} onChange={(e) => setWhen(e.target.value)} aria-invalid={!!fe.when || undefined} aria-describedby={fe.when ? "pv-e-when" : undefined} />
            <FieldError id="pv-e-when" text={fe.when} />
          </div>

          <Sec title={create ? "Minutes" : "Duration (minutes)"} />
          <div>
            <div className="dk-chips" role="group" aria-label="Duration in minutes">
              {DURATION_CHIPS.map((d) => (
                <button key={d} type="button" className="dk-chip" aria-pressed={!other && dur === String(d)} onClick={() => { setOther(false); setDur(String(d)); }}>{d}</button>
              ))}
              <button type="button" className="dk-chip" aria-pressed={other} onClick={() => setOther(true)}>{create ? "Other (15 to 720)" : "Other"}</button>
            </div>
            {other && (
              <div className="pay-other" style={{ marginTop: 10 }}>
                <input className={`field${fe.durationMinutes ? " bad" : ""}`} inputMode="numeric" value={dur} maxLength={3} onChange={(e) => setDur(e.target.value)} aria-label="Duration in minutes" aria-invalid={!!fe.durationMinutes || undefined} aria-describedby={fe.durationMinutes ? "pv-e-dur" : undefined} />
                <span className="muted">minutes (15 to 720)</span>
              </div>
            )}
            <FieldError id="pv-e-dur" text={fe.durationMinutes} />
          </div>

          <div className="dk-field">
            <label htmlFor="pv-cost">Total cost (PKR)</label>
            <input id="pv-cost" name="totalCost" className={`field${fe.totalCost ? " bad" : ""}`} inputMode="numeric" value={cost} onChange={(e) => setCost(e.target.value)} placeholder="6000" maxLength={10} autoComplete="off"
              aria-invalid={!!fe.totalCost || undefined} aria-describedby={fe.totalCost ? "pv-e-cost" : undefined} />
            <FieldError id="pv-e-cost" text={fe.totalCost} />
          </div>
          {showExample && example && (
            <Note tone="gold" role="status">
              <span className="pv-example pay-example">Example: {example.people} people, {money(example.share)} each{example.extra > 0 ? ` (rounded up, ${money(example.extra)} extra)` : ""}</span>
            </Note>
          )}

          {manage && bookingId && (
            <>
              <Sec title="Status" />
              <StatusControl communityId={communityId} bookingId={bookingId} status={manage.status} unsaved={dirty} />
            </>
          )}

          <Fold title={create ? "Reference and notes" : "Venue, reference, notes"} open={!!(fe.reference || fe.notes)}>
            {!create && <DkList><DkRow href={venuesHref} title="Add another venue" /></DkList>}
            <div className="dk-field">
              <label htmlFor="pv-ref">{create ? "Booking reference (optional)" : "Booking reference"}</label>
              <input id="pv-ref" name="reference" className={`field${fe.reference ? " bad" : ""}`} value={reference} onChange={(e) => setReference(e.target.value)} maxLength={40} placeholder="From the venue" aria-invalid={!!fe.reference || undefined} aria-describedby={fe.reference ? "pv-e-ref" : undefined} />
              <FieldError id="pv-e-ref" text={fe.reference} />
            </div>
            <div className="dk-field">
              <label htmlFor="pv-notes">{create ? "Notes (optional)" : "Notes"} · {notes.length}/300</label>
              <textarea id="pv-notes" name="notes" className={`field${fe.notes ? " bad" : ""}`} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={300} placeholder="Court number, how to pay at the counter…" aria-invalid={!!fe.notes || undefined} aria-describedby={fe.notes ? "pv-e-notes" : undefined} />
              <FieldError id="pv-e-notes" text={fe.notes} />
            </div>
            <small className="muted">Total cost: whole rupees, 0 to 10,000,000.</small>
            <small className="muted">Type the venue, date and time by hand after arranging it with the venue. Choose who shares the cost, and link matches, after saving.</small>
            {showExample && <small className="muted">The example is only an example. {create ? "Pick the real people after saving." : "Pick the real people on the booking."} Paying stays up to the group.</small>}
          </Fold>

          {mode === "edit" && effect && (
            <section className="card pv-effect pay-effect" aria-label="What this changes">
              <h2>What this changes</h2>
              <small className="muted">{people > 0 ? "New suggested share and who is told" : "Nobody has been chosen to share the cost yet, so a cost change tells no one."}</small>
              <details open={effect.changed}>
                <summary>Figures</summary>
                {people > 0 && (
                  <dl>
                    <div><dt>People sharing</dt><dd>{people}</dd></div>
                    <div><dt>Suggested share now</dt><dd>{money(effect.now)}</dd></div>
                    <div><dt>Suggested share after</dt><dd className={effect.changed ? "chg" : ""}>{effect.valid ? money(effect.after) : "—"}</dd></div>
                    <div><dt>Rounding extra</dt><dd>{money(effect.extra)}</dd></div>
                  </dl>
                )}
                <small className="muted">If you change the cost, every suggested share is worked out again, the new amount is shown clearly, and the people sharing are told. Payments already recorded stay as they are.</small>
              </details>
            </section>
          )}

          {manage && bookingId && (
            <Fold title="Cancel or delete">
              <div className="pay-btns">
                {manage.status !== "cancelled" && <CancelBooking communityId={communityId} bookingId={bookingId} />}
                {manage.payments === 0 && <DeleteBooking communityId={communityId} bookingId={bookingId} venue={manage.venue} when={manage.when} canDelete={manage.canDelete} addedBy={manage.addedBy} />}
              </div>
              {manage.payments === 0
                ? <small className="muted">Only a booking with no payment records can be deleted. Otherwise cancel it, and the records are kept.</small>
                : <Note>A booking with payment records cannot be deleted. Cancel it instead; the records are kept.</Note>}
              <small className="muted">Cancelling keeps every payment record. Refunds are recorded by hand.</small>
            </Fold>
          )}
        </div>

        <Foot>
          <Link href={cancelHref} className="btn">{create ? "Cancel" : "Discard"}</Link>
          <button className="btn gold" disabled={pending}>{pending ? "Saving…" : create ? "Next: who shares" : "Save"}</button>
        </Foot>
      </form>

      {confirm && defaults && (() => {
        const e = costEffect(defaults.totalCost, confirm.to, people);
        return (
          <ConfirmDialog
            open
            title={`Change the cost to ${money(confirm.to)}?`}
            body={<>The suggested share for the {people} {people === 1 ? "person" : "people"} goes from <b className="pv-gold">{money(e.now)}</b> to <b className="pv-gold">{money(e.after)}</b> each (rounded up, {money(e.extra)} extra). The members sharing will be told. Payments already recorded stay as they are, so some people may move between Paid and Partly paid.</>}
            confirmLabel="Change the cost"
            cancelLabel={`Keep ${money(defaults.totalCost)}`}
            onConfirm={() => { const fd = confirm.fd; setConfirm(null); startTransition(() => action(fd)); }}
            onClose={() => { setConfirm(null); setCost(String(defaults.totalCost)); }}
          />
        );
      })()}
    </div>
  );
}
