"use client";
// The interactive piece of the Stats page: the filters sheet.
import "./ld.css";
import Link from "next/link";
import { useState } from "react";
import { IconFilter } from "@/components/LdIcons";
import LdSheet from "@/components/LdSheet";
import { WHEN, type When } from "@/lib/ldView";
import "./standings.css";

export type FilterValues = { series: string | null; team: string | null; from: string | null; to: string | null; when?: When | null };

/** Series, team, from and to in a sheet. Same field names and the same GET form as the old card at the bottom. */
export function FilterSheet({ communityId, stat, flip, series, teams, current }: {
  communityId: string; stat: string; flip: boolean; series: { id: string; name: string }[]; teams: { id: string; name: string }[]; current: FilterValues;
}) {
  const [open, setOpen] = useState(false);
  const count = [current.series, current.team, current.from || current.to, current.when].filter(Boolean).length;
  return (
    <>
      <button type="button" className="ld-chipbtn" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <IconFilter size={16} /> Filters{count > 0 && <span className="ld-count" aria-label={`${count} filter${count === 1 ? "" : "s"} on`}>{count}</span>}
      </button>
      <LdSheet open={open} onClose={() => setOpen(false)} title="Filter the leaderboard" hint="Numbers are counted only from finished matches that match all filters.">
        <form method="get" action={`/c/${communityId}/leaderboard`} aria-label="Filter the leaderboard">
          <input type="hidden" name="stat" value={stat} />
          {flip && <input type="hidden" name="flip" value="1" />}
          {series.length > 0 && (
            <>
              <label className="lb" htmlFor="l-series">Series</label>
              <select id="l-series" name="series" className="field" defaultValue={current.series ?? ""}><option value="">All matches</option>{series.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
            </>
          )}
          <label className="lb" htmlFor="l-team">Team</label>
          <select id="l-team" name="team" className="field" defaultValue={current.team ?? ""}><option value="">Any team</option>{teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
          <fieldset className="st-when">
            <legend className="lb">When</legend>
            {WHEN.map(([k, label]) => <label key={k}><input type="radio" name="when" value={k} defaultChecked={(current.when ?? "") === k} /><span>{label}</span></label>)}
          </fieldset>
          <div className="two">
            <div><label className="lb" htmlFor="l-from">From</label><input id="l-from" type="date" name="from" className="field" defaultValue={current.from ?? ""} /></div>
            <div><label className="lb" htmlFor="l-to">To</label><input id="l-to" type="date" name="to" className="field" defaultValue={current.to ?? ""} /></div>
          </div>
          <div className="two" style={{ marginTop: 16 }}>
            <Link href={`/c/${communityId}/leaderboard?stat=${stat}${flip ? "&flip=1" : ""}`} className="btn ghost small" style={{ width: "100%" }}>Clear filters</Link>
            <button className="btn gold small" style={{ width: "100%" }}>Apply</button>
          </div>
        </form>
      </LdSheet>
    </>
  );
}
