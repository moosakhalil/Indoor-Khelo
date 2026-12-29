"use client";
// The player card screen: the picture, the "Show number" switch and Share picture. The person sharing decides about the number.
// The canvas on screen is the picture that is shared. It is made ready before Share is tapped, because phones only open the
// share sheet straight from a tap.
import { useEffect, useRef, useState } from "react";
import { CARD_H, CARD_SCALE, CARD_W, cardLabel, drawCard, type CardData, type CardFonts } from "@/lib/cardPicture";
import "./trophies.css";

const fileNameOf = (name: string) => `${name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "") || "player"}-card.png`;

async function cardFonts(): Promise<CardFonts> {
  const root = getComputedStyle(document.documentElement);
  const family = (name: string) => root.getPropertyValue(name).trim() || "sans-serif";
  const fonts = { body: family("--font-body"), score: family("--font-score") };
  // the app's own fonts must be in before anything is drawn; without them the phone's font is used
  try { await Promise.all([`700 25px ${fonts.score}`, `800 10px ${fonts.body}`, `700 12px ${fonts.body}`, `600 10px ${fonts.body}`].map((f) => document.fonts?.load(f))); } catch { /* draw anyway */ }
  return fonts;
}

export default function PlayerCard({ card }: { card: CardData }) {
  const [showNumber, setShowNumber] = useState(true);
  const [ready, setReady] = useState(false);
  const [note, setNote] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);
  const picture = useRef<Blob | null>(null);

  useEffect(() => {
    let stale = false;
    // the old picture must not be shared once the switch has moved
    picture.current = null;
    setReady(false);
    setNote("");
    (async () => {
      const fonts = await cardFonts();
      const el = canvas.current;
      if (stale || !el) return;
      const ctx = el.getContext("2d");
      if (!ctx) { setNote("The card could not be drawn on this phone."); return; }
      drawCard(ctx, card, showNumber, fonts);
      el.toBlob((blob) => {
        if (stale) return;
        if (!blob) { setNote("The picture could not be made on this phone."); return; }
        picture.current = blob;
        setReady(true);
      }, "image/png");
    })().catch(() => { if (!stale) setNote("The card could not be drawn on this phone."); });
    return () => { stale = true; };
  }, [card, showNumber]);

  function save(file: File, why: string) {
    const url = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = url;
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    setNote(why);
  }

  async function share() {
    if (!picture.current) return;
    setNote("");
    const file = new File([picture.current], fileNameOf(card.name), { type: "image/png" });
    if (typeof navigator.canShare !== "function" || !navigator.canShare({ files: [file] })) {
      save(file, "This browser cannot share a picture directly, so it was saved. Attach it in WhatsApp.");
      return;
    }
    try {
      await navigator.share({ files: [file], title: `${card.name} · Indoor Khelo` });
    } catch (e) {
      if ((e as { name?: string })?.name === "AbortError") return;   // the person closed the share sheet: nothing to say
      save(file, "Sharing did not work, so the picture was saved. Attach it in WhatsApp.");
    }
  }

  return (
    <>
      <canvas ref={canvas} className="pc-pic" width={CARD_W * CARD_SCALE} height={CARD_H * CARD_SCALE} role="img" aria-label={cardLabel(card, showNumber)} />
      {card.number !== null && (
        <button type="button" role="switch" aria-checked={showNumber} className="pc-opt" onClick={() => setShowNumber((v) => !v)}>
          <span><b>Show number</b><small>{showNumber ? "Number on the shirt" : "Initials only, like a public profile"}</small></span>
          <span className="pc-tog" aria-hidden="true" />
        </button>
      )}
      <button type="button" className="btn gold" onClick={share} disabled={!ready}>{ready ? "Share picture" : "Preparing…"}</button>
      {note && <p className="pc-note" role="status">{note}</p>}
    </>
  );
}
