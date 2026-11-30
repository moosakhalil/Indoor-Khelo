import type { Metadata } from "next";
import { redirect } from "next/navigation";
import CnTopBar from "@/components/CnTopBar";
import ProfileSetupForm from "@/components/ProfileSetupForm";
import { getCommunity, getMembership } from "@/lib/community";
import { getProfile } from "@/lib/profile";
import { afterNumberHref, profileIsEmpty } from "@/lib/profileSetup";
import { requireAcceptedUser } from "@/lib/session";

export const metadata: Metadata = { title: "How you play" };

// Asked once, right after the first player number in a community. Optional: Skip goes straight on, and a person who has already
// filled in any choice never sees this page (they are sent on). It never blocks joining, lineups or scoring.
export default async function ProfileSetupPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ new?: string }> }) {
  const { id } = await params;
  const { new: n } = await searchParams;
  const isNew = n === "1";
  const user = await requireAcceptedUser();
  const community = await getCommunity(id);
  if (!community) redirect("/choose");
  const m = await getMembership(id, user.id);
  if (!m || m.status !== "approved") redirect("/choose");
  if (m.player_number === null) redirect(`/c/${id}/number${isNew ? "?new=1" : ""}`);   // the number comes first
  const next = afterNumberHref(id, isNew);
  const profile = await getProfile(user.id);
  if (!profileIsEmpty(profile)) redirect(next);
  return (
    <main className="app ft6-app">
      <CnTopBar title="How you play" />
      <ProfileSetupForm communityId={id} isNew={isNew} skipHref={next} communityName={community.name} />
    </main>
  );
}
