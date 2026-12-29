// Everything the eight player tabs need, worked out from the filters in the address. Used by the player page and by Profile.
import { loadCommunityStates } from "@/lib/analyticsData";
import { careerOf } from "@/lib/career";
import { listApprovedMembers } from "@/lib/community";
import { badgesOf, type Badge } from "@/lib/badges";
import { monthKey, monthTables, monthsWonBy } from "@/lib/monthAward";
import { getZone } from "@/lib/zone";
import { communityLines, playerLines } from "@/lib/reports";
import { seriesAwardCounts } from "@/lib/seriesCounts";
import { listSeries } from "@/lib/seriesDb";
import { listTeams } from "@/lib/teams";
import type { TrophyCounts } from "@/lib/trophies";
import { STAT_TABS, type StatTab } from "@/components/PlayerStats";

const DATE = /^\d{4}-\d{2}-\d{2}$/;
export type PlayerQuery = { tab?: string; lines?: string; scope?: string; team?: string; from?: string; to?: string; series?: string; metric?: string };

export async function loadPlayerView(communityId: string, userId: string, q: PlayerQuery, path: string) {
  const [allTeams, allSeries] = await Promise.all([listTeams(communityId), listSeries(communityId)]);
  // filters live in the address, so a stats page can be shared or reloaded exactly as it is
  const from = q.from && DATE.test(q.from) ? q.from : null;
  const to = q.to && DATE.test(q.to) ? q.to : null;
  const teamId = q.team && allTeams.some((t) => t.id === q.team) ? q.team : null;
  const allCommunities = q.scope === "all";
  const seriesId = q.series && allSeries.some((x) => x.id === q.series) ? q.series : null;
  const hasFilters = !!(from || to || teamId || allCommunities || seriesId);
  const [lines, seriesWins, everyone, zone] = await Promise.all([
    playerLines(communityId, userId, { allCommunities, teamId, from, to, seriesId }),
    seriesAwardCounts(communityId, seriesId, allSeries),
    communityLines(communityId),
    getZone(),
  ]);
  // badges, trophies and monthly awards are for this community as a whole, so the filters do not change them
  const nowKey = monthKey(new Date(), zone);
  const own = everyone.get(userId) ?? [];
  const monthsWon = monthsWonBy(monthTables(everyone, new Map(), zone), userId, nowKey);
  const allSeriesWins = seriesId ? await seriesAwardCounts(communityId, null, allSeries) : seriesWins;
  const extras: { badges?: Badge[]; trophies?: TrophyCounts; monthsWon?: string[]; zone?: string; nowKey?: string } = {
    badges: badgesOf(own), monthsWon, zone, nowKey,
    trophies: { match: own.filter((l) => l.pom).length, month: monthsWon.length, series: allSeriesWins.get(userId) ?? 0 },
  };
  const career = careerOf(lines);
  career.awards.series = seriesWins.get(userId) ?? 0;
  const tab: StatTab = STAT_TABS.some(([k]) => k === q.tab) ? (q.tab as StatTab) : "overview";
  const linesFilter: "all" | "bat" | "bowl" = q.lines === "bat" || q.lines === "bowl" ? q.lines : "all";
  const metric: "runs" | "wickets" = q.metric === "wickets" ? "wickets" : "runs";

  // The ball-by-ball record is only read for the two tabs that need it, and narrowed to the matches the filters kept.
  const needsBalls = career.matches > 0 && (tab === "runs" || tab === "duels");
  const wanted = new Set(lines.map((l) => l.matchId));
  const states = needsBalls ? (await loadCommunityStates(communityId)).filter((s) => !hasFilters || wanted.has(s.matchId)) : [];
  const members = needsBalls && tab === "duels" ? await listApprovedMembers(communityId) : [];
  const numbers: [string, number | null][] = members.map((m) => [m.user_id, m.player_number]);

  const keep = new URLSearchParams();
  if (allCommunities) keep.set("scope", "all");
  if (teamId) keep.set("team", teamId);
  if (seriesId) keep.set("series", seriesId);
  if (from) keep.set("from", from);
  if (to) keep.set("to", to);
  return {
    ...extras,
    lines, career, tab, linesFilter, metric, hasFilters, states, numbers, allCommunities,
    base: `${path}${keep.toString() ? `?${keep.toString()}` : ""}`,
    clearHref: `${path}?tab=${tab}`,
    filterState: { allCommunities, teamId, seriesId, from, to },
    teamNames: allTeams.map((t) => ({ id: t.id, name: t.name })),
    seriesNames: allSeries.map((x) => ({ id: x.id, name: x.name })),
  };
}
export type PlayerView = Awaited<ReturnType<typeof loadPlayerView>>;
