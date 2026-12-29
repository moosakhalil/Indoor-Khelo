import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { shareReportAction } from "@/app/actions6";
import { NewBadges } from "@/components/Badges";
import Frame from "@/components/Frame";
import { HashFold, PdfToggle, ReportTabs, ShareSwitch } from "@/components/ReportClient";
import { BallsTab, ChangesTab, OversTab, PdfCard, REPORT_TABS, ScoreHeader, ScorecardTab, StatsTab, SummaryTab, WinPanel, WormPanel, reportTab } from "@/components/ReportParts";
import RpIcon from "@/components/RpIcons";
import { newInMatch } from "@/lib/badges";
import { listApprovedMembers, requireMember } from "@/lib/community";
import { correctionsOf } from "@/lib/corrections";
import { one } from "@/lib/db";
import { buildState } from "@/lib/engine/engine";
import { getMatch } from "@/lib/matches";
import { formatWhen } from "@/lib/matchRules";
import { getOrigin } from "@/lib/origin";
import { communityLines, shareTokenOf } from "@/lib/reports";
import { loadEvents, scorersOf } from "@/lib/scoring";
import { requireAcceptedUser } from "@/lib/session";
import { getZone } from "@/lib/zone";
import "@/components/rp.css";
import "@/components/r6.css";

export const metadata: Metadata = { title: "Match report" };
export const dynamic = "force-dynamic";

// The full record of a finished match. Every member can open it, and it works offline once opened.
export default async function ReportPage({ params, searchParams }: { params: Promise<{ id: string; matchId: string }>; searchParams: Promise<{ tab?: string; corrected?: string }> }) {
  const { id, matchId } = await params;
  const { tab: tabRaw, corrected } = await searchParams;
  const user = await requireAcceptedUser();
  await requireMember(id, user.id);
  const match = await getMatch(id, matchId, user.id);
  if (!match) notFound();
  if (match.status !== "completed" && match.status !== "abandoned") redirect(`/c/${id}/matches/${matchId}`);
  const [events, scorers, tz, origin, token] = await Promise.all([loadEvents(matchId), scorersOf(matchId), getZone(), getOrigin(), shareTokenOf(id, matchId)]);
  const built = buildState(events);
  if (!built.ok || !built.state.started) notFound();
  const m = built.state;
  // Right after saving a correction the person is sent here with ?tab=balls&corrected=1 (by the existing action): show the Summary,
  // where the new figures are, with the banner. Any other tab asked for by name is respected.
  const asked = reportTab(tabRaw);
  const tab = corrected && (!tabRaw || tabRaw === "balls") ? "summary" : asked;
  const base = `/c/${id}/matches/${matchId}/report`;
  const link = `${origin}${base}`;
  const publicLink = token ? `${origin}/r/${token}` : null;
  const title = `${match.side1_name} v ${match.side2_name}`;
  const fileName = `${match.side1_name}-v-${match.side2_name}.pdf`.replace(/[^A-Za-z0-9.-]+/g, "-");
  const pdfBase = `/api/matches/${matchId}/pdf?communityId=${id}`;
  const mine = Object.values(m.players).find((p) => p.userId === user.id);
  // "Match 5": its place among the community's finished matches, counted the same way as on Home (read only).
  const matchNo = match.status === "completed"
    ? (await one<{ n: number }>(
      `select count(*)::int as n from cricket_match x, cricket_match m where m.id = $2 and m.community_id = $1 and x.community_id = $1 and x.status = 'completed' and coalesce(x.started_at, x.scheduled_at) <= coalesce(m.started_at, m.scheduled_at)`,
      [id, matchId],
    ))?.n ?? null
    : null;
  // who earned a badge in this match (Summary only)
  const [matchLines, members] = tab === "summary" && match.status === "completed" ? await Promise.all([communityLines(id), listApprovedMembers(id)]) : [new Map(), []];
  const newBadges = newInMatch(matchLines, new Map(members.map((x) => [x.user_id, { name: x.name, number: x.player_number }])), matchId);
  const day = match.scheduled_at ? new Intl.DateTimeFormat("en-GB", { timeZone: tz, weekday: "short", day: "numeric", month: "short" }).format(match.scheduled_at) : null;
  const shareFold = (suffix: string) => (
    <HashFold anchor={`share${suffix}`} title="Share this report">
      <ShareSwitch communityId={id} matchId={matchId} memberLink={link} publicLink={publicLink} idSuffix={suffix} action={shareReportAction} />
    </HashFold>
  );
  const pdfCard = (suffix: string) => <PdfCard pdfBase={pdfBase} shareUrl={publicLink ?? link} title={title} fileName={fileName} idSuffix={suffix} />;
  return (
    <Frame
      communityId={id}
      title={matchNo ? `Match ${matchNo} report` : "Match report"}
      subtitle={<span className="muted small" title={title}>{day ?? title}</span>}
      back={`/c/${id}/matches/${matchId}`}
      right={
        <span className="rp-topacts rp-narrow-only">
          <Link href={`${base}?tab=summary#pdf`} className="rp-topact" aria-label="Share this report"><RpIcon name="share" size={22} /></Link>
        </span>
      }
      panel={<div className="rp-panel-cards">{pdfCard("-panel")}{shareFold("-panel")}</div>}
    >
      <div className="rp-report">
        <h2 className="rp-sr">{title}</h2>
        <ScoreHeader m={m} whenText={formatWhen(match.scheduled_at, tz)} venue={match.venue} overs={match.overs} mySide={mine?.side ?? null} />
        <NewBadges communityId={id} rows={newBadges} members={new Set(members.map((x) => x.user_id))} />
        <ReportTabs tabs={REPORT_TABS} active={tab} base={base} />
        {corrected && (
          <div className="rp-banner" role="status">
            <div className="grow">
              <b>Correction saved</b>
              <p>Everything was worked out again, including the stats and the Player of the Match.</p>
            </div>
            <Link href={`${base}?tab=changes`} className="rp-banner-link">See changes</Link>
          </div>
        )}
        <div className={tab === "summary" ? undefined : "rp-cq"}>
          {tab === "summary" && <SummaryTab m={m} communityId={id} matchId={matchId} meId={mine?.id ?? null} scorers={scorers} createdBy={match.created_by_name} showResult={false} after={<>
            {match.status === "completed" && <Link href={`/c/${id}/matches/${matchId}/card`} className="btn gold">Share match card</Link>}
            <div className="rp-inpage-cards">{shareFold("")}</div>
          </>} />}
          {tab === "scorecard" && <ScorecardTab m={m} communityId={id} matchId={matchId} meId={mine?.id ?? null} />}
          {tab === "balls" && <BallsTab m={m} communityId={id} matchId={matchId} />}
          {tab === "overs" && <OversTab m={m} communityId={id} matchId={matchId} />}
          {tab === "stats" && <StatsTab m={m} communityId={id} matchId={matchId} meId={mine?.id ?? null} />}
          {tab === "worm" && <WormPanel m={m} />}
          {tab === "win" && <WinPanel m={m} />}
          {tab === "changes" && <ChangesTab m={m} corrections={correctionsOf(events)} tz={tz} />}
        </div>
        {tab === "summary" && (
          <PdfToggle pdf={pdfCard("")}>
            <Link href={`/c/${id}/matches/${matchId}/rematch`} className="btn gold">Rematch</Link>
          </PdfToggle>
        )}
      </div>
    </Frame>
  );
}
