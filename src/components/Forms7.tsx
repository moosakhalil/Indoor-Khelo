"use client";
// Phase 7: forms for venues, bookings and payments. Recording a payment also works with no signal: it is saved on the phone,
// marked "not synced", and sent later (the same record sent twice is saved once).
import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useCallback, useEffect, useId, useState } from "react";
import { createBookingAction, createVenueAction, deletePaymentAction, updateBookingAction, updatePaymentAction, updateVenueAction } from "@/app/actions7";
import type { FormState } from "@/app/actions";
import ConfirmDialog from "@/components/ConfirmDialog";
import { Fold } from "@/components/Dk";
import PbIcon from "@/components/PbIcons";
import Shirt from "@/components/Shirt";
import { useSnackbar } from "@/components/Snackbar";
import { DURATIONS, METHODS, money, validatePayment } from "@/lib/payments";
import { flushPayments, queuePayment, readQueuedPayments, removeQueuedPayment, sendPayment, type QueuedPayment } from "@/lib/outbox";
import { amountText, shortUnique } from "@/lib/pbBooking";
import "./pb.css";
import "./pay6.css";

const initial: FormState = {};
const Err = ({ text }: { text?: string }) => (text ? <p className="err" role="alert">{text}</p> : null);
const submitWith = (action: (fd: FormData) => void) => (e: React.FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  const fd = new FormData(e.currentTarget);
  startTransition(() => action(fd));
};
const uuidOk = (s: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);

function TzField() {
  const [tz, setTz] = useState("");
  useEffect(() => { try { setTz(Intl.DateTimeFormat().resolvedOptions().timeZone); } catch { setTz(""); } }, []);
  return <input type="hidden" name="tz" value={tz} />;
}

/* ---------- venue ---------- */
export function VenueForm({ mode, communityId, venueId, venue }: { mode: "create" | "edit"; communityId: string; venueId?: string; venue?: { name: string; address: string; contact: string } }) {
  const [state, action, pending] = useActionState(mode === "create" ? createVenueAction : updateVenueAction, initial);
  const fe = state.fieldErrors ?? {};
  return (
    <form onSubmit={submitWith(action)} noValidate>
      <input type="hidden" name="communityId" value={communityId} />
      {venueId && <input type="hidden" name="venueId" value={venueId} />}
      <label className="lb" htmlFor="v-name" style={{ marginTop: 0 }}>Venue name</label>
      <input id="v-name" name="name" className={`field${fe.name ? " bad" : ""}`} defaultValue={venue?.name} maxLength={60} placeholder="Arena One" autoComplete="off" />
      <Err text={fe.name} />
      <label className="lb" htmlFor="v-addr">Address (optional)</label>
      <input id="v-addr" name="address" className={`field${fe.address ? " bad" : ""}`} defaultValue={venue?.address} maxLength={120} />
      <Err text={fe.address} />
      <label className="lb" htmlFor="v-contact">Contact (optional)</label>
      <input id="v-contact" name="contact" className={`field${fe.contact ? " bad" : ""}`} defaultValue={venue?.contact} maxLength={60} placeholder="Phone or name of the person to call" />
      <Err text={fe.contact} />
      {state.error && !state.fieldErrors && <Err text={state.error} />}
      {state.message && <p className="banner green" role="status">{state.message}</p>}
      <button className="btn gold" disabled={pending} style={{ marginTop: 12 }}>{pending ? "Saving…" : mode === "create" ? "Add venue" : "Save venue"}</button>
    </form>
  );
}

