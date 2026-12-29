import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Frame from "@/components/Frame";
import SeriesPlayersTable from "@/components/SeriesPlayersTable";
import { requireMember } from "@/lib/community";
import { communityLines } from "@/lib/reports";
import { getSeries } from "@/lib/seriesDb";
import { seriesPlayers } from "@/lib/seriesPlayers";
import { requireAcceptedUser } from "@/lib/session";
import "@/components/sr.css";

export const metadata: Metadata = { title: "Series players" };
export const dynamic = "force-dynamic";

// Everyone who played in this series, in one table. Any member can open it.
export default async function SeriesPlayersPage({ params }: { params: Promise<{ id: string; seriesId: string }> }) {
  const { id, seriesId } = await params;
  const me = await requireAcceptedUser();
  await requireMember(id, me.id);
  const s = await getSeries(id, seriesId);
  if (!s) notFound();
  const players = seriesPlayers(await communityLines(id, { seriesId }));
  return (
    <Frame communityId={id} title="Series players" back={`/c/${id}/series/${seriesId}`}>
      <div className="stack sr-page">
        <div>
          <b>{s.name}</b>
          <p className="muted small" style={{ margin: 0 }}>Everyone who played · {s.tally.counted} match{s.tally.counted === 1 ? "" : "es"}</p>
        </div>
        {players.length ? (
          <>
            <SeriesPlayersTable communityId={id} players={players} meId={me.id} />
            <Link href={`/c/${id}/series/${seriesId}/card?view=players`} className="btn gold">Share this table</Link>
          </>
        ) : <div className="card"><b>No figures yet</b><p className="muted small" style={{ margin: "4px 0 0" }}>They appear after the first finished match of the series.</p></div>}
        <Link href={`/c/${id}/leaderboard?series=${seriesId}`} className="btn">Full leaderboard</Link>
      </div>
    </Frame>
  );
}
