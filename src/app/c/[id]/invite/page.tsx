import type { Metadata } from "next";
import Link from "next/link";
import CommunityLogo from "@/components/CommunityLogo";
import { Fold, Foot, Note } from "@/components/Dk";
import { InviteFields, ReplaceInvite } from "@/components/InviteBits";
import QrCode from "@/components/QrCode";
import Frame from "@/components/Frame";
import { requireMember } from "@/lib/community";
import { getOrigin } from "@/lib/origin";
import { requireAcceptedUser } from "@/lib/session";
import "@/components/b2.css";
import "@/components/cm6.css";

export const metadata: Metadata = { title: "Invite friends" };

export default async function InvitePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ new?: string }> }) {
  const { id } = await params;
  const { new: isNew } = await searchParams;
  const user = await requireAcceptedUser();
  const { community, membership } = await requireMember(id, user.id);
  const link = `${await getOrigin()}/join/${community.invite_code}`;
  const justCreated = isNew === "1";
  const isAdmin = membership.role === "admin";
  const change = isAdmin && <> <Link href={`/c/${id}/settings`} className="cm6-inline-link">Change in settings</Link>.</>;
  return (
    <Frame communityId={id} title={justCreated ? "Community created" : "Invite friends"} back={justCreated ? undefined : `/c/${id}`} task>
      <div className="dk-form">
        {justCreated && (
          <section className="card center iv-hero">
            <div style={{ display: "flex", justifyContent: "center" }}><CommunityLogo name={community.name} big /></div>
            <h2 style={{ marginTop: 10 }}>{community.name} is ready</h2>
            <p className="muted" style={{ margin: "4px 0 0" }}>You are the Admin. Invite your players with the QR code, the link or the code.</p>
            <ol className="iv-steps" aria-label="Progress: Create, Set up, Invite">
              <li className="done"><span className="iv-bar" aria-hidden="true" /><span>Create <span className="cm-sr">(done)</span></span></li>
              <li className="done"><span className="iv-bar" aria-hidden="true" /><span>Set up <span className="cm-sr">(done)</span></span></li>
              <li className="now" aria-current="step"><span className="iv-bar" aria-hidden="true" /><span>Invite <span className="cm-sr">(you are here)</span></span></li>
            </ol>
          </section>
        )}

        <InviteFields
          name={community.name}
          link={link}
          code={community.invite_code}
          qr={<div className="iv-qr"><QrCode value={link} label={`QR code that opens the invite link for ${community.name}`} /></div>}
        />

        {community.approval_required ? (
          <Note tone="gold" role="note">Approval is on: new people wait until an Admin approves them.{change}</Note>
        ) : (
          <Note role="note">Open joining: anyone with the link joins.{change}</Note>
        )}

        {isAdmin && (
          <Fold title="Replace link and code (Admin only)" className="cm6-replace">
            <p className="cm6-hint">The old ones stop working. Make a new link if this one was shared by mistake.</p>
            <ReplaceInvite communityId={id} />
          </Fold>
        )}

        <p className="cm6-hint">Scan the QR code with a phone camera to join. Show it to players next to you, or take a screenshot to post in a group.</p>

        {justCreated && (
          <Foot>
            <Link href={`/c/${id}`} className="btn gold">Go to Home</Link>
          </Foot>
        )}
      </div>
    </Frame>
  );
}
