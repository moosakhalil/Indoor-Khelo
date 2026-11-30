import Link from "next/link";
import { Chevron } from "@/components/Dk";
import ThemeToggle from "@/components/ThemeToggle";
import "./ft6.css";

/**
 * The plain title bar for the entry pages that come before any community shell (Waiting, Pick your number, How you play):
 * optional back arrow, title with an optional second line, theme button.
 */
export default function CnTopBar({ title, sub, back }: { title: string; sub?: string; back?: string }) {
  return (
    <header className="topbar ft6-top">
      {back && <Link href={back} className="back" aria-label="Back"><Chevron dir="left" size={22} /></Link>}
      {sub ? <div><h1>{title}</h1><small className="muted">{sub}</small></div> : <h1>{title}</h1>}
      <ThemeToggle />
    </header>
  );
}
