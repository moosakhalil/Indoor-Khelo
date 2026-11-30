import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Frame from "@/components/Frame";
import PvBookingForm from "@/components/PvBookingForm";
import { getBooking, listPayments, listSharing, listVenues } from "@/lib/bookings";
import { requireMember } from "@/lib/community";
import { formatWhen, toLocalInput } from "@/lib/matchRules";
import { mayManage } from "@/lib/ownerRule";
import { requireAcceptedUser } from "@/lib/session";
import { getZone } from "@/lib/zone";

export const metadata: Metadata = { title: "Edit booking" };
export const dynamic = "force-dynamic";

// As drawn (page 85): the same fields as New booking, prefilled, the status, "What this changes", a confirm before a cost change that affects the
// people sharing, and cancel or delete folded at the end.
export default async function EditBookingPage({ params }: { params: Promise<{ id: string; bookingId: string }> }) {
  const { id, bookingId } = await params;
  const user = await requireAcceptedUser();
  const { membership } = await requireMember(id, user.id);
  const [b, venues, tz] = await Promise.all([getBooking(id, bookingId), listVenues(id), getZone()]);
  if (!b) notFound();
  const [sharing, payments] = await Promise.all([listSharing(bookingId), listPayments(bookingId)]);
  const canDelete = mayManage({ id: user.id, admin: membership.role === "admin" }, b.created_by);   // delete: who added the booking, or an Admin
  return (
    <Frame communityId={id} title="Edit booking" back={`/c/${id}/payments/${bookingId}`} task>
      <PvBookingForm mode="edit" communityId={id} bookingId={bookingId} cancelHref={`/c/${id}/payments/${bookingId}`} people={sharing.length}
        venues={venues.map((v) => ({ id: v.id, name: v.name, address: v.address }))}
        manage={{ status: b.status, payments: payments.length, canDelete, addedBy: b.created_by_name, venue: b.venue_name, when: formatWhen(b.starts_at, tz) }}
        defaults={{ venueId: b.venue_id, when: toLocalInput(b.starts_at, tz), durationMinutes: b.duration_minutes, totalCost: b.total_cost, reference: b.reference, notes: b.notes }} />
    </Frame>
  );
}
