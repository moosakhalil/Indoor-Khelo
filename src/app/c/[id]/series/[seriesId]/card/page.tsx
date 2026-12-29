import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Frame from "@/components/Frame";
import SeriesCard from "@/components/SeriesCard";
import { requireMember } from "@/lib/community";
import { query } from "@/lib/db";
import { loadScoreLines, scoreText } from "@/lib/scoreLine";
import { sideIndex } from "@/lib/series";
import { playerOfSeries } from "@/lib/seriesAward";
import { seriesAwardLines } from "@/lib/seriesAwardDb";
import { seriesCardOf } from "@/lib/seriesCard";
import { getSeries } from "@/lib/seriesDb";
import { requireAcceptedUser } from "@/lib/session";
import { colourFinder } from "@/lib/teamColors";
import { getZone } from "@/lib/zone";

export const metadata: Metadata = { title: "Series result" };
export const dynamic = "force-dynamic";

export default async function SeriesCardPage({ params }: { params: Promise<{ id: string; seriesId: string }> }) {
  const { id, seriesId } = await params;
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
  if (!counted.length) {
    return (
      <Frame communityId={id} title="Series result" back={back}>
        <div className="card"><b>Nothing to share yet</b><p className="muted small" style={{ margin: "4px 0 0" }}>The card appears after the first finished match of the series.</p></div>
      </Frame>
    );
  }
  const [lines, scores, teams, zone] = await Promise.all([
    seriesAwardLines(id, seriesId), loadScoreLines(counted.map((x) => x.m.id)),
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

  return (
    <Frame communityId={id} title="Series result" back={back}>
      <div className="stack">
        <SeriesCard card={seriesCardOf({
          community: community.name, title: s.name, format: s.format, bestOf: s.best_of, closed: s.status === "closed", status: s.status_view,
          rows: s.tally.rows, table: s.table, matches, award: playerOfSeries(lines), lines, colorOf: colourFinder(teams.map((t) => t.name)), zone,
        })} />
      </div>
    </Frame>
  );
}
