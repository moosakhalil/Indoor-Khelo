"use client";
// The header button: switches between light and dark and remembers it on this phone. Both pictures are in the page and
// the theme's own CSS shows the right one, so the server and the browser always agree.
import { applyTheme, shownTheme } from "@/lib/theme";
import "./theme-ui.css";

export default function ThemeToggle() {
  return (
    <button type="button" className="th-toggle" aria-label="Switch light or dark theme" title="Light or dark" onClick={() => applyTheme(shownTheme() === "dark" ? "light" : "dark")}>
      <svg className="th-sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" /></svg>
      <svg className="th-moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11z" /></svg>
    </button>
  );
}
