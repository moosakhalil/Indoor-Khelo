"use client";
// The series result card with its Share button.
import { useCallback } from "react";
import PictureShare, { pictureName } from "@/components/PictureShare";
import type { CardFonts } from "@/lib/pictureKit";
import type { SeriesCardData } from "@/lib/seriesCard";
import { drawSeriesCard, seriesLabel, seriesLayout } from "@/lib/seriesPicture";

export default function SeriesCard({ card }: { card: SeriesCardData }) {
  const draw = useCallback((ctx: CanvasRenderingContext2D, _show: boolean, fonts: CardFonts) => drawSeriesCard(ctx, card, fonts), [card]);
  return <PictureShare height={seriesLayout(card).height} draw={draw} label={() => seriesLabel(card)} fileName={pictureName(`${card.title} result`)} title={`${card.title} · Indoor Khelo`} />;
}
