"use client";
// One pair's partnership picture: "Best stand" or "All matches", the number switch and Share.
import { useCallback, useState } from "react";
import PictureShare, { pictureName } from "@/components/PictureShare";
import { drawPairCard, pairHeight, pairLabel, type PairView } from "@/lib/pairPicture";
import type { CardFonts } from "@/lib/pictureKit";
import type { PairCardData } from "@/lib/shareCardData";
import "./ld.css";

const VIEWS: [PairView, string][] = [["best", "Best stand"], ["all", "All matches"]];

export default function PairShare({ card }: { card: PairCardData }) {
  const [view, setView] = useState<PairView>("best");
  const draw = useCallback((ctx: CanvasRenderingContext2D, show: boolean, fonts: CardFonts) => drawPairCard(ctx, card, view, show, fonts), [card, view]);
  const title = `${card.a.name} and ${card.b.name}`;
  return (
    <>
      <div className="ld-chips" role="group" aria-label="Which picture">
        {VIEWS.map(([v, label]) => (
          <button key={v} type="button" className={`ld-chipbtn${view === v ? " on" : ""}`} aria-pressed={view === v} onClick={() => setView(v)}>{label}</button>
        ))}
      </div>
      <PictureShare
        height={pairHeight(view)} draw={draw} label={(show) => pairLabel(card, view, show)}
        fileName={pictureName(`${title} ${view === "best" ? "best partnership" : "partnership"}`)} title={`${title} · Indoor Khelo`}
        numbers={{ name: "Show numbers", on: "Numbers on the shirts", off: "Initials only" }}
      />
    </>
  );
}
