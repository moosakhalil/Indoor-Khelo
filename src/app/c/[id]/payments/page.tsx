import type { Metadata } from "next";
import Frame from "@/components/Frame";
import SectionTabs from "@/components/SectionTabs";
import PvHome from "@/components/PvHome";
import { listVenues } from "@/lib/bookings";
import { requireMember } from "@/lib/community";
import { requireAcceptedUser } from "@/lib/session";
import { listBookingsWithMoney } from "@/lib/pvData";
import { getZone } from "@/lib/zone";

export const metadata: Metadata = { title: "Payments" };
export const dynamic = "force-dynamic";

// As drawn (page 82): filter chips, bookings as cards with their money bar, then rows to My payments and Venues, one gold "New booking",
// and a preview of the selected booking beside the list on wide screens. Any approved member sees and can use everything here.
export default async function PaymentsPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ deleted?: string }> }) {
  const { id } = await params;
  const { deleted } = await searchParams;
  const user = await requireAcceptedUser();
  await requireMember(id, user.id);
  const tz = await getZone();
  const [{ upcoming, past }, venues] = await Promise.all([listBookingsWithMoney(id, tz), listVenues(id)]);
  return (
    <Frame communityId={id} title="Community">
      <SectionTabs communityId={id} section="community" current="payments" />
      <PvHome communityId={id} upcoming={upcoming} past={past} venueCount={venues.length} deleted={!!deleted} />
    </Frame>
  );
}
