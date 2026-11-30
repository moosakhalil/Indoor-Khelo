import type { Metadata } from "next";
import EnJoinForm from "@/components/EnJoinForm";
import { EnTopBar } from "@/components/EnParts";
import { requireAcceptedUser } from "@/lib/session";

export const metadata: Metadata = { title: "Join a community" };

export default async function JoinPage() {
  const user = await requireAcceptedUser();
  return (
    <main className="app ft6-app">
      <EnTopBar title="Join" back="/choose" user={{ name: user.name }} />
      <EnJoinForm />
    </main>
  );
}
