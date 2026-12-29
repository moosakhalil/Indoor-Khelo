// The duel card as one picture: one duel, both ways, or one player against everyone. The height depends on which.
import { duelVerdicts, type AllDuels, type DuelCardData, type DuelFigures, type DuelPlayer, type OneDuel } from "@/lib/duelCard";
import { CARD_W, GOLD_TEXT, INK, begin, diamond, finish, fitted, header, panel, ribbon, rule, shirt, spaced, text, white, type CardFonts, type Ctx, type MakePath } from "@/lib/pictureKit";

const strikeText = (v: number | null) => (v === null ? "–" : String(Math.round(v)));
const outText = (n: number) => (n === 0 ? "Never out" : `Out ${n}`);
const many = (n: number, one: string, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;

export function duelLayout(d: DuelCardData, both: boolean): { height: number } {
  if (d.kind === "all") return { height: 194 + 30 + d.rows.length * 28 + (d.more ? 18 : 0) + 10 };
  if (both && d.reverse) {
    const lines = duelVerdicts(d, true).length;
    return { height: 116 + 88 * 2 + 8 + (lines ? lines * 20 + 14 : 10) };
  }
  return { height: (duelVerdicts(d, false).length ? 284 : 264) + 70 };
}

export function duelLabel(d: DuelCardData, both: boolean, showNumber: boolean): string {
  const who = (p: DuelPlayer) => `${p.name}${showNumber && p.number !== null ? `, number ${p.number}` : ""}`;
  if (d.kind === "all") {
    return [
      `Duels card: ${who(d.player)} ${d.side === "bat" ? "batting against each bowler" : "bowling to each batter"}`,
      ...d.rows.map((r) => `${r.name}: ${many(r.runs, "run")} off ${many(r.balls, "ball")}, ${many(r.out, d.side === "bat" ? "time out" : "wicket", d.side === "bat" ? "times out" : "wickets")}`),
      d.more ? `${d.more} more` : "",
    ].filter(Boolean).join(". ");
  }
  const way = (f: DuelFigures, batter: DuelPlayer, bowler: DuelPlayer) =>
    `${who(batter)} batting against ${who(bowler)}: ${many(f.runs, "run")} off ${many(f.balls, "ball")}, ${outText(f.out).toLowerCase()}, strike rate ${strikeText(f.strike)}, ${many(f.fours, "four")}, ${many(f.sixes, "six", "sixes")}`;
  return [
    "Duel card", way(d.first, d.batter, d.bowler), both && d.reverse ? way(d.reverse, d.bowler, d.batter) : "", ...duelVerdicts(d, both),
  ].filter(Boolean).join(". ");
}

/** A shirt on its glass diamond with the name and a small gold word under it, centred on x. */
function person(ctx: Ctx, path: MakePath, p: DuelPlayer, role: string, x: number, max: number, showNumber: boolean, fonts: CardFonts) {
  diamond(ctx, x, 109, 60);
  shirt(ctx, path, p, showNumber, fonts, x - 39, 70, 78);
  ctx.textAlign = "center"; ctx.fillStyle = INK;
  fitted(ctx, p.name, x, 166, 700, 19, 11, fonts.score, max);
  ctx.fillStyle = GOLD_TEXT; ctx.font = `700 9px ${fonts.body}`;
  spaced(ctx, role.toUpperCase(), x, 180, "center", 1.2, max);
}

function single(ctx: Ctx, path: MakePath, d: OneDuel, showNumber: boolean, fonts: CardFonts) {
  ribbon(ctx, "Duel", fonts);
  person(ctx, path, d.batter, "Batting", 76, 128, showNumber, fonts);
  person(ctx, path, d.bowler, "Bowling", CARD_W - 76, 128, showNumber, fonts);
  text(ctx, "VS", CARD_W / 2, 115, "center", white(0.55), `700 15px ${fonts.score}`);
  const f = d.first;
  text(ctx, String(f.runs), CARD_W / 2, 232, "center", INK, `700 54px ${fonts.score}`);
  text(ctx, `${f.runs === 1 ? "run" : "runs"} off ${many(f.balls, "ball")} · ${many(f.matches, "match", "matches")}`, CARD_W / 2, 251, "center", white(0.7), `600 12px ${fonts.body}`);
  const [line] = duelVerdicts(d, false);
  if (line) { ctx.textAlign = "center"; ctx.fillStyle = GOLD_TEXT; fitted(ctx, line, CARD_W / 2, 272, 800, 15, 11, fonts.body, 284); }
  const top = line ? 284 : 264;
  panel(ctx, top, 60);
  const tiles: [string, string][] = [[String(f.out), "OUT"], [strikeText(f.strike), "STRIKE"], [String(f.fours), "FOURS"], [String(f.sixes), "SIXES"], [String(f.dots), "DOTS"]];
  tiles.forEach(([value, label], i) => {
    const x = 16 + (288 / tiles.length) * (i + 0.5);
    text(ctx, value, x, top + 29, "center", INK, `700 20px ${fonts.score}`);
    text(ctx, label, x, top + 45, "center", white(0.6), `700 9px ${fonts.body}`);
  });
}

function way(ctx: Ctx, path: MakePath, f: DuelFigures, batter: DuelPlayer, bowler: DuelPlayer, y: number, showNumber: boolean, fonts: CardFonts) {
  panel(ctx, y, 88);
  shirt(ctx, path, batter, showNumber, fonts, 20, y + 9, 42);
  const balls = `(${f.balls})`;
  text(ctx, balls, CARD_W - 22, y + 37, "right", white(0.6), `600 12px ${fonts.body}`);
  const at = CARD_W - 25 - ctx.measureText(balls).width;
  text(ctx, String(f.runs), at, y + 38, "right", INK, `700 28px ${fonts.score}`);
  const room = at - ctx.measureText(String(f.runs)).width - 78;
  ctx.textAlign = "left"; ctx.fillStyle = INK;
  fitted(ctx, batter.name, 70, y + 28, 700, 16, 11, fonts.score, room);
  ctx.fillStyle = white(0.65);
  fitted(ctx, `batting against ${bowler.short}`, 70, y + 44, 600, 10.5, 8, fonts.body, room);
  rule(ctx, y + 58);
  const font = `600 11.5px ${fonts.body}`;
  text(ctx, outText(f.out), 22, y + 76, "left", white(0.78), font);
  text(ctx, `Strike ${strikeText(f.strike)}`, 130, y + 76, "center", white(0.78), font);
  text(ctx, `4s ${f.fours}`, 212, y + 76, "center", white(0.78), font);
  text(ctx, `6s ${f.sixes}`, CARD_W - 22, y + 76, "right", white(0.78), font);
}

function bothWays(ctx: Ctx, path: MakePath, d: OneDuel & { reverse: DuelFigures }, showNumber: boolean, fonts: CardFonts) {
  ribbon(ctx, "Duel, both ways", fonts);
  ctx.textAlign = "center"; ctx.fillStyle = INK;
  fitted(ctx, `${d.batter.short} v ${d.bowler.short}`, CARD_W / 2, 89, 700, 28, 17, fonts.score, 280);
  ctx.fillStyle = GOLD_TEXT; ctx.font = `700 10px ${fonts.body}`;
  spaced(ctx, "ALL MATCHES TOGETHER", CARD_W / 2, 105, "center", 1.4, 284);
  way(ctx, path, d.first, d.batter, d.bowler, 116, showNumber, fonts);
  way(ctx, path, d.reverse, d.bowler, d.batter, 212, showNumber, fonts);
  duelVerdicts(d, true).forEach((line, i) => {
    ctx.textAlign = "center"; ctx.fillStyle = GOLD_TEXT;
    fitted(ctx, line, CARD_W / 2, 320 + i * 20, 800, 14, 10, fonts.body, 284);
  });
}

function everyone(ctx: Ctx, path: MakePath, d: AllDuels, height: number, showNumber: boolean, fonts: CardFonts) {
  ribbon(ctx, "Duels", fonts);
  person(ctx, path, d.player, d.side === "bat" ? "Batting against" : "Bowling to", CARD_W / 2, 260, showNumber, fonts);
  panel(ctx, 194, height - 204);
  const cols = [196, 232, 262, 298];
  const small = `700 10px ${fonts.body}`;
  text(ctx, d.side === "bat" ? "Bowler" : "Batter", 22, 212, "left", white(0.55), small);
  ["Balls", "Runs", d.side === "bat" ? "Out" : "W", "Strike"].forEach((h, i) => text(ctx, h, cols[i]!, 212, "right", white(0.55), small));
  d.rows.forEach((r, i) => {
    const y = 238 + i * 28;
    rule(ctx, y - 18);
    shirt(ctx, path, r, showNumber, fonts, 20, y - 15, 22);
    ctx.textAlign = "left"; ctx.fillStyle = INK;
    fitted(ctx, r.name, 48, y, 700, 12.5, 9, fonts.body, 112);
    [String(r.balls), String(r.runs), String(r.out), strikeText(r.strike)].forEach((v, c) => text(ctx, v, cols[c]!, y, "right", INK, `600 13px ${fonts.body}`));
  });
  if (d.more) text(ctx, `+${d.more} more`, CARD_W / 2, height - 18, "center", white(0.55), `600 10px ${fonts.body}`);
}

export function drawDuelCard(ctx: CanvasRenderingContext2D, d: DuelCardData, both: boolean, showNumber: boolean, fonts: CardFonts, path: MakePath = (s) => new Path2D(s)) {
  const { height } = duelLayout(d, both);
  begin(ctx, height);
  header(ctx, d.community, fonts);
  if (d.kind === "all") everyone(ctx, path, d, height, showNumber, fonts);
  else if (both && d.reverse) bothWays(ctx, path, { ...d, reverse: d.reverse }, showNumber, fonts);
  else single(ctx, path, d, showNumber, fonts);
  finish(ctx, height, false);
}
