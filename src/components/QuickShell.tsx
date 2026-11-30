// The page frame for the "new match with no signal" screen. It looks like the normal frame of a task screen (top bar, rail,
// sidebar; no bottom bar on a phone) but it asks the server for NOTHING of its own: no alerts count, no community switcher,
// no member name. That keeps the saved copy of this page free of personal data and makes sure it draws the same with no signal.
import Link from "next/link";
import BottomNav from "@/components/BottomNav";
import { Chevron } from "@/components/Dk";
import ThemeToggle from "@/components/ThemeToggle";
import "./qm.css";

export default function QuickShell({ communityId, title, back, children }: { communityId: string; title: string; back: string; children: React.ReactNode }) {
  return (
    <>
      <main className="app has-nav dk-task qm-app">
        <div className="page">
          <header className="topbar">
            <Link href={back} className="back" aria-label="Back"><Chevron dir="left" size={22} /></Link>
            <h1>{title}</h1>
            <ThemeToggle />
          </header>
          {children}
        </div>
      </main>
      <BottomNav communityId={communityId} />
    </>
  );
}
