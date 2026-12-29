import type { Metadata } from "next";
import Link from "next/link";
import Frame from "@/components/Frame";
import { DuelCard } from "@/components/PlayerAnalyticsParts";
import SectionTabs from "@/components/SectionTabs";
import Shirt from "@/components/Shirt";
import { batterVsBowler, bowlerVsBatters } from "@/lib/analytics";
import { loadCommunityStates } from "@/lib/analyticsData";
import { listApprovedMembers, requireMember } from "@/lib/community";
import { requireAcceptedUser } from "@/lib/session";
import "@/components/ld.css";
import "@/components/standings.css";

export const metadata: Metadata = { title: "Duels" };
export const dynamic = "force-dynamic";

// The Duels tab of Stats: choose a player and stay on this screen. Each player page has the same tables for that player.
export default async function DuelsPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ u?: string }> }) {
  const { id } = await params;
  const { u } = await searchParams;
  const user = await requireAcceptedUser();
  await requireMember(id, user.id);
  const [members, states] = await Promise.all([listApprovedMembers(id), loadCommunityStates(id)]);
  const chosen = members.find((m) => m.user_id === u) ?? members.find((m) => m.user_id === user.id) ?? members[0]!;
  const numbers = new Map(members.map((m) => [m.user_id, m.player_number] as const));
  const numberOf = (userId: string) => numbers.get(userId) ?? null;
  return (
    <Frame communityId={id} title="Stats">
      <div className="stack ld-page">
        <SectionTabs communityId={id} section="stats" current="duels" />
        <details className="st-rankby" key={chosen.user_id}>
          <summary>Player: <b>{chosen.name}</b></summary>
          <div>
            <nav className="ld-chips" aria-label="Choose a player">
              {members.map((m) => (
                <Link key={m.user_id} href={`/c/${id}/duels?u=${m.user_id}`} className={`ld-chip${m.user_id === chosen.user_id ? " on" : ""}`} aria-current={m.user_id === chosen.user_id ? "true" : undefined}>
                  <Shirt number={m.player_number} size="small" /> {m.name}
                </Link>
              ))}
            </nav>
          </div>
        </details>
        <DuelCard rows={batterVsBowler(states, chosen.user_id)} kind="bat" communityId={id} title={`${chosen.name} batting against…`} numberOf={numberOf} meId={user.id} help={false} shareHref={`/c/${id}/duels/card?u=${chosen.user_id}&side=bat`} />
        <DuelCard rows={bowlerVsBatters(states, chosen.user_id)} kind="bowl" communityId={id} title={`${chosen.name} bowling to…`} numberOf={numberOf} meId={user.id} shareHref={`/c/${id}/duels/card?u=${chosen.user_id}&side=bowl`} />
      </div>
    </Frame>
  );
}
