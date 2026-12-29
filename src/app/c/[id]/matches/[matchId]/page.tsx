import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import AutoRefresh from "@/components/AutoRefresh";
import { Foot } from "@/components/Dk";
import Frame from "@/components/Frame";
import MatchBug from "@/components/MatchBug";
import MatchHero, { MatchFacts, SeriesLink } from "@/components/MatchHero";
import PanelTabs, { type PanelTab } from "@/components/PanelTabs";
import { AddToSeriesSheet, RematchSheet } from "@/components/MatchSheets";
import { PomCard, ScorecardTab } from "@/components/ReportParts";
import MatchToss from "@/components/MatchToss";
import MdAvailability from "@/components/MdAvailability";
import MdLineups, { type LineupRow, type LineupSide } from "@/components/MdLineups";
import { MdGap, MdLinkCard, MdManageCard, MdPrimary, MdRules, MdScoring, MdStatusNotice, MdTopNotices, type NoticeQuery } from "@/components/MdParts";
import MdTopRight from "@/components/MdTopRight";
import { listApprovedMembers, requireMember } from "@/lib/community";
import { buildState, currentInnings, effectiveTarget } from "@/lib/engine/engine";
import { getLock, loadEvents, scorersOf } from "@/lib/scoring";
import { matchSummaries } from "@/lib/listB4";
import { getMatch, listLineup, listReplies, noReplyCount } from "@/lib/matches";
import { lineupGap, primaryAction } from "@/lib/md";
import { listSeries, seriesOfMatch } from "@/lib/seriesDb";
import { sidesFit } from "@/lib/series";
import { fmtInstant, isTraditional } from "@/lib/c2";
import { NOT_STARTED, bowlerLimitWarning, formatWhen, patternText } from "@/lib/matchRules";
import { getOrigin } from "@/lib/origin";
import { mayManage } from "@/lib/ownerRule";
import { requireAcceptedUser } from "@/lib/session";
import { listTeams, teamsOfPlayer } from "@/lib/teams";
import { PLAYING_ROLES, labelOf } from "@/lib/validation";
import { getZone } from "@/lib/zone";
import "@/components/md.css";
import "@/components/m6.css";
import "@/components/rp.css";

export const metadata: Metadata = { title: "Match" };

