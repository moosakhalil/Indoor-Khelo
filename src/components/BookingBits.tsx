// Phase 7: small pieces shared by the booking screens. Server components.
// Laid out as drawn (page 84): status tags with words, the money card with its bar, the strip of four figures, and the words about the
// suggested share. The first three exports (BookingStatusChip, StatusPill, MoneyCard) are unchanged.
import PbIcon, { type PbIconName } from "@/components/PbIcons";
import { Strip } from "@/components/Dk";
import Shirt from "@/components/Shirt";
import { BOOKING_LABEL, money, type BookingStatus, type MemberStatus, STATUS_WORDS, type Summary } from "@/lib/payments";
import { amountText, heroNumbers } from "@/lib/pbBooking";
import "./pb.css";
import "./pay6.css";

const TONE: Record<BookingStatus, string> = { pending: "", confirmed: "green", cancelled: "red", completed: "gold" };
export function BookingStatusChip({ status }: { status: BookingStatus }) {
  return <span className={`chip ${TONE[status]}`}>{BOOKING_LABEL[status]}</span>;
}

const PILL: Record<MemberStatus, string> = { unpaid: "red", pending: "orange", partial: "orange", paid: "green" };
/** Statuses are always words, never colour alone. */
export function StatusPill({ status }: { status: MemberStatus }) {
  return <span className={`pill ${PILL[status]}`}>{STATUS_WORDS[status].toUpperCase()}</span>;
}

/** Total cost, what has been contributed, what is still open, with a progress bar. */
export function MoneyCard({ s, share, people, surplusAmount }: { s: Summary; share: number; people: number; surplusAmount: number }) {
  return (
    <section className="card">
      <div className="row space"><b>Cost</b><b style={{ fontSize: "1.2rem" }}>{money(s.total)}</b></div>
      <div className="progress" role="progressbar" aria-valuenow={s.percent} aria-valuemin={0} aria-valuemax={100} aria-label={`${s.percent} percent contributed`}><span style={{ width: `${s.percent}%` }} /></div>
      <div className="two" style={{ marginTop: 10 }}>
        <div><small className="muted">Contributed</small><br /><b style={{ color: "var(--green-text)", fontSize: "1.1rem" }}>{money(s.contributed)}</b></div>
        <div style={{ textAlign: "right" }}>
          <small className="muted">{s.overBy > 0 ? "Over the cost by" : "Still open"}</small><br />
          <b style={{ fontSize: "1.1rem", color: s.overBy > 0 ? "var(--gold-text)" : s.balance > 0 ? "var(--orange)" : "var(--green-text)" }}>{money(s.overBy > 0 ? s.overBy : s.balance)}</b>
        </div>
      </div>
      {s.refunded > 0 && <p className="muted small" style={{ margin: "6px 0 0" }}>{money(s.refunded)} has been refunded.</p>}
      {people > 0 ? (
        <p className="muted small" style={{ margin: "8px 0 0", lineHeight: 1.5 }}>
          Suggested share if {people} {people === 1 ? "person shares" : "people share"}: <b style={{ color: "var(--white)" }}>{money(share)}</b> each
          {surplusAmount > 0 ? ` (rounded up, so ${money(surplusAmount)} extra is collected)` : ""}. It is only a suggestion: paying is up to the group. Some can pay more, some less, or one person can cover it all.
        </p>
      ) : <p className="muted small" style={{ margin: "8px 0 0" }}>Choose who shares the cost to see a suggested share. Paying is up to the group.</p>}
    </section>
  );
}

/* ---------- as drawn ---------- */
const MEMBER_TONE: Record<MemberStatus, string> = { unpaid: "", pending: "orange", partial: "orange", paid: "green" };
/** A person's status as a word in a small tag (never colour alone). */
export function StatusBadge({ status }: { status: MemberStatus }) {
  return <span className={`pay-tag ${MEMBER_TONE[status]}`}>{STATUS_WORDS[status]}</span>;
}

/** The booking's own status (Pending, Confirmed, Completed, Cancelled) as a word in a small tag. */
export function BookingBadge({ status }: { status: BookingStatus }) {
  return <span className={`pay-tag ${TONE[status]}`}>{BOOKING_LABEL[status]}</span>;
}

