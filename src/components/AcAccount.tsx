"use client";

// Phase G3: the Account page controls. Same behaviour as SignOutButton / SignOutAllButton / DeleteAccountPanel
// (forget the pages cached on this phone, sign out; delete the app data first, then the sign-in record, then sign out).
// Two parts: the sessions (log out, log out everywhere) on the Account page, and the "Delete my account" screen.
import Link from "next/link";
import { useState } from "react";
import { deleteAccountDataAction } from "@/app/actions2";
import AcIcon from "@/components/AcIcons";
import { Chevron, Kv, Note, Sec } from "@/components/Dk";
import { authClient } from "@/lib/auth/client";
import "./ac.css";
import "./ft6.css";

export const LOGOUT_ALL_ERROR = "Could not log out of all devices. Please check your internet and try again.";
export const KEPT_RECORD_NOTE =
  "Your data in Indoor Khelo is removed and you are signed out. Your Google sign-in record could not be deleted automatically, so it will be removed by hand. If you sign in again, you start fresh.";

type Community = { id: string; name: string };

async function forgetCachedPages() {
  // Forget cached pages on this phone so nothing is left on a shared device.
  try {
    const reg = "serviceWorker" in navigator ? await navigator.serviceWorker.getRegistration() : undefined;
    reg?.active?.postMessage({ type: "CLEAR_PAGES" });
  } catch { /* nothing to clear */ }
}

function Spinner() {
  return <span className="ac-spin" aria-hidden="true" />;
}

/** Sessions: "Log out" is the gold button, "Log out of all devices" the plain one under it. */
export function AcSessions() {
  const [busy, setBusy] = useState(false);
  const [busyAll, setBusyAll] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function out() {
    setBusy(true);
    await forgetCachedPages();
    try { await authClient.signOut(); } finally { window.location.href = "/"; }
  }
  async function outAll() {
    setBusyAll(true);
    setError(null);
    await forgetCachedPages();
    try {
      const res = await authClient.revokeSessions();
      if (res && "error" in res && res.error) throw new Error("revoke failed");
      window.location.href = "/";
    } catch {
      setError(LOGOUT_ALL_ERROR);
      setBusyAll(false);
    }
  }
  const any = busy || busyAll;
  return (
    <section className="ac-zone ft6-sess" aria-label="Sessions">
      <button type="button" className="btn gold ac-logout" onClick={out} disabled={any} aria-busy={busy}>
        {busy && <Spinner />}
        {busy ? "Signing out…" : "Log out"}
      </button>
      <button type="button" className="btn ac-lessbtn" onClick={outAll} disabled={any} aria-busy={busyAll}>
        {busyAll && <Spinner />}
        {busyAll ? "Logging out everywhere…" : "Log out of all devices"}
      </button>
      <p className="ft6-small">Ends every session on every phone and computer, including this one.</p>
      {error && (
        <div className="ac-note red" role="alert">
          <AcIcon name="wifioff" size={20} />
          <div><b>Log out of all devices failed</b><span>{error}</span></div>
        </div>
      )}
    </section>
  );
}

/** The "Delete my account" screen. `blockers` / `willDelete` / `willLeave` come from accountPlan (read on the server);
 *  `roles` is only the word shown under each community's name. */
export function AcDangerZone({ blockers, willDelete, willLeave, roles = {} }: { blockers: Community[]; willDelete: Community[]; willLeave: Community[]; roles?: Record<string, string> }) {
  const blocked = blockers.length > 0;
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  async function run() {
    setBusy(true);
    setError(null);
    const res = await deleteAccountDataAction();
    if (res.error) {
      setError(res.error);
      setBusy(false);
      return;
    }
    // Now remove the sign-in record too, then sign out. If the sign-in service refuses, say so honestly.
    let removed = true;
    try {
      const r = await authClient.deleteUser();
      if (r && "error" in r && r.error) removed = false;
    } catch {
      removed = false;
    }
    try { await authClient.signOut(); } catch { /* already gone */ }
    if (!removed) {
      setNote(KEPT_RECORD_NOTE);
      setBusy(false);
      return;
    }
    window.location.href = "/";
  }

  return (
    <section className="ac-zone danger ft6-del" aria-label="Delete my account">
      <Sec title="Will be deleted too" />
      <Kv rows={[["Communities where you are the only member", willDelete.length > 0 ? willDelete.map((c) => c.name).join(", ") : "None"]]} />

      <Sec title="You will leave" />
      {blockers.length + willLeave.length === 0 ? (
        <Kv rows={[["Communities", "None"]]} />
      ) : (
        <ul className="dk-list ft6-ul" aria-label="Communities you will leave">
          {blockers.map((c) => (
            <li key={c.id}>
              <Link href={`/c/${c.id}/leave`} className="dk-row dk-link">
                <span className="dk-grow"><b>{c.name}</b><small>{roles[c.id] ?? "Admin"} · Choose a new Admin or delete it</small></span>
                <Chevron />
              </Link>
            </li>
          ))}
          {willLeave.map((c) => (
            <li key={c.id}>
              <div className="dk-row"><span className="dk-grow"><b>{c.name}</b>{roles[c.id] && <small>{roles[c.id]}</small>}</span></div>
            </li>
          ))}
        </ul>
      )}

      {blocked && (
        <Note tone="gold" role="note">
          <b>You are the only Admin of {blockers.map((c) => c.name).join(", ")}, which still {blockers.length === 1 ? "has" : "have"} members.</b>{" "}
          Make someone else Admin first (Community page, Manage members), or delete that community.
        </Note>
      )}

      <Note>Past scorecards keep the record as &ldquo;Deleted player&rdquo;. A sign-in record may remain. This cannot be undone.</Note>

      {note ? (
        <div className="ac-final">
          <div className="ac-note blue" role="status">
            <AcIcon name="info" size={20} />
            <div><span>{note}</span></div>
          </div>
          <a className="btn gold" href="/">Done</a>
        </div>
      ) : (
        <>
          <label className={`ac-confirm${sure ? " on" : ""}${blocked ? " off" : ""}`}>
            <input type="checkbox" checked={sure} onChange={(e) => setSure(e.target.checked)} disabled={blocked || busy} />
            <span className="ac-tick" aria-hidden="true">{sure && <AcIcon name="check" size={16} />}</span>
            <span>I understand</span>
          </label>
          {error && (
            <div className="ac-note red" role="alert">
              <AcIcon name="alert" size={20} />
              <div><span>{error}</span></div>
            </div>
          )}
          <button type="button" className={`btn ac-delete${sure && !blocked ? " armed" : ""}`} disabled={!sure || busy || blocked} onClick={run} aria-busy={busy}>
            {busy && <Spinner />}
            {busy ? "Deleting…" : "Delete my account"}
          </button>
        </>
      )}
    </section>
  );
}
