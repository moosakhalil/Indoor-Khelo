import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Frame from "@/components/Frame";
import PlayerCard from "@/components/PlayerCard";
import { cardOf } from "@/lib/cardData";
import { requireMember } from "@/lib/community";
import { monthKey, monthTables, monthsWonBy } from "@/lib/monthAward";
import { getPlayerInCommunity } from "@/lib/profile";
import { communityLines } from "@/lib/reports";
import { seriesAwardCounts } from "@/lib/seriesCounts";
import { requireAcceptedUser } from "@/lib/session";
import { getZone } from "@/lib/zone";

export const metadata: Metadata = { title: "Player card" };
export const dynamic = "force-dynamic";

// Any member can open and share any member's card (decided 2026-12-29). The figures are the whole career in this community.
export default async function CardPage({ params }: { params: Promise<{ id: string; userId: string }> }) {
  const { id, userId } = await params;
  const me = await requireAcceptedUser();
  const { community } = await requireMember(id, me.id);
  const p = await getPlayerInCommunity(id, userId);
  if (!p) notFound();
  const [everyone, seriesWins, zone] = await Promise.all([communityLines(id), seriesAwardCounts(id), getZone()]);
  const isMe = me.id === userId;
  const card = cardOf({
    community: community.name, player: { name: p.name, number: p.player_number, playingRole: p.playing_role },
    lines: everyone.get(userId) ?? [],
    monthsWon: monthsWonBy(monthTables(everyone, new Map(), zone), userId, monthKey(new Date(), zone)),
    series: seriesWins.get(userId) ?? 0,
  });

  return (
    <Frame communityId={id} title={isMe ? "My player card" : "Player card"} back={isMe ? `/c/${id}/profile` : `/c/${id}/players/${userId}`}>
      <div className="stack">
        <PlayerCard card={card} />
      </div>
    </Frame>
  );
}
