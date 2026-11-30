import { redirect } from "next/navigation";
import { Fold, Foot, Kv } from "@/components/Dk";
import EnInstallHint from "@/components/EnInstallHint";
import { EnTopBar } from "@/components/EnParts";
import SignInButton from "@/components/SignInButton";
import { getSessionUser } from "@/lib/session";
import "@/components/en.css";

const PROMISES: { title: string; text: string }[] = [
  { title: "Score every ball", text: "A fast scoring pad that keeps working with no signal." },
  { title: "Teams, stats and leaderboards", text: "Career records come only from matches scored here." },
  { title: "Share the venue cost", text: "See who has chipped in for each booking." },
];

// Welcome and sign in. A signed-in visitor never sees this page. The brand, three short facts, the privacy line and the
// way to install the app; the one button sits at the bottom.
export default async function WelcomePage({ searchParams }: { searchParams: Promise<{ rf?: string }> }) {
  const { rf } = await searchParams;
  // First visit asks for a session renewal route if needed; the second visit (rf=1) never loops.
  const user = await getSessionUser({ refreshTo: rf === "1" ? undefined : "/" });
  if (user) redirect("/home");
  return (
    <main className="app ft6-app">
      <EnTopBar />
      <div className="dk-form">
        <section className="ft6-brand" aria-label="About Indoor Khelo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icons/icon-512.png" alt="Indoor Khelo logo" width={70} height={70} />
          <h1>Indoor Khelo</h1>
          <p>Score matches, see your stats, split the cost.</p>
        </section>
        <Kv label="What the app does" rows={[["Live scoring", "Every ball"], ["Stats", "Worked out for you"], ["Split costs", "No chasing"]]} />
        <p className="ft6-small">No password to remember. Only your name is used. No photo. Your email stays private.</p>
        <EnInstallHint />
        <Fold title="More about Indoor Khelo">
          <p><b>Get started.</b> One tap creates your account or signs you in. No password to remember.</p>
          <p>Play. <b>Score.</b> Split.</p>
          <ul className="ft6-promises">
            {PROMISES.map((p) => <li key={p.title}><b>{p.title}</b><small>{p.text}</small></li>)}
          </ul>
          <p className="ft6-small">Installed, it opens full screen and scoring works offline.</p>
        </Fold>
        <Foot><SignInButton next="/home" /></Foot>
      </div>
    </main>
  );
}
