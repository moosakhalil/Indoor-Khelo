import type { Metadata } from "next";
import Link from "next/link";
import CommunityLogo from "@/components/CommunityLogo";
import CommunityRow from "@/components/CommunityRow";
import { DkList, DkRow, Fold, Strip } from "@/components/Dk";
import Frame from "@/components/Frame";
import SectionTabs from "@/components/SectionTabs";
import Shirt from "@/components/Shirt";
import { listAllApprovedMembers } from "@/lib/b3Data";
import { listMyCommunities, listPending, requireMember } from "@/lib/community";
import { placesText, progressPercent, shortDate } from "@/lib/communityUi";
import { describeActivity, listActivity } from "@/lib/management";
import { requireAcceptedUser } from "@/lib/session";
import { COMMUNITY_MEMBER_CAP } from "@/lib/validation";
import { getZone } from "@/lib/zone";
import "@/components/cm6.css";

export const metadata: Metadata = { title: "Community" };

export default async function CommunityPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireAcceptedUser();
  const { community, membership } = await requireMember(id, user.id);
  const isAdmin = membership.role === "admin";
  const [members, mine, activity, pending, tz] = await Promise.all([
    listAllApprovedMembers(id), // the same count as the Members tab: someone choosing a new number still holds a place
    listMyCommunities(user.id),
    listActivity(id, 6),
    isAdmin ? listPending(id) : Promise.resolve([]),
    getZone(),
  ]);
  const others = mine.filter((c) => c.status === "approved" && c.id !== id);
  const adminCount = members.filter((m) => m.role === "admin").length;
  const numbered = members.filter((m) => m.player_number !== null).length;
  const places = Math.max(0, COMMUNITY_MEMBER_CAP - members.length);

  return (
    <Frame communityId={id} title="Community">
      <div className="stack">
        <SectionTabs communityId={id} section="community" current="about" />

        <section className="card cm6-about" aria-label="Community summary">
          <div className="cm6-id">
            <CommunityLogo name={community.name} />
            <span>
              <h2>{community.name}</h2>
              {community.location && <small>{community.location}</small>}
            </span>
          </div>
          {community.description && <p>{community.description}</p>}
        </section>

        <Strip label="Community numbers" items={[[members.length, "Members"], [adminCount, "Admins"], [places, "Places left"]]} />
        <div className="cm6-meter" role="progressbar" aria-valuemin={0} aria-valuemax={COMMUNITY_MEMBER_CAP} aria-valuenow={members.length} aria-label={`${members.length} of ${COMMUNITY_MEMBER_CAP} members`}>
          <span style={{ width: `${progressPercent(members.length)}%` }} />
        </div>

        <DkList label="Community pages">
          <DkRow href={`/c/${id}/invite`} title="Invite friends" sub="Code, link, QR" />
          {isAdmin && <DkRow href={`/c/${id}/requests`} title="Join requests" sub={pending.length ? `${pending.length} waiting` : "None waiting"} />}
          {isAdmin && <DkRow href={`/c/${id}/numbers`} title="Player numbers" sub={`${numbered} in use`} />}
          {isAdmin && <DkRow href={`/c/${id}/settings`} title="Settings" sub="Admins only" />}
          <DkRow href={`/c/${id}/leave`} title="Leave community" />
        </DkList>

        <Fold title="Recent activity">
          {activity.length === 0 ? <p className="cm6-hint">Nothing yet.</p> : (
            <DkList>
              {activity.map((a, i) => <DkRow key={i} title={describeActivity(a)} sub={shortDate(a.created_at, tz)} />)}
            </DkList>
          )}
        </Fold>

        <Fold title="Your player number and communities">
          <DkList>
            <DkRow
              href={`/c/${id}/number`}
              lead={<Shirt number={membership.player_number} size="small" />}
              title="My player number here"
              sub="Shown on scorecards and your profile"
              end={<span className="cm6-change">Change</span>}
            />
          </DkList>
          <CommunityRow id={id} name={community.name} role={membership.role} number={membership.player_number} members={members.length} current />
          {others.map((c) => (
            <CommunityRow key={c.id} id={c.id} name={c.name} role={c.role} number={c.player_number} />
          ))}
          <div className="cm6-two">
            <Link href="/create" className="btn">Create another</Link>
            <Link href="/join" className="btn">Join another</Link>
          </div>
          <p className="cm6-hint">{placesText(members.length)}</p>
        </Fold>
      </div>
    </Frame>
  );
}
