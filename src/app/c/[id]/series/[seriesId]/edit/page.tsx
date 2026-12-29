import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Fold } from "@/components/Dk";
import Frame from "@/components/Frame";
import { CloseCard, DeleteCard } from "@/components/SeriesActions";
import { SeriesForm } from "@/components/FormsSeries";
import { requireMember } from "@/lib/community";
import { teamNames } from "@/lib/matches";
import { mayManage } from "@/lib/ownerRule";
import { getSeries } from "@/lib/seriesDb";
import { lockedFlags } from "@/lib/seriesView";
import { requireAcceptedUser } from "@/lib/session";
import "@/components/sr.css";

export const metadata: Metadata = { title: "Edit series" };
export const dynamic = "force-dynamic";

export default async function EditSeriesPage({ params }: { params: Promise<{ id: string; seriesId: string }> }) {
  const { id, seriesId } = await params;
  const user = await requireAcceptedUser();
  const { membership } = await requireMember(id, user.id);
  const [s, teams] = await Promise.all([getSeries(id, seriesId), teamNames(id)]);
  if (!s) notFound();
  // a team that already has matches in this series is marked LOCKED before you try, because it cannot be taken out
  const locked = lockedFlags(s.sides, s.matches);
  const canDelete = mayManage({ id: user.id, admin: membership.role === "admin" }, s.created_by);   // delete: who added the series, or an Admin
  const ref = { id: s.id, name: s.name, open: s.status === "open", matchCount: s.match_count, canDelete, addedBy: s.created_by_name };
  return (
    <Frame communityId={id} title="Edit series" subtitle={<small className="muted">{s.name}</small>} back={`/c/${id}/series/${seriesId}`} task>
      <SeriesForm
        mode="edit"
        communityId={id}
        seriesId={seriesId}
        teams={Array.from(teams.entries()).map(([tid, name]) => ({ id: tid, name }))}
        aside={
          <Fold title="Close or delete">
            <CloseCard communityId={id} series={ref} />
            <DeleteCard communityId={id} series={ref} />
          </Fold>
        }
        defaults={{ name: s.name, format: s.format, bestOf: s.best_of, startsOn: s.starts_on ?? "", endsOn: s.ends_on ?? "", notes: s.notes, startTime: s.start_time ?? "", ground: s.ground, sides: s.sides.map((x, i) => ({ teamId: x.teamId, name: x.name, locked: locked[i] })) }}
      />
    </Frame>
  );
}
