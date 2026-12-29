"use client";
// The player card with its Share button. The person sharing decides about the shirt number.
import { useCallback } from "react";
import PictureShare, { pictureName } from "@/components/PictureShare";
import { CARD_H, cardLabel, drawCard, type CardData, type CardFonts } from "@/lib/cardPicture";

export default function PlayerCard({ card }: { card: CardData }) {
  const draw = useCallback((ctx: CanvasRenderingContext2D, show: boolean, fonts: CardFonts) => drawCard(ctx, card, show, fonts), [card]);
  return (
    <PictureShare
      height={CARD_H} draw={draw} label={(show) => cardLabel(card, show)} fileName={pictureName(`${card.name} card`)} title={`${card.name} · Indoor Khelo`}
      numbers={card.number === null ? undefined : { name: "Show number", on: "Number on the shirt", off: "Initials only, like a public profile" }}
    />
  );
}
