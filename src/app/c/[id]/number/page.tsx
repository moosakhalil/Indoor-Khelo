import type { Metadata } from "next";
import { redirect } from "next/navigation";
import CnNumberPicker from "@/components/CnNumberPicker";
import CnTopBar from "@/components/CnTopBar";
import { Steps } from "@/components/Dk";
import { getCommunity, getMembership, takenNumbers } from "@/lib/community";
import { liveMatchFor } from "@/lib/cnData";
import { ALL_NUMBERS } from "@/lib/cn";
import { requireAcceptedUser } from "@/lib/session";

export const metadata: Metadata = { title: "Your player number" };

// Required before anyone can enter a community. Also used later to change your number.
export default async function NumberPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ new?: string }> }) {
  const { id } = await params;
  const { new: isNew } = await searchParams;
  const user = await requireAcceptedUser();
  const community = await getCommunity(id);
  if (!community) redirect("/choose");
  const m = await getMembership(id, user.id);
  if (!m || m.status === "left" || m.status === "removed" || m.status === "rejected") redirect("/choose");
  if (m.status === "pending") redirect(`/c/${id}/waiting`);
  const taken = await takenNumbers(id);
  const changing = m.player_number !== null;
  const live = await liveMatchFor(id, user.id);
  const free = ALL_NUMBERS.length - new Set(taken.filter((n) => n !== m.player_number)).size;
  return (
    <main className="app ft6-app">
      <CnTopBar title={changing ? "Change your number" : "Pick your number"} sub={`${free} free`} back={changing ? `/c/${id}/profile` : undefined} />
      <div className="ft6-body">
        {(isNew === "1" || !changing) && <Steps steps={isNew === "1" ? ["Name", "Number", "Invite"] : ["Community", "Number", "How you play"]} at={1} />}
        <CnNumberPicker
          communityId={id}
          taken={taken}
          mine={m.player_number}
          isNew={isNew === "1"}
          name={user.name}
          liveMatch={live ? { title: live.title } : null}
          keepHref={changing ? `/c/${id}/profile` : undefined}
          note={changing
            ? "Only free numbers can be picked. Your old number is free for others straight away, and past matches keep the number you used."
            : `Every member needs a number from 1 to 99, so this step cannot be skipped. First come, first served: crossed-out numbers are already taken in ${community.name}. You can change it later.`}
        />
      </div>
    </main>
  );
}
