import Link from "next/link";
import { Suspense } from "react";
import BottomNav from "@/components/BottomNav";
import ThemeToggle from "@/components/ThemeToggle";
import { Chevron } from "@/components/Dk";
import { AlertsBell, navSlots } from "@/components/ShellParts";
import "./shell.css";

/**
 * A page inside a community: header, content and the navigation.
 * The navigation is a bottom bar on a phone, a rail on a tablet and a sidebar on a desktop.
 * `panel` is an optional extra column that only shows on very wide screens (1360 px and up).
 * `subtitle` is an optional line under the title (Home puts the community switcher there).
 * The alerts bell with the unread count is added to the top bar of every page; it loads on its own
 * (inside Suspense) and shows nothing when nobody is signed in.
 */
export default function Frame({
  communityId,
  title,
  back,
  right,
  panel,
  subtitle,
  task,
  children,
}: {
  communityId: string;
  title: string;
  back?: string;
  right?: React.ReactNode;
  panel?: React.ReactNode;
  subtitle?: React.ReactNode;
  /** A form or one-job screen: on a phone the bottom bar is put away (the back arrow leads out), as drawn. */
  task?: boolean;
  children: React.ReactNode;
}) {
  return (
    <>
      <main className={`app has-nav${task ? " dk-task" : ""}`}>
        <div className="page">
          <header className="topbar">
            {back && <Link href={back} className="back" aria-label="Back"><Chevron dir="left" size={22} /></Link>}
            {subtitle ? <div className="hm-title"><h1>{title}</h1>{subtitle}</div> : <h1>{title}</h1>}
            {right}
            <ThemeToggle />
            <Suspense fallback={null}><AlertsBell communityId={communityId} /></Suspense>
          </header>
          {children}
        </div>
        {panel && <aside className="panel" aria-label="Details">{panel}</aside>}
      </main>
      <BottomNav communityId={communityId} {...navSlots(communityId)} />
    </>
  );
}
