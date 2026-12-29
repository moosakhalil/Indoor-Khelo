"use client";
// The comparison card with its Share button. "Show numbers" leaves both shirt numbers off.
import { useCallback } from "react";
import PictureShare, { pictureName } from "@/components/PictureShare";
import type { CompareCardData } from "@/lib/compareCard";
import { COMPARE_H, compareLabel, drawCompareCard } from "@/lib/comparePicture";
import type { CardFonts } from "@/lib/pictureKit";

export default function CompareCard({ card }: { card: CompareCardData }) {
  const draw = useCallback((ctx: CanvasRenderingContext2D, show: boolean, fonts: CardFonts) => drawCompareCard(ctx, card, show, fonts), [card]);
  const first = (name: string) => name.trim().split(/\s+/)[0]!;
  return (
    <PictureShare
      height={COMPARE_H} draw={draw} label={(show) => compareLabel(card, show)} fileName={pictureName(`${first(card.a.name)} v ${first(card.b.name)}`)} title={`${card.a.name} v ${card.b.name} · Indoor Khelo`}
      numbers={card.a.number === null && card.b.number === null ? undefined : { name: "Show numbers", on: "Numbers on both shirts", off: "Initials only, like a public profile" }}
    />
  );
}
