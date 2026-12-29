// The comparison card as one picture: two shirts side by side, then eight figures with the better one in gold.
import { figuresAhead, type CompareCardData } from "@/lib/compareCard";
import { CARD_W, GOLD, GOLD_TEXT, INK, ON_GOLD, begin, box, diamond, finish, fitted, header, panel, ribbon, rule, shirt, spaced, white, type CardFonts, type MakePath } from "@/lib/pictureKit";

export const COMPARE_H = 482;

export function compareLabel(d: CompareCardData, showNumber: boolean): string {
  const who = (p: CompareCardData["a"]) => `${p.name}${showNumber && p.number !== null ? `, number ${p.number}` : ""}`;
  const [a, b] = figuresAhead(d);
  return [
    `Comparison card: ${who(d.a)} and ${who(d.b)}`,
    `Figures ahead: ${d.a.name} ${a}, ${d.b.name} ${b}`,
    ...d.rows.map((r) => `${r.label} ${r.a} and ${r.b}`),
  ].join(". ");
}

export function drawCompareCard(ctx: CanvasRenderingContext2D, d: CompareCardData, showNumber: boolean, fonts: CardFonts, path: MakePath = (s) => new Path2D(s)) {
  begin(ctx, COMPARE_H);
  header(ctx, d.community, fonts);
  ribbon(ctx, "Head to head", fonts);

  [d.a, d.b].forEach((p, i) => {
    const x = i === 0 ? 76 : CARD_W - 76;
    diamond(ctx, x, 120, 70);
    shirt(ctx, path, p, showNumber, fonts, x - 46, 74, 92);
    ctx.textAlign = "center"; ctx.fillStyle = INK;
    fitted(ctx, p.name, x, 190, 700, 19, 11, fonts.score, 128);
    ctx.fillStyle = GOLD_TEXT; ctx.font = `700 9px ${fonts.body}`;
    spaced(ctx, p.role.toUpperCase(), x, 204, "center", 1.2, 128);
  });
  ctx.textAlign = "center"; ctx.fillStyle = white(0.55); ctx.font = `700 15px ${fonts.score}`;
  ctx.fillText("VS", CARD_W / 2, 125);

  const [a, b] = figuresAhead(d);
  ctx.font = `700 38px ${fonts.score}`;
  ctx.textAlign = "right"; ctx.fillStyle = a > b ? GOLD_TEXT : INK; ctx.fillText(String(a), 98, 240);
  ctx.textAlign = "left"; ctx.fillStyle = b > a ? GOLD_TEXT : INK; ctx.fillText(String(b), CARD_W - 98, 240);
  ctx.fillStyle = white(0.6); ctx.font = `700 9px ${fonts.body}`;
  spaced(ctx, "FIGURES AHEAD", CARD_W / 2, 236, "center", 1.3, 104);

  panel(ctx, 252, 220);
  d.rows.slice(0, 8).forEach((r, i) => {
    const y = 276 + i * 26;
    if (i > 0) rule(ctx, y - 18);
    ([[r.a, "a", 62], [r.b, "b", CARD_W - 62]] as const).forEach(([value, side, x]) => {
      const best = r.better === side;
      ctx.font = `700 18px ${fonts.score}`;
      if (best) {
        const w = Math.max(52, ctx.measureText(value).width + 14);
        box(ctx, x - w / 2, y - 16, w, 21, 7);
        ctx.fillStyle = GOLD; ctx.fill();
      }
      ctx.textAlign = "center"; ctx.fillStyle = best ? ON_GOLD : INK;
      ctx.fillText(value, x, y);
    });
    ctx.textAlign = "center"; ctx.fillStyle = white(0.65); ctx.font = `600 11px ${fonts.body}`;
    ctx.fillText(r.label, CARD_W / 2, y - 1);
  });
  finish(ctx, COMPARE_H, false);
}
