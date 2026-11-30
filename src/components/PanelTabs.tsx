"use client";
// Tabs for blocks the server has already drawn. Every panel stays on the page (so forms keep what was typed); one shows.
// The address can ask for a tab (#toss, #lineups), and other buttons can bring one forward with showTab().
import { useEffect, useId, useState } from "react";
import "./panel-tabs.css";

export const SHOW_TAB = "ik-show-tab";
export const showTab = (key: string) => window.dispatchEvent(new CustomEvent(SHOW_TAB, { detail: key }));

export type PanelTab = { key: string; label: string; content: React.ReactNode };

export default function PanelTabs({ tabs, label }: { tabs: PanelTab[]; label: string }) {
  const [asked, setAsked] = useState<string | null>(null);
  const on = tabs.some((t) => t.key === asked) ? asked! : tabs[0]!.key;
  const id = useId();
  const keys = tabs.map((t) => t.key).join();
  useEffect(() => {
    const known = (k: string) => keys.split(",").includes(k);
    const fromAddress = () => { const k = window.location.hash.slice(1); if (known(k)) setAsked(k); };
    const wanted = (e: Event) => { const k = (e as CustomEvent<string>).detail; if (known(k)) setAsked(k); };
    fromAddress();
    window.addEventListener("hashchange", fromAddress);
    window.addEventListener(SHOW_TAB, wanted);
    return () => { window.removeEventListener("hashchange", fromAddress); window.removeEventListener(SHOW_TAB, wanted); };
  }, [keys]);
  const move = (e: React.KeyboardEvent, i: number) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = tabs[(i + step + tabs.length) % tabs.length]!;
    setAsked(next.key);
    document.getElementById(`${id}-t-${next.key}`)?.focus();
  };
  return (
    <div className="pt">
      <div className="pt-row" role="tablist" aria-label={label}>
        {tabs.map((t, i) => (
          <button key={t.key} type="button" role="tab" id={`${id}-t-${t.key}`} aria-selected={on === t.key} aria-controls={`${id}-p-${t.key}`} tabIndex={on === t.key ? 0 : -1} className={on === t.key ? "on" : undefined} onClick={() => setAsked(t.key)} onKeyDown={(e) => move(e, i)}>{t.label}</button>
        ))}
      </div>
      {tabs.map((t) => <div key={t.key} role="tabpanel" id={`${id}-p-${t.key}`} aria-labelledby={`${id}-t-${t.key}`} hidden={on !== t.key} className="pt-panel">{t.content}</div>)}
    </div>
  );
}
