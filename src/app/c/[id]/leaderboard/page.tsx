import type { Metadata } from "next";
import Frame from "@/components/Frame";
import SectionTabs from "@/components/SectionTabs";
import { FilterSheet } from "@/components/LeaderboardClient";
import StandingsTable, { type StandingsPerson } from "@/components/StandingsTable";
import { MonthSoFarCard } from "@/components/MonthParts";
import { monthKey, monthTables, monthsWonBy } from "@/lib/monthAward";
import { ActiveFilters, GroupTabs, OrderChip, RankCardView, RuleNote, StatChips } from "@/components/LeaderboardParts";
import { GROUPS, STATS, TIE_TEXT, buildBoard, careerOf, fmt, type Career } from "@/lib/career";
import { seriesAwardCounts } from "@/lib/seriesCounts";
import { listApprovedMembers, requireMember } from "@/lib/community";
import { monthStart, rangeLabel, rankCard, roleLabel, whenOf } from "@/lib/ldView";
import { getZone } from "@/lib/zone";
import { communityCareers, communityLines } from "@/lib/reports";
import { requireAcceptedUser } from "@/lib/session";
import { listSeries } from "@/lib/seriesDb";
import { listTeams } from "@/lib/teams";

export const metadata: Metadata = { title: "Stats" };
export const dynamic = "force-dynamic";

const DATE = /^\d{4}-\d{2}-\d{2}$/;
type Q = { group?: string; stat?: string; flip?: string; team?: string; from?: string; to?: string; series?: string; when?: string };

// One leaderboard ranks every member by any stat. Nobody is hidden; rate stats need a minimum before a player is ranked.
export default async function LeaderboardPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Q> }) {
  const { id } = await params;
  const q = await searchParams;
  const user = await requireAcceptedUser();
  await requireMember(id, user.id);
  const [teams, allSeries] = await Promise.all([listTeams(id), listSeries(id)]);
  const from = q.from && DATE.test(q.from) ? q.from : null;
  const to = q.to && DATE.test(q.to) ? q.to : null;
  const teamId = q.team && teams.some((t) => t.id === q.team) ? q.team : null;
  const seriesId = q.series && allSeries.some((x) => x.id === q.series) ? q.series : null;
  const def = STATS.find((s) => s.key === q.stat) ?? STATS.find((s) => s.group === (GROUPS.find((g) => g.key === q.group)?.key ?? "batting"))!;
  const group = def.group;
  const flip = q.flip === "1";
  const when = whenOf(q.when);
  const since = from ?? (when === "month" ? monthStart(new Date(), await getZone()) : null);

  const [members, careers, seriesWins] = await Promise.all([listApprovedMembers(id), communityCareers(id, { teamId, seriesId, from: since, to, lastMatches: when === "last5" ? 5 : null }), seriesAwardCounts(id, seriesId)]);
  // the month card ignores the filters below: it is always this calendar month, all teams
  const zone = await getZone();
  const nowKey = monthKey(new Date(), zone);
  const months = monthTables(await communityLines(id), new Map(members.map((m) => [m.user_id, { name: m.name, number: m.player_number }])), zone);
  const empty = careerOf([]);
  const people = new Map<string, StandingsPerson>();
  const entrants = members.map((m) => {
    const base = (careers.get(m.user_id) ?? empty) as Career;
    const career: Career = { ...base, awards: { ...base.awards, series: seriesWins.get(m.user_id) ?? 0 } };
    people.set(m.user_id, { career, role: roleLabel(m.playing_role) ?? "Player", months: monthsWonBy(months, m.user_id, nowKey) });
    return { userId: m.user_id, name: m.name, number: m.player_number, career };
  });
  const rows = buildBoard(entrants, def, flip);
  const ranked = rows.filter((r) => r.ranked);
  const mine = rows.find((r) => r.userId === user.id);
  const noData = careers.size === 0;
  const filters = { team: teamId, series: seriesId, from, to, when };
  const valueOf = (r: { value: number | null }) => fmt(r.value, def);
  const card = rankCard(mine, ranked.length, def, mine ? valueOf(mine) : "–", (careers.get(user.id) ?? empty) as Career, !noData);
  const seriesName = seriesId ? allSeries.find((x) => x.id === seriesId)?.name ?? null : null;
  const teamName = teamId ? teams.find((t) => t.id === teamId)?.name ?? null : null;
  const rangeText = from || to ? rangeLabel(from, to) : null;

  return (
    <Frame communityId={id} title="Stats">
      <div className="stack ld-page">
        <SectionTabs communityId={id} section="stats" current="players" />
        <GroupTabs communityId={id} group={group} filters={filters} />
        {months.length > 0 && <MonthSoFarCard communityId={id} table={months.find((t) => t.month === nowKey) ?? null} nowKey={nowKey} meId={user.id} hasHistory />}
        <div className="st-ctrl">
          <details className="st-rankby">
            <summary>Rank by: <b>{def.label}</b></summary>
            <div>
              <StatChips communityId={id} group={group} def={def} filters={filters} />
              <OrderChip communityId={id} def={def} flip={flip} filters={filters} />
            </div>
          </details>
          <FilterSheet communityId={id} stat={def.key} flip={flip} series={allSeries.map((x) => ({ id: x.id, name: x.name }))} teams={teams.map((t) => ({ id: t.id, name: t.name }))} current={filters} />
        </div>
        <ActiveFilters communityId={id} def={def} flip={flip} filters={filters} seriesName={seriesName} teamName={teamName} rangeText={rangeText} />

        <RankCardView card={card} def={def} />
        {noData && (
          <div className="ld-note" role="note">
            <span>No finished matches yet. Everyone is listed, and the numbers fill in after the first match.</span>
          </div>
        )}

        <StandingsTable communityId={id} rows={rows} def={def} flip={flip} filters={filters} meId={user.id} people={people} hasData={!noData} nowKey={nowKey} />
        <details className="st-help">
          <summary>How ranking works</summary>
          <RuleNote def={def} />
          <p>{TIE_TEXT[group]} Gold, silver and bronze medals mark the top three. The trophies beside a name are Player of the Match, Month and Series awards.</p>
          {!noData && <p>{ranked.length} ranked of {rows.length}. Tap a column heading to rank by it.</p>}
        </details>
      </div>
    </Frame>
  );
}
