"use client";

import { useState } from "react";
import { EnAlert } from "@/components/EnParts";
import { EnSpinner } from "@/components/EnIcons";
import { authClient } from "@/lib/auth/client";

/** The only way in: Continue with Google. The same button creates the account the first time. */
export default function SignInButton({ next = "/home", label = "Continue with Google" }: { next?: string; label?: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function go() {
    setBusy(true);
    setError(null);
    try {
      const res = await authClient.signIn.social({ provider: "google", callbackURL: `${window.location.origin}${next}` });
      if (res && "error" in res && res.error) {
        setError("Google sign-in could not start. Please check your internet and try again.");
        setBusy(false);
      }
    } catch {
      setError("Google sign-in could not start. Please check your internet and try again.");
      setBusy(false);
    }
  }

  // The gold button keeps its size while it works (spinner + label), and an error banner above it has an icon and a calm
  // second line. The button stays tappable for another try.
  return (
    <div className="en-sign">
      {error && (
        <EnAlert icon="wifioff" title="Google sign-in could not start">Please check your internet and try again.</EnAlert>
      )}
      <button type="button" className="btn gold en-google" onClick={go} disabled={busy} aria-busy={busy}>
        {busy && <EnSpinner />}
        {busy ? "Opening Google…" : label}
      </button>
      {error && <p className="en-sign-hint">Still stuck? Check you are online, then tap the button again.</p>}
    </div>
  );
}
