import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import Frame from "@/components/Frame";
import MatchCard from "@/components/MatchCard";
import { requireMember } from "@/lib/community";
import { query } from "@/lib/db";
import { buildState } from "@/lib/engine/engine";
import { matchCardOf } from "@/lib/matchCard";
import { getMatch } from "@/lib/matches";
import { loadEvents } from "@/lib/scoring";
import { requireAcceptedUser } from "@/lib/session";
import { colourFinder } from "@/lib/teamColors";
import { getZone } from "@/lib/zone";

export const metadata: Metadata = { title: "Match card" };
export const dynamic = "force-dynamic";

// The result of a finished match as one picture to share. Any member can open it. An abandoned match has no card.
export default async function MatchCardPage({ params }: { params: Promise<{ id: string; matchId: string }> }) {
  const { id, matchId } = await params;
  const me = await requireAcceptedUser();
  const { community } = await requireMember(id, me.id);
  const match = await getMatch(id, matchId, me.id);
  if (!match) notFound();
  const back = `/c/${id}/matches/${matchId}`;
  if (match.status !== "completed") redirect(back);
  const [events, teams, zone] = await Promise.all([
    loadEvents(matchId),
    // the same order as everywhere else, so each team keeps its colour
    query<{ name: string }>("select name from team where community_id = $1 order by created_at, id", [id]), getZone(),
  ]);
  const built = buildState(events);
  if (!built.ok || !built.state.started) notFound();
  const colorOf = colourFinder(teams.map((t) => t.name));
  const card = matchCardOf({
    community: community.name, match: built.state, when: match.scheduled_at, venue: match.venue,
    colours: [colorOf(match.side1_name), colorOf(match.side2_name)], zone,
  });
  if (!card) redirect(back);

  return (
    <Frame communityId={id} title="Match card" back={back}>
      <div className="stack">
        <MatchCard card={card} />
      </div>
    </Frame>
  );
}
