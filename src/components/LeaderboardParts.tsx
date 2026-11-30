// Leaderboard screen parts that need no interaction, so the server draws them: group tabs, stat chips, order chip, the
// active filter chips, your own rank, and the rule note.
import "./ld.css";
import Link from "next/link";
import { IconClose, IconInfo, IconSwap } from "@/components/LdIcons";
import { GROUPS, STATS, type StatDef } from "@/lib/career";
import { WHEN, orderLabel, type RankCard, type When } from "@/lib/ldView";

export type LbFilters = { team: string | null; series: string | null; from: string | null; to: string | null; when?: When | null };

/** One place that builds every leaderboard link, so a group, stat, order or filter change keeps the others. */
export function lbHref(communityId: string, p: { group?: string; stat?: string; flip?: boolean } & Partial<LbFilters>): string {
  const q = new URLSearchParams();
  if (p.group) q.set("group", p.group);
  if (p.stat) q.set("stat", p.stat);
  if (p.flip) q.set("flip", "1");
  if (p.team) q.set("team", p.team);
  if (p.series) q.set("series", p.series);
  if (p.from) q.set("from", p.from);
  if (p.to) q.set("to", p.to);
  if (p.when) q.set("when", p.when);
  const s = q.toString();
  return `/c/${communityId}/leaderboard${s ? `?${s}` : ""}`;
}

export function GroupTabs({ communityId, group, filters }: { communityId: string; group: StatDef["group"]; filters: LbFilters }) {
  return (
    <nav className="ld-seg" aria-label="Group">
      {GROUPS.map((g) => (
        <Link key={g.key} href={lbHref(communityId, { group: g.key, ...filters })} className={group === g.key ? "on" : undefined} aria-current={group === g.key ? "page" : undefined}>{g.label}</Link>
      ))}
    </nav>
  );
}

export function StatChips({ communityId, group, def, filters }: { communityId: string; group: StatDef["group"]; def: StatDef; filters: LbFilters }) {
  return (
    <nav className="ld-chips" aria-label="Statistic">
      {STATS.filter((s) => s.group === group).map((s) => (
        <Link key={s.key} href={lbHref(communityId, { stat: s.key, ...filters })} className={`ld-chip${def.key === s.key ? " on" : ""}`} aria-current={def.key === s.key ? "true" : undefined}>{s.label}</Link>
      ))}
    </nav>
  );
}

export function OrderChip({ communityId, def, flip, filters }: { communityId: string; def: StatDef; flip: boolean; filters: LbFilters }) {
  return (
    <Link href={lbHref(communityId, { stat: def.key, flip: !flip, ...filters })} className="ld-chipbtn" title={flip ? "Reversed order. Tap to go back." : "Tap to reverse the order."}>
      <IconSwap size={16} /> {orderLabel(def, flip)}{flip && <span className="ld-chipnote"> · Reversed order</span>}
    </Link>
  );
}

/** Each filter that is on is a chip with a close icon; tapping it removes only that filter. */
export function ActiveFilters({ communityId, def, flip, filters, seriesName, teamName, rangeText }: {
  communityId: string; def: StatDef; flip: boolean; filters: LbFilters; seriesName: string | null; teamName: string | null; rangeText: string | null;
}) {
  const chips: { key: string; text: string; href: string }[] = [];
  const without = (k: "series" | "team" | "range" | "when"): LbFilters => ({ ...filters, when: k === "when" ? null : filters.when, series: k === "series" ? null : filters.series, team: k === "team" ? null : filters.team, from: k === "range" ? null : filters.from, to: k === "range" ? null : filters.to });
  if (filters.series && seriesName) chips.push({ key: "series", text: `Series: ${seriesName}`, href: lbHref(communityId, { stat: def.key, flip, ...without("series") }) });
  if (filters.team && teamName) chips.push({ key: "team", text: `Team: ${teamName}`, href: lbHref(communityId, { stat: def.key, flip, ...without("team") }) });
  if (rangeText) chips.push({ key: "range", text: rangeText, href: lbHref(communityId, { stat: def.key, flip, ...without("range") }) });
  if (filters.when) chips.push({ key: "when", text: WHEN.find(([k]) => k === filters.when)![1], href: lbHref(communityId, { stat: def.key, flip, ...without("when") }) });
  if (!chips.length) return null;
  return (
    <ul className="ld-active" aria-label="Filters that are on">
      {chips.map((c) => (
        <li key={c.key}>
          <Link href={c.href} className="ld-fchip" aria-label={`Remove filter ${c.text}`}>{c.text}<IconClose size={14} /></Link>
        </li>
      ))}
    </ul>
  );
}

/** Your own place in one line; the reason is spelled out while you are not ranked yet. */
export function RankCardView({ card, def }: { card: RankCard; def: StatDef }) {
  if (!card) return null;
  if (card.kind === "unranked") {
    return (
      <section className="ld-note" aria-label="Your rank">
        <span><b>Not ranked yet.</b> You are not ranked yet. {card.reason}{card.progress && <> {card.progress}</>}</span>
      </section>
    );
  }
  return (
    <section className="st-mine" aria-label="Your rank">
      <span aria-hidden="true">Your rank <b>{card.rankText.replace(/\D+$/, "")}</b> of {card.of}{card.tied ? ", tied" : ""}</span>
      <span aria-hidden="true"><b>{card.valueText}</b> {def.label}</span>
      <span className="ld-sr">{card.sentence} {def.label}: {card.valueText}.</span>
    </section>
  );
}

export function RuleNote({ def }: { def: StatDef }) {
  if (!def.rule) return null;
  return (
    <div className="ld-note" role="note">
      <IconInfo size={18} />
      <span><b>{def.rule}.</b> Members below this are listed last and greyed, never hidden.</span>
    </div>
  );
}
