import type { Metadata } from "next";
import AcOfflineRetry from "@/components/AcOfflineRetry";
import ThemeToggle from "@/components/ThemeToggle";

export const metadata: Metadata = { title: "You are offline" };

// Served by the service worker when a page cannot load, so it must work with no internet: no pictures, and the styles for this
// page are written into the page itself (no extra file that might not be saved on the phone). The colours come from the app's
// variables when they are there, with the same dark and light values as a fallback. Offline is a normal state, not an error.
const LIGHT = "--o-bg: var(--night, #f1f2ef); --o-card: var(--card, #ffffff); --o-card2: var(--card2, #e9ebe6); --o-line: var(--line, #dcded8); --o-text: var(--white, #121316); --o-mute: var(--mute, #585d65);";
const CSS = `
.app.ac-off { --o-bg: var(--night, #000000); --o-card: var(--card, #111214); --o-card2: var(--card2, #1c1d21); --o-line: var(--line, #292b30); --o-text: var(--white, #f6f6f4); --o-mute: var(--mute, #9b9ea6);
  display: flex; flex-direction: column; gap: 10px; max-width: 480px; min-height: 100vh; min-height: 100dvh; margin: 0 auto; padding: 0 12px; box-sizing: border-box; background: var(--o-bg); color: var(--o-text); }
@media (prefers-color-scheme: light) { :root:not([data-theme="dark"]) .app.ac-off { ${LIGHT} } }
:root[data-theme="light"] .app.ac-off { ${LIGHT} }
.ac-off-top { position: sticky; top: 0; z-index: 20; display: flex; align-items: center; gap: 4px; min-height: 54px; margin: 0 -12px; padding: max(10px, env(safe-area-inset-top, 0px)) 12px 10px; box-sizing: border-box; background: var(--o-card); border-bottom: 1px solid var(--o-line); }
.ac-off-top h1 { flex: 1; margin: 0; font-size: 1.15rem; }
.ac-off-top button { width: 40px; height: 44px; flex: none; display: inline-grid; place-items: center; padding: 0; border: 0; background: none; color: inherit; cursor: pointer; }
.ac-off-top svg { width: 22px; height: 22px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.ac-off-top .th-moon { display: none; }
@media (prefers-color-scheme: light) { :root:not([data-theme="dark"]) .ac-off-top .th-sun { display: none; } :root:not([data-theme="dark"]) .ac-off-top .th-moon { display: block; } }
:root[data-theme="light"] .ac-off-top .th-sun { display: none; }
:root[data-theme="light"] .ac-off-top .th-moon { display: block; }
.ac-off-empty { text-align: center; padding: 40px 14px; }
.ac-off-empty h2 { margin: 0 0 6px; font-size: 1rem; }
.ac-off-empty p { margin: 0; color: var(--o-mute); }
.ac-off-list { margin: 0; background: var(--o-card); border: 1px solid var(--o-line); border-radius: 10px; overflow: hidden; }
.ac-off-list div { display: flex; align-items: center; gap: 10px; min-height: 42px; padding: 8px 11px; box-sizing: border-box; border-bottom: 1px solid var(--o-line); }
.ac-off-list div:last-child { border-bottom: 0; }
.ac-off-list dt { flex: 1; min-width: 0; color: var(--o-mute); }
.ac-off-list dd { margin: 0; font-weight: 700; text-align: right; }
.ac-off-retry { flex: 1; display: flex; flex-direction: column; gap: 10px; }
.ac-off-auto { margin: 0; color: var(--o-mute); font-size: 0.83rem; }
.ac-off-still { margin: 0; min-height: 1.2em; color: var(--gold-text, var(--o-text)); font-size: 0.85rem; font-weight: 600; }
.ac-off-foot { position: sticky; bottom: 0; margin: auto -12px 0; padding: 8px 12px calc(10px + env(safe-area-inset-bottom, 0px)); background: var(--o-card); border-top: 1px solid var(--o-line); }
.ac-off-foot a { display: flex; align-items: center; justify-content: center; min-height: 44px; border-radius: 9px; background: var(--gold, #f5c542); color: var(--on-gold, #14120a); font-weight: 700; text-decoration: none; }
.app.ac-off { padding-bottom: 0; }
@media (min-width: 640px) { .app.ac-off { max-width: 560px; padding-left: 24px; padding-right: 24px; } .ac-off-top, .ac-off-foot { margin-left: -24px; margin-right: -24px; padding-left: 24px; padding-right: 24px; } }
`;

const WORKS: [string, string][] = [
  ["Scoring and undo", "Works"],
  ["Pages opened before", "Work"],
  ["Creating a quick match", "Works"],
  ["Recording a cash payment", "Works"],
  ["Seeing live scores from other phones", "Needs internet"],
  ["Sign in, join", "Needs internet"],
];

export default function OfflinePage() {
  return (
    <main className="app ac-off">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <header className="ac-off-top">
        <h1>Offline</h1>
        <ThemeToggle />
      </header>
      <section className="ac-off-empty">
        <h2>You are offline</h2>
        <p>Your saved data is safe.</p>
      </section>
      <dl className="ac-off-list" aria-label="What works without internet">
        {WORKS.map(([what, state]) => <div key={what}><dt>{what}</dt><dd>{state}</dd></div>)}
      </dl>
      <AcOfflineRetry />
    </main>
  );
}
