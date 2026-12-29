"use client";
// The duel card with its switches and Share button.
import { useCallback, useState } from "react";
import PictureShare, { pictureName } from "@/components/PictureShare";
import type { DuelCardData } from "@/lib/duelCard";
import { drawDuelCard, duelLabel, duelLayout } from "@/lib/duelPicture";
import type { CardFonts } from "@/lib/pictureKit";

export default function DuelShare({ card }: { card: DuelCardData }) {
  const [wanted, setWanted] = useState(false);
  const canBoth = card.kind === "one" && !!card.reverse;
  const both = wanted && canBoth;
  const draw = useCallback((ctx: CanvasRenderingContext2D, show: boolean, fonts: CardFonts) => drawDuelCard(ctx, card, both, show, fonts), [card, both]);
  const title = card.kind === "all" ? `${card.player.name} duels` : `${card.batter.name} v ${card.bowler.name}`;
  return (
    <PictureShare
      height={duelLayout(card, both).height} draw={draw} label={(show) => duelLabel(card, both, show)}
      fileName={pictureName(card.kind === "all" ? title : `${title} duel`)} title={`${title} · Indoor Khelo`}
      numbers={{ name: "Show numbers", on: "Numbers on the shirts", off: "Initials only" }}
      before={canBoth && (
        <button type="button" role="switch" aria-checked={both} className="pc-opt" onClick={() => setWanted((v) => !v)}>
          <span><b>Both ways</b><small>Add the duel the other way round</small></span>
          <span className="pc-tog" aria-hidden="true" />
        </button>
      )}
    />
  );
}
