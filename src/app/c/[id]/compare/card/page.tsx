import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CompareCard from "@/components/CompareCard";
import Frame from "@/components/Frame";
import { compareCareers } from "@/lib/analytics";
import { careerOf } from "@/lib/career";
import { listApprovedMembers, requireMember } from "@/lib/community";
import { compareCardOf } from "@/lib/compareCard";
import { compareHref } from "@/lib/ldView";
import { communityCareers } from "@/lib/reports";
import { requireAcceptedUser } from "@/lib/session";

export const metadata: Metadata = { title: "Comparison card" };
export const dynamic = "force-dynamic";

// Any member can share a comparison of any two members, as with player cards.
export default async function CompareCardPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ a?: string; b?: string }> }) {
  const { id } = await params;
  const q = await searchParams;
  const user = await requireAcceptedUser();
  const { community } = await requireMember(id, user.id);
  const members = await listApprovedMembers(id);
  const a = members.find((m) => m.user_id === q.a), b = members.find((m) => m.user_id === q.b);
  if (!a || !b || a.user_id === b.user_id) notFound();
  const careers = await communityCareers(id);
  const rows = compareCareers(careers.get(a.user_id) ?? careerOf([]), careers.get(b.user_id) ?? careerOf([]));

  return (
    <Frame communityId={id} title="Comparison card" back={compareHref(id, a.user_id, b.user_id)}>
      <div className="stack">
        <CompareCard card={compareCardOf({ community: community.name, a, b, rows })} />
      </div>
    </Frame>
  );
}
