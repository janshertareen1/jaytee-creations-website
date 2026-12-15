import type { Metadata } from "next";
import Shell from "../components/Shell";
import { brand, siteConfig } from "../../src/data/site-data";

export const metadata: Metadata = {
  title: "Privacy Policy | JayTee Creations",
  description: "What JayTee Creations collects when you enquire or order, and how it is used. No selling of personal data, ever.",
  alternates: { canonical: `${siteConfig.domain}/privacy` },
};

export default function PrivacyPage() {
  return (
    <Shell>
      <section className="page-hero">
        <p className="kicker">✚ Privacy</p>
        <h1 className="title3d page-title">PRIVACY<br /><span className="amber">POLICY</span></h1>
      </section>
      <section className="sec"><div className="prose">
        <h3>What is collected</h3>
        <p>When you contact or order, JayTee Creations receives the details you send: your name, email, project information and footage links. This site itself sets no advertising cookies; your day/night theme choice is stored only in your own browser.</p>
        <h3>How it is used</h3>
        <p>Your details are used only to reply to your enquiry, prepare your invoice, deliver your video and provide support. Personal data is never sold or shared with third parties for marketing.</p>
        <h3>Your footage</h3>
        <p>Footage and project files you share are used only for your project. They are kept for a reasonable period after delivery in case revisions are needed, then deleted. Ask any time and they will be deleted sooner.</p>
        <h3>Analytics</h3>
        <p>If analytics are added later (for example Google Analytics), this page will be updated to say what is measured. Aggregate, anonymous traffic statistics only — never personal profiles.</p>
        <h3>Contact</h3>
        <p>Privacy questions or data deletion requests: <a className="inline-link" href={`mailto:${brand.email}`}>{brand.email}</a></p>
      </div></section>
    </Shell>
  );
}
