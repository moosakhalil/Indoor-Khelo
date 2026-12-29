// The Series page body and its side column, drawn from plain data (the page prepares the data). No hooks here: it is a server-safe layout
// that places the client parts (menu, close and delete, match rows with Undo). Kept apart from the page so it can be looked at and tested without a database.
import "./sr.css";
import "./standings.css";
import "./ts6.css";
import Link from "next/link";
import PanelTabs from "@/components/PanelTabs";
import { CloseCard, DeleteCard, SeriesMenu, StatusBanner } from "@/components/SeriesActions";
import Shirt from "@/components/Shirt";
import SeriesAward, { type AwardView } from "@/components/SeriesAward";
import SeriesMatches, { type SeriesRow } from "@/components/SeriesMatches";
import { IconBars, IconCheck, IconChevron, IconInfo, IconPencil, IconPlus, IconWarn } from "@/components/SrIcons";
import { PointsTable, SeriesHero, type HeroData, type TableItem } from "@/components/SrParts";

export type Leader = { userId: string; name: string; total: number; others: number };

export type SeriesViewData = {
  id: string; name: string; open: boolean; matchCount: number;
  hero: HeroData;
  /** The match "Play another match" copies, or null when the series has no match yet. */
  latestId: string | null;
  clinchedWinner: string | null; drawn: boolean;
  showTable: boolean; table: TableItem[];
  fixtures: SeriesRow[]; results: SeriesRow[];
  notes: string; createdBy: string; changedBy: string; changedAt: string;
  created: boolean; error: string | null;
  /** Player of the Series (leading while open, final once closed). Null until a member has earned points in a finished match. */
  award?: AwardView | null;
  /** The top run scorer and wicket-taker. Null or missing until a member has scored or taken a wicket. */
  leaders?: { runs: Leader | null; wickets: Leader | null } | null;
  /** The result card to share. Missing until a match of the series is finished. */
  shareHref?: string | null;
  /** The invite picture to share while no match is finished yet. */
  inviteHref?: string | null;
  /** The viewer may delete this series: they added it, or they are an Admin (lib/ownerRule.ts). Missing means yes. */
  canDelete?: boolean;
};

export function SeriesSide({ communityId, d }: { communityId: string; d: SeriesViewData }) {
  const ref = { id: d.id, name: d.name, open: d.open, matchCount: d.matchCount, canDelete: d.canDelete, addedBy: d.createdBy };
  return (
    <>
      {d.showTable && <PointsTable rows={d.table} />}
      <section className="card list sr-leader">
        <Link href={`/c/${communityId}/leaderboard?series=${d.id}`} className="item">
          <span className="sr-lead-icon"><IconBars /></span>
          <span className="t grow"><b>Series leaderboard</b><small>Rank every member by any stat, in this series only</small></span>
          <IconChevron />
        </Link>
      </section>
      {d.notes && <section className="card sr-notes"><small className="muted">Notes</small><p>{d.notes}</p></section>}
      <CloseCard communityId={communityId} series={ref} />
      <DeleteCard communityId={communityId} series={ref} />
      <p className="muted small sr-by">Added by <b>{d.createdBy}</b> · Changed by <b>{d.changedBy}</b> ({d.changedAt})</p>
    </>
  );
}

/** The leading players above the tabs: the award, then most runs and most wickets. "See all" lists everyone. */
function SeriesLeaders({ communityId, seriesId, a, leaders }: { communityId: string; seriesId: string; a: AwardView | null; leaders: SeriesViewData["leaders"] }) {
  const player = (userId: string) => `/c/${communityId}/players/${userId}`;
  return (
    <section className="card ts-awardrow" aria-label="Series leaders">
      <div className="ts-leadhead">
        <b>Series leaders</b>
        <Link href={`/c/${communityId}/series/${seriesId}/players`}>See all ›</Link>
      </div>
      {a?.winners.map((w) => (
        <div className="row" key={w.userId}>
          <Shirt number={w.number} size="small" />
          <span className="grow">
            <small className="muted">{a.final ? "Player of the Series · Final" : "Player of the Series · so far"}</small>
            <span className="ts-awardname"><Link href={player(w.userId)}>{w.name}</Link> <i className="aw series" title="Player of the Series">PoS</i></span>
          </span>
          <strong>{w.points}<small> pts</small></strong>
        </div>
      ))}
      {([["Most runs", leaders?.runs], ["Most wickets", leaders?.wickets]] as const).map(([label, x]) => x && (
        <div className="ts-leadfig" key={label}>
          <span>{label}</span>
          <b><Link href={player(x.userId)}>{x.name}</Link>{x.others ? ` +${x.others}` : ""} · {x.total}</b>
        </div>
      ))}
    </section>
  );
}

