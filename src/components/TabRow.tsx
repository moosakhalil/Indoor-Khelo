"use client";
// A row of tabs wider than the phone swipes sideways. The open tab is brought into view, and the edge fades while more tabs
// are hidden (there is no scroll bar).
import { useCallback, useEffect, useRef, useState } from "react";
import { hasMore } from "@/components/WideTable";

export default function TabRow({ children, label, className, current }: { children: React.ReactNode; label: string; className: string; current: string }) {
  const row = useRef<HTMLElement>(null);
  const [more, setMore] = useState(false);
  const check = useCallback(() => { if (row.current) setMore(hasMore(row.current)); }, []);
  useEffect(() => {
    const el = row.current, on = el?.querySelector<HTMLElement>('[aria-current="page"]');
    if (el && on) el.scrollLeft = Math.max(0, on.offsetLeft - (el.clientWidth - on.offsetWidth) / 2);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, [current, check]);
  return <nav ref={row} className={`${className}${more ? " more" : ""}`} aria-label={label} onScroll={check}>{children}</nav>;
}
