import type { Metadata } from "next";
import Frame from "@/components/Frame";
import RecordShare from "@/components/RecordShare";
import { loadCommunityStates } from "@/lib/analyticsData";
import { listApprovedMembers, requireMember } from "@/lib/community";
import { query } from "@/lib/db";
import { requireAcceptedUser } from "@/lib/session";
import { RECORD_KEYS, recordCardOf, type RecordKey } from "@/lib/shareCardData";
import { colourFinder } from "@/lib/teamColors";
import { getZone } from "@/lib/zone";
import "@/components/ld.css";

export const metadata: Metadata = { title: "Record picture" };
export const dynamic = "force-dynamic";

// One community record as a picture to share. Any member can open it.
export default async function RecordCardPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ r?: string }> }) {
  const { id } = await params;
  const q = await searchParams;
  const user = await requireAcceptedUser();
  const { community } = await requireMember(id, user.id);
  const [members, states, teams, zone] = await Promise.all([
    listApprovedMembers(id), loadCommunityStates(id),
    // the same order as everywhere else, so each team keeps its colour
    query<{ name: string }>("select name from team where community_id = $1 order by created_at, id", [id]), getZone(),
  ]);
  const byId = new Map(members.map((m) => [m.user_id, { name: m.name, number: m.player_number }] as const));
  const record = (RECORD_KEYS as readonly string[]).includes(q.r ?? "") ? (q.r as RecordKey) : null;
  const card = record && recordCardOf({ community: community.name, states, record, member: (x) => byId.get(x), colorOf: colourFinder(teams.map((t) => t.name)), zone });
  return (
    <Frame communityId={id} title="Share record" back={`/c/${id}/insights?tab=records`}>
      {card ? (
        <div className="stack ld-page"><RecordShare card={card} /></div>
      ) : (
        <div className="card"><b>Nothing to share yet</b><p className="muted small" style={{ margin: "4px 0 0" }}>Nobody holds this record yet.</p></div>
      )}
    </Frame>
  );
}
