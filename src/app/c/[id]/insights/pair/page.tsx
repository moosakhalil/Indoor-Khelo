import type { Metadata } from "next";
import Frame from "@/components/Frame";
import PairShare from "@/components/PairShare";
import { loadCommunityStates } from "@/lib/analyticsData";
import { listApprovedMembers, requireMember } from "@/lib/community";
import { requireAcceptedUser } from "@/lib/session";
import { pairCardOf } from "@/lib/shareCardData";
import { getZone } from "@/lib/zone";
import "@/components/ld.css";

export const metadata: Metadata = { title: "Partnership picture" };
export const dynamic = "force-dynamic";

// One pair's partnership as a picture to share. Any member can open it. Members only, like the Partnerships list.
export default async function PairCardPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ a?: string; b?: string }> }) {
  const { id } = await params;
  const q = await searchParams;
  const user = await requireAcceptedUser();
  const { community } = await requireMember(id, user.id);
  const [members, states, zone] = await Promise.all([listApprovedMembers(id), loadCommunityStates(id), getZone()]);
  const byId = new Map(members.map((m) => [m.user_id, { name: m.name, number: m.player_number }] as const));
  const card = pairCardOf({ community: community.name, states, a: q.a ?? "", b: q.b ?? "", member: (x) => byId.get(x), zone });
  return (
    <Frame communityId={id} title="Share partnership" back={`/c/${id}/insights?tab=partnerships`}>
      {card ? (
        <div className="stack ld-page"><PairShare card={card} /></div>
      ) : (
        <div className="card"><b>Nothing to share</b><p className="muted small" style={{ margin: "4px 0 0" }}>These two have not batted together in a finished match.</p></div>
      )}
    </Frame>
  );
}
