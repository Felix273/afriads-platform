import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Frame } from "@/components/frame";
import "@fontsource-variable/figtree";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://afriads.co.ke"),
  openGraph: { siteName: "AfriAds", type: "website", locale: "en_KE" },
  title: { default: "AfriAds", template: "%s | AfriAds" },
  description: "Create your ad once, choose where it runs, and see what it brought in. All in one place.",
  robots: { index: false }, // Remove when the site is ready for the public.
};
export const viewport: Viewport = { themeColor: "#0E1F35" };

// Runs before the first paint so a dark mode user never sees a white flash.
const THEME = `try{if(localStorage.getItem("afriads.theme")==="dark")document.documentElement.dataset.theme="dark"}catch{}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: THEME }} /></head>
      <body><Frame>{children}</Frame></body>
    </html>
  );
}