// The Match page, as drawn: a compact top card (or the score card once play has started), the main button at the foot, and the
// tabs Reply or Scorecard, Lineups, Toss, Details. The same data, the same server actions, the same permissions (any approved member).
export default async function MatchPage({ params, searchParams }: { params: Promise<{ id: string; matchId: string }>; searchParams: Promise<NoticeQuery> }) {
  const { id, matchId } = await params;
  const q = await searchParams;
  const user = await requireAcceptedUser();
  const { membership } = await requireMember(id, user.id);
  const m = await getMatch(id, matchId, user.id);
  if (!m) notFound();
  // Cancel and delete are for the person who added the match, or an Admin (lib/ownerRule.ts). Everything else is open to every member.
  const canManage = mayManage({ id: user.id, admin: membership.role === "admin" }, m.created_by);
  const series = await seriesOfMatch(id, matchId);
  const [lineup, replies, members, tz, origin, events, lock, scorers, squads, teams] = await Promise.all([
    listLineup(id, matchId), listReplies(id, matchId), listApprovedMembers(id), getZone(), getOrigin(), loadEvents(matchId), getLock(id, matchId), scorersOf(matchId),
    teamsOfPlayer(id, user.id), listTeams(id),
  ]);
  const built = buildState(events);
  const state = built.ok && built.state.started ? built.state : null;
  const isLive = m.status === "live" || m.status === "paused";
  const notStarted = (NOT_STARTED as readonly string[]).includes(m.status);
  const base = `/c/${id}/matches/${matchId}`;
  const link = `${origin}${base}`;
  const r = m.rules;
  const warning = bowlerLimitWarning(r.bowlerLimit, m.overs);
  const sideName = (pos: 1 | 2) => (pos === 1 ? m.side1_name : m.side2_name);
  const title = `${m.side1_name} v ${m.side2_name}`;
  // "My teams": a team I play for or captain. Its badge gets the gold ring.
  const myTeams = new Set<string>(squads.map((t) => t.id));
  for (const t of teams) if (t.captain_id === user.id || t.vice_captain_id === user.id) myTeams.add(t.id);
  const mine: [boolean, boolean] = [!!(m.side1_team && myTeams.has(m.side1_team)), !!(m.side2_team && myTeams.has(m.side2_team))];

  const inMatch = new Set(lineup.map((l) => l.user_id).filter(Boolean));
  const linkable = members.filter((p) => !inMatch.has(p.user_id)).map((p) => ({ userId: p.user_id, name: p.name, number: p.player_number, role: labelOf(PLAYING_ROLES, p.playing_role) ?? "Member" }));
  const rowOf = (p: (typeof lineup)[number]): LineupRow => ({
    id: p.id, name: p.name, userId: p.user_id, number: p.player_number, kind: p.kind,
    sub: p.kind === "guest" ? "Guest" : p.kind === "linked" ? `Guest · linked by ${p.linked_by_name ?? "a member"}` : labelOf(PLAYING_ROLES, p.playing_role) ?? "Member",
  });
  const sideOf = (pos: 1 | 2): LineupSide => ({ pos, name: sideName(pos), needed: m.players_per_side, mine: mine[pos - 1], rows: lineup.filter((l) => l.position === pos).map(rowOf) });
  const sides: [LineupSide, LineupSide] = [sideOf(1), sideOf(2)];

  const limitText = r.bowlerLimit.mode === "none" ? "No limit" : r.bowlerLimit.mode === "max" ? `${r.bowlerLimit.overs} over${r.bowlerLimit.overs === 1 ? "" : "s"} per bowler` : `Pattern ${patternText(r.bowlerLimit.pattern)}`;
  const primary = primaryAction(base, m.status, { iHoldTheLock: lock?.scorer_id === user.id, scorerName: isLive ? lock?.scorer_name ?? null : null });
  const gap = lineupGap(m.status, [sides[0].rows.length, sides[1].rows.length]);
  const rematchLabel = series?.status === "open" ? "Play another match in this series" : "Rematch";
  const whenLabel = m.scheduled_at ? formatWhen(m.scheduled_at, tz) : "";
  const bugSub = `${m.overs} overs${m.venue ? ` · ${m.venue}` : ""}`;
  const finished = m.status === "completed" || m.status === "abandoned";
  // open series with the same two teams: where this finished match can be added
  const openSeries = m.status === "completed" && !series
    ? (await listSeries(id)).filter((s) => s.status === "open" && sidesFit(s.sides, { side1: { name: m.side1_name, teamId: m.side1_team }, side2: { name: m.side2_name, teamId: m.side2_team } }).ok).map((s) => ({ id: s.id, name: s.name, matches: s.matches.length }))
    : [];
  // "Match 1" in the top bar of a completed match: the same number the lists show.
  const matchNo = m.status === "completed" ? (await matchSummaries([m])).get(m.id)?.matchNo : undefined;
  const day = finished && m.scheduled_at ? fmtInstant(m.scheduled_at, tz, true) : "";

  // Under "Scoring now": the required run rate of a chase, and who has scored how many balls.
  const inn = isLive && state ? currentInnings(state) : null;
  const target = inn && !inn.ended ? effectiveTarget(inn) : null;
  const ballsLeft = inn ? inn.maxOvers * r.ballsPerOver - inn.legalBalls : 0;
  const rrr = inn && target !== null && ballsLeft > 0 ? `RRR ${((Math.max(0, target - inn.runs) / ballsLeft) * r.ballsPerOver).toFixed(2)}` : "";
  const scoredBy = scorers.map((s) => `${s.name} (${s.balls} ball${s.balls === 1 ? "" : "s"})`).join(", ");

  const menu = <MdTopRight communityId={id} matchId={matchId} status={m.status} link={link} title={title} rematchLabel={rematchLabel} canManage={canManage} />;
  const scorecard = state
    ? <ScorecardTab m={state} communityId={id} matchId={matchId} />
    : <p className="muted">The scorecard appears after the first ball.</p>;
  const lineups = <MdLineups communityId={id} matchId={matchId} canPick={notStarted} sides={sides} linkable={linkable} />;
  const toss = <MatchToss communityId={id} matchId={matchId} sides={[m.side1_name, m.side2_name]} winner={m.toss_winner_side} decision={m.toss_decision} battingFirst={m.batting_first_side} canEdit={notStarted} mine={mine} />;
  const details = (
    <>
      <MatchFacts communityId={id} m={m} tz={tz} rulesText={isTraditional(r) ? "Traditional" : "Custom"} limitText={limitText} />
      <MdRules r={r} limitText={limitText} open={false} />
      {scoredBy && <p className="md-scoredby">Scored by <b>{scoredBy}</b></p>}
      <MdLinkCard link={link} />
      <MdManageCard communityId={id} matchId={matchId} status={m.status} title={title} whenLabel={whenLabel} rematchLabel={rematchLabel} comingCount={replies.filter((p) => p.answer === "in").length} canManage={canManage} />
    </>
  );
  const reply = (
    <MdAvailability
      communityId={id}
      matchId={matchId}
      mine={m.my_answer}
      replies={replies.map((p) => ({ id: p.user_id, name: p.name, number: p.player_number, answer: p.answer }))}
      remindCount={m.status === "scheduled" ? noReplyCount(m) : 0}
    />
  );
  const tabs: PanelTab[] = [
    ...(notStarted && m.status !== "cancelled" ? [{ key: "reply", label: "Reply", content: reply }] : []),
    ...(isLive || finished ? [{ key: "scorecard", label: "Scorecard", content: scorecard }] : []),
    { key: "lineups", label: "Lineups", content: lineups },
    { key: "toss", label: "Toss", content: toss },
    { key: "details", label: "Details", content: details },
  ];

  return (
    <Frame
      communityId={id}
      title={isLive ? "Live match" : matchNo ? `Match ${matchNo}` : "Match"}
      subtitle={day ? <small className="muted m6-sub">{day}</small> : undefined}
      back={`/c/${id}/matches`}
    >
      <div className="dk-form m6-match">
        {isLive && <AutoRefresh seconds={5} />}
        <MdTopNotices q={q} communityId={id} matchId={matchId} warning={warning} />
        <MdStatusNotice status={m.status} communityId={id} matchId={matchId} />

        {state
          ? <MatchBug state={state} status={m.status} sub={bugSub} />
          : <MatchHero communityId={id} matchId={matchId} m={m} tz={tz} series={series} mine={mine} menu={finished || isLive ? undefined : menu} />}
        {isLive && <MdScoring scorer={lock?.scorer_name ? { name: lock.scorer_name, href: `/c/${id}/players/${lock.scorer_id}` } : null} sub={[rrr, scoredBy ? `Scored by ${scoredBy}` : ""].filter(Boolean).join(" · ")} menu={menu} />}
        {state && m.status === "completed" && <PomCard m={state} communityId={id} matchId={matchId} compact />}
        {state && m.status === "completed" && <Link href={`${base}/card`} className="btn gold">Share match card</Link>}
        {finished && (
          <div className="ms-row">
            <RematchSheet
              label="Rematch"
              ofText={matchNo ? `Rematch of Match ${matchNo}` : m.scheduled_at ? `Rematch of ${title} (${fmtInstant(m.scheduled_at, tz, true)})` : `Rematch of ${title}`}
              facts={[["Teams", "Same two"], ["Format", `${m.overs} overs, ${m.players_per_side} a side, same rules`], ["Venue", m.venue ? "Copied" : "Not set"]]}
              players={lineup.map((p) => ({ name: p.name, number: p.player_number, side: sideName(p.position), guest: p.kind === "guest" }))}
              plan={{ communityId: id, matchId, sourceIso: m.scheduled_at ? m.scheduled_at.toISOString() : null, openSeriesName: series?.status === "open" ? series.name : null, seriesClosed: !!series && series.status !== "open", canMakeSeries: !series }}
            />
            {m.status === "completed" && !series && <AddToSeriesSheet communityId={id} matchId={matchId} series={openSeries} />}
            {menu}
          </div>
        )}
        {state && series && <SeriesLink communityId={id} series={series} />}
        {gap && !finished && <MdGap gap={gap} communityId={id} matchId={matchId} />}

        <PanelTabs key={m.status} tabs={tabs} label="Match sections" />
        {finished
          ? <MdPrimary primary={primary} gap={null} communityId={id} matchId={matchId} />
          // who is scoring is already said in the card above, so the button carries no second line
          : primary && <Foot><MdPrimary primary={{ ...primary, hint: null }} gap={null} communityId={id} matchId={matchId} /></Foot>}
      </div>
    </Frame>
  );
}
