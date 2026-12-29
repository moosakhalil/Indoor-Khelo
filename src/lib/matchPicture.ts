// The match result card as one picture. Its height depends on what there is to show.
import { CARD_W, GOLD_TEXT, INK, badge, begin, finish, fitted, header, panel, ribbon, rule, shirt, spaced, text, white, type CardFonts, type MakePath } from "@/lib/pictureKit";
import type { MatchCardData } from "@/lib/matchCard";

/** Where the lower panel starts and how tall the picture is. */
export function matchLayout(d: MatchCardData) {
  let y = 250;
  const star = { y, h: (d.award ? 72 : 0) + (d.topBat || d.topBowl ? (d.award ? 46 : 50) : 0) };
  if (star.h) y += star.h + 10;
  return { star, height: y };
}

export function matchLabel(d: MatchCardData): string {
  return [
    `Match card: ${d.teams[0].name} against ${d.teams[1].name}`, d.when, d.verdict,
    d.teams.map((t) => `${t.name} ${t.overs ? `${t.score} in ${t.overs}` : "did not bat"}`).join(", "),
    d.award ? `${d.award.label}: ${d.award.name}, ${d.award.detail}` : "",
    d.topBat ? `Top batter: ${d.topBat}` : "", d.topBowl ? `Top bowler: ${d.topBowl}` : "",
  ].filter(Boolean).join(". ");
}

export function drawMatchCard(ctx: CanvasRenderingContext2D, d: MatchCardData, fonts: CardFonts, path: MakePath = (s) => new Path2D(s)) {
  const at = matchLayout(d);
  begin(ctx, at.height);
  header(ctx, d.community, fonts);
  ribbon(ctx, "Match result", fonts);
  ctx.textAlign = "center"; ctx.fillStyle = white(0.62);
  fitted(ctx, d.when, CARD_W / 2, 77, 600, 11, 9, fonts.body, 284);

  d.teams.forEach((t, i) => {
    const x = i === 0 ? 80 : CARD_W - 80;
    badge(ctx, t, x - 25, 90, 50, fonts);
    ctx.textAlign = "center"; ctx.fillStyle = INK;
    fitted(ctx, t.name, x, 159, 700, 14, 10, fonts.body, 130);
    // the losing score is a little quieter, so the winner is seen first
    const quiet = d.gold && !t.won;
    text(ctx, t.score, x, 196, "center", quiet ? white(0.6) : INK, `700 36px ${fonts.score}`);
    if (t.overs) text(ctx, `(${t.overs})`, x, 212, "center", white(0.55), `600 11px ${fonts.body}`);
  });
  text(ctx, "v", CARD_W / 2, 186, "center", white(0.4), `700 18px ${fonts.score}`);
  ctx.textAlign = "center"; ctx.fillStyle = GOLD_TEXT;
  fitted(ctx, d.verdict, CARD_W / 2, 238, 800, 16, 11, fonts.body, 288);

  if (at.star.h) {
    panel(ctx, at.star.y, at.star.h);
    let y = at.star.y;
    const a = d.award;
    if (a) {
      a.players.forEach((p, i) => shirt(ctx, path, p, true, fonts, 18 + i * 20, y + 12, a.players.length > 1 ? 40 : 50));
      const left = a.players.length > 1 ? 84 : 76, room = CARD_W - 22 - left;
      ctx.textAlign = "left"; ctx.fillStyle = GOLD_TEXT; ctx.font = `700 9px ${fonts.body}`;
      spaced(ctx, a.label.toUpperCase(), left, y + 22, "left", 0.6, room);
      ctx.textAlign = "left"; ctx.fillStyle = INK;
      fitted(ctx, a.name, left, y + 43, 700, 20, 12, fonts.score, room);
      ctx.fillStyle = white(0.75);
      fitted(ctx, a.detail, left, y + 59, 600, 11, 9, fonts.body, room);
      y += 72;
    }
    if (d.topBat || d.topBowl) {
      if (a) rule(ctx, y);
      else y += 4;
      [["Top batter", d.topBat], ["Top bowler", d.topBowl]].forEach(([label, value], i) => {
        const x = i === 0 ? 88 : CARD_W - 88;
        text(ctx, label!, x, y + 18, "center", white(0.62), `600 10px ${fonts.body}`);
        ctx.textAlign = "center"; ctx.fillStyle = INK;
        fitted(ctx, value ?? "–", x, y + 35, 700, 15, 9, fonts.score, 136);
      });
    }
  }
  finish(ctx, at.height, d.gold);
}
