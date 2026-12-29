"use client";
// The series invite picture with its Share button. The message and the link to the series go with the picture.
import { useCallback } from "react";
import PictureShare, { pictureName } from "@/components/PictureShare";
import { INVITE_H, drawInvite, inviteLabel } from "@/lib/invitePicture";
import type { CardFonts } from "@/lib/pictureKit";
import type { SeriesInviteData } from "@/lib/seriesInvite";

export default function SeriesInviteCard({ card, href }: { card: SeriesInviteData; href: string }) {
  const draw = useCallback((ctx: CanvasRenderingContext2D, _show: boolean, fonts: CardFonts) => drawInvite(ctx, card, fonts), [card]);
  return (
    <PictureShare
      height={INVITE_H} draw={draw} label={() => inviteLabel(card)} fileName={pictureName(`${card.title} invite`)} title={`${card.title} · Indoor Khelo`}
      message={() => `${card.message}\n${window.location.origin}${href}`}
    />
  );
}
