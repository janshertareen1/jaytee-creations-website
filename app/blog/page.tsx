import type { Metadata } from "next";
import Shell from "../components/Shell";
import { siteConfig } from "../../src/data/site-data";
import { getAllPosts } from "../../src/lib/blog";

export const metadata: Metadata = {
  title: "Blog — Video Editing Guides & Process | JayTee Creations",
  description: "Practical guides on documentary editing, Vox-style map explainers, short-form hooks and pricing — from the JayTee Creations edit bay.",
  alternates: { canonical: `${siteConfig.domain}/blog` },
  openGraph: { title: "Blog | JayTee Creations", description: "Video editing guides: documentaries, map explainers, hooks and process.", url: `${siteConfig.domain}/blog` },
};

export default function BlogPage() {
  const posts = getAllPosts();
  return (
    <Shell>
      <section className="page-hero">
        <p className="kicker rv">✚ Blog · from the edit bay</p>
        <h1 className="title3d page-title rv">NOTES ON<br /><span className="amber">THE CUT</span></h1>
        <p className="hero-sub rv">Practical guides on hooks, documentaries, map explainers and what editing actually costs — written plain, no fluff.</p>
      </section>
      <section className="sec">
        <div className="blog-grid">
          {posts.map((p, i) => (
            <a className="svc blog-card rv" key={p.slug} href={`/blog/${p.slug}`} style={{ animationDelay: `${i * 0.08}s` }}>
              {p.cover ? <img className="blog-cover" src={p.cover} alt={`${p.title} cover`} loading="lazy" /> : null}
              <div className="svc-top"><span className="mono">{p.date}</span><span className="svc-tag">{p.readingMinutes} min read</span></div>
              <h3>{p.title}</h3>
              <p>{p.description}</p>
              <div className="svc-foot"><span>{p.tags[0] || "Editing"}</span><span className="mini-btn">Read →</span></div>
            </a>
          ))}
        </div>
        {posts.length === 0 && <p className="prose">First posts are in the edit bay — check back soon.</p>}
      </section>
    </Shell>
  );
}
