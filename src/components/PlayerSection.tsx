// The statistics part of a player: career numbers on Overview, the eight tabs, or the empty state. Used by the player page
// and by Profile, so both always show the same thing.
import Link from "next/link";
import { BadgeSummary } from "@/components/Badges";
import { Fold, Sec, Strip } from "@/components/Dk";
import FormCard from "@/components/FormCard";
import PfIcon from "@/components/PfIcons";
import { PfStatsStart, STATS_START_TEXT } from "@/components/PfParts";
import { BoundariesCard, DuelCard, HowOutCard, PartnershipCard, RunSourcesPanel, formViews } from "@/components/PlayerAnalyticsParts";
import PlayerStats, { MatchTable, PfHelp } from "@/components/PlayerStats";
import { TrophyCabinet } from "@/components/Trophy";
import { batterVsBowler, bowlerVsBatters, formSeries, runSources } from "@/lib/analytics";
import { f1 } from "@/lib/ldView";
import type { PlayerView } from "@/lib/playerView";
import "./r6.css";

function Analytics({ view, communityId, userId, name, number, viewerId }: { view: PlayerView; communityId: string; userId: string; name: string; number: number | null; viewerId?: string }) {
  if (view.tab === "form") {
    return (
      <>
        <FormCard initialMetric={view.metric} form={formViews(formSeries(view.lines, "runs"), formSeries(view.lines, "wickets"))} />
        <MatchTable label="The matches behind the chart" lines={[...view.lines].reverse().slice(0, 10)} numbered={view.lines} communityId={communityId} show="bat" form />
      </>
    );
  }
  if (view.tab !== "runs" && view.tab !== "duels") return null;
  const note = view.allCommunities ? <p className="muted small" style={{ margin: 0 }}>This tab counts matches in this community only.</p> : null;
  if (view.tab === "runs") {
    const s = runSources(view.states, userId);
    const bpb = view.career.batting.ballsPerBoundary;
    const figures: [React.ReactNode, string][] = [[s.runs, "Runs"], [s.balls, "Balls faced"]];
    // the career figure covers the same matches only while the filter is this community
    if (!view.allCommunities) figures.push([bpb === null ? "–" : f1(bpb), "Balls per boundary"]);
    return (
      <>
        {note}
        {s.runs > 0 && <Strip label="Runs off the bat" items={figures} />}
        <RunSourcesPanel s={s} />
        <Sec title="How out" />
        <HowOutCard c={view.career} />
        <Sec title="Best partnership" />
        <PartnershipCard c={view.career} name={name} number={number} />
        <Fold title="Boundaries and dots"><BoundariesCard c={view.career} /></Fold>
      </>
    );
  }
  const numbers = new Map(view.numbers);
  const numberOf = (uid: string) => numbers.get(uid) ?? null;
  const share = (side: "bat" | "bowl") => `/c/${communityId}/duels/card?u=${userId}&side=${side}&from=player`;
  return (
    <>
      {note}
      <DuelCard rows={batterVsBowler(view.states, userId)} kind="bat" communityId={communityId} title={`${name} batting against…`} numberOf={numberOf} meId={viewerId} help={false} shareHref={share("bat")} />
      <DuelCard rows={bowlerVsBatters(view.states, userId)} kind="bowl" communityId={communityId} title={`${name} bowling to…`} numberOf={numberOf} meId={viewerId} shareHref={share("bowl")} />
    </>
  );
}

export default function PlayerSection(p: { view: PlayerView; communityId: string; userId: string; name: string; number: number | null; emptyText?: string; /** The person looking: their row in the duel tables is marked. */ viewerId?: string }) {
  const { view, communityId } = p;
  const player = `/c/${communityId}/players/${p.userId}`;
  // the cabinet and the badges sit together above the figures, on Overview only
  const badges = view.tab !== "overview" ? null : (
    <>
      {view.trophies && <TrophyCabinet counts={view.trophies} href={`${player}/trophies`} />}
      {view.badges && <BadgeSummary badges={view.badges} zone={view.zone ?? "UTC"} href={`${player}/badges`} />}
    </>
  );
  if (view.career.matches === 0) {
    return (
      <>
        {badges}
        <PfStatsStart
          title={view.hasFilters ? "No matches for these filters" : "Stats start here"}
          text={view.hasFilters ? "Try clearing a filter." : p.emptyText ?? STATS_START_TEXT}
          action={view.hasFilters ? <Link href={view.clearHref} className="btn gold"><PfIcon name="x" size={18} />Clear filters</Link> : undefined}
        />
        <PfHelp />
      </>
    );
  }
  return (
    <>
      {badges}
      <PlayerStats c={view.career} lines={view.lines} tab={view.tab} base={view.base} linesFilter={view.linesFilter} communityId={communityId} title={view.hasFilters ? "Career with these filters" : "Career in this community"} analytics={<Analytics {...p} />} />
    </>
  );
}
