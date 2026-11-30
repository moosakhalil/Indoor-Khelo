// Short names for tight table columns ("Kamran S."), as drawn. The full name stays the accessible name of the link.
import Link from "next/link";
import { shortName } from "@/components/padInfo";
import { shortUnique } from "@/lib/pbBooking";

export function shortOf(full: string): string {
  const s = shortName(full);
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Full name to short name for one table. Two people who would get the same short form keep their full names. */
export function shortNames(names: string[]): (full: string) => string {
  const unique = [...new Set(names)];
  const short = shortUnique(unique, shortOf);
  const by = new Map(unique.map((n, i) => [n, short[i]!]));
  return (full) => by.get(full) ?? shortOf(full);
}

/** A player's name as a link to their page. */
export function ShortLink({ href, name, short, className }: { href: string; name: string; short: string; className?: string }) {
  return <Link href={href} className={className ? `pl ${className}` : "pl"} {...(short === name ? {} : { "aria-label": name, title: name })}>{short}</Link>;
}

/** The small gold word after your own name. */
export const You = () => <i className="r6-you">you</i>;
