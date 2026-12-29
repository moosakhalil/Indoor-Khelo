import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Frame from "@/components/Frame";
import PlayerCard from "@/components/PlayerCard";
import { badgesOf } from "@/lib/badges";
import { careerOf } from "@/lib/career";
import { requireMember } from "@/lib/community";
import { monthKey, monthTables, monthsWonBy } from "@/lib/monthAward";
import { getPlayerInCommunity } from "@/lib/profile";
import { communityLines } from "@/lib/reports";
import { seriesAwardCounts } from "@/lib/seriesCounts";
import { requireAcceptedUser } from "@/lib/session";
import { cardFigures } from "@/lib/trophies";
import { PLAYING_ROLES, labelOf } from "@/lib/validation";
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
  const lines = everyone.get(userId) ?? [];
  const badges = badgesOf(lines);
  const isMe = me.id === userId;

  return (
    <Frame communityId={id} title={isMe ? "My player card" : "Player card"} back={isMe ? `/c/${id}/profile` : `/c/${id}/players/${userId}`}>
      <div className="stack">
        <PlayerCard card={{
          community: community.name, name: p.name, number: p.player_number,
          role: labelOf(PLAYING_ROLES, p.playing_role) ?? "Player",
          figures: cardFigures(p.playing_role, careerOf(lines)),
          trophies: {
            match: lines.filter((l) => l.pom).length,
            month: monthsWonBy(monthTables(everyone, new Map(), zone), userId, monthKey(new Date(), zone)).length,
            series: seriesWins.get(userId) ?? 0,
          },
          badges: { earned: badges.filter((b) => b.earned).length, total: badges.length },
        }} />
      </div>
    </Frame>
  );
}
