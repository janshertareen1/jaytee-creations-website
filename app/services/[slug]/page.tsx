import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Shell from "../../components/Shell";
import { FaqList, SampleWork } from "../../components/widgets";
import {
  allProjects, servicePages, serviceSlugs, services, siteConfig, slugToServiceId,
  type PkgName,
} from "../../../src/data/site-data";

export function generateStaticParams() {
  return Object.values(serviceSlugs).map((slug) => ({ slug }));
}

function getService(slug: string) {
  const id = slugToServiceId[slug];
  const svc = services.find((s) => s.id === id);
  const page = id ? servicePages[id] : undefined;
  return svc && page ? { svc, page } : null;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const found = getService(slug);
  if (!found) return {};
  const url = `${siteConfig.domain}/services/${slug}`;
  return {
    title: found.page.seoTitle,
    description: found.page.seoDescription,
    alternates: { canonical: url },
    openGraph: { title: found.page.seoTitle, description: found.page.seoDescription, url, type: "website" },
  };
}

const PKGS: PkgName[] = ["Basic", "Standard", "Premium"];

export default async function ServicePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const found = getService(slug);
  if (!found) notFound();
  const { svc, page } = found;
  const samples = allProjects
    .filter((p) => page.sampleCategories.includes(p.category) && p.youtubeId)
    .slice(0, 3);
  const related = services.filter((s) => s.id !== svc.id).slice(0, 3);

  return (
    <Shell>
      <section className="page-hero">
        <p className="kicker">✚ {svc.tag} · from ${svc.prices.Basic}</p>
        <h1 className="title3d page-title">{svc.name}</h1>
        <p className="hero-sub"><b>{page.heroLine}</b> {svc.blurb}</p>
        <div className="hero-cta">
          <a className="btn btn-amber big" href={`/?service=${svc.id}#order`}>Build my order →</a>
          <a className="btn btn-line big" href="/work">See the work</a>
        </div>
        <div className="stats">
          <div className="stat"><b>${svc.prices.Basic}–${svc.prices.Premium}</b><span>Package range</span></div>
          <div className="stat"><b>{svc.packages.Standard.delivery}</b><span>Standard delivery</span></div>
          <div className="stat"><b>{svc.packages.Standard.revisions}</b><span>Standard revisions</span></div>
          <div className="stat"><b>9+</b><span>Years editing</span></div>
        </div>
      </section>

      <section className="sec">
        <div className="sec-head rv"><span className="sec-no">01</span><h2 className="title3d sm">HOW IT WORKS</h2></div>
        <div className="prose">
          {page.intro.map((p) => <p key={p.slice(0, 24)}>{p}</p>)}
        </div>
        <h3 className="sub-h">What's included</h3>
        <ul className="check-grid">
          {page.included.map((x) => <li key={x}>✓ {x}</li>)}
        </ul>
      </section>

      {samples.length > 0 && (
        <section className="sec">
          <div className="sec-head rv"><span className="sec-no">02</span><h2 className="title3d sm">SAMPLE WORK</h2>
            <p>Real projects in this style. <a className="inline-link" href="/work">See all work →</a></p></div>
          <SampleWork items={samples} />
        </section>
      )}

      <section className="sec">
        <div className="sec-head rv"><span className="sec-no">03</span><h2 className="title3d sm">PACKAGES</h2>
          <p>Straight rates. Bulk: 5+ videos −10%, 10+ videos −15% in the order builder.</p></div>
        <div className="pkg-grid">
          {PKGS.map((p) => {
            const info = svc.packages[p];
            return (
              <article className={"svc pkg-card" + (p === "Standard" ? " pkg-hot" : "")} key={p}>
                {p === "Standard" && <span className="pkg-badge">MOST PICKED</span>}
                <div className="svc-top"><span className="mono">{p.toUpperCase()}</span><span className="svc-tag">{info.duration}</span></div>
                <h3>${svc.prices[p]}</h3>
                <ul>{info.includes.map((x) => <li key={x}>✓ {x}</li>)}</ul>
                <div className="svc-meta"><span>↻ {info.revisions}</span><span>⚡ {info.delivery}</span></div>
                <a className="btn btn-amber full" href={`/?service=${svc.id}&package=${p.toLowerCase()}#order`}>Order {p} →</a>
              </article>
            );
          })}
        </div>
        <div className="pipe-small pipe-static">
          <div className="pipe-top">
            <div className="file"><i>🎬</i><div><b>your-video.mp4</b></div></div>
            <div className="clock"><div><b>24–48h</b><small>typical turnaround</small></div></div>
          </div>
          <div className="phases">
            {["Brief Received", "Editing", "Quality Check", "Delivered"].map((t, i) => (
              <div key={t} className="phase done"><div className="node">{i + 1}</div><b>{t}</b></div>
            ))}
          </div>
        </div>
      </section>

      <section className="sec">
        <div className="sec-head rv"><span className="sec-no">04</span><h2 className="title3d sm">QUESTIONS</h2></div>
        <FaqList items={page.faqs} />
      </section>

      <section className="sec">
        <div className="sec-head rv"><span className="sec-no">05</span><h2 className="title3d sm">RELATED SERVICES</h2></div>
        <div className="related-grid">
          {related.map((s) => (
            <a className="svc" key={s.id} href={`/services/${serviceSlugs[s.id]}`}>
              <div className="svc-top"><span className="mono">{s.tag}</span></div>
              <h3>{s.name}</h3><p>{s.blurb}</p>
              <div className="svc-foot"><span>from <b>${s.prices.Basic}</b></span><span className="mini-btn">View →</span></div>
            </a>
          ))}
        </div>
      </section>
    </Shell>
  );
}
