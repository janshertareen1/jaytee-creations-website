import type { Metadata } from "next";
import Shell from "../components/Shell";
import { ContactForm } from "../components/widgets";
import { brand, siteConfig } from "../../src/data/site-data";

export const metadata: Metadata = {
  title: "Contact — Start a Project or Book a Call | JayTee Creations",
  description: "Start a video editing project or book a call with Jansher Tareen. Send your footage link, budget and deadline — reply within a day.",
  alternates: { canonical: `${siteConfig.domain}/contact` },
  openGraph: { title: "Contact | JayTee Creations", description: "Start a project or book a call — shorts, documentaries, explainers, ads and AI demos.", url: `${siteConfig.domain}/contact` },
};

export default function ContactPage() {
  return (
    <Shell>
      <section className="page-hero">
        <p className="kicker">✚ Contact</p>
        <h1 className="title3d page-title">LET'S MAKE<br /><span className="amber">IT UNSKIPPABLE</span></h1>
        <p className="hero-sub">Tell me about the video — or book a call and we'll plan it together. Prefer the order builder? <a className="inline-link" href="/#order">Build your order with live pricing →</a></p>
      </section>
      <section className="sec">
        <div className="contact-grid">
          <ContactForm />
          <aside className="panel contact-side">
            <p className="mono-label">DIRECT</p>
            <p><b>Email</b><br /><a className="inline-link" href={`mailto:${brand.email}`}>{brand.email}</a></p>
            {siteConfig.socials.map((s) => (
              <p key={s.name}><b>{s.name}</b><br /><a className="inline-link" href={s.url} target="_blank" rel="noreferrer">{s.handle}</a></p>
            ))}
            {siteConfig.whatsapp ? (
              <p><b>WhatsApp</b><br /><a className="inline-link" href={`https://wa.me/${siteConfig.whatsapp}`} target="_blank" rel="noreferrer">Chat on WhatsApp</a></p>
            ) : null}
            <p className="fine">Working hours: Mon–Sat, Pakistan time (GMT+5). Shorts turnaround 24–48h once footage and advance are in.</p>
            <a className="btn btn-amber full" href="/#order">Start a Project</a>
            <a className="btn btn-line full" href="/work">See the work first</a>
          </aside>
        </div>
      </section>
    </Shell>
  );
}
