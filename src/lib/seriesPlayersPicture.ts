// The "All players" picture of a series. It is kept 4 wide by 5 tall or shorter, so WhatsApp shows all of it in the chat.
import { shortNames } from "@/components/R6Names";
import { CARD_W, GOLD_TEXT, INK, begin, box, finish, fitted, header, panel, rule, shirt, text, white, type CardFonts, type MakePath } from "@/lib/pictureKit";
import type { SeriesCardData } from "@/lib/seriesCard";
import { seriesMost, type SeriesPlayer } from "@/lib/seriesPlayers";

export const PLAYERS_SHOWN = 9;
const ROW = 20, BOX = 33, GAP = 3, PANEL_Y = 64;

/** "Falcons 2 – 1 Titans · so far", or the verdict when there are more than two teams. */
export function scoreLineOf(card: SeriesCardData): string {
  const d = card.duel;
  const line = d ? `${d.teams[0].name} ${d.wins[0]} – ${d.wins[1]} ${d.teams[1].name}` : card.verdict;
  return card.ribbon === "Series so far" ? `${line} · so far` : line;
}

export function playersLayout(players: SeriesPlayer[]) {
  const rows = Math.min(players.length, PLAYERS_SHOWN), more = players.length - rows;
  const panelH = 18 + rows * ROW + 4 + (more ? 13 : 0);
  const most = PANEL_Y + panelH + 4;
  return { rows, more, panelH, most, height: most + BOX * 3 + GAP * 2 + 8 };
}

export function playersLabel(card: SeriesCardData, players: SeriesPlayer[]): string {
  return [
    `Series players card: ${card.title}`, scoreLineOf(card),
    ...players.slice(0, PLAYERS_SHOWN).map((p) => `${p.name}: ${p.runs} runs, ${p.fours} fours, ${p.sixes} sixes, ${p.wickets} wickets, ${p.dots} dot balls, ${p.points} points`),
    players.length > PLAYERS_SHOWN ? `${players.length - PLAYERS_SHOWN} more players` : "",
    ...seriesMost(players).filter((m) => m.names.length).map((m) => `${m.label}: ${m.names.join(" and ")} ${m.value}`),
  ].filter(Boolean).join(". ");
}

// the columns after the name: where each is centred
const COLS = [["RUNS", 141], ["4s", 166], ["6s", 186], ["WKTS", 217], ["DOTS", 249], ["PTS", 289]] as const;

export function drawSeriesPlayers(ctx: CanvasRenderingContext2D, card: SeriesCardData, players: SeriesPlayer[], fonts: CardFonts, path: MakePath = (s) => new Path2D(s)) {
  const at = playersLayout(players);
  const short = shortNames(players.map((p) => p.name));
  begin(ctx, at.height);
  header(ctx, card.community, fonts);
  ctx.textAlign = "center"; ctx.fillStyle = INK;
  fitted(ctx, card.title, CARD_W / 2, 43, 700, 21, 14, fonts.score, 290);
  ctx.fillStyle = GOLD_TEXT;
  fitted(ctx, scoreLineOf(card), CARD_W / 2, 58, 800, 14, 9, fonts.score, 296);

  panel(ctx, PANEL_Y, at.panelH);
  const head = `700 8.5px ${fonts.body}`;
  text(ctx, "PLAYER", 18, PANEL_Y + 13, "left", white(0.6), head);
  for (const [label, x] of COLS) text(ctx, label, x, PANEL_Y + 13, "center", white(0.6), head);
  const top = players[0]?.points ?? 0;
  players.slice(0, at.rows).forEach((p, i) => {
    const y = PANEL_Y + 18 + i * ROW;
    if (top > 0 && p.points === top) { ctx.fillStyle = "rgba(245,200,75,0.16)"; ctx.fillRect(13, y, CARD_W - 26, ROW); }
    rule(ctx, y);
    shirt(ctx, path, p, true, fonts, 15, y + 1.5, 17);
    ctx.textAlign = "left"; ctx.fillStyle = INK;
    fitted(ctx, short(p.name), 36, y + 14, 700, 12, 8, fonts.body, 82);
    [p.runs, p.fours, p.sixes, p.wickets, p.dots, p.points].forEach((v, c) => text(ctx, String(v), COLS[c]![1], y + 14.5, "center", c === 5 ? GOLD_TEXT : INK, `700 14px ${fonts.score}`));
  });
  // thin lines between batting, bowling and points
  ctx.fillStyle = white(0.13);
  for (const x of [121, 201, 270]) ctx.fillRect(x, PANEL_Y + 5, 1, 13 + at.rows * ROW);
  if (at.more) text(ctx, `+${at.more} more player${at.more === 1 ? "" : "s"}`, CARD_W / 2, PANEL_Y + at.panelH - 5, "center", white(0.6), `600 9.5px ${fonts.body}`);

  const w = (CARD_W - 16 - GAP * 2) / 3;
  seriesMost(players).forEach((m, i) => {
    const x = 8 + (i % 3) * (w + GAP), y = at.most + Math.floor(i / 3) * (BOX + GAP), mid = x + w / 2;
    box(ctx, x + 0.5, y + 0.5, w - 1, BOX - 1, 9);
    ctx.fillStyle = white(0.08); ctx.fill();
    ctx.strokeStyle = white(0.14); ctx.lineWidth = 1; ctx.stroke();
    text(ctx, m.label.toUpperCase(), mid, y + 11, "center", white(0.65), `700 8px ${fonts.body}`);
    // the figure and the name side by side, centred together
    const name = m.names.length ? `${short(m.names[0]!)}${m.names.length > 1 ? ` +${m.names.length - 1}` : ""}` : "";
    ctx.font = `700 15px ${fonts.score}`;
    const figure = ctx.measureText(m.value).width;
    const room = w - 10 - figure - 4;
    ctx.font = `700 10.5px ${fonts.body}`;
    const wide = name ? Math.min(room, ctx.measureText(name).width) + 4 : 0;
    const start = mid - (figure + wide) / 2;
    text(ctx, m.value, start, y + 27, "left", GOLD_TEXT, `700 15px ${fonts.score}`);
    if (name) { ctx.fillStyle = INK; fitted(ctx, name, start + figure + 4, y + 27, 700, 10.5, 8, fonts.body, room); }
  });
  finish(ctx, at.height, card.gold);
}
