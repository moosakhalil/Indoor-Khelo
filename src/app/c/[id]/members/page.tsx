import type { Metadata } from "next";
import Frame from "@/components/Frame";
import SectionTabs from "@/components/SectionTabs";
import MembersList from "@/components/MembersList";
import { listPending, requireMember } from "@/lib/community";
import { listAllApprovedMembers, memberFigures } from "@/lib/b3Data";
import { requireAcceptedUser } from "@/lib/session";
import "@/components/b3.css";

export const metadata: Metadata = { title: "Members" };

export default async function MembersPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireAcceptedUser();
  const { community, membership } = await requireMember(id, user.id);
  const isAdmin = membership.role === "admin";
  const [members, figures, pending] = await Promise.all([
    listAllApprovedMembers(id),
    memberFigures(id),
    isAdmin ? listPending(id) : Promise.resolve([]),
  ]);
  return (
    <Frame communityId={id} title="Community">
      <SectionTabs communityId={id} section="community" current="members" />
      <MembersList members={members} figures={figures} pending={pending.length} meId={user.id} isAdmin={isAdmin} communityId={id} communityName={community.name} />
    </Frame>
  );
}
