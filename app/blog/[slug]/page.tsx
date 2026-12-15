import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Shell from "../../components/Shell";
import { ShareButton, LikeComments } from "../../components/BlogEngage";
import { siteConfig } from "../../../src/data/site-data";
import { getAllPosts, getPost, renderMarkdown } from "../../../src/lib/blog";

export function generateStaticParams() {
  return getAllPosts().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) return {};
  const url = `${siteConfig.domain}/blog/${slug}`;
  return {
    title: post.seoTitle,
    description: post.seoDescription,
    alternates: { canonical: url },
    openGraph: { title: post.seoTitle, description: post.seoDescription, url, type: "article",
      ...(post.cover ? { images: [{ url: post.cover }] } : {}) },
  };
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();
  const more = getAllPosts().filter((p) => p.slug !== slug).slice(0, 2);
  return (
    <Shell>
      <section className="page-hero">
        <div className="blog-top-row">
          <p className="kicker rv">✚ Blog · {post.date} · {post.readingMinutes} min read</p>
          <ShareButton title={post.title} url={`${siteConfig.domain}/blog/${slug}`} />
        </div>
        <h1 className="title3d page-title blog-title rv">{post.title}</h1>
        <p className="hero-sub rv">{post.description}</p>
        {post.tags.length > 0 && (
          <div className="chip-row rv">{post.tags.map((t) => <span className="tool-chip" key={t}>{t}</span>)}</div>
        )}
      </section>
      <section className="sec">
        {post.cover ? <img className="blog-hero-img" src={post.cover} alt={`${post.title} cover`} /> : null}
        <article className="prose blog-body" dangerouslySetInnerHTML={{ __html: renderMarkdown(post.body) }} />
        <LikeComments slug={slug} />
        <div className="panel blog-cta rv">
          <p className="mono-label">WANT THIS DONE FOR YOUR VIDEO?</p>
          <p>Send your footage or script — shorts back in 24–48 hours, documentaries and explainers on a confirmed deadline.</p>
          <div className="hero-cta">
            <a className="btn btn-amber big" href="/#order">Build my order →</a>
            <a className="btn btn-line big" href="/contact">Book a Call</a>
          </div>
        </div>
        {more.length > 0 && (
          <>
            <h3 className="sub-h">More from the blog</h3>
            <div className="blog-grid">
              {more.map((p) => (
                <a className="svc blog-card" key={p.slug} href={`/blog/${p.slug}`}>
                  {p.cover ? <img className="blog-cover" src={p.cover} alt={`${p.title} cover`} loading="lazy" /> : null}
                  <div className="svc-top"><span className="mono">{p.date}</span><span className="svc-tag">{p.readingMinutes} min read</span></div>
                  <h3>{p.title}</h3><p>{p.description}</p>
                  <div className="svc-foot"><span>{p.tags[0] || "Editing"}</span><span className="mini-btn">Read →</span></div>
                </a>
              ))}
            </div>
          </>
        )}
        <p style={{ marginTop: 22 }}><a className="inline-link" href="/blog">← All blog posts</a></p>
      </section>
    </Shell>
  );
}
