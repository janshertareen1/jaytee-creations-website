import type { Metadata } from "next";
import Shell from "../components/Shell";
import { brand, services, serviceSlugs, siteConfig, tools } from "../../src/data/site-data";

export const metadata: Metadata = {
  title: "About Jansher Tareen — Video Editor, 9+ Years | JayTee Creations",
  description: "Jansher Tareen is a video editor and motion designer with 9+ years of experience and 500+ projects: shorts, documentaries, Vox-style explainers, ads and AI demos.",
  alternates: { canonical: `${siteConfig.domain}/about` },
  openGraph: { title: "About Jansher Tareen | JayTee Creations", description: "9+ years editing, 500+ projects delivered, 24–48h shorts turnaround.", url: `${siteConfig.domain}/about` },
};

export default function AboutPage() {
  return (
    <Shell>
      <section className="page-hero">
        <p className="kicker">✚ {brand.person} — {brand.role}</p>
        <h1 className="title3d page-title">THE EDITOR<br /><span className="amber">BEHIND THE CUT</span></h1>
        <p className="hero-sub">I'm Jansher Tareen — a video editor and visual designer with 9+ years in video editing, motion graphics and animation, working with creators, brands and businesses across platforms.</p>
        <div className="stats">
          {brand.stats.map((s) => (
            <div className="stat" key={s.label}><b>{s.value}</b><span>{s.label}</span></div>
          ))}
        </div>
      </section>
      <section className="sec">
        <div className="sec-head rv"><span className="sec-no">01</span><h2 className="title3d sm">THE MISSION</h2></div>
        <div className="prose">
          <p>Attention is everything, and most videos lose it in the first three seconds. My work is built around one rule: every frame must earn the next one — hook first, pacing tight, captions always on, sound carrying half the story.</p>
          <p>From scroll-stopping shorts to cinematic documentaries and map-driven explainers, the goal is the same: content that is not just visually impressive, but designed to perform — to hold watch time, build trust, and move viewers to act.</p>
          <p>500+ projects in, the process is simple: send your footage or script, get a first cut fast (shorts in 24–48 hours), revise together, and publish with confidence.</p>
        </div>
      </section>
      <section className="sec">
        <div className="sec-head rv"><span className="sec-no">02</span><h2 className="title3d sm">THE STACK</h2>
          <p>Main software for the edit, big AI tools for generation.</p></div>
        <h3 className="sub-h">Editing & design</h3>
        <div className="chip-row">{tools.main.map((t) => <span className="tool-chip" key={t}>{t}</span>)}</div>
        <h3 className="sub-h">AI generation</h3>
        <div className="chip-row">{tools.ai.map((t) => <span className="tool-chip ai" key={t}>{t}</span>)}</div>
      </section>
      <section className="sec">
        <div className="sec-head rv"><span className="sec-no">03</span><h2 className="title3d sm">WHAT I EDIT</h2></div>
        <div className="related-grid">
          {services.map((s) => (
            <a className="svc" key={s.id} href={`/services/${serviceSlugs[s.id]}`}>
              <div className="svc-top"><span className="mono">{s.tag}</span></div>
              <h3>{s.name}</h3><p>{s.blurb}</p>
              <div className="svc-foot"><span>from <b>${s.prices.Basic}</b></span><span className="mini-btn">View →</span></div>
            </a>
          ))}
        </div>
        <div className="hero-cta" style={{ marginTop: 26 }}>
          <a className="btn btn-amber big" href="/#order">Start a Project →</a>
          <a className="btn btn-line big" href="/work">See the work</a>
        </div>
      </section>
    </Shell>
  );
}
