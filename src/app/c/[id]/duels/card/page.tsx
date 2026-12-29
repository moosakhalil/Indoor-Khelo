import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import DuelShare from "@/components/DuelShare";
import Frame from "@/components/Frame";
import { loadCommunityStates } from "@/lib/analyticsData";
import { listApprovedMembers, requireMember } from "@/lib/community";
import { DUEL_MIN_BALLS, duelCardOf, duelOptions, duelRows } from "@/lib/duelCard";
import { requireAcceptedUser } from "@/lib/session";
import "@/components/ld.css";

export const metadata: Metadata = { title: "Duel card" };
export const dynamic = "force-dynamic";

type Q = { u?: string; side?: string; v?: string; from?: string };

// One duel (or all of a player's duels) as a picture to share. Any member can open it. Members only, like the Duels screen.
export default async function DuelCardPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Q> }) {
  const { id } = await params;
  const q = await searchParams;
  const user = await requireAcceptedUser();
  const { community } = await requireMember(id, user.id);
  const [members, states] = await Promise.all([listApprovedMembers(id), loadCommunityStates(id)]);
  const byId = new Map(members.map((m) => [m.user_id, { name: m.name, number: m.player_number }] as const));
  const userId = q.u ?? user.id;
  if (!byId.has(userId)) notFound();
  const side = q.side === "bowl" ? "bowl" : "bat";
  const back = q.from === "player" ? `/c/${id}/players/${userId}?tab=duels` : `/c/${id}/duels?u=${userId}`;
  const options = duelOptions(duelRows(states, userId, side));
  const against = q.v === "all" ? "all" : (options.find((o) => o.opponentUserId === q.v) ?? options[0])?.opponentUserId;
  const card = against ? duelCardOf({ community: community.name, states, userId, side, against, member: (x) => byId.get(x) }) : null;

  if (!card) {
    return (
      <Frame communityId={id} title="Duel card" back={back}>
        <div className="card"><b>Nothing to share yet</b><p className="muted small" style={{ margin: "4px 0 0" }}>A duel can be shared once the two have had {DUEL_MIN_BALLS} balls.</p></div>
      </Frame>
    );
  }
  const chips = [...options.map((o) => ({ v: o.opponentUserId, label: byId.get(o.opponentUserId)?.name ?? o.name })), { v: "all", label: side === "bat" ? "All bowlers" : "All batters" }];
  return (
    <Frame communityId={id} title="Duel card" back={back}>
      <div className="stack ld-page">
        <nav className="ld-chips" aria-label={side === "bat" ? "Choose the bowler" : "Choose the batter"}>
          {chips.map((c) => (
            <Link key={c.v} replace href={`/c/${id}/duels/card?u=${userId}&side=${side}&v=${c.v}${q.from === "player" ? "&from=player" : ""}`} className={`ld-chip${c.v === against ? " on" : ""}`} aria-current={c.v === against ? "true" : undefined}>
              {c.label}
            </Link>
          ))}
        </nav>
        <DuelShare card={card} />
      </div>
    </Frame>
  );
}
