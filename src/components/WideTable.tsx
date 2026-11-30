"use client";
// A table wider than the phone swipes sideways. There is no scroll bar, so while more columns are hidden the right edge
// fades and shows a small arrow; both go away at the last column.
import { useCallback, useEffect, useRef, useState } from "react";
import "./wide-table.css";

export const hasMore = (box: { scrollWidth: number; clientWidth: number; scrollLeft: number }) => box.scrollWidth - box.clientWidth - box.scrollLeft > 4;

export default function WideTable({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  const check = useCallback(() => { if (box.current) setMore(hasMore(box.current)); }, []);
  useEffect(() => {
    check();
    const size = typeof ResizeObserver === "function" ? new ResizeObserver(check) : null;
    if (box.current) size?.observe(box.current);
    window.addEventListener("resize", check);
    return () => { size?.disconnect(); window.removeEventListener("resize", check); };
  }, [check, children]);
  const next = () => {
    const el = box.current;
    if (!el) return;
    const calm = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: Math.round(el.clientWidth * 0.5), behavior: calm ? "auto" : "smooth" });
  };
  return (
    <div className={`wt ${className}`}>
      <div ref={box} className="wt-box" onScroll={check} tabIndex={0} role="group" aria-label="Table. Swipe sideways for more columns.">{children}</div>
      {more && <span className="wt-fade" aria-hidden="true" />}
      {more && <button type="button" className="wt-go" onClick={next} aria-label="Show more columns">›</button>}
    </div>
  );
}
