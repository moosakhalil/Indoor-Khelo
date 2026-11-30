"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { DkList, DkRow } from "@/components/Dk";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

// Same key and 14-day rule as the install banner in PwaShell: if the person said "Not now" there, the one-tap button stays away too.
const DISMISS_KEY = "ik-install-dismissed-at";
const FOURTEEN_DAYS = 14 * 24 * 60 * 60 * 1000;

function dismissedRecently(): boolean {
  try {
    const t = Number(localStorage.getItem(DISMISS_KEY) ?? 0);
    return t > 0 && Date.now() - t < FOURTEEN_DAYS;
  } catch {
    return false;
  }
}

/** The "Install the app" row on the welcome page. It opens the /install steps. When the browser says the app can be
 *  installed (the `beforeinstallprompt` event, never on iPhone) it also has a one-tap Install button.
 *  Gone when the app is already installed. Non-blocking. It does not replace PwaShell's banner. */
export default function EnInstallHint() {
  const [ev, setEv] = useState<InstallEvent | null>(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    if (window.matchMedia?.("(display-mode: standalone)").matches) { setInstalled(true); return; }
    if (dismissedRecently()) return;
    const onPrompt = (e: Event) => { e.preventDefault(); setEv(e as InstallEvent); };
    const onInstalled = () => { setEv(null); setInstalled(true); };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (installed) return null;
  async function install() {
    if (!ev) return;
    try {
      await ev.prompt();
      await ev.userChoice;
    } catch { /* the browser refused to show it: nothing else to do */ }
    setEv(null);
  }
  if (!ev) return <DkList><DkRow href="/install" title="Install the app" sub="Add to home screen" /></DkList>;
  return (
    <DkList>
      <div className="dk-row">
        <Link href="/install" className="dk-grow"><b>Install the app</b><small>Add to home screen</small></Link>
        <button type="button" className="btn gold small" onClick={install}>Install</button>
      </div>
    </DkList>
  );
}
