"use client";
// The series invite picture with its Share button. The message and the link to the series go with the picture.
import { useCallback, useEffect, useState } from "react";
import PictureShare, { pictureName } from "@/components/PictureShare";
import { INVITE_H, drawInvite, inviteLabel } from "@/lib/invitePicture";
import type { CardFonts } from "@/lib/pictureKit";
import type { SeriesInviteData } from "@/lib/seriesInvite";

const LOGO = "/icons/icon-192.png";

export default function SeriesInviteCard({ card, href }: { card: SeriesInviteData; href: string }) {
  // undefined while the icon is loading; null when it could not be loaded, and the card is drawn without it
  const [logo, setLogo] = useState<HTMLImageElement | null | undefined>(undefined);
  useEffect(() => {
    const img = new Image();
    img.onload = () => setLogo(img);
    img.onerror = () => setLogo(null);
    img.src = LOGO;
    return () => { img.onload = null; img.onerror = null; };
  }, []);
  const draw = useCallback((ctx: CanvasRenderingContext2D, _show: boolean, fonts: CardFonts) => drawInvite(ctx, card, fonts, logo ?? null), [card, logo]);
  if (logo === undefined) return <p className="muted small" role="status">Preparing the card…</p>;
  return (
    <PictureShare
      height={INVITE_H} draw={draw} label={() => inviteLabel(card)} fileName={pictureName(`${card.title} invite`)} title={`${card.title} · Indoor Khelo`}
      message={() => `${card.message}\n${window.location.origin}${href}`}
    />
  );
}
