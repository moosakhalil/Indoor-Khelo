import { ballKind } from "@/lib/liveView";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import CorrectForm from "@/components/CorrectForm";
import { Note } from "@/components/Dk";
import Frame from "@/components/Frame";
import LuIcon from "@/components/LuIcons";
import { PanelSlot } from "@/components/LuPanel";
import "@/components/lu.css";
import { requireMember } from "@/lib/community";
import { buildState } from "@/lib/engine/engine";
import { getMatch } from "@/lib/matches";
import { loadEvents } from "@/lib/scoring";
import { requireAcceptedUser } from "@/lib/session";

export const metadata: Metadata = { title: "Correct a ball" };
export const dynamic = "force-dynamic";

// Any member can correct a finished match. The change is logged with their name and everything is worked out again.
export default async function CorrectPage({ params, searchParams }: { params: Promise<{ id: string; matchId: string }>; searchParams: Promise<{ ball?: string }> }) {
  const { id, matchId } = await params;
  const { ball } = await searchParams;
  const user = await requireAcceptedUser();
  await requireMember(id, user.id);
  const match = await getMatch(id, matchId, user.id);
  if (!match) notFound();
  if (match.status !== "completed") redirect(`/c/${id}/matches/${matchId}`);
  const events = await loadEvents(matchId);
  const built = buildState(events);
  if (!built.ok) notFound();
  const m = built.state;
  const found = m.innings.flatMap((i) => i.balls.map((b) => ({ inn: i, b }))).find((x) => x.b.eventId === ball);
  const base = `/c/${id}/matches/${matchId}`;
  const ballsHref = `${base}/report?tab=balls`;

  if (!found) {
    return (
      <Frame communityId={id} title="Correct a ball" back={ballsHref} task>
        <div className="stack">
          <Note>Tap the wrong ball. The original stays in the record, and the change is shown with your name.</Note>
          {m.innings.map((inn) => (
            <section key={inn.index} className="card" aria-label={`${m.sides[inn.batting - 1]} ${inn.superOver ? "super over" : `innings ${inn.index + 1}`}`}>
              <h2 style={{ fontSize: "1rem", margin: 0 }}>{m.sides[inn.batting - 1]} {inn.superOver ? "super over" : `innings ${inn.index + 1}`} · {inn.runs}/{inn.wickets}</h2>
              {Array.from(new Set(inn.balls.map((b) => b.over))).map((over) => (
                <div key={over} className="lu-over">
                  <b>Over {over + (inn.balls[0]?.over === 0 ? 1 : 0)}</b>
                  <span className="lu-chips">
                    {inn.balls.filter((b) => b.over === over).map((b) => (
                      <Link key={b.eventId} href={`${base}/correct?ball=${b.eventId}`} className={ballKind(b) || undefined} aria-label={`Correct ball ${b.over}.${b.ball}: ${b.text}`}>{b.label}</Link>
                    ))}
                  </span>
                </div>
              ))}
            </section>
          ))}
          <Link href={ballsHref} className="btn ghost"><LuIcon name="list" />Open ball by ball</Link>
        </div>
      </Frame>
    );
  }
  const { inn, b } = found;
  const person = (pid: string | null) => {
    const p = pid ? m.players[pid] : undefined;
    return p ? { id: p.id, name: p.name, number: p.number } : null;
  };
  const batting = Object.values(m.players).filter((p) => p.side === inn.batting).map((p) => ({ id: p.id, name: p.name, number: p.number }));
  const fielding = Object.values(m.players).filter((p) => p.side === inn.bowling).map((p) => ({ id: p.id, name: p.name, number: p.number }));
  return (
    <Frame communityId={id} title="Correct a ball" back={ballsHref} panel={<PanelSlot />} task>
      <CorrectForm
        communityId={id} matchId={matchId} ballId={b.eventId} bat={batting} field={fielding} cancelHref={ballsHref}
        current={{ extra: b.extra ?? "", runs: b.runs, wicket: b.wicketType ?? "", out: b.out ?? "", fielder: b.fielder ?? "" }}
        ball={{ over: `${b.over}.${b.ball}`, innings: inn.index + 1, text: b.text, runs: b.runs, bowler: person(b.bowler), batter: person(b.striker) }}
      />
    </Frame>
  );
}
