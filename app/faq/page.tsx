import type { Metadata } from "next";
import Shell from "../components/Shell";
import { FaqList } from "../components/widgets";
import { expandedFaqs, siteConfig } from "../../src/data/site-data";

export const metadata: Metadata = {
  title: "FAQ — Pricing, Delivery, Revisions, Payment | JayTee Creations",
  description: "How ordering, pricing, delivery times, revisions and payment work at JayTee Creations. 50% advance, bulk discounts, 24–48h shorts.",
  alternates: { canonical: `${siteConfig.domain}/faq` },
  openGraph: { title: "FAQ | JayTee Creations", description: "Pricing, delivery, revisions and payment — in plain English.", url: `${siteConfig.domain}/faq` },
};

export default function FaqPage() {
  return (
    <Shell>
      <section className="page-hero">
        <p className="kicker">✚ FAQ</p>
        <h1 className="title3d page-title">QUESTIONS,<br /><span className="amber">ANSWERED</span></h1>
        <p className="hero-sub">The fine print, in plain English. Still unsure? <a className="inline-link" href="/contact">Ask directly →</a></p>
      </section>
      <section className="sec">
        <FaqList items={expandedFaqs} />
      </section>
    </Shell>
  );
}
