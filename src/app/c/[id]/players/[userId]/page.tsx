import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ActionMenu from "@/components/ActionMenu";
import Frame from "@/components/Frame";
import PfFilterBar, { PfFilterPanel } from "@/components/PfFilters";
import PfIcon from "@/components/PfIcons";
import { PfAbout, PfInThisMatch, PfPlayerCard } from "@/components/PfParts";
import PlayerSection from "@/components/PlayerSection";
import { isUuid, requireMember } from "@/lib/community";
import { loadPlayerView, type PlayerQuery } from "@/lib/playerView";
import { getPlayerInCommunity } from "@/lib/profile";
import { playerLines } from "@/lib/reports";
import { requireAcceptedUser } from "@/lib/session";
import { teamsOfPlayer } from "@/lib/teams";
import { BATTING_HANDS, BATTING_POSITIONS, BOWLING_STYLES, PLAYING_ROLES, labelOf } from "@/lib/validation";
import "@/components/pf.css";

export const metadata: Metadata = { title: "Player" };
export const dynamic = "force-dynamic";

export default async function PlayerPage({ params, searchParams }: { params: Promise<{ id: string; userId: string }>; searchParams: Promise<PlayerQuery & { match?: string }> }) {
  const { id, userId } = await params;
  const q = await searchParams;
  const me = await requireAcceptedUser();
  const { membership } = await requireMember(id, me.id);
  const p = await getPlayerInCommunity(id, userId);
  if (!p) notFound();
  const isMe = me.id === userId;
  const [teams, myTeams, view] = await Promise.all([
    teamsOfPlayer(id, userId), isMe ? Promise.resolve([]) : teamsOfPlayer(id, me.id), loadPlayerView(id, userId, q, `/c/${id}/players/${userId}`),
  ]);
  // opened from a scorecard: this match's figures come first
  const fromMatch = q.match && isUuid(q.match) ? (await playerLines(id, userId, {})).find((l) => l.matchId === q.match) ?? null : null;

  const role = labelOf(PLAYING_ROLES, p.playing_role);
  const isAdminViewing = membership.role === "admin" && !isMe;
  const manageHref = `/c/${id}/members/${userId}`;
  const mineIds = new Set(myTeams.map((t) => t.id));
  const menu = [
    ...(isAdminViewing ? [{ label: "Manage this member (Admin)", href: manageHref }] : []),
    ...(isMe ? [{ label: "Edit my profile", href: `/c/${id}/profile/edit` }] : []),
    { label: isMe ? "Compare me with someone" : "Compare with me", href: isMe ? `/c/${id}/compare?a=${userId}` : `/c/${id}/compare?a=${userId}&b=${me.id}` },
  ];
  const filters = { tab: view.tab, state: view.filterState, teams: view.teamNames, series: view.seriesNames, clearHref: view.clearHref };
  const chips = {
    role, hand: labelOf(BATTING_HANDS, p.batting_hand), position: labelOf(BATTING_POSITIONS, p.batting_position), bowling: labelOf(BOWLING_STYLES, p.bowling_style),
    teams: teams.map((t) => ({ ...t, mine: isMe || mineIds.has(t.id) })),
  };

  return (
    <Frame
      communityId={id}
      title={isMe ? "My stats" : p.name}
      subtitle={isMe ? <small className="muted">How other members see me</small> : undefined}
      back={`/c/${id}/members`}
      panel={<PfFilterPanel {...filters} />}
    >
      <div className="stack pf-page">
        {fromMatch && <PfInThisMatch communityId={id} line={fromMatch} />}
        <PfPlayerCard
          communityId={id} name={p.name} number={p.player_number} compact
          subtitle={[`#${p.player_number}`, p.community_role === "admin" ? "Admin" : "", isMe ? "you" : "", role ?? ""].filter(Boolean).join(" · ")}
          {...chips}
          awards={{ pom: view.career.awards.count, series: view.career.awards.series, months: view.monthsWon, nowKey: view.nowKey }}
          menu={<ActionMenu label={isAdminViewing ? "More about this member" : "More about this player"} items={menu} />}
        />
        <Link href={`/c/${id}/players/${userId}/card`} className="btn gold">{isMe ? "My player card" : "Player card"}</Link>
        <PfAbout communityId={id} open={view.hasFilters} {...chips}>
          <PfFilterBar {...filters} />
          {isAdminViewing && <Link href={manageHref} className="pf-manage"><PfIcon name="shield" size={18} />Manage this member (Admin)</Link>}
          {isMe && <Link href={`/c/${id}/profile/edit`} className="btn small">Edit my profile</Link>}
        </PfAbout>

        <PlayerSection view={view} communityId={id} userId={userId} name={p.name} number={p.player_number} viewerId={me.id} />
      </div>
    </Frame>
  );
}
