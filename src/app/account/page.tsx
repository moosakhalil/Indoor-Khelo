import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { AcDangerZone, AcSessions } from "@/components/AcAccount";
import { AwardTags } from "@/components/Awards";
import { Chevron, Fold, Kv } from "@/components/Dk";
import Shirt from "@/components/Shirt";
import TeamBadge from "@/components/TeamBadge";
import ThemeChoice from "@/components/ThemeChoice";
import ThemeToggle from "@/components/ThemeToggle";
import { listMyCommunities } from "@/lib/community";
import { accountPlan } from "@/lib/management";
import { loadPlayerView } from "@/lib/playerView";
import { getProfile } from "@/lib/profile";
import { requireAcceptedUser } from "@/lib/session";
import { teamsOfPlayer } from "@/lib/teams";
import { BATTING_HANDS, BATTING_POSITIONS, BOWLING_STYLES, PLAYING_ROLES, labelOf } from "@/lib/validation";
import "@/components/ac.css";
import "@/components/ft6.css";

export const metadata: Metadata = { title: "Account" };

function Bar({ title, back }: { title: string; back: string }) {
  return (
    <header className="topbar ft6-top">
      <Link href={back} className="back" aria-label="Back"><Chevron dir="left" size={22} /></Link>
      <h1>{title}</h1>
      <ThemeToggle />
    </header>
  );
}

// The account page: who you are (as the community you opened last sees you), how you signed in, the theme, the sessions,
// and "Delete my account" in a fold. The delete screen (everything shown before deleting) is the same page with ?delete=1.
export default async function AccountPage({ searchParams }: { searchParams?: Promise<{ delete?: string }> } = {}) {
  const user = await requireAcceptedUser();
  const deleting = (await searchParams)?.delete === "1";
  const mine = await listMyCommunities(user.id);

  if (deleting) {
    const plan = await accountPlan(user.id);
    const roles = Object.fromEntries(mine.map((c) => [c.id, c.status === "pending" ? "Request pending" : c.role === "admin" ? "Admin" : "Member"]));
    return (
      <main className="app ft6-app">
        <Bar title="Delete my account" back="/account" />
        <AcDangerZone blockers={plan.blockers} willDelete={plan.willDelete} willLeave={plan.willLeave} roles={roles} />
      </main>
    );
  }

  // The same choice /home makes: the last community opened on this phone (cookie ik_last), otherwise the first ready one.
  const last = (await cookies()).get("ik_last")?.value;
  const ready = mine.filter((c) => c.status === "approved" && c.player_number !== null);
  const here = ready.find((c) => c.id === last) ?? ready[0];
  const [profile, teams, view] = await Promise.all([
    getProfile(user.id),
    here ? teamsOfPlayer(here.id, user.id) : Promise.resolve([]),
    here ? loadPlayerView(here.id, user.id, {}, `/c/${here.id}/profile`) : Promise.resolve(null),
  ]);
  const role = labelOf(PLAYING_ROLES, profile?.playing_role);
  const chips = [
    role ?? "Role not set",
    labelOf(BATTING_HANDS, profile?.batting_hand),
    labelOf(BATTING_POSITIONS, profile?.batting_position),
    labelOf(BOWLING_STYLES, profile?.bowling_style),
  ].filter((x): x is string => !!x);

  return (
    <main className="app ft6-app">
      <Bar title="Account" back="/home" />
      <div className="ft6-body">
        <section className="card ft6-idcard" aria-label="Signed in as">
          <div className="ft6-idrow">
            <Shirt number={here?.player_number ?? null} size="big" name={user.name} />
            <span className="dk-grow">
              <h2>{here ? <Link href={`/c/${here.id}/players/${user.id}`}>{user.name}</Link> : user.name}</h2>
              {here && <small>{`#${here.player_number} · ${here.role === "admin" ? "Admin" : "Member"} · you`}</small>}
              {view && <AwardTags pom={view.career.awards.count} series={view.career.awards.series} months={view.monthsWon} nowKey={view.nowKey} />}
            </span>
          </div>
          <div className="chips">{chips.map((c) => <span key={c} className="chip">{c}</span>)}</div>
          {here && (teams.length === 0 ? (
            <small className="muted">Not in a team yet. Team badges link here when you are.</small>
          ) : (
            <ul className="ft6-teams" aria-label="Teams">
              {teams.map((t) => (
                <li key={t.id}><Link href={`/c/${here.id}/teams/${t.id}`}><TeamBadge name={t.name} size="sm" /><span>{t.name}</span></Link></li>
              ))}
            </ul>
          ))}
        </section>
        <Kv rows={[["Signed in with", "Google"]]} />
        <ThemeChoice />
        <AcSessions />
        <Fold title="Delete my account">
          <p className="ft6-small">Your name is removed (shown as &ldquo;Deleted player&rdquo;) and you leave every community.</p>
          <Link href="/account?delete=1" className="btn red">Delete my account</Link>
        </Fold>
        <p className="ft6-small">Signed in with Google. Your email is private and used only to sign you in.</p>
      </div>
    </main>
  );
}
