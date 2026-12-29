// The series result card as one picture. Its height depends on what there is to show.
import { CARD_W, GOLD_TEXT, INK, begin, box, finish, fitted, header, panel, ribbon, rule, shirt, spaced, white, type CardFonts, type Ctx, type MakePath } from "@/lib/pictureKit";
import type { CardTeam, SeriesCardData } from "@/lib/seriesCard";
import { initials } from "@/lib/validation";

/** Where each block starts, worked out before drawing so the canvas can be made the right size. */
export function seriesLayout(d: SeriesCardData) {
  let y = d.duel ? 224 : 142;
  const list = { y, h: 0 };
  if (d.results.length) list.h = 12 + d.results.length * 22 + (d.earlier ? 18 : 0);
  else if (d.table.length) list.h = 30 + d.table.length * 28 + (d.moreTeams ? 18 : 0);
  if (list.h) y += list.h + 8;
  const star = { y, h: (d.award ? 72 : 0) + (d.mostRuns || d.mostWickets ? (d.award ? 46 : 50) : 0) };
  if (star.h) y += star.h + 10;
  return { list, star, height: y };
}

export function seriesLabel(d: SeriesCardData): string {
  return [
    `Series card: ${d.title}, ${d.ribbon}`, d.kind, d.verdict,
    d.duel ? `${d.duel.teams[0].name} ${d.duel.wins[0]}, ${d.duel.teams[1].name} ${d.duel.wins[1]}` : d.table.map((t) => `${t.name} ${t.points} points`).join(", "),
    d.results.map((r) => `Match ${r.no}: ${r.score}, ${r.winner}`).join("; "),
    d.award ? `${d.award.label}: ${d.award.name}, ${d.award.points} points` : "",
    d.mostRuns ? `Most runs: ${d.mostRuns}` : "", d.mostWickets ? `Most wickets: ${d.mostWickets}` : "",
  ].filter(Boolean).join(". ");
}

/** The team's initials on its colour, as everywhere in the app. */
function badge(ctx: Ctx, t: CardTeam, x: number, y: number, size: number, fonts: CardFonts) {
  box(ctx, x, y, size, size, size * 0.3);
  ctx.fillStyle = t.bg; ctx.fill();
  ctx.fillStyle = t.fg; ctx.textAlign = "center";
  ctx.font = `700 ${Math.round(size * 0.4)}px ${fonts.score}`;
  ctx.fillText(initials(t.name), x + size / 2, y + size * 0.64);
}

const text = (ctx: Ctx, value: string, x: number, y: number, align: "left" | "center" | "right", colour: string, font: string) => {
  ctx.textAlign = align; ctx.fillStyle = colour; ctx.font = font;
  ctx.fillText(value, x, y);
};

