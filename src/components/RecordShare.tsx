"use client";
// One community record as a picture to share. The unbeaten run has no shirt, so no number switch.
import { useCallback } from "react";
import PictureShare, { pictureName } from "@/components/PictureShare";
import type { CardFonts } from "@/lib/pictureKit";
import { RECORD_H, drawRecordCard, recordLabel } from "@/lib/recordPicture";
import type { RecordCardData } from "@/lib/shareCardData";

export default function RecordShare({ card }: { card: RecordCardData }) {
  const draw = useCallback((ctx: CanvasRenderingContext2D, show: boolean, fonts: CardFonts) => drawRecordCard(ctx, card, show, fonts), [card]);
  return (
    <PictureShare
      height={RECORD_H} draw={draw} label={(show) => recordLabel(card, show)}
      fileName={pictureName(`${card.name} ${card.label}`)} title={`${card.label}: ${card.name} · Indoor Khelo`}
      numbers={card.key === "run" ? undefined : { name: "Show numbers", on: "Numbers on the shirts", off: "Initials only" }}
    />
  );
}
