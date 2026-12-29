import type { Metadata } from "next";
import Frame from "@/components/Frame";
import { MonthPageView } from "@/components/MonthParts";
import { cardOf } from "@/lib/cardData";
import type { CardData } from "@/lib/cardPicture";
import { listApprovedMembers, requireMember } from "@/lib/community";
import { monthKey, monthTables, monthsWonBy } from "@/lib/monthAward";
import { getPlayerInCommunity } from "@/lib/profile";
import { communityLines } from "@/lib/reports";
import { seriesAwardCounts } from "@/lib/seriesCounts";
import { requireAcceptedUser } from "@/lib/session";
import { getZone } from "@/lib/zone";

export const metadata: Metadata = { title: "Player of the Month" };
export const dynamic = "force-dynamic";

export default async function MonthPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ m?: string }> }) {
  const { id } = await params;
  const { m } = await searchParams;
  const user = await requireAcceptedUser();
  const { community } = await requireMember(id, user.id);
  const [members, lines, zone] = await Promise.all([listApprovedMembers(id), communityLines(id), getZone()]);
  const nowKey = monthKey(new Date(), zone);
  const tables = monthTables(lines, new Map(members.map((x) => [x.user_id, { name: x.name, number: x.player_number }])), zone);
  // the month asked for; otherwise the last finished one, otherwise the current one
  const selected = tables.find((t) => t.month === m) ?? tables.find((t) => t.month < nowKey) ?? tables[0] ?? null;

  // each winner's card, with this month's figures, ready to share
  const cards = new Map<string, CardData>();
  if (selected?.winners.length) {
    const seriesWins = await seriesAwardCounts(id);
    for (const w of selected.winners) {
      const p = await getPlayerInCommunity(id, w.userId);
      if (!p) continue;
      cards.set(w.userId, cardOf({
        community: community.name, player: { name: p.name, number: p.player_number, playingRole: p.playing_role },
        lines: lines.get(w.userId) ?? [], monthsWon: monthsWonBy(tables, w.userId, nowKey), series: seriesWins.get(w.userId) ?? 0,
        month: { key: selected.month, entry: w, running: selected.month === nowKey },
      }));
    }
  }

  return (
    <Frame communityId={id} title="Player of the Month" back={`/c/${id}/leaderboard`}>
      <div className="stack">
        <MonthPageView communityId={id} tables={tables} selected={selected} nowKey={nowKey} meId={user.id} members={new Set(members.map((x) => x.user_id))} cards={cards} />
      </div>
    </Frame>
  );
}