export default function SeriesView({ communityId, d }: { communityId: string; d: SeriesViewData }) {
  const ref = { id: d.id, name: d.name, open: d.open, matchCount: d.matchCount, canDelete: d.canDelete, addedBy: d.createdBy };
  const base = `/c/${communityId}/series/${d.id}`;
  const matches = (
    <div className="stack">
      <SeriesMatches communityId={communityId} seriesId={d.id} fixtures={d.fixtures} results={d.results} />
      <div className="two">
        <Link href={`${base}/add`} className="btn small sr-secondary"><IconPlus />Add matches</Link>
        <Link href={`${base}/edit`} className="btn small sr-secondary"><IconPencil />Edit series</Link>
      </div>
    </div>
  );
  const table = (
    <div className="stack">
      {d.showTable ? <PointsTable rows={d.table} /> : <p className="muted small">The points table appears after the first finished match.</p>}
      <Link href={`/c/${communityId}/leaderboard?series=${d.id}`} className="btn"><IconBars />Series leaderboard</Link>
    </div>
  );
  const awards = (
    <div className="stack">
      {d.award ? <SeriesAward a={d.award} /> : <p className="muted small">No award yet. It appears once members have earned points in a finished match.</p>}
      {d.notes && <section className="card sr-notes"><small className="muted">Notes</small><p>{d.notes}</p></section>}
      <p className="muted small sr-by">Added by <b>{d.createdBy}</b> · Changed by <b>{d.changedBy}</b> ({d.changedAt})</p>
    </div>
  );
  return (
    <div className="stack sr-page">
      {d.created && <div className="banner green sr-banner" role="status"><IconCheck /><span><b>Series created.</b> Add matches, or play the first one.</span></div>}
      {d.error && <div className="banner red sr-banner" role="alert"><IconWarn /><span>{d.error}</span></div>}

      <SeriesHero d={d.hero} menu={<SeriesMenu communityId={communityId} series={ref} />} />
      {(d.award || d.leaders?.runs || d.leaders?.wickets) && <SeriesLeaders communityId={communityId} seriesId={d.id} a={d.award ?? null} leaders={d.leaders} />}
      {d.shareHref && <Link href={d.shareHref} className="btn gold">Share result card</Link>}
      {d.inviteHref && <Link href={d.inviteHref} className="btn gold">Share on WhatsApp</Link>}

      {d.open && d.latestId && <Link href={`/c/${communityId}/matches/${d.latestId}/rematch`} className="btn gold sr-play"><IconPlus />Play another match in this series</Link>}
      {d.open && !d.latestId && (
        <div className="sr-callout" role="status">
          <IconInfo />
          <span className="grow"><b>Add a match to get started</b><br />Add a match to the series, then you can play another one with one tap.</span>
        </div>
      )}
      {d.open && d.clinchedWinner && <StatusBanner communityId={communityId} series={ref} kind="clinched" winner={d.clinchedWinner} />}
      {!d.open && d.drawn && <StatusBanner communityId={communityId} series={ref} kind="drawn" />}

      <PanelTabs label="Series sections" tabs={[{ key: "matches", label: "Matches", content: matches }, { key: "table", label: "Table", content: table }, { key: "awards", label: "Awards", content: awards }]} />
    </div>
  );
}
