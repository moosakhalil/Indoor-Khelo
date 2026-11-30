import type { Metadata } from "next";
import { DkList, DkRow, Empty, Fold } from "@/components/Dk";
import EnCommunityList from "@/components/EnCommunityList";
import { EnTopBar } from "@/components/EnParts";
import { listMyCommunities } from "@/lib/community";
import { requireAcceptedUser } from "@/lib/session";

export const metadata: Metadata = { title: "Create or join" };

export default async function ChoosePage() {
  const user = await requireAcceptedUser();
  const mine = await listMyCommunities(user.id);
  const first = user.name.split(" ")[0];
  const none = mine.length === 0;
  return (
    <main className="app ft6-app">
      <EnTopBar title="Welcome" user={{ name: user.name }} />
      <div className="ft6-body">
        <DkList>
          <DkRow href="/join" title="Join with a code" sub="My friend sent me a link" />
          <DkRow href="/create" title="Create a community" sub="I am starting a group" />
        </DkList>
        {none ? (
          <Empty title="No communities yet"><p>Ask a friend for their invite link, or create your own and share the link.</p></Empty>
        ) : (
          <EnCommunityList mine={mine} />
        )}
        <Fold title="Which one do I need?">
          <p><b>Join with a code.</b> Use an invite link or a code from your Admin.</p>
          <p><b>Create a community.</b> For your club, friends or office team. You become the Admin.</p>
        </Fold>
        <p className="ft6-small">
          {none
            ? `Welcome, ${first}. You are not in a community yet. Create one for your group, or join one with an invite.`
            : `Welcome back, ${first}. Pick a community to open, or start a new one. You have ${mine.length} ${mine.length === 1 ? "community" : "communities"}.`}
        </p>
      </div>
    </main>
  );
}