/* ---------- booking ---------- */
export function BookingForm({ mode, communityId, bookingId, venues, defaults }: {
  mode: "create" | "edit"; communityId: string; bookingId?: string; venues: { id: string; name: string }[];
  defaults?: { venueId: string; when: string; durationMinutes: number; totalCost: number; reference: string; notes: string };
}) {
  const [state, action, pending] = useActionState(mode === "create" ? createBookingAction : updateBookingAction, initial);
  const fe = state.fieldErrors ?? {};
  return (
    <form onSubmit={submitWith(action)} noValidate>
      <input type="hidden" name="communityId" value={communityId} />
      {bookingId && <input type="hidden" name="bookingId" value={bookingId} />}
      <TzField />
      <label className="lb" htmlFor="b-venue" style={{ marginTop: 0 }}>Venue</label>
      <select id="b-venue" name="venueId" className={`field${fe.venueId ? " bad" : ""}`} defaultValue={defaults?.venueId ?? ""}>
        <option value="">Choose a venue</option>
        {venues.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
      </select>
      <Err text={fe.venueId} />
      <label className="lb" htmlFor="b-when">Date and start time</label>
      <input id="b-when" type="datetime-local" name="when" className={`field${fe.when ? " bad" : ""}`} defaultValue={defaults?.when} />
      <Err text={fe.when} />
      <label className="lb" htmlFor="b-dur">Duration</label>
      <div className="two">
        <select id="b-dur" className="field" aria-label="Choose a duration" onChange={(e) => { const el = document.getElementById("b-dur-n") as HTMLInputElement | null; if (el && e.target.value) el.value = e.target.value; }}
          defaultValue={DURATIONS.includes((defaults?.durationMinutes ?? 60) as never) ? String(defaults?.durationMinutes ?? 60) : ""}>
          <option value="">Other (type minutes)</option>
          {DURATIONS.map((d) => <option key={d} value={d}>{d} minutes</option>)}
        </select>
        <input id="b-dur-n" name="durationMinutes" inputMode="numeric" className={`field${fe.durationMinutes ? " bad" : ""}`} defaultValue={String(defaults?.durationMinutes ?? 60)} aria-label="Duration in minutes" maxLength={3} />
      </div>
      <Err text={fe.durationMinutes} />
      <label className="lb" htmlFor="b-cost">Total cost (PKR)</label>
      <input id="b-cost" name="totalCost" inputMode="numeric" className={`field${fe.totalCost ? " bad" : ""}`} defaultValue={defaults ? String(defaults.totalCost) : ""} placeholder="6000" maxLength={10} />
      <Err text={fe.totalCost} />
      <label className="lb" htmlFor="b-ref">Booking reference (optional)</label>
      <input id="b-ref" name="reference" className={`field${fe.reference ? " bad" : ""}`} defaultValue={defaults?.reference} maxLength={40} placeholder="From the venue" />
      <Err text={fe.reference} />
      <label className="lb" htmlFor="b-notes">Notes (optional)</label>
      <textarea id="b-notes" name="notes" className={`field${fe.notes ? " bad" : ""}`} defaultValue={defaults?.notes} maxLength={300} />
      <Err text={fe.notes} />
      <p className="muted small" style={{ margin: "10px 2px" }}>Type the venue, date and time by hand after arranging it with the venue. Choose who shares the cost, and link matches, after saving.</p>
      {state.error && <Err text={state.error} />}
      <button className="btn gold" disabled={pending}>{pending ? "Saving…" : mode === "create" ? "Create booking" : "Save changes"}</button>
    </form>
  );
}

/* ---------- recording a payment (works offline) ---------- */
// Phase F4: the form is a sheet on a phone and a panel on a desktop (the wrapper is RecordSheet in BookingActions.tsx). The fields,
// the checks (validatePayment) and the offline queue are exactly as before. As drawn (page 88): the kind, who, amount, quick
// suggestions and method are on show; the date and note are folded under "Date and note".
type Person = { value: string; label: string; number?: number | null };
/** What the form may suggest for one person: what is still to the suggested share, and what they have paid in (the most a refund can be). */
export type PayHint = { still: number; paidIn: number };
type Kind = "payment" | "refund";

const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
/** The word on a person's chip: the first name (a guest keeps the whole label). The full name stays the button's name. */
const firstName = (label: string) => (label.endsWith(" (guest)") ? label : label.trim().split(/\s+/)[0] || label);

const FieldErr = ({ text }: { text?: string }) => (text ? <p className="err pb-err" role="alert"><PbIcon name="alert" size={15} />{text}</p> : null);

function KindTabs({ kind, onChange }: { kind: Kind; onChange: (k: Kind) => void }) {
  return (
    <div className="dk-chips" role="group" aria-label="Payment or refund">
      <button type="button" className="dk-chip" aria-pressed={kind === "payment"} onClick={() => onChange("payment")}>Payment received</button>
      <button type="button" className="dk-chip" aria-pressed={kind === "refund"} onClick={() => onChange("refund")}>Refund given back</button>
    </div>
  );
}

/** "Who paid: Farooq Shafqat", opening to one chip per person (and, when recording, a name typed by hand). */
function WhoPicker({ kind, people, value, onPick, open, onToggle, error, other }: {
  kind: Kind; people: Person[]; value: string; onPick: (v: string) => void; open: boolean; onToggle: (open: boolean) => void; error?: string;
  other?: { text: string; onType: (t: string) => void };
}) {
  const chosen = value === "__other" ? other?.text.trim() || "Someone else" : people.find((p) => p.value === value)?.label ?? "";
  const short = shortUnique(people.map((p) => p.label), firstName);
  return (
    <div>
      <details className={`dk-more pay-who${error ? " bad" : ""}`} open={open} onToggle={(e) => onToggle(e.currentTarget.open)}>
        <summary><span>{kind === "refund" ? "Refunded to" : "Who paid"}: <b>{chosen || "choose a person"}</b></span></summary>
        <div>
          <div className="dk-chips" role="radiogroup" aria-label={kind === "refund" ? "Refunded to" : "Who paid?"}>
            {people.map((p, i) => (
              <button key={p.value} type="button" role="radio" aria-checked={value === p.value} aria-label={p.label} className="dk-chip" onClick={() => onPick(p.value)}>{short[i]}</button>
            ))}
            {other && <button type="button" role="radio" aria-checked={value === "__other"} className="dk-chip" onClick={() => onPick("__other")}>Someone else</button>}
          </div>
          {other && (
            <label className="dk-field">
              <span>Name, if someone else</span>
              <input className="field" value={other.text} maxLength={60} placeholder="Name" autoComplete="off" onChange={(e) => other.onType(e.target.value)} />
            </label>
          )}
        </div>
      </details>
      <FieldErr text={error} />
    </div>
  );
}

const METHOD_SHORT: Record<string, string> = { bank_transfer: "Bank" };
function MethodChips({ value, onChange, error }: { value: string; onChange: (v: string) => void; error?: string }) {
  return (
    <div>
      <div className="dk-chips" role="radiogroup" aria-label="Method">
        {METHODS.map((m) => (
          <button key={m.value} type="button" role="radio" aria-checked={value === m.value} aria-label={m.label} className="dk-chip" onClick={() => onChange(m.value)}>{METHOD_SHORT[m.value] ?? m.label}</button>
        ))}
      </div>
      <FieldErr text={error} />
    </div>
  );
}

function AmountBox({ id, value, onChange, error, placeholder, name }: { id: string; value: string; onChange: (v: string) => void; error?: string; placeholder?: string; name?: string }) {
  return (
    <div className="dk-field">
      <label htmlFor={id}>Amount (PKR)</label>
      <input id={id} name={name} className={`field${error ? " bad" : ""}`} inputMode="numeric" maxLength={10} value={value} placeholder={placeholder} autoComplete="off" aria-invalid={error ? true : undefined} onChange={(e) => onChange(e.target.value)} />
      <FieldErr text={error} />
    </div>
  );
}

/** The suggestions in one line that swipes; the one matching the amount is lit. */
function QuickChips({ items, amount, onPick }: { items: { label: string; amount: number }[]; amount: string; onPick: (n: number) => void }) {
  const shown = items.filter((i) => i.amount > 0);
  if (!shown.length) return null;
  const lit = shown.find((i) => String(i.amount) === amount)?.label;
  return (
    <div className="pay-line" role="group" aria-label="Quick suggestions">
      {shown.map((i) => <button key={i.label} type="button" className="dk-chip" aria-pressed={i.label === lit} onClick={() => onPick(i.amount)}>{i.label} <small>{amountText(i.amount)}</small></button>)}
    </div>
  );
}

/** "Note" for cash, "Transaction ID" for the others: the same optional field underneath. */
const refLabel = (method: string) => (method === "cash" ? "Note (optional)" : "Transaction ID (optional)");
const refHint = (method: string) => (method === "cash" ? "A note" : method === "bank_transfer" ? "HBL 4471" : method === "card" ? "Last 4 digits" : "Transaction ID");

function DateAndNote({ uid, method, paidOn, onDate, reference, onReference, errors, names, children }: {
  uid: string; method: string; paidOn: string; onDate: (v: string) => void; reference: string; onReference: (v: string) => void; errors: Record<string, string>; names?: boolean; children?: React.ReactNode;
}) {
  return (
    <Fold title="Date and note" open={!!(errors.paidOn || errors.reference)}>
      <div className="dk-two pay-two">
        <div className="dk-field">
          <label htmlFor={`${uid}-date`}>Date</label>
          <input id={`${uid}-date`} name={names ? "paidOn" : undefined} type="date" className={`field${errors.paidOn ? " bad" : ""}`} value={paidOn} onChange={(e) => onDate(e.target.value)} />
          <FieldErr text={errors.paidOn} />
        </div>
        <div className="dk-field">
          <label htmlFor={`${uid}-ref`}>{refLabel(method)}</label>
          <input id={`${uid}-ref`} name={names ? "reference" : undefined} className={`field${errors.reference ? " bad" : ""}`} maxLength={60} value={reference} onChange={(e) => onReference(e.target.value)} placeholder={refHint(method)} />
          <FieldErr text={errors.reference} />
        </div>
      </div>
      {children}
    </Fold>
  );
}

export function PaymentForm({ communityId, bookingId, people, share, suggest, remaining = 0, initial, onRecorded }: {
  communityId: string; bookingId: string; people: Person[]; share: number;
  suggest?: Record<string, PayHint>; remaining?: number;
  initial?: { kind?: Kind; payer?: string; amount?: string };
  onRecorded?: (info: { id: string; text: string }) => void;
}) {
  const router = useRouter();
  const uid = useId();
  const [kind, setKind] = useState<Kind>(initial?.kind ?? "payment");
  const [payer, setPayer] = useState(initial?.payer ?? "");
  const [whoOpen, setWhoOpen] = useState(!initial?.payer);   // nobody chosen yet: the people are on show
  const [other, setOther] = useState("");
  const [amount, setAmount] = useState(initial?.amount ?? "");
  const [touched, setTouched] = useState(!!initial?.amount);   // once the amount is typed or picked, choosing a person no longer overwrites it
  const [method, setMethod] = useState("cash");
  const [paidOn, setPaidOn] = useState(today);
  const [reference, setReference] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [note, setNote] = useState<{ tone: "green" | "mute" | "red"; text: string; detail?: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const suggestion = (k: Kind, who: string): string => {
    const h = suggest?.[who];
    const n = k === "refund" ? h?.paidIn : h?.still;
    return n && n > 0 ? String(n) : "";
  };
  function pick(who: string) { setPayer(who); if (!touched) setAmount(suggestion(kind, who)); if (who !== "__other") setWhoOpen(false); }
  function typeOther(name: string) { setOther(name); if (payer !== "__other") { setPayer("__other"); if (!touched) setAmount(""); } }
  function changeKind(k: Kind) { setKind(k); if (!touched) setAmount(suggestion(k, payer)); }
  const hint = suggest?.[payer];
  const personLabel = payer === "__other" ? other.trim() : people.find((p) => p.value === payer)?.label.replace(/ \(guest\)$/, "") ?? "";

  function clear() { setPayer(""); setWhoOpen(true); setOther(""); setAmount(""); setTouched(false); setMethod("cash"); setPaidOn(today()); setReference(""); }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const raw: Record<string, string> = {
      kind, amount, paidOn, method, reference,
      payer: payer === "__other" ? (other.trim() ? `g:${other.trim()}` : "") : payer,
    };
    const v = validatePayment(raw, new Date(), uuidOk);
    if (!v.ok) { setErrors(v.errors); setNote(null); if (v.errors.payer) setWhoOpen(true); return; }
    setErrors({}); setBusy(true);
    const item: QueuedPayment = { id: crypto.randomUUID(), communityId, bookingId, createdAt: Date.now(), status: "waiting", reason: null, payment: raw };
    // Saved on the phone first, then sent. If there is no signal it simply waits, marked "not synced".
    const stored = await queuePayment(item);
    const res = await sendPayment(item);
    if (res.kind === "sent" || res.kind === "duplicate") {
      await removeQueuedPayment(item.id);
      const detail = `${money(v.value.amount)} ${kind === "refund" ? "to" : "from"} ${personLabel || "that person"}.`;
      setNote({ tone: "green", text: "Recorded.", detail });
      clear();
      onRecorded?.({ id: item.id, text: `${kind === "refund" ? "Refund" : "Payment"} recorded: ${detail}` });
      router.refresh();
    } else if (res.kind === "refused") {
      await removeQueuedPayment(item.id);
      setNote({ tone: "red", text: res.message });
    } else {
      setNote({ tone: "mute", text: stored ? "No signal. Saved on this phone and marked “not synced”. It will be sent when you are back online." : "No signal, and this phone could not save it. Keep this screen open and try again." });
      if (stored) clear();
      window.dispatchEvent(new Event("ik-queued-payments"));
    }
    setBusy(false);
  }

  const quick = kind === "refund"
    ? [{ label: "All they paid in", amount: hint?.paidIn ?? 0 }]
    : [{ label: "Suggested share", amount: share }, { label: "Still to suggested", amount: hint?.still ?? 0 }, { label: "Rest of booking", amount: remaining }];
  const tone = note?.tone === "red" ? "red" : note?.tone === "green" ? "green" : "mute";

  return (
    <form onSubmit={submit} noValidate className="pb-form pay-form">
      <KindTabs kind={kind} onChange={changeKind} />
      <WhoPicker kind={kind} people={people} value={payer} onPick={pick} open={whoOpen} onToggle={setWhoOpen} error={errors.payer} other={{ text: other, onType: typeOther }} />
      <AmountBox id={`${uid}-amount`} value={amount} onChange={(v) => { setAmount(v); setTouched(true); }} error={errors.amount} placeholder={share > 0 ? String(share) : "600"} />
      <QuickChips items={quick} amount={amount} onPick={(n) => { setAmount(String(n)); setTouched(true); }} />
      <MethodChips value={method} onChange={setMethod} error={errors.method} />
      <DateAndNote uid={uid} method={method} paidOn={paidOn} onDate={setPaidOn} reference={reference} onReference={setReference} errors={errors}>
        <small className="muted">Money is handed over outside the app. This only writes it down.</small>
      </DateAndNote>
      {note && (
        <div className={`pb-note ${tone}`} role={note.tone === "red" ? "alert" : "status"}>
          <PbIcon name={note.tone === "green" ? "check" : note.tone === "red" ? "alert" : "phone"} size={18} />
          <span>{note.tone === "green" ? <><b>{note.text}</b> {note.detail}</> : note.text}</span>
        </div>
      )}
      <button className="btn gold" disabled={busy}>{busy ? "Saving…" : kind === "refund" ? "Save refund" : "Save payment"}</button>
    </form>
  );
}

/** Payment records waiting on this phone for this booking: clearly marked "not synced". Orange while waiting, red only for one the server refused. */
export function QueuedPayments({ bookingId, people }: { bookingId: string; people?: Person[] }) {
  const router = useRouter();
  const [items, setItems] = useState<QueuedPayment[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const load = useCallback(async () => setItems(await readQueuedPayments(bookingId)), [bookingId]);
  useEffect(() => {
    void load();
    const t = () => void load();
    window.addEventListener("ik-queued-payments", t);
    window.addEventListener("online", t);
    return () => { window.removeEventListener("ik-queued-payments", t); window.removeEventListener("online", t); };
  }, [load]);
  if (!items.length) return null;
  const who = (value: string) => {
    const hit = people?.find((p) => p.value === value);
    return { name: hit?.label ?? (value.startsWith("g:") ? value.slice(2) : ""), number: hit?.number ?? null };
  };
  const methodName = (m: string) => METHODS.find((x) => x.value === m)?.label ?? m;
  return (
    <section className="pay-warn" aria-label="Payments not synced yet">
      <div className="pay-warn-head">
        <span className="dk-grow"><b>Not synced: {items.length} {items.length === 1 ? "payment" : "payments"}</b><small>Saved on this phone</small></span>
        <button type="button" className="btn small" onClick={async () => { const r = await flushPayments(); setMsg(r.sent ? `Sent ${r.sent}.` : "Still waiting for a signal."); await load(); if (r.sent) router.refresh(); }}>Send now</button>
      </div>
      {items.map((i) => {
        const w = who(i.payment.payer ?? "");
        const refused = i.status === "refused";
        return (
          <div key={i.id} className="pay-warn-item">
            <Shirt number={w.number} size="small" label={w.name || "Person"} />
            <span className="t grow">
              <b>{i.payment.kind === "refund" ? "Refund" : "Payment"} {money(Number(i.payment.amount.replace(/[,\s]/g, "")) || 0)}{w.name ? ` · ${w.name}` : ""}</b>
              {refused
                ? <small className="pb-red"><PbIcon name="alert" size={14} />The server did not accept it: {i.reason}</small>
                : <small><PbIcon name="clock" size={14} />Saved on this phone · waiting to sync</small>}
              <small>{i.payment.paidOn} · {methodName(i.payment.method ?? "")}</small>
            </span>
            {refused && <button type="button" className="btn red small" onClick={async () => { await removeQueuedPayment(i.id); await load(); }}>Discard</button>}
          </div>
        );
      })}
      <p className="small">Do not close this booking page until it has sent. Each one is sent by itself when you are back online.</p>
      {msg && <p className="small" role="status">{msg}</p>}
    </section>
  );
}

/* ---------- editing an existing payment record ---------- */
export function EditPaymentForm({ communityId, bookingId, paymentId, people, current, checkedBy, suggest, share = 0, payerLabel, closeHref, about }: {
  communityId: string; bookingId: string; paymentId: string; people: Person[];
  current: { payer: string; kind: Kind; amount: number; paidOn: string; method: string; reference: string };
  /** Who checked the record earlier (it loses that check when saved), or null when nobody has. */
  checkedBy?: string | null;
  suggest?: Record<string, PayHint>; share?: number;
  /** Name for the removal sentences. */
  payerLabel?: string;
  /** Where the cross at the top leads. */
  closeHref?: string;
  /** Extra block between the form and the removal fold. */
  about?: React.ReactNode;
}) {
  const [state, action, pending] = useActionState(updatePaymentAction, initial);
  const snack = useSnackbar();
  const uid = useId();
  const [kind, setKind] = useState(current.kind);
  const [method, setMethod] = useState(current.method);
  const [payer, setPayer] = useState(current.payer);
  const [whoOpen, setWhoOpen] = useState(false);
  const [amount, setAmount] = useState(String(current.amount));
  const [paidOn, setPaidOn] = useState(current.paidOn);
  const [reference, setReference] = useState(current.reference);
  const [local, setLocal] = useState<Record<string, string>>({});
  const [removing, setRemoving] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const fe: Record<string, string> = { ...(state.fieldErrors ?? {}), ...local };
  const hint = suggest?.[payer];
  const choices = people.some((p) => p.value === current.payer) ? people : [...people, { value: current.payer, label: current.payer.slice(2) }];

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const raw = { kind, amount, paidOn, method, reference, payer };
    const v = validatePayment(raw, new Date(), uuidOk);
    if (!v.ok) { setLocal(v.errors); return; }
    setLocal({});
    const fd = new FormData(e.currentTarget);
    startTransition(() => action(fd));
  };

  const removeFd = () => {
    const fd = new FormData();
    fd.set("communityId", communityId); fd.set("bookingId", bookingId); fd.set("paymentId", paymentId);
    return fd;
  };
  const doRemove = () => startTransition(() => { void deletePaymentAction(removeFd()); });
  const startRemove = () => {
    if (checkedBy) { setConfirm(true); return; }
    // an unchecked record: the delete waits 8 seconds in the browser, so Undo is possible and the database is untouched until then
    setRemoving(true);
    snack.undoable({ message: "Record removed. It is gone for good in a few seconds.", ms: 8000, commit: doRemove, onUndo: () => setRemoving(false) });
  };

  if (removing) {
    return (
      <div className="pb-note mute" role="status">
        <PbIcon name="trash" size={18} />
        <span>This record is being removed. Press Undo at the bottom of the screen to keep it.</span>
      </div>
    );
  }
  const verb = kind === "refund" ? "refund" : "payment";
  return (
    <>
      <form onSubmit={onSubmit} noValidate className="card pb-form pay-form">
        <input type="hidden" name="communityId" value={communityId} /><input type="hidden" name="bookingId" value={bookingId} /><input type="hidden" name="paymentId" value={paymentId} />
        <input type="hidden" name="kind" value={kind} /><input type="hidden" name="method" value={method} /><input type="hidden" name="payer" value={payer} />
        <div className="pay-form-head">
          <h2>Payment</h2>
          {closeHref && <Link href={closeHref} className="pb-x" aria-label="Close"><PbIcon name="x" size={20} /></Link>}
        </div>
        {checkedBy && (
          <div className="pb-note gold" role="status">
            <PbIcon name="info" size={18} />
            <span><b>Saving will mark this as not checked again.</b> {checkedBy} checked it earlier.</span>
          </div>
        )}
        <KindTabs kind={kind} onChange={setKind} />
        <WhoPicker kind={kind} people={choices} value={payer} onPick={(v) => { setPayer(v); setWhoOpen(false); }} open={whoOpen || !!fe.payer} onToggle={setWhoOpen} error={fe.payer} />
        <AmountBox id={`${uid}-amount`} name="amount" value={amount} onChange={setAmount} error={fe.amount} />
        <QuickChips
          items={kind === "refund" ? [{ label: "All they paid in", amount: hint?.paidIn ?? 0 }] : [{ label: "Suggested share", amount: share }, { label: "Still to suggested", amount: hint?.still ?? 0 }]}
          amount={amount} onPick={(n) => setAmount(String(n))} />
        <MethodChips value={method} onChange={setMethod} error={fe.method} />
        <DateAndNote uid={uid} method={method} paidOn={paidOn} onDate={setPaidOn} reference={reference} onReference={setReference} errors={fe} names>
          <small className="muted">Your name is saved with the change, and the old and new values go in the history. An edited record needs checking again.</small>
        </DateAndNote>
        {state.error && <div className="pb-note red" role="alert"><PbIcon name="alert" size={18} /><span>{state.error}</span></div>}
        <button className="btn gold" disabled={pending}>{pending ? "Saving…" : kind === "refund" ? "Save refund" : "Save payment"}</button>
      </form>

      {about}

      <Fold title="Remove this record">
        <small className="muted">Removed records disappear from the totals. The removal is written in the booking history.{checkedBy ? ` ${checkedBy} checked this one, so you will be asked to confirm.` : " You can undo it for a few seconds."}</small>
        <button type="button" className="btn red" onClick={startRemove}>Remove record</button>
      </Fold>
      <ConfirmDialog
        open={confirm} danger confirmLabel={`Remove this ${verb}`} title="Remove a checked record?"
        body={<>{checkedBy} checked this {verb}. Removing it changes {payerLabel ? `${payerLabel}’s paid amount` : "the person’s paid amount"} and the checked total of the booking. The removal is written in the history and cannot be undone.</>}
        onClose={() => setConfirm(false)} onConfirm={() => { setConfirm(false); doRemove(); }} />
    </>
  );
}
