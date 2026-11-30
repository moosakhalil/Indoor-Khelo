"use client";
// Phase F4 (UI redesign, payments): the rows of "My payments" with the All / To cover / Paid chips. The numbers come from myPayments() in
// bookings.ts (unchanged); this only arranges them. A booking is "to cover" by the same rule as "Still suggested": I am in the sharing
// list, it is not cancelled and my suggested share is not reached.
import Link from "next/link";
import { useState } from "react";
import { BookingBadge, StatusBadge } from "@/components/BookingBits";
import { memberStatus, type BookingStatus } from "@/lib/payments";
import { amountText, needsCover } from "@/lib/pbBooking";
import "./pb.css";
import "./pay6.css";

export type MyRow = { bookingId: string; venue: string; when: string; status: BookingStatus; owner: "member" | "payer"; share: number; paid: number; checked: number };
type Tab = "all" | "cover" | "paid";

export default function MyPaymentsView({ communityId, rows }: { communityId: string; rows: MyRow[] }) {
  const [tab, setTab] = useState<Tab>("all");
  const cover = rows.filter(needsCover);
  const shown = tab === "all" ? rows : tab === "cover" ? cover : rows.filter((r) => !needsCover(r));
  const counts = { all: rows.length, cover: cover.length, paid: rows.length - cover.length };
  return (
    <>
      <div className="dk-chips" role="tablist" aria-label="Filter my bookings">
        {(["all", "cover", "paid"] as const).map((t) => (
          <button key={t} type="button" role="tab" aria-selected={tab === t} className={`dk-chip${tab === t ? " on" : ""}`} onClick={() => setTab(t)}>
            {t === "all" ? "All" : t === "cover" ? "To cover" : "Paid"} {counts[t]}
          </button>
        ))}
      </div>
      {shown.length === 0 ? (
        <div className="card"><small className="muted">{tab === "cover" ? "Nothing left to cover." : "Nothing here."}</small></div>
      ) : shown.map((r) => {
        const base = `/c/${communityId}/payments/${r.bookingId}`;
        return (
          <div key={r.bookingId} className="card pay-my">
            <div className="pay-tagrow">
              <BookingBadge status={r.status} />
              {r.owner === "member" ? <StatusBadge status={memberStatus(r.share, r.paid, r.checked)} /> : <span className="pay-tag">Paid for others</span>}
            </div>
            <b>{r.venue}</b>
            <small className="muted">{r.when}{r.owner === "member" ? ` · share ${amountText(r.share)}` : ""} · paid {amountText(Math.max(0, r.paid))}</small>
            <div className="pay-btns">
              {needsCover(r) && <Link href={`${base}?record=me`} className="btn gold small">Record my payment</Link>}
              <Link href={base} className="btn small" aria-label={`Open ${r.venue}, ${r.when}`}>Open</Link>
            </div>
          </div>
        );
      })}
    </>
  );
}
