import type { Metadata } from "next";
import "./globals.css";
import { siteConfig } from "../src/data/site-data";

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.domain),
  title: "JayTee Creations — Video Editor for Shorts, Documentaries & Explainers",
  description:
    "Jansher Tareen — video editor & motion designer, 9+ years, 500+ projects. Shorts, faceless documentaries, Vox-style map explainers, ads and AI demos people can't skip.",
  alternates: { canonical: siteConfig.domain },
  openGraph: {
    title: "JayTee Creations — Videos People Can't Skip",
    description: "Shorts, documentaries, Vox-style explainers, ads and AI demos. 9+ years, 500+ projects, 24–48h shorts turnaround.",
    url: siteConfig.domain,
    siteName: "JayTee Creations",
    type: "website",
  },
  robots: { index: true, follow: true },
};

// Runs before first paint: saved choice wins, else OS preference, else light.
const themeInit = `try{var t=localStorage.getItem("jaytee-theme");if(t!=="dark"&&t!=="light"){t=window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.dataset.theme=t}catch(e){document.documentElement.dataset.theme="light"}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="light" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
