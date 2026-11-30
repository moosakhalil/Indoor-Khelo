import Link from "next/link";
import CommunityLogo from "@/components/CommunityLogo";
import { Empty, Fold, Kv, Steps } from "@/components/Dk";
import { EnTopBar } from "@/components/EnParts";

type Community = { name: string; location: string; description: string; approval_required: boolean };

/** The community behind the invite: big initials, name, description, location and member count, then the Admin and how
 *  joining works. Only what a public visitor was shown before. */
export function EnInviteCard({ community, members, adminName }: { community: Community; members: number; adminName: string }) {
  const bare = !community.location && !community.description;
  return (
    <>
      <section className="card ft6-invite" aria-label="The invitation">
        <CommunityLogo name={community.name} big />
        <h2>{community.name}</h2>
        <p>
          {community.description && <><span>{community.description}</span>{" "}</>}
          {community.location && <span>{community.location}</span>}
          {bare && <span>No location or description added yet.</span>}
          {` · ${members} ${members === 1 ? "member" : "members"}`}
        </p>
      </section>
      <Kv rows={[["Admin", adminName], ["Joining", community.approval_required ? "Admin approval needed" : "Open, join straight away"]]} />
    </>
  );
}

/** "What happens next": the steps match the mode. The Admin step only appears when approval is on. */
export function EnNextSteps({ approval, signedIn }: { approval: boolean; signedIn: boolean }) {
  const steps = [
    signedIn ? "You are signed in" : "Sign in with Google",
    ...(approval ? ["The Admin approves you"] : []),
    "Pick your player number",
    "Play",
  ];
  return (
    <div className="ft6-next">
      <Steps steps={steps} at={signedIn ? 1 : 0} />
      <p className="ft6-small">From 1 to 99. You can change it later.</p>
    </div>
  );
}

/** The community is full: a state with a way out, not an error line. */
export function EnFullCard({ cap, members = cap }: { cap: number; members?: number }) {
  return (
    <>
      <Empty title="This community is full">
        <p>{`${members} of ${cap} places are used.`}</p>
        <Link href="/join" className="btn small">Try another code</Link>
      </Empty>
      <Fold title="What can I do?">
        <p>{`This community already has ${cap} members, so no one else can join. Ask the Admin to make room, or join another community.`}</p>
      </Fold>
    </>
  );
}

/** Invalid or replaced invite, with a way to try again and a way back to the start. */
export function EnInvalid() {
  return (
    <main className="app ft6-app">
      <EnTopBar title="You are invited" />
      <Empty title="This invite does not work">
        <p>It may have been replaced. Ask your Admin for the new one.</p>
        <Link className="btn small" href="/join">Enter another code</Link>
        <Link className="btn small" href="/">Go to Indoor Khelo</Link>
      </Empty>
    </main>
  );
}
