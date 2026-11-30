import type { Metadata } from "next";
import { Steps } from "@/components/Dk";
import EnCreateForm from "@/components/EnCreateForm";
import { EnTopBar } from "@/components/EnParts";
import { requireAcceptedUser } from "@/lib/session";

export const metadata: Metadata = { title: "Create a community" };

const STEPS = ["Name", "Number", "Invite"];

export default async function CreatePage() {
  const user = await requireAcceptedUser();
  return (
    <main className="app ft6-app">
      <EnTopBar title="Create community" back="/choose" user={{ name: user.name }} />
      <div className="ft6-body">
        <Steps steps={STEPS} at={0} />
        <EnCreateForm />
      </div>
    </main>
  );
}
