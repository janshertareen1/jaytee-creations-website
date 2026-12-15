import type { Metadata } from "next";
import Shell from "../components/Shell";
import { WorkGallery } from "../components/widgets";
import { allProjects, siteConfig } from "../../src/data/site-data";

export const metadata: Metadata = {
  title: "Video Editing Portfolio — Selected Work | JayTee Creations",
  description: "28 real projects: documentaries, ads, shorts, motion graphics, AI content and faceless videos edited by Jansher Tareen, JayTee Creations.",
  alternates: { canonical: `${siteConfig.domain}/work` },
  openGraph: { title: "Selected Work | JayTee Creations", description: "Documentaries, ads, shorts, motion graphics and AI videos — real projects, real clients.", url: `${siteConfig.domain}/work` },
};

export default function WorkPage() {
  return (
    <Shell>
      <section className="page-hero">
        <p className="kicker">✚ Portfolio · {allProjects.length} projects</p>
        <h1 className="title3d page-title">SELECTED WORK</h1>
        <p className="hero-sub">Real projects, real clients — documentaries, ads, shorts, motion graphics and AI films. Filter by category, click any project to watch.</p>
      </section>
      <section className="sec">
        <WorkGallery />
      </section>
    </Shell>
  );
}
