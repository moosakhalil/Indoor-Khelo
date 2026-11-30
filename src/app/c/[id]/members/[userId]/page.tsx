import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Frame from "@/components/Frame";
import MembersList from "@/components/MembersList";
import SectionTabs from "@/components/SectionTabs";
import { listAllApprovedMembers, memberFigures } from "@/lib/b3Data";
import { getMembership, isUuid, listPending, requireAdmin } from "@/lib/community";
import { requireAcceptedUser } from "@/lib/session";
import "@/components/b3.css";

export const metadata: Metadata = { title: "Manage member" };

// The Members table with this person's pop-up open. Admin only (checked here on the server); the actions themselves are
// checked again in the server actions.
export default async function ManageMemberPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; userId: string }>;
  searchParams: Promise<{ error?: string; done?: string; do?: string }>;
}) {
  const { id, userId } = await params;
  const { error, done, do: wants } = await searchParams;
  if (!isUuid(userId)) notFound();
  const me = await requireAcceptedUser();
  const { community } = await requireAdmin(id, me.id);
  const m = await getMembership(id, userId);
  if (!m || m.status !== "approved") notFound();
  const [members, figures, pending] = await Promise.all([listAllApprovedMembers(id), memberFigures(id), listPending(id)]);

  return (
    <Frame communityId={id} title="Community">
      <SectionTabs communityId={id} section="community" current="members" />
      <MembersList
        members={members}
        figures={figures}
        pending={pending.length}
        meId={me.id}
        isAdmin
        communityId={id}
        communityName={community.name}
        open={{
          userId,
          error,
          done: done === "number",
          wants: wants === "role" || wants === "number" || wants === "remove" ? wants : undefined,
        }}
      />
    </Frame>
  );
}
