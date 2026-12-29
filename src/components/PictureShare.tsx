"use client";
// The screen every shared card uses: the picture, the "Show number" switch where there are shirts to hide, and Share picture.
// The canvas on screen is the picture that is shared. It is made ready before Share is tapped, because phones only open the
// share sheet straight from a tap.
import { useEffect, useRef, useState } from "react";
import { CARD_SCALE, CARD_W, LOGO_SRC, logoMark, type CardFonts } from "@/lib/pictureKit";
import "./trophies.css";

export const pictureName = (name: string) => `${name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "") || "card"}.png`;

async function cardFonts(): Promise<CardFonts> {
  const root = getComputedStyle(document.documentElement);
  const family = (name: string) => root.getPropertyValue(name).trim() || "sans-serif";
  const fonts = { body: family("--font-body"), score: family("--font-score") };
  // the app's own fonts must be in before anything is drawn; without them the phone's font is used
  try { await Promise.all([`700 25px ${fonts.score}`, `800 10px ${fonts.body}`, `700 12px ${fonts.body}`, `600 10px ${fonts.body}`].map((f) => document.fonts?.load(f))); } catch { /* draw anyway */ }
  return fonts;
}

/** The app's icon, or null when it cannot be had within a few seconds: the picture is never held up by it. */
function loadLogo(): Promise<HTMLImageElement | null> {
  const img = new Image();
  img.src = LOGO_SRC;
  if (typeof img.decode !== "function") return Promise.resolve(null);
  const late = new Promise<null>((done) => setTimeout(() => done(null), 4000));
  return Promise.race([img.decode().then(() => img, () => null), late]);
}

export default function PictureShare({ height, draw, label, fileName, title, message, numbers, before }: {
  /** The picture's height in drawing units; every picture is CARD_W wide. */
  height: number;
  /** Must stay the same function until what it draws changes (useCallback). */
  draw: (ctx: CanvasRenderingContext2D, showNumber: boolean, fonts: CardFonts) => void;
  /** What the picture says, for a screen reader. */
  label: (showNumber: boolean) => string;
  fileName: string; title: string;
  /** Words sent with the picture. Asked for when Share is tapped, so it can hold this site's address. */
  message?: () => string;
  /** The switch, when the picture has shirt numbers that can be left off. */
  numbers?: { name: string; on: string; off: string };
  /** Another choice about the picture, shown above the number switch. */
  before?: React.ReactNode;
}) {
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
      const [fonts, logo] = await Promise.all([cardFonts(), loadLogo()]);
      const el = canvas.current;
      if (stale || !el) return;
      const ctx = el.getContext("2d");
      if (!ctx) { setNote("The card could not be drawn on this phone."); return; }
      draw(ctx, showNumber, fonts);
      logoMark(ctx, logo, fonts);
      el.toBlob((blob) => {
        if (stale) return;
        if (!blob) { setNote("The picture could not be made on this phone."); return; }
        picture.current = blob;
        setReady(true);
      }, "image/png");
    })().catch(() => { if (!stale) setNote("The card could not be drawn on this phone."); });
    return () => { stale = true; };
  }, [draw, showNumber]);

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
    const file = new File([picture.current], fileName, { type: "image/png" });
    const data: ShareData = { files: [file], title, ...(message ? { text: message() } : {}) };
    if (typeof navigator.canShare !== "function" || !navigator.canShare({ files: [file] })) {
      save(file, "This browser cannot share a picture directly, so it was saved. Attach it in WhatsApp.");
      return;
    }
    try {
      await navigator.share(data);
    } catch (e) {
      if ((e as { name?: string })?.name === "AbortError") return;   // the person closed the share sheet: nothing to say
      save(file, "Sharing did not work, so the picture was saved. Attach it in WhatsApp.");
    }
  }

  return (
    <>
      <canvas ref={canvas} className="pc-pic" style={{ aspectRatio: `${CARD_W} / ${height}` }} width={CARD_W * CARD_SCALE} height={height * CARD_SCALE} role="img" aria-label={label(showNumber)} />
      {before}
      {numbers && (
        <button type="button" role="switch" aria-checked={showNumber} className="pc-opt" onClick={() => setShowNumber((v) => !v)}>
          <span><b>{numbers.name}</b><small>{showNumber ? numbers.on : numbers.off}</small></span>
          <span className="pc-tog" aria-hidden="true" />
        </button>
      )}
      <button type="button" className="btn gold" onClick={share} disabled={!ready}>{ready ? "Share picture" : "Preparing…"}</button>
      {note && <p className="pc-note" role="status">{note}</p>}
    </>
  );
}
