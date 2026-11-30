import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Fold, Kv } from "@/components/Dk";
import { EnTopBar } from "@/components/EnParts";
import EnTermsForm from "@/components/EnTermsForm";
import { requireUser } from "@/lib/session";
import { safeNextPath } from "@/lib/validation";

export const metadata: Metadata = { title: "Terms and privacy" };

// The short rows on screen; the full wording stays in the fold under them.
const SHORT: [string, string][] = [
  ["What it is", "Organise, score and split"],
  ["Your name", "Taken from Google"],
  ["Photos", "Never used"],
  ["Email", "Kept private"],
  ["Open communities", "Members can create and score"],
  ["Your records", "Stay on scorecards"],
];

const FACTS: { label: string; text: string }[] = [
  { label: "What it is", text: "Indoor Khelo helps indoor cricket communities organise matches, score them, keep records and split venue costs." },
  { label: "Your name", text: "We take only your name from Google. No photos are used. Your email stays private and is used only to sign you in." },
  { label: "Open communities", text: "Members of a community can create matches and teams and can score. Every change shows who made it." },
  { label: "Your records", text: "Career stats come only from matches scored in the app. Nobody can edit them by hand." },
];

export default async function TermsPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const user = await requireUser();
  const { next } = await searchParams;
  const dest = safeNextPath(next, "/choose");
  if (user.termsAccepted) redirect(dest);
  // Not accepted yet: /account would send the person back here, so the account menu only offers Log out.
  const first = user.name.split(" ")[0] || user.name;
  return (
    <main className="app ft6-app">
      <EnTopBar title="Before you start" user={{ name: user.name }} showAccount={false} />
      <EnTermsForm next={dest}>
        <Kv label="The Terms and the Privacy notice, in short" rows={SHORT} />
        <Fold title="Read the full text">
          <p>{`Welcome to Indoor Khelo, ${first}. Please read this once. It takes 30 seconds.`}</p>
          {FACTS.map((f) => <p key={f.label}><b>{f.label}</b><br />{f.text}</p>)}
        </Fold>
      </EnTermsForm>
    </main>
  );
}
