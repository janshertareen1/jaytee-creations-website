import type { Metadata } from "next";
import Shell from "../components/Shell";
import { brand, siteConfig } from "../../src/data/site-data";

export const metadata: Metadata = {
  title: "Terms of Service | JayTee Creations",
  description: "JayTee Creations terms: 50% advance to start, revision rounds per package, delivery timelines, source files and payment.",
  alternates: { canonical: `${siteConfig.domain}/terms` },
};

export default function TermsPage() {
  return (
    <Shell>
      <section className="page-hero">
        <p className="kicker">✚ Terms</p>
        <h1 className="title3d page-title">TERMS OF<br /><span className="amber">SERVICE</span></h1>
      </section>
      <section className="sec"><div className="prose">
        <h3>1. Orders & payment</h3>
        <p>Work starts after a <b>50% advance</b> of the invoice total. The remaining 50% is due on delivery of the final video. Payment methods (bank, JazzCash, Easypaisa locally; Payoneer/Wise internationally) are shared with your invoice.</p>
        <h3>2. Delivery</h3>
        <p>Shorts & Reels are typically delivered in 24–48 hours. Documentaries, explainers and ads follow the package timeline, confirmed on your invoice before work starts. Rush delivery (+25%) moves your project to the front of the queue.</p>
        <h3>3. Revisions</h3>
        <p>Every package includes revision rounds — <b>2 rounds</b> unless your package states more. Please send one consolidated list of changes per round. Revisions cover pacing, captions, visuals, music and text corrections within the original brief; a new concept or script is a new order.</p>
        <h3>4. What you provide</h3>
        <p>You provide the footage, script/voiceover, brand assets and any reference material, and confirm you have the rights to use them. Delays in providing materials move the delivery date accordingly.</p>
        <h3>5. Source files</h3>
        <p>Final exports are delivered as MP4. Editable source/project files are available as a $15 extra and are transferred after full payment.</p>
        <h3>6. Ownership & portfolio</h3>
        <p>On full payment, the final video is yours to publish and monetize. JayTee Creations may show the finished work in its portfolio unless you ask in writing for it to stay private.</p>
        <h3>7. Cancellations</h3>
        <p>If you cancel before editing starts, the advance is refunded. Once editing has started, the advance covers work done; any amount beyond that is refunded or credited to a future order.</p>
        <p>Questions about these terms: <a className="inline-link" href={`mailto:${brand.email}`}>{brand.email}</a></p>
      </div></section>
    </Shell>
  );
}
