"use client";
// On a long page, one round button: it scrolls down a screen at a time and turns into "back to top" at the end.
// It is grey (never gold on gold), adds free space at the end of the page so it covers no button, stays off the
// scoring pad and hides while a pop-up is open.
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import "./scroll-arrow.css";

/** How much more than one screen a page must be before the button is worth showing. */
export const LONG_BY = 240;
/** The free space added under the page while the button shows (matches the CSS). */
const SPACE = 56;

export type ArrowState = "none" | "down" | "up";

export function arrowState(pageHeight: number, screenHeight: number, scrolled: number): ArrowState {
  if (pageHeight - screenHeight <= LONG_BY) return "none";
  return scrolled + screenHeight >= pageHeight - 16 ? "up" : "down";
}

/** Everything that sticks or floats at the bottom of a page. The button moves above whichever of these is on screen. */
export const BOTTOM_THINGS = ".stickybar, .iv-sticky, .st-bar, .tm-actions, .cn-confirm, .cr-nav, .cr-bar, .lu-bar, .pb-sticky, .pf-savebar, .pp-startbar, .pv-actions, .sr-sticky, .sv-sticky, .tm-fab, .pv-fab, .sr-fab, .hm-fab, .dk-foot, [data-floating]";

/** How far from the bottom of the screen the button must be to clear those things (0: the usual place will do). */
export function liftFor(boxes: { top: number; bottom: number; height: number }[], screenHeight: number): number {
  let lift = 0;
  for (const b of boxes) if (b.height > 0 && b.bottom > screenHeight - 200 && b.top < screenHeight) lift = Math.max(lift, Math.round(screenHeight - b.top + 10));
  return lift;
}

export default function ScrollArrow() {
  const path = usePathname();
  const off = /\/score\/?$/.test(path ?? "");
  const [state, setState] = useState<ArrowState>("none");
  const [lift, setLift] = useState(0);

  const update = useCallback(() => {
    const body = document.body;
    const extra = body.hasAttribute("data-arrow") ? SPACE : 0;
    const dialog = document.querySelector('[aria-modal="true"]');
    // the end position counts the free space, the "is it long" test does not
    const full = document.documentElement.scrollHeight;
    let next: ArrowState = off || dialog ? "none" : arrowState(full - extra, window.innerHeight, window.scrollY);
    if (next === "up" && window.scrollY + window.innerHeight < full - 16) next = "down";
    if (next === "none") body.removeAttribute("data-arrow");
    else body.setAttribute("data-arrow", "");
    const above = liftFor(Array.from(document.querySelectorAll(BOTTOM_THINGS), (el) => el.getBoundingClientRect()), window.innerHeight);
    setLift(above);
    if (above > window.innerHeight * 0.6) next = "none";
    setState(next);
  }, [off]);

  useEffect(() => {
    let frame = 0;
    const later = () => { if (!frame) frame = window.requestAnimationFrame(() => { frame = 0; update(); }); };
    update();
    window.addEventListener("scroll", later, { passive: true });
    window.addEventListener("resize", later);
    const watch = typeof MutationObserver === "function" ? new MutationObserver(later) : null;
    watch?.observe(document.body, { childList: true, subtree: true });
    const size = typeof ResizeObserver === "function" ? new ResizeObserver(later) : null;
    size?.observe(document.body);
    return () => {
      window.removeEventListener("scroll", later);
      window.removeEventListener("resize", later);
      watch?.disconnect();
      size?.disconnect();
      if (frame) window.cancelAnimationFrame(frame);
      document.body.removeAttribute("data-arrow");
    };
  }, [update, path]);

  if (state === "none") return null;
  const go = () => {
    const calm = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const behavior: ScrollBehavior = calm ? "auto" : "smooth";
    if (state === "up") window.scrollTo({ top: 0, behavior });
    else window.scrollBy({ top: Math.round(window.innerHeight * 0.75), behavior });
  };
  return (
    <button type="button" className={`sc-arrow${state === "up" ? " up" : ""}`} style={lift ? { bottom: Math.max(lift, 92) } : undefined} onClick={go} aria-label={state === "up" ? "Back to the top" : "Scroll down"}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 9 7 7 7-7" /></svg>
    </button>
  );
}
