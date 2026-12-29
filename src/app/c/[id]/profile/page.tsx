import type { Metadata } from "next";
import Link from "next/link";
import ActionMenu from "@/components/ActionMenu";
import { DkList, DkRow, Fold } from "@/components/Dk";
import Frame from "@/components/Frame";
import CommunityLogo from "@/components/CommunityLogo";
import PfIcon from "@/components/PfIcons";
import { PfLogoutCard } from "@/components/PfAccount";
import "@/components/ld.css";
import "@/components/pf.css";
import PfFilterBar, { PfFilterPanel } from "@/components/PfFilters";
import { PfAbout, PfDetails, PfPlayerCard } from "@/components/PfParts";
import PlayerSection from "@/components/PlayerSection";
import PfShare from "@/components/PfShare";
import Shirt from "@/components/Shirt";
import { listMyCommunities, requireMember } from "@/lib/community";
import { getOrigin } from "@/lib/origin";
import { profileShareToken } from "@/lib/profileShare";
import { getProfile } from "@/lib/profile";
import { loadPlayerView, type PlayerQuery } from "@/lib/playerView";
import { requireAcceptedUser } from "@/lib/session";
import { teamsOfPlayer } from "@/lib/teams";
import { BATTING_HANDS, BATTING_POSITIONS, BOWLING_STYLES, PLAYING_ROLES, labelOf } from "@/lib/validation";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<PlayerQuery & { view?: string }> }) {
  const { id } = await params;
  const q = await searchParams;
  const user = await requireAcceptedUser();
  const { community, membership } = await requireMember(id, user.id);
  const settings = q.view === "settings";
  const path = `/c/${id}/profile`;
  const [profile, all, token, origin, teams, view] = await Promise.all([
    getProfile(user.id), listMyCommunities(user.id), profileShareToken(user.id), getOrigin(), teamsOfPlayer(id, user.id), loadPlayerView(id, user.id, q, path),
  ]);
  const mine = all.filter((c) => c.status === "approved");
  const role = labelOf(PLAYING_ROLES, profile?.playing_role);
  const hand = labelOf(BATTING_HANDS, profile?.batting_hand);
  const position = labelOf(BATTING_POSITIONS, profile?.batting_position);
  const bowling = labelOf(BOWLING_STYLES, profile?.bowling_style);
  const rows: [string, string | null][] = [["Playing role", role], ["Batting hand", hand], ["Batting position", position], ["Bowling style", bowling]];
  const editHref = `${path}/edit`;
  const isAdmin = membership.role === "admin";
  const filters = { tab: view.tab, state: view.filterState, teams: view.teamNames, series: view.seriesNames, clearHref: view.clearHref };

  const menu: [string, string, string | null][] = [
    [editHref, "Edit profile", "Role, hand, bowling style"],
    [`${path}/payments`, "My payments", null],
    [`/c/${id}/number`, "Change my number", `Now ${membership.player_number ?? "not set"}`],
    [`/c/${id}/community`, "Community page", "Members, invite, leave"],
    ["/switch", "Your communities", "Switch, create or join"],
    ["/account", "Account", "Log out everywhere, delete account"],
  ];
  const chips = { role, hand, position, bowling, teams: teams.map((t) => ({ ...t, mine: true })) };
  const compareHref = `/c/${id}/compare?a=${user.id}`;

  return (
    <Frame
      communityId={id}
      title="My profile"
      panel={settings ? undefined : <PfFilterPanel {...filters} />}
    >
      <div className="stack pf-page">
        <PfPlayerCard
          communityId={id} name={user.name} number={membership.player_number} compact
          subtitle={[`#${membership.player_number}`, isAdmin ? "Admin" : "", "you", role ?? ""].filter(Boolean).join(" · ")}
          {...chips}
          awards={{ pom: view.career.awards.count, series: view.career.awards.series, months: view.monthsWon, nowKey: view.nowKey }}
          menu={<ActionMenu label="More about my profile" items={[{ label: "Edit profile", href: editHref }, { label: "Change my number", href: `/c/${id}/number` }, { label: "Compare me with someone", href: compareHref }]} />}
        />
        {membership.player_number !== null && <Link href={`/c/${id}/players/${user.id}/card`} className="btn gold">My player card</Link>}
        <nav className="ld-seg pf-views" aria-label="Profile sections">
          <Link href={path} className={settings ? undefined : "on"} aria-current={settings ? undefined : "page"}>My stats</Link>
          <Link href={`${path}?view=settings`} className={settings ? "on" : undefined} aria-current={settings ? "page" : undefined}>Settings</Link>
        </nav>

        {!settings && (
          <>
            <PfAbout communityId={id} open={view.hasFilters} {...chips}>
              <p className="muted small" style={{ margin: 0 }}>{community.name}</p>
              <PfFilterBar {...filters} />
              <Link href={compareHref} className="btn small">Compare me with someone</Link>
            </PfAbout>
            <PlayerSection view={view} communityId={id} userId={user.id} name={user.name} number={membership.player_number} viewerId={user.id} emptyText="Runs, wickets and awards appear here after your first finished match." />
          </>
        )}

        {settings && (
          <>
            <DkList label="Settings">
              {menu.map(([href, title, sub]) => <DkRow key={href} href={href} title={title} sub={sub} />)}
            </DkList>
            <Fold title="Player details"><PfDetails rows={rows} editHref={editHref} /></Fold>
            <Fold title={`Share my profile · ${token ? "ON" : "OFF"}`} className="pf-sharefold">
              <PfShare communityId={id} token={token} origin={origin} />
              {token && <Link href={`/p/${token}`} className="btn small">Preview public profile</Link>}
            </Fold>
            <Fold title="My communities and numbers">
              <section className="pf-box" aria-label="My communities and numbers">
                {mine.map((c) => {
                  const here = c.id === id;
                  const body = (
                    <>
                      <CommunityLogo name={c.name} />
                      <span className="t"><b>{c.name}</b><small>{c.role === "admin" ? "Admin" : "Member"}{here ? " · here" : c.player_number !== null ? ` · number ${c.player_number}` : ""}</small></span>
                      <Shirt number={c.player_number} size="small" />
                    </>
                  );
                  return here ? (
                    <div key={c.id} className="pf-comm">
                      {body}
                      <Link href={`/c/${id}/number`} className="btn ghost small" aria-label={`Change my number in ${c.name}`}><PfIcon name="swap" size={16} /> Change</Link>
                    </div>
                  ) : (
                    <Link key={c.id} href={`/c/${c.id}/profile`} className="pf-comm">{body}<PfIcon name="chevron" size={18} /></Link>
                  );
                })}
              </section>
            </Fold>
            <PfLogoutCard />
          </>
        )}
      </div>
    </Frame>
  );
}
