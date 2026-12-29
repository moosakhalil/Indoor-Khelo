import type { Metadata } from "next";
import Frame from "@/components/Frame";
import { MonthPageView } from "@/components/MonthParts";
import { listApprovedMembers, requireMember } from "@/lib/community";
import { monthKey, monthTables } from "@/lib/monthAward";
import { communityLines } from "@/lib/reports";
import { requireAcceptedUser } from "@/lib/session";
import { getZone } from "@/lib/zone";

export const metadata: Metadata = { title: "Player of the Month" };
export const dynamic = "force-dynamic";

export default async function MonthPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ m?: string }> }) {
  const { id } = await params;
  const { m } = await searchParams;
  const user = await requireAcceptedUser();
  await requireMember(id, user.id);
  const [members, lines, zone] = await Promise.all([listApprovedMembers(id), communityLines(id), getZone()]);
  const nowKey = monthKey(new Date(), zone);
  const tables = monthTables(lines, new Map(members.map((x) => [x.user_id, { name: x.name, number: x.player_number }])), zone);
  // the month asked for; otherwise the last finished one, otherwise the current one
  const selected = tables.find((t) => t.month === m) ?? tables.find((t) => t.month < nowKey) ?? tables[0] ?? null;

  return (
    <Frame communityId={id} title="Player of the Month" back={`/c/${id}/leaderboard`}>
      <div className="stack">
        <MonthPageView communityId={id} tables={tables} selected={selected} nowKey={nowKey} meId={user.id} members={new Set(members.map((x) => x.user_id))} />
      </div>
    </Frame>
  );
}
