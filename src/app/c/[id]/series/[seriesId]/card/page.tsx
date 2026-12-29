import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Frame from "@/components/Frame";
import SeriesCard from "@/components/SeriesCard";
import SeriesInviteCard from "@/components/SeriesInviteCard";
import SeriesPlayersCard from "@/components/SeriesPlayersCard";
import { requireMember } from "@/lib/community";
import { query } from "@/lib/db";
import { communityLines } from "@/lib/reports";
import { loadScoreLines, scoreText } from "@/lib/scoreLine";
import { sideIndex } from "@/lib/series";
import { playerOfSeries } from "@/lib/seriesAward";
import { seriesAwardLines } from "@/lib/seriesAwardDb";
import { seriesCardOf } from "@/lib/seriesCard";
import { getSeries } from "@/lib/seriesDb";
import { seriesInviteOf } from "@/lib/seriesInvite";
import { seriesPlayers } from "@/lib/seriesPlayers";
import { requireAcceptedUser } from "@/lib/session";
import { colourFinder } from "@/lib/teamColors";
import { getZone } from "@/lib/zone";

export const metadata: Metadata = { title: "Share series" };
export const dynamic = "force-dynamic";

export default async function SeriesCardPage({ params, searchParams }: { params: Promise<{ id: string; seriesId: string }>; searchParams: Promise<{ view?: string }> }) {
  const { id, seriesId } = await params;
  const { view } = await searchParams;
  const me = await requireAcceptedUser();
  const { community } = await requireMember(id, me.id);
  const s = await getSeries(id, seriesId);
  if (!s) notFound();
  // the finished matches the series counts, oldest first
  const counted = s.matches.flatMap((m) => {
    if (m.status !== "completed" || !m.result || m.result.kind === "abandoned") return [];
    const a = sideIndex(s.sides, { name: m.n1, teamId: m.t1 }), b = sideIndex(s.sides, { name: m.n2, teamId: m.t2 });
    return a < 0 || b < 0 || a === b ? [] : [{ m, a, b }];
  });
  const back = `/c/${id}/series/${seriesId}`;
  if (!counted.length && s.status === "open") {
    const [teams, zone] = await Promise.all([
      query<{ name: string }>("select name from team where community_id = $1 order by created_at, id", [id]), getZone(),
    ]);
    const invite = seriesInviteOf({ community: community.name, series: s, colorOf: colourFinder(teams.map((t) => t.name)), zone });
    return (
      <Frame communityId={id} title="Share series" back={back}>
        <div className="stack"><SeriesInviteCard card={invite} href={back} /></div>
      </Frame>
    );
  }
  if (!counted.length) {
    return (
      <Frame communityId={id} title="Series result" back={back}>
        <div className="card"><b>Nothing to share yet</b><p className="muted small" style={{ margin: "4px 0 0" }}>This series is closed and has no finished match.</p></div>
      </Frame>
    );
  }
  const [lines, matchLines, scores, teams, zone] = await Promise.all([
    seriesAwardLines(id, seriesId), communityLines(id, { seriesId }), loadScoreLines(counted.map((x) => x.m.id)),
    // the same order as everywhere else, so each team keeps its colour
    query<{ name: string }>("select name from team where community_id = $1 order by created_at, id", [id]), getZone(),
  ]);
  // the series table's names are the sides' names, so the winner of a match is named the same way
  const matches = counted.map(({ m, a, b }) => {
    const line = scores.get(m.id);
    const pair = [{ at: a, score: line ? scoreText(line.sides[0]) : "–" }, { at: b, score: line ? scoreText(line.sides[1]) : "–" }].sort((x, y) => x.at - y.at);
    const winner = m.result!.kind === "tie" || !m.result!.winner ? null : s.sides[m.result!.winner === 1 ? a : b]!.name;
    return { when: m.scheduled_at, scores: pair.map((p) => p.score), winner, tie: m.result!.kind === "tie" };
  });

  const card = seriesCardOf({
    community: community.name, title: s.name, format: s.format, bestOf: s.best_of, closed: s.status === "closed", status: s.status_view,
    rows: s.tally.rows, table: s.table, matches, award: playerOfSeries(lines), lines, colorOf: colourFinder(teams.map((t) => t.name)), zone,
  });
  const players = seriesPlayers(matchLines);
  const shown = view === "players" && players.length ? "players" : "result";

  return (
    <Frame communityId={id} title="Series result" back={back}>
      <div className="stack">
        {players.length > 0 && (
          <nav className="pc-seg" aria-label="Choose the picture">
            {([["result", "Result"], ["players", "All players"]] as const).map(([key, label]) => (
              <Link key={key} replace href={`${back}/card?view=${key}`} className={key === shown ? "on" : undefined} aria-current={key === shown ? "true" : undefined}>{label}</Link>
            ))}
          </nav>
        )}
        {shown === "players" ? <SeriesPlayersCard card={card} players={players} /> : <SeriesCard card={card} />}
      </div>
    </Frame>
  );
}
