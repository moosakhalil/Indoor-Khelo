"use client";
// The box every table sits in. A table wider than the phone swipes sideways: the headings and the first column (or two)
// stay in place. There is no scroll bar, so while more columns are hidden the right edge fades and shows a small arrow;
// both go away at the last column.
import { useCallback, useEffect, useRef, useState } from "react";
import "./wide-table.css";
import "./glass-table.css";

export const hasMore = (box: { scrollWidth: number; clientWidth: number; scrollLeft: number }) => box.scrollWidth - box.clientWidth - box.scrollLeft > 4;

export default function WideTable({ children, className = "", bar, foot, keep }: {
  children: React.ReactNode; className?: string;
  /** The title bar above the headings. */ bar?: React.ReactNode;
  /** A line under the table, such as the award key. */ foot?: React.ReactNode;
  /** How many columns stay at the left while the rest swipe. */ keep?: 1 | 2;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  const [moved, setMoved] = useState(false);
  const check = useCallback(() => { if (box.current) { setMore(hasMore(box.current)); setMoved(box.current.scrollLeft > 2); } }, []);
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
    <div className={`wt gt${keep ? ` gt-keep${keep}` : ""}${moved ? " moved" : ""} ${className}`}>
      {bar && <div className="gt-bar">{bar}</div>}
      <div className="gt-body">
        <div ref={box} className="wt-box" onScroll={check} tabIndex={0} role="group" aria-label="Table. Swipe sideways for more columns.">{children}</div>
        {more && <span className="wt-fade" aria-hidden="true" />}
        {more && <button type="button" className="wt-go" onClick={next} aria-label="Show more columns">›</button>}
      </div>
      {foot && <div className="gt-foot">{foot}</div>}
    </div>
  );
}
