// Phase F3: small shared pieces of the Payments screens (no hooks, safe in server and client components).
import { IconCheck, IconWarn } from "@/components/B4Icons";
import { Steps } from "@/components/Dk";
import { BOOKING_LABEL, STATUS_WORDS, type BookingStatus, type MemberStatus } from "@/lib/payments";
import "./pv.css";
import "./pay6.css";

/** Progress ring with the percentage printed inside, so nothing is colour only. */
export function Ring({ percent, size = 56, label }: { percent: number; size?: number; label?: string }) {
  const p = Math.max(0, Math.min(100, Math.round(percent)));
  const r = 22, c = 2 * Math.PI * r;
  return (
    <span className="pv-ring" style={{ width: size, height: size }} role="img" aria-label={label ?? `${p} percent contributed`}>
      <svg viewBox="0 0 56 56" width={size} height={size} aria-hidden="true" focusable="false">
        <circle cx="28" cy="28" r={r} fill="none" strokeWidth="6" className="pv-ring-bg" />
        {p > 0 && <circle cx="28" cy="28" r={r} fill="none" strokeWidth="6" strokeLinecap="round" className="pv-ring-fg" strokeDasharray={`${(c * p) / 100} ${c}`} transform="rotate(-90 28 28)" />}
      </svg>
      <b className="pv-ring-n" aria-hidden="true">{p}<small>%</small></b>
    </span>
  );
}

const STATUS_TONE: Record<BookingStatus, string> = { pending: "", confirmed: "green", completed: "gold", cancelled: "red" };
/** Booking status as a word in a small tag (never colour alone). */
export function StatusBadge({ status }: { status: BookingStatus }) {
  return <span className={`pay-tag ${STATUS_TONE[status]}`}>{BOOKING_LABEL[status]}</span>;
}

/** A red banner with an alert icon (never colour only). */
export function AlertBanner({ children, retry }: { children: React.ReactNode; retry?: React.ReactNode }) {
  return (
    <div className="pv-banner red" role="alert" tabIndex={-1} data-pv-summary>
      <IconWarn size={18} />
      <div className="pv-banner-t">{children}</div>
      {retry}
    </div>
  );
}
export function OkBanner({ children }: { children: React.ReactNode }) {
  return <div className="pv-banner green" role="status"><IconCheck size={18} /><div className="pv-banner-t">{children}</div></div>;
}

/** A field error with an alert icon. `id` is used by aria-describedby on the field. */
export function FieldError({ id, text }: { id: string; text?: string }) {
  return text ? <p className="pv-err" id={id}><IconWarn size={15} /><span>{text}</span></p> : null;
}

/** The three steps of a new booking: Details now, then Who shares and Pay (they come after saving). */
export function StepBar({ now = 1 }: { now?: number }) {
  return <Steps steps={["Details", "Who shares", "Pay"]} at={now - 1} />;
}

const PILL: Record<MemberStatus, string> = { unpaid: "red", pending: "orange", partial: "orange", paid: "green" };
/** One person's status as words (Unpaid, Pending check, Partly paid, Paid), never colour alone. */
export function MemberPill({ status }: { status: MemberStatus }) {
  return <span className={`pill ${PILL[status]}`}>{STATUS_WORDS[status].toUpperCase()}</span>;
}
