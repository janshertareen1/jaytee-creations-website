import type { Metadata } from "next";
import Shell from "../../components/Shell";
import VoiceGenerator from "./VoiceGenerator";
import { siteConfig } from "../../../src/data/site-data";

export const metadata: Metadata = {
  title: "Free AI Voice Generator — Text to Speech, No Sign-Up | JayTee Creations",
  description:
    "Turn your script into a natural AI voiceover free, right in your browser. No sign-up, no watermark, commercial use allowed. Perfect for faceless YouTube videos.",
  alternates: { canonical: `${siteConfig.domain}/tools/voice-generator` },
  openGraph: {
    title: "Free AI Voice Generator | JayTee Creations",
    description: "Free text-to-speech in your browser. No sign-up, commercial use allowed.",
    url: `${siteConfig.domain}/tools/voice-generator`,
  },
};

export default function VoiceGeneratorPage() {
  return (
    <Shell>
      <section className="page-hero">
        <p className="kicker">✚ Free tool · No sign-up · Commercial use OK</p>
        <h1 className="title3d page-title">VOICE <span className="amber">GENERATOR</span></h1>
        <p className="hero-sub">
          Paste your script, pick a voice, download the voiceover — free AI text-to-speech
          that runs entirely in your browser. Made for faceless channels and creators.
        </p>
      </section>
      <section className="sec">
        <VoiceGenerator />
        <div className="bgr-cta">
          <h2 className="title3d sm">GOT THE VOICE? <span className="amber">NOW THE VIDEO.</span></h2>
          <p>
            Faceless documentaries, Vox-style explainers, shorts and ads — get scroll-stopping
            edits built around your voiceover by an editor with 9+ years of experience.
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
