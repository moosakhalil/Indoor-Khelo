"use client";
// The "All players" picture of a series, with its Share button.
import { useCallback } from "react";
import PictureShare, { pictureName } from "@/components/PictureShare";
import type { CardFonts } from "@/lib/pictureKit";
import type { SeriesCardData } from "@/lib/seriesCard";
import type { SeriesPlayer } from "@/lib/seriesPlayers";
import { drawSeriesPlayers, playersLabel, playersLayout } from "@/lib/seriesPlayersPicture";

export default function SeriesPlayersCard({ card, players }: { card: SeriesCardData; players: SeriesPlayer[] }) {
  const draw = useCallback((ctx: CanvasRenderingContext2D, _show: boolean, fonts: CardFonts) => drawSeriesPlayers(ctx, card, players, fonts), [card, players]);
  return <PictureShare height={playersLayout(players).height} draw={draw} label={() => playersLabel(card, players)} fileName={pictureName(`${card.title} players`)} title={`${card.title} · Indoor Khelo`} />;
}
