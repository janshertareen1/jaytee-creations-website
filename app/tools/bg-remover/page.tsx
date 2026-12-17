import type { Metadata } from "next";
import Shell from "../../components/Shell";
import BgRemover from "./BgRemover";
import { siteConfig } from "../../../src/data/site-data";

export const metadata: Metadata = {
  title: "Free AI Background Remover — No Sign-Up | JayTee Creations",
  description:
    "Remove image backgrounds free with AI, right in your browser. No sign-up, no watermark, unlimited. Your photo never leaves your device.",
  alternates: { canonical: `${siteConfig.domain}/tools/bg-remover` },
  openGraph: {
    title: "Free AI Background Remover | JayTee Creations",
    description: "Free, unlimited, no sign-up. Runs in your browser — your photo stays private.",
    url: `${siteConfig.domain}/tools/bg-remover`,
  },
};

export default function BgRemoverPage() {
  return (
    <Shell>
      <section className="page-hero">
        <p className="kicker">✚ Free tool · No sign-up · Unlimited</p>
        <h1 className="title3d page-title">BG <span className="amber">REMOVER</span></h1>
        <p className="hero-sub">
          Remove the background from any image with AI — free, right in your browser.
          Your photo is processed on your own device and never uploaded anywhere.
        </p>
      </section>
      <section className="sec">
        <BgRemover />
        <div className="bgr-cta">
          <h2 className="title3d sm">NEED IT DONE <span className="amber">PROFESSIONALLY?</span></h2>
          <p>
            Thumbnails, product shots, shorts, documentaries — get scroll-stopping edits
            from a video editor with 9+ years of experience. Clear pricing, no hidden charges.
          </p>
          <div className="hero-cta">
            <a className="btn btn-amber big" href="/#order">Order Editing →</a>
            <a className="btn btn-line big" href="/work">See the Work</a>
          </div>
        </div>
      </section>
    </Shell>
  );
}
