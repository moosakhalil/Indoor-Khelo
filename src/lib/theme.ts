// The theme choice: "system" follows the phone (nothing stored), "light" or "dark" is remembered on this phone only.
export type ThemeChoice = "system" | "light" | "dark";
export const THEME_KEY = "ik-theme";
/** Which theme is on screen ("light" or "dark"), so a PDF can be drawn to match. */
export const THEME_COOKIE = "ik_theme";
/** The status bar colour of each theme. */
export const THEME_BAR = { light: "#ffffff", dark: "#000000" } as const;

/** Inline script for the page head: applies a stored choice before anything is painted. */
export const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem("${THEME_KEY}");if(t==="light"||t==="dark"){document.documentElement.setAttribute("data-theme",t);var m=document.querySelectorAll('meta[name="theme-color"]');for(var i=0;i<m.length;i++)m[i].setAttribute("content",t==="light"?"${THEME_BAR.light}":"${THEME_BAR.dark}")}}catch(e){}try{var q=window.matchMedia&&window.matchMedia("(prefers-color-scheme: light)");var r=function(){var s=document.documentElement.getAttribute("data-theme")||(q&&q.matches?"light":"dark");document.cookie="${THEME_COOKIE}="+s+";path=/;max-age=31536000;samesite=lax"};r();if(q&&q.addEventListener)q.addEventListener("change",r)}catch(e){}})()`;

/** The theme of a PDF: asked for in the address, else what the app was showing, else light (paper). */
export function pdfTheme(asked: string | null, cookieHeader: string | null): "light" | "dark" {
  if (asked === "light" || asked === "dark") return asked;
  const found = new RegExp(`(?:^|;\\s*)${THEME_COOKIE}=(light|dark)`).exec(cookieHeader ?? "");
  return found?.[1] === "dark" ? "dark" : "light";
}

export function storedChoice(): ThemeChoice {
  try {
    const t = window.localStorage.getItem(THEME_KEY);
    return t === "light" || t === "dark" ? t : "system";
  } catch {
    return "system";
  }
}

/** What is on screen right now. */
export function shownTheme(): "light" | "dark" {
  const set = document.documentElement.getAttribute("data-theme");
  if (set === "light" || set === "dark") return set;
  return typeof window.matchMedia === "function" && window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

export const THEME_EVENT = "ik-theme-change";

export function applyTheme(choice: ThemeChoice): void {
  const root = document.documentElement;
  if (choice === "system") root.removeAttribute("data-theme");
  else root.setAttribute("data-theme", choice);
  try {
    if (choice === "system") window.localStorage.removeItem(THEME_KEY);
    else window.localStorage.setItem(THEME_KEY, choice);
  } catch { /* storage can be blocked: the choice then lasts until the app is closed */ }
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => {
    const light = choice === "system" ? (m.getAttribute("media") ?? "").includes("light") : choice === "light";
    m.setAttribute("content", light ? THEME_BAR.light : THEME_BAR.dark);
  });
  document.cookie = `${THEME_COOKIE}=${shownTheme()};path=/;max-age=31536000;samesite=lax`;
  window.dispatchEvent(new Event(THEME_EVENT));
}
