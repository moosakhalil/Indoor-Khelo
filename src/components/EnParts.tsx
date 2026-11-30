import Link from "next/link";
import { Chevron } from "@/components/Dk";
import EnAccountMenu from "@/components/EnAccountMenu";
import EnIcon from "@/components/EnIcons";
import ThemeToggle from "@/components/ThemeToggle";
import "./en.css";
import "./ft6.css";

/** The plain title bar of the pages that come before a community exists: optional back arrow, title, theme button and,
 *  for a signed-in person, the account menu. The welcome page has no title. */
export function EnTopBar({ title, back, user, showAccount = true }: { title?: string; back?: string; user?: { name: string }; showAccount?: boolean }) {
  return (
    <header className="topbar ft6-top">
      {back && <Link href={back} className="back" aria-label="Back"><Chevron dir="left" size={22} /></Link>}
      {title ? <h1>{title}</h1> : <span className="grow" />}
      <ThemeToggle />
      {user && <EnAccountMenu name={user.name} showAccount={showAccount} />}
    </header>
  );
}

/** A message with an icon and a bold title, so it is understood without colour. Used for errors on these pages. */
export function EnAlert({ title, children, icon = "warn", id }: { title?: string; children?: React.ReactNode; icon?: "warn" | "wifioff"; id?: string }) {
  return (
    <div className="en-alert" role="alert" id={id}>
      <EnIcon name={icon} size={20} />
      <div>
        {title && <b className="en-alert-t">{title}</b>}
        {children && <span className="en-alert-b">{children}</span>}
      </div>
    </div>
  );
}

/** A small inline error that sits under the field it belongs to. */
export function EnFieldError({ id, text }: { id: string; text?: string }) {
  if (!text) return null;
  return <p className="en-ferr" id={id} role="alert"><EnIcon name="warn" size={16} />{text}</p>;
}

/** The loading screen shown while a redirect resolves (/home, /profile) and after tapping Open on /switch.
 *  The logo, a line saying what is happening and a moving bar, instead of a blank dark page. */
export function EnSplash({ title = "Opening Indoor Khelo", sub = "Checking your communities…", overlay }: { title?: string; sub?: string; overlay?: boolean }) {
  return (
    <div className={`en-splash${overlay ? " en-splash-overlay" : ""}`} role="status" aria-live="polite">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icons/icon-192.png" alt="Indoor Khelo logo" width={88} height={88} className="en-splash-img" />
      <p className="en-splash-t">{title}</p>
      <p className="en-splash-s">{sub}</p>
      <span className="en-bar" aria-hidden="true"><i /></span>
    </div>
  );
}
