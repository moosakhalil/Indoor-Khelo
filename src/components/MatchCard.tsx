"use client";
// The match result card with its Share button.
import { useCallback } from "react";
import PictureShare, { pictureName } from "@/components/PictureShare";
import type { MatchCardData } from "@/lib/matchCard";
import { drawMatchCard, matchLabel, matchLayout } from "@/lib/matchPicture";
import type { CardFonts } from "@/lib/pictureKit";

export default function MatchCard({ card }: { card: MatchCardData }) {
  const draw = useCallback((ctx: CanvasRenderingContext2D, _show: boolean, fonts: CardFonts) => drawMatchCard(ctx, card, fonts), [card]);
  const title = `${card.teams[0].name} v ${card.teams[1].name}`;
  return <PictureShare height={matchLayout(card).height} draw={draw} label={() => matchLabel(card)} fileName={pictureName(`${title} result`)} title={`${title} · Indoor Khelo`} />;
}
