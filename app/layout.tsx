import type { Metadata } from "next";
import Script from "next/script";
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
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "JayTee Creations" }],
  },
  twitter: { card: "summary_large_image", images: ["/og.png"] },
  icons: {
    icon: [{ url: "/logo.svg", type: "image/svg+xml" }, { url: "/favicon-32.png", sizes: "32x32", type: "image/png" }],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  robots: { index: true, follow: true },
};

// Runs before first paint on EVERY route: saved choice wins (localStorage,
 // cookie fallback), else OS preference, else light. NOTE: <html> must NOT
 // carry a data-theme prop in JSX — React hydration would patch it back to
 // that value after this script ran, resetting night mode to day on every
 // page change (the bug Jansher reported Dec 15, 2026).
const themeInit = `try{var t=localStorage.getItem("jaytee-theme");if(t!=="dark"&&t!=="light"){var m=document.cookie.match(/(?:^|; )jaytee-theme=(dark|light)/);t=m?m[1]:(window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light")}document.documentElement.dataset.theme=t;document.documentElement.style.colorScheme=t}catch(e){document.documentElement.dataset.theme="light"}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
      </head>
      <body>
        {/* Google tag (gtag.js) — Google Analytics, added Dec 17, 2026 */}
        <Script async src="https://www.googletagmanager.com/gtm.js?id=GTM-T8ZK38BN" strategy="afterInteractive" />
        <Script id="google-tag" strategy="afterInteractive">
          {`window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());`}
        </Script>
        {children}
      </body>
    </html>
  );
}
