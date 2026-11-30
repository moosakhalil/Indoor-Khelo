import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Fold, Foot } from "@/components/Dk";
import PublicProfileView from "@/components/PublicProfileView";
import { publicProfile } from "@/lib/profileShare";
import "@/components/ac-public.css";
import "@/components/r6.css";

// A shared player profile: read-only, opens without signing in, never listed by search engines.
export const metadata: Metadata = { title: "Player profile", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function PublicProfilePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const p = await publicProfile(token);
  if (!p) notFound();
  return (
    <main className="app ac-pub-page dk-form">
      <header className="topbar ac-pub-bar">
        <Link href="/" className="ac-pub-brand" aria-label="Indoor Khelo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icons/icon-192.png" alt="" width={28} height={28} />
        </Link>
        <span className="r6-pubtitle"><b>Player profile</b><small>Shared · read only</small></span>
      </header>
      <PublicProfileView
        p={p}
        after={(
          <>
            <Fold title="Scored with Indoor Khelo">
              <p className="muted small">Score your own indoor cricket matches, with live scoring, stats and leaderboards.</p>
            </Fold>
            <p className="r6-key"><b>Shared by the player.</b> This page shows no community names, number, match list or payments, and search engines are told not to list it. The player can switch the link off at any time.</p>
          </>
        )}
      />
      <Foot><Link href="/" className="btn gold">Open Indoor Khelo</Link></Foot>
    </main>
  );
}
