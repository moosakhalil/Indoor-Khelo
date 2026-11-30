import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import "./theme.css";
import { THEME_SCRIPT } from "@/lib/theme";
import PwaShell from "@/components/PwaShell";
import { SnackbarProvider } from "@/components/Snackbar";
import ScrollArrow from "@/components/ScrollArrow";

// The design's fonts are kept inside the app (Barlow, SIL Open Font Licence), so they show even when Google cannot be reached.
const body = localFont({
  src: [
    { path: "./fonts/barlow-400.woff2", weight: "400" }, { path: "./fonts/barlow-500.woff2", weight: "500" }, { path: "./fonts/barlow-600.woff2", weight: "600" },
    { path: "./fonts/barlow-700.woff2", weight: "700" }, { path: "./fonts/barlow-800.woff2", weight: "800" },
  ],
  variable: "--font-body", display: "swap",
});
// The condensed font used for scores and big numbers (decided 2026-11-24).
const barlow = localFont({
  src: [
    { path: "./fonts/barlow-sc-500.woff2", weight: "500" }, { path: "./fonts/barlow-sc-600.woff2", weight: "600" }, { path: "./fonts/barlow-sc-700.woff2", weight: "700" },
  ],
  variable: "--font-score", display: "swap",
});

export const metadata: Metadata = {
  title: { default: "Indoor Khelo", template: "%s · Indoor Khelo" },
  description: "Play. Score. Split. The indoor cricket community app.",
  applicationName: "Indoor Khelo",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Indoor Khelo", statusBarStyle: "black-translucent" },
  icons: {
    icon: [
      { url: "/icons/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/favicon-16.png", sizes: "16x16", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon-180.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${body.variable} ${barlow.variable}`} suppressHydrationWarning>
      <head>
        {/* runs before the first paint, so a chosen theme never flashes the other one */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <PwaShell />
        <SnackbarProvider>{children}</SnackbarProvider>
        <ScrollArrow />
      </body>
    </html>
  );
}