/** The money first: status, percent and the actions menu, the bar, one line, then four figures side by side. */
export function MoneyHero({ s, status, share, people, menu }: { s: Summary; status: BookingStatus; share: number; people: number; menu?: React.ReactNode }) {
  const cancelled = status === "cancelled";
  const h = heroNumbers(s, cancelled);
  const each: [React.ReactNode, string] = [people > 0 ? amountText(share) : "–", "Each"];
  const figures: [React.ReactNode, string][] = [
    [amountText(h.checked), "Checked"],
    [amountText(h.waiting), "Waiting check"],
    ...(cancelled
      ? [[amountText(h.refunded), "Refunded"] as [React.ReactNode, string]]
      : [[amountText(h.over > 0 ? h.over : h.open), h.over > 0 ? "Over" : "Open"] as [React.ReactNode, string], each]),
  ];
  return (
    <>
      <section className="card pay-hero" id="money" aria-label="The money">
        <div className="pay-tagrow">
          <BookingBadge status={status} />
          <span className="grow" />
          <b className="pay-pct" aria-hidden="true">{h.percent}%</b>
          {menu}
        </div>
        <div className={`pay-meter ${h.tone}`} role="progressbar" aria-valuenow={h.percent} aria-valuemin={0} aria-valuemax={100} aria-label={`${h.percent} percent contributed`}><i style={{ width: `${Math.max(0, Math.min(100, h.percent))}%` }} /></div>
        <small className="muted">
          {cancelled ? `${h.bigLabel}: ${money(h.big)} · ${h.ofLine}` : `${money(h.big)} of ${amountText(s.total)} contributed`}
          {h.refunded > 0 ? ` · Refunded by hand: ${money(h.refunded)}` : ""}
        </small>
      </section>
      <Strip label="Money figures" items={figures} />
    </>
  );
}

/** The words about the suggested share, kept with the list of people. */
export function ShareHint({ share, people, surplusAmount }: { share: number; people: number; surplusAmount: number }) {
  if (people <= 0) return <small className="muted">Choose who shares the cost to see a suggested share. Paying is up to the group.</small>;
  return (
    <div>
      <b>Suggested share: {money(share)} each</b> · {people} {people === 1 ? "person" : "people"}
      {surplusAmount > 0 && <span> Rounded up, so {money(surplusAmount)} extra is collected.</span>}
      <small className="muted" style={{ display: "block" }}>Only a suggestion. Some pay more, some less, or one person covers it all. Paying is up to the group.</small>
    </div>
  );
}

/** A message on the page: icon, words and a coloured edge. `red` is for refusals only; a friendly notice is never red. */
export function Notice({ tone, children, role, action }: { tone: "green" | "gold" | "red" | "mute"; children: React.ReactNode; role?: "status" | "alert"; action?: React.ReactNode }) {
  const icon: PbIconName = tone === "green" ? "check" : tone === "red" ? "alert" : "info";
  return (
    <div className={`pb-banner ${tone}`} role={role ?? (tone === "red" ? "alert" : "status")}>
      <PbIcon name={icon} size={18} />
      <span className="grow">{children}</span>
      {action}
    </div>
  );
}

/** One payment record, on the Edit page: who, the signed amount, method, date, whether it is checked and who recorded it. */
export function RecordSummary({ name, number, guest, kind, amount, methodLabel, paidOn, checkedBy, recordedBy, changedBy, className }: {
  name: string; number: number | null; guest: boolean; kind: "payment" | "refund"; amount: number; methodLabel: string; paidOn: string; checkedBy: string | null; recordedBy: string; changedBy: string | null; className?: string;
}) {
  const refund = kind === "refund";
  return (
    <section className={`card pb-recsum ${className ?? ""}`} aria-label="The record">
      <Shirt number={number} size="normal" label={guest ? "Guest, no player number" : undefined} />
      <div className="grow">
        <b>{name}{guest ? " (guest)" : ""}</b>
        <b className={`pb-amt big ${refund ? "refund" : "pay"}`}>{refund ? "−" : "+"}{money(amount)}</b>
        <small className="muted">{refund ? "Refund" : "Payment"} · {methodLabel} · {paidOn}</small>
        <div className="pb-recsum-state">
          {checkedBy ? <span className="pb-chk ok"><PbIcon name="check" size={14} />Checked by {checkedBy}</span> : <span className="pb-chk wait"><PbIcon name="clock" size={14} />Not checked yet</span>}
          <small className="muted">Recorded by {recordedBy}{changedBy && changedBy !== recordedBy ? `, changed by ${changedBy}` : ""}</small>
        </div>
      </div>
    </section>
  );
}
