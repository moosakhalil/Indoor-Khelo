import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Fold, Foot } from "@/components/Dk";
import EnRequestJoin from "@/components/EnRequestJoin";
import { EnFullCard, EnInvalid, EnInviteCard, EnNextSteps } from "@/components/EnInvite";
import { EnTopBar } from "@/components/EnParts";
import SignInButton from "@/components/SignInButton";
import { approvedCount, getCommunityByCode, getMembership } from "@/lib/community";
import { one } from "@/lib/db";
import { getSessionUser } from "@/lib/session";
import { COMMUNITY_MEMBER_CAP, normalizeInviteCode } from "@/lib/validation";

export const metadata: Metadata = { title: "Join this community" };

// Public: an invite link shows the community first. Signing in happens on this same screen.
export default async function JoinPreviewPage({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<{ rf?: string }> }) {
  const { code: raw } = await params;
  const { rf } = await searchParams;
  const code = normalizeInviteCode(decodeURIComponent(raw));
  const community = code ? await getCommunityByCode(code) : null;

  if (!community || !code) return <EnInvalid />;

  const user = await getSessionUser({ refreshTo: rf === "1" ? undefined : `/join/${code}` });
  if (user && !user.termsAccepted) redirect(`/terms?next=${encodeURIComponent(`/join/${code}`)}`);

  const [members, admin] = await Promise.all([
    approvedCount(community.id),
    one<{ name: string }>("select name from app_user where id = $1", [community.created_by]),
  ]);

  if (user) {
    const m = await getMembership(community.id, user.id);
    if (m?.status === "approved") redirect(m.player_number === null ? `/c/${community.id}/number` : `/c/${community.id}`);
    if (m?.status === "pending") redirect(`/c/${community.id}/waiting`);
  }

  const full = members >= COMMUNITY_MEMBER_CAP;
  const approval = community.approval_required;
  const next = <Fold title="What happens next"><EnNextSteps approval={approval} signedIn={!!user} /></Fold>;
  return (
    <main className="app ft6-app">
      <EnTopBar title="You are invited" user={user ? { name: user.name } : undefined} />
      <div className="ft6-body">
        <EnInviteCard community={community} members={members} adminName={admin?.name ?? "—"} />
        {full ? (
          <EnFullCard cap={COMMUNITY_MEMBER_CAP} members={members} />
        ) : user ? (
          <EnRequestJoin code={code} approval={approval}>
            {next}
            <p className="ft6-small">{approval ? "Ask to join." : "Join now."}</p>
          </EnRequestJoin>
        ) : (
          <div className="dk-form">
            {next}
            <p className="ft6-small">Sign in to join. One tap with Google. Only your name is used.</p>
            <Foot><SignInButton next={`/join/${code}`} label="Join with Google" /></Foot>
          </div>
        )}
      </div>
    </main>
  );
}