export function drawSeriesCard(ctx: CanvasRenderingContext2D, d: SeriesCardData, fonts: CardFonts, path: MakePath = (s) => new Path2D(s)) {
  const at = seriesLayout(d);
  begin(ctx, at.height);
  header(ctx, d.community, fonts);
  ribbon(ctx, d.ribbon, fonts);
  ctx.textAlign = "center"; ctx.fillStyle = INK;
  fitted(ctx, d.title, CARD_W / 2, 88, 700, 28, 18, fonts.score, 280);
  ctx.fillStyle = GOLD_TEXT; ctx.font = `700 10px ${fonts.body}`;
  spaced(ctx, d.kind.toUpperCase(), CARD_W / 2, 104, "center", 1.4, 284);

  if (d.duel) {
    d.duel.teams.forEach((t, i) => {
      const x = i === 0 ? 62 : CARD_W - 62;
      badge(ctx, t, x - 26, 118, 52, fonts);
      ctx.textAlign = "center"; ctx.fillStyle = INK;
      fitted(ctx, t.name, x, 188, 700, 14, 10, fonts.body, 100);
    });
    text(ctx, String(d.duel.wins[0]), CARD_W / 2 - 16, 162, "right", INK, `700 46px ${fonts.score}`);
    text(ctx, "–", CARD_W / 2, 158, "center", white(0.4), `700 36px ${fonts.score}`);
    text(ctx, String(d.duel.wins[1]), CARD_W / 2 + 16, 162, "left", INK, `700 46px ${fonts.score}`);
  }
  ctx.textAlign = "center"; ctx.fillStyle = GOLD_TEXT;
  fitted(ctx, d.verdict, CARD_W / 2, d.duel ? 212 : 130, 800, 16, 11, fonts.body, 284);

  if (d.results.length) {
    panel(ctx, at.list.y, at.list.h);
    d.results.forEach((r, i) => {
      const y = at.list.y + 22 + i * 22;
      if (i > 0) rule(ctx, y - 15);
      text(ctx, `M${r.no}`, 22, y, "left", white(0.55), `700 11px ${fonts.body}`);
      ctx.fillStyle = INK; ctx.textAlign = "left";
      fitted(ctx, r.score, 50, y, 600, 12, 9, fonts.body, 150);
      ctx.fillStyle = GOLD_TEXT; ctx.textAlign = "right";
      fitted(ctx, r.winner, CARD_W - 22, y, 700, 12, 9, fonts.body, 90);
    });
    if (d.earlier) text(ctx, `+${d.earlier} earlier match${d.earlier === 1 ? "" : "es"}`, CARD_W / 2, at.list.y + at.list.h - 8, "center", white(0.55), `600 10px ${fonts.body}`);
  } else if (d.table.length) {
    panel(ctx, at.list.y, at.list.h);
    const cols = [206, 234, 262, 298];
    const head = at.list.y + 18;
    text(ctx, "Team", 22, head, "left", white(0.55), `700 10px ${fonts.body}`);
    ["P", "W", "L", "Pts"].forEach((h, i) => text(ctx, h, cols[i]!, head, "right", white(0.55), `700 10px ${fonts.body}`));
    d.table.forEach((t, i) => {
      const y = at.list.y + 44 + i * 28;
      rule(ctx, y - 18);
      badge(ctx, t, 20, y - 14, 20, fonts);
      ctx.textAlign = "left"; ctx.fillStyle = INK;
      fitted(ctx, t.name, 48, y, 700, 13, 9, fonts.body, 130);
      [t.played, t.won, t.lost, t.points].forEach((v, c) => text(ctx, String(v), cols[c]!, y, "right", INK, `600 13px ${fonts.body}`));
    });
    if (d.moreTeams) text(ctx, `+${d.moreTeams} more team${d.moreTeams === 1 ? "" : "s"}`, CARD_W / 2, at.list.y + at.list.h - 8, "center", white(0.55), `600 10px ${fonts.body}`);
  }

  if (at.star.h) {
    panel(ctx, at.star.y, at.star.h);
    let y = at.star.y;
    const a = d.award;
    if (a) {
      a.players.forEach((p, i) => shirt(ctx, path, p, true, fonts, 18 + i * 20, y + 12, a.players.length > 1 ? 40 : 50));
      const left = a.players.length > 1 ? 84 : 76, room = 250 - left;
      ctx.textAlign = "left"; ctx.fillStyle = white(0.62); ctx.font = `700 9px ${fonts.body}`;
      spaced(ctx, a.label.toUpperCase(), left, y + 22, "left", 0.6, room);
      ctx.textAlign = "left"; ctx.fillStyle = INK;
      fitted(ctx, a.name, left, y + 43, 700, 20, 12, fonts.score, room);
      ctx.fillStyle = white(0.75);
      fitted(ctx, a.detail, left, y + 59, 600, 11, 9, fonts.body, room);
      text(ctx, String(a.points), CARD_W - 22, y + 40, "right", GOLD_TEXT, `700 24px ${fonts.score}`);
      text(ctx, "POINTS", CARD_W - 22, y + 53, "right", white(0.62), `700 9px ${fonts.body}`);
      y += 72;
    }
    if (d.mostRuns || d.mostWickets) {
      if (a) rule(ctx, y);
      else y += 4;
      [["Most runs", d.mostRuns], ["Most wickets", d.mostWickets]].forEach(([label, value], i) => {
        const x = i === 0 ? 88 : CARD_W - 88;
        text(ctx, label!, x, y + 18, "center", white(0.62), `600 10px ${fonts.body}`);
        ctx.textAlign = "center"; ctx.fillStyle = INK;
        fitted(ctx, value ?? "–", x, y + 35, 700, 15, 9, fonts.score, 136);
      });
    }
  }
  finish(ctx, at.height, d.gold);
}
