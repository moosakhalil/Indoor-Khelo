import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BadgeList } from "@/components/Badges";
import Frame from "@/components/Frame";
import { badgesOf } from "@/lib/badges";
import { requireMember } from "@/lib/community";
import { getPlayerInCommunity } from "@/lib/profile";
import { playerLines } from "@/lib/reports";
import { requireAcceptedUser } from "@/lib/session";
import { getZone } from "@/lib/zone";

export const metadata: Metadata = { title: "All badges" };
export const dynamic = "force-dynamic";

export default async function BadgesPage({ params }: { params: Promise<{ id: string; userId: string }> }) {
  const { id, userId } = await params;
  const me = await requireAcceptedUser();
  await requireMember(id, me.id);
  const p = await getPlayerInCommunity(id, userId);
  if (!p) notFound();
  const [lines, zone] = await Promise.all([playerLines(id, userId), getZone()]);

  return (
    <Frame communityId={id} title="All badges" subtitle={<small className="muted">{p.name}</small>} back={`/c/${id}/players/${userId}`}>
      <div className="stack">
        <BadgeList badges={badgesOf(lines)} zone={zone} />
      </div>
    </Frame>
  );
}
