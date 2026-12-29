import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Frame from "@/components/Frame";
import { TrophyHistory } from "@/components/Trophy";
import { requireMember } from "@/lib/community";
import { monthKey, monthTables } from "@/lib/monthAward";
import { getPlayerInCommunity } from "@/lib/profile";
import { communityLines, playerLines } from "@/lib/reports";
import { seriesAwardsOf } from "@/lib/seriesCounts";
import { requireAcceptedUser } from "@/lib/session";
import { TROPHY_NAMES, isTrophyKind, matchWins, monthWins, seriesWinsOf, type TrophyKind, type TrophyWin } from "@/lib/trophies";
import { getZone } from "@/lib/zone";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ kind: string }> }): Promise<Metadata> {
  const { kind } = await params;
  return { title: isTrophyKind(kind) ? TROPHY_NAMES[kind] : "Trophy" };
}

async function winsOf(kind: TrophyKind, communityId: string, userId: string): Promise<TrophyWin[]> {
  if (kind === "series") return seriesWinsOf(await seriesAwardsOf(communityId), userId, communityId);
  const zone = await getZone();
  if (kind === "match") return matchWins(await playerLines(communityId, userId), communityId, zone);
  return monthWins(monthTables(await communityLines(communityId), new Map(), zone), userId, monthKey(new Date(), zone), communityId);
}

export default async function TrophyPage({ params }: { params: Promise<{ id: string; userId: string; kind: string }> }) {
  const { id, userId, kind } = await params;
  const me = await requireAcceptedUser();
  await requireMember(id, me.id);
  if (!isTrophyKind(kind)) notFound();
  const p = await getPlayerInCommunity(id, userId);
  if (!p) notFound();

  return (
    <Frame communityId={id} title={TROPHY_NAMES[kind]} subtitle={<small className="muted">{p.name}</small>} back={me.id === userId ? `/c/${id}/profile` : `/c/${id}/players/${userId}`}>
      <div className="stack">
        <TrophyHistory kind={kind} wins={await winsOf(kind, id, userId)} />
      </div>
    </Frame>
  );
}
