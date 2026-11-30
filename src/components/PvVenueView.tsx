// Phase F3: the body and the side panel of the Venue page, as plain components so they can be tested with dummy data. Server-safe.
// As drawn (page 91): the short form, the bookings here, one line about who added and changed it, and the folded delete.
import { DkList, DkRow, Sec } from "@/components/Dk";
import { AlertBanner } from "@/components/PvParts";
import PvVenueForm from "@/components/PvVenueForm";
import { PvVenueDelete } from "@/components/PvVenueEdit";
import { BOOKING_LABEL, money, type BookingStatus } from "@/lib/payments";
import { amountText } from "@/lib/pbBooking";
import { bookingsText, splitWhenText } from "@/lib/pv";
import "./pv.css";
import "./pay6.css";

export type PvVenueData = { id: string; name: string; address: string; contact: string; booking_count: number; created_by_name: string | null; changed_by_name: string | null };
export type PvVenueBooking = { id: string; whenText: string; status: BookingStatus; contributed: number; total: number };

function BookingsHere({ communityId, bookings }: { communityId: string; bookings: PvVenueBooking[] }) {
  return (
    <>
      <Sec title="Bookings here" />
      {bookings.length === 0 ? <small className="muted">No bookings yet. This venue can be deleted.</small> : (
        <DkList>
          {bookings.map((b) => {
            const when = splitWhenText(b.whenText);
            return <DkRow key={b.id} href={`/c/${communityId}/payments/${b.id}`} title={`${when.day} · ${BOOKING_LABEL[b.status]}`} sub={`${money(b.contributed)} of ${amountText(b.total)}${when.time ? ` · ${when.time}` : ""}`} />;
          })}
        </DkList>
      )}
    </>
  );
}

/** The right-hand panel (shown from 1360 px up; below that the same list sits under the form). */
export function PvVenuePanel({ communityId, bookings }: { communityId: string; bookings: PvVenueBooking[] }) {
  return <section className="stack pv-bk-panel" aria-label="Bookings at this venue"><BookingsHere communityId={communityId} bookings={bookings} /></section>;
}

export function PvVenueBody({ communityId, venue: v, bookings, inUse, canDelete = true }: { communityId: string; venue: PvVenueData; bookings: PvVenueBooking[]; inUse: boolean; canDelete?: boolean }) {
  const added = v.created_by_name ?? "—", changed = v.changed_by_name ?? "—";
  return (
    <>
      {inUse && <AlertBanner><b>This venue has bookings, so it cannot be deleted.</b><br /><span style={{ fontWeight: 500 }}>Another member just booked it. Cancel or delete those bookings first.</span></AlertBanner>}
      <PvVenueForm mode="edit" communityId={communityId} venueId={v.id} venue={{ name: v.name, address: v.address, contact: v.contact }} idp="pv-ve">
        <section className="stack pv-bk-inline" aria-label="Bookings at this venue"><BookingsHere communityId={communityId} bookings={bookings} /></section>
        <small className="muted pv-by">
          {bookingsText(v.booking_count)} · {added === changed ? <>added by and changed by <b>{added}</b></> : <>added by <b>{added}</b>, changed by <b>{changed}</b></>}
        </small>
        <PvVenueDelete communityId={communityId} venueId={v.id} name={v.name} bookingCount={v.booking_count} canDelete={canDelete} addedBy={v.created_by_name} open={inUse} />
      </PvVenueForm>
    </>
  );
}
