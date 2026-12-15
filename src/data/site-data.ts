// ============================================================
// JayTee Creations — editable content lives in content/ (admin panel
// edits those files; see public/admin/config.yml + README).
// This file wires content/*.json into typed exports for the site.
// Service-page SEO copy below stays in code (rarely changes).
// ============================================================
import settingsJson from "../../content/settings.json";
import projectsJson from "../../content/projects.json";
import pricingJson from "../../content/pricing.json";
import testimonialsJson from "../../content/testimonials.json";
import faqsJson from "../../content/faqs.json";

export const brand = {
  name: settingsJson.name,
  person: settingsJson.person,
  role: settingsJson.role,
  email: settingsJson.email,
  stats: settingsJson.stats,
};

export type PkgName = "Basic" | "Standard" | "Premium";
export type PackageInfo = {
  duration: string;   // length included
  delivery: string;   // delivery time
  revisions: string;  // revision rounds
  includes: string[]; // what is included
};
export type Service = {
  id: string;
  name: string;
  tag: string;
  blurb: string;
  prices: Record<PkgName, number>;
  includes: string[];
  packages: Record<PkgName, PackageInfo>;
};

export const services = pricingJson.services as unknown as Service[];

export const extras = pricingJson.extras as { id: string; name: string; price: number; per: "video" | "percent" | "order" }[];

export const bulkDiscounts = pricingJson.bulkDiscounts;

// Homepage Selected Work = projects flagged "featured" in the admin panel,
// in the order Jansher approved on the final homepage.
const HOME_ORDER = [
  "Men Sports Body Care Advert",
  "College Failing in 2025 – Magnates Media Style",
  "Iman Gadzhi Style Reel",
  "3D Laptop Commercial",
  "Political Documentary Video",
  "Burger Commercial",
  "Custom App Animation",
  "AI Story Shorts",
  "Black Hole – A Visual Breakdown",
];

export const problems = [
  { title: "Weak hook", text: "The first 3 seconds decide everything. A slow start = instant swipe." },
  { title: "Slow pacing", text: "Dead air and long pauses quietly kill watch time." },
  { title: "No captions", text: "Most people watch on mute. No captions, no message." },
  { title: "Boring B-roll", text: "Random stock footage that doesn't match the words loses trust." },
  { title: "Flat sound", text: "No music energy, no SFX — the video feels dead." },
  { title: "No clear CTA", text: "Viewers watch, enjoy… and leave without doing anything." },
];

export const anatomy = [
  { title: "The Hook", time: "0–3s", text: "A bold opening line, visual pattern-interrupt and a reason to stay. We design the first frame like a thumbnail." },
  { title: "Pacing", time: "Every cut", text: "Cuts land on beats and sentences. Nothing sits still long enough to get boring." },
  { title: "Captions", time: "Always on", text: "Animated, word-by-word captions in your brand style — readable on mute, impossible to ignore." },
  { title: "Sound Design", time: "Under everything", text: "Music, risers, whooshes and silence used on purpose. Sound is half the edit." },
  { title: "B-Roll & Motion", time: "Visual proof", text: "Every line gets a matching visual — footage, maps, charts or motion graphics, never random filler." },
  { title: "The CTA", time: "Last 5s", text: "One clear next step, on screen and in the voiceover, while attention is still high." },
];

export const testimonials = testimonialsJson.testimonials;

export const faqs = faqsJson.faqs;

// ============================================================
// FINAL SITE additions — config, service pages, full work list
// ============================================================
export const siteConfig = {
  domain: settingsJson.domain,
  whatsapp: settingsJson.whatsapp as string,
  socials: settingsJson.socials,
};

export const serviceSlugs: Record<string, string> = {
  shorts: "short-form-video-editing",
  cashcow: "faceless-cash-cow-videos",
  documentary: "documentary-video-editing",
  vox: "vox-map-animation-explainer",
  ads: "ads-and-vsl",
  aidoc: "ai-faceless-documentary",
  saas: "ai-saas-product-demo",
};
export const slugToServiceId = Object.fromEntries(
  Object.entries(serviceSlugs).map(([id, slug]) => [slug, id])
);

export type ServicePage = {
  keyword: string;
  seoTitle: string;
  seoDescription: string;
  heroLine: string;
  intro: string[];
  included: string[];
  sampleCategories: string[];
  faqs: { q: string; a: string }[];
};

export const servicePages: Record<string, ServicePage> = {
  shorts: {
    keyword: "short form video editor for coaches and creators",
    seoTitle: "Short-Form Video Editor for Coaches & Creators | JayTee Creations",
    seoDescription: "Short-form video editing for Reels, Shorts and TikTok — hook-first cuts, animated captions and sound design. From $15/video, 24–48h delivery.",
    heroLine: "Shorts people can't skip.",
    intro: [
      "A short lives or dies in the first three seconds. Every edit starts with the hook: a bold opening frame, a line that creates a question, and pacing that never gives the thumb a reason to move.",
      "Captions are animated word by word, cuts land on beats and sentences, and sound design carries the energy — so the video works on mute, in a feed, at full speed.",
    ],
    included: ["Hook-first structure (first 3 seconds engineered)", "Animated word-by-word captions in your brand style", "Punch-in zooms and pattern interrupts", "Sound design, SFX and trending audio sync", "Vertical 9:16 export, ready to post", "Revision rounds per package"],
    sampleCategories: ["Shorts & Reels", "Social Media"],
    faqs: [
      { q: "What do you need from me?", a: "Your raw talking-head or product footage, your logo/colors if you have them, and one reference short whose style you like. That's enough to start." },
      { q: "How fast will I get my short?", a: "Basic shorts land in about 24 hours, Standard in 24–48 hours. Rush delivery (+25%) moves you to the front of the queue." },
      { q: "Can you match my existing caption style?", a: "Yes — send one of your posted shorts and the caption font, colors and animation will be matched, then kept consistent across every video." },
      { q: "Do you edit in bulk?", a: "Yes, and bulk is cheaper: 5+ videos get 10% off, 10+ videos get 15% off, applied automatically in the order builder." },
    ],
  },
  cashcow: {
    keyword: "faceless cash cow video editor",
    seoTitle: "Faceless Cash Cow Video Editor for YouTube Automation | JayTee Creations",
    seoDescription: "Faceless YouTube videos with narration-matched visuals and retention pacing for cash cow / automation channels. From $15, bulk discounts available.",
    heroLine: "Faceless videos built for watch time.",
    intro: [
      "Faceless channels win on one thing: watch time. Every visual is matched to the exact line being spoken — no random stock filler, no repeated clips, no watermarked footage.",
      "Structure follows proven retention formats (countdowns, top-10s, explained stories) with titles, overlays and sound design that keep viewers to the last second.",
    ],
    included: ["Visuals matched line-by-line to your narration", "Retention pacing and chapter structure", "Titles, overlays and lower-thirds", "Background music and sound design", "Captions on request", "Thumbnail on Premium package"],
    sampleCategories: ["Faceless / Cashcow", "YouTube Video"],
    faqs: [
      { q: "Do I need to provide the voiceover?", a: "You can send your own voiceover, or a script and an AI voiceover will be generated and synced. Either way, visuals are cut to the narration." },
      { q: "Will the footage have watermarks?", a: "No. Only clean, crisp footage is used — watermarked or blurry clips never make the final cut." },
      { q: "Can you do a whole series?", a: "Yes — most faceless clients order in batches. 5+ videos get 10% off and 10+ get 15% off in the order builder." },
      { q: "What niches do you edit?", a: "History, finance, health hacks, top-10 lists, mysteries and documentary-style stories are the most common. Send your niche and a reference channel to confirm fit." },
    ],
  },
  documentary: {
    keyword: "faceless documentary video editor Magnates Media style",
    seoTitle: "Documentary Video Editor — Magnates Media Style | JayTee Creations",
    seoDescription: "Cinematic documentary editing in the Magnates Media style: bold typography, maps, motion graphics and story structure. From $30, thumbnail included on Standard+.",
    heroLine: "Documentaries with a pulse.",
    intro: [
      "A documentary is a story before it is footage. The edit is structured like a film — cold open, rising stakes, turning points — with bold typography, maps and motion graphics carrying the information.",
      "This is the Magnates Media / James Jani school of editing: fast but clear, cinematic but never slow, built so a viewer who clicks stays to the end.",
    ],
    included: ["Story-driven structure (hook, stakes, payoff)", "Bold typography and title cards", "Maps and motion graphics", "Full sound design and music scoring", "Color grade for a cinematic finish", "Thumbnail included on Standard and Premium"],
    sampleCategories: ["Documentary", "Magnates Media"],
    faqs: [
      { q: "Do you need a finished script?", a: "A script or voiceover is ideal. If you only have a topic and research notes, send them — structure can be shaped during the edit and confirmed before the full cut." },
      { q: "How long does a documentary take?", a: "A 1-minute piece is about 2 days, up to 6 minutes about 6 days, up to 12 minutes about 10 days. The exact deadline is confirmed on your invoice." },
      { q: "Can you match a reference channel's style?", a: "Yes — send the reference video. Pacing, typography and graphics will follow that school of editing while keeping your channel's own identity." },
      { q: "Is a thumbnail included?", a: "Standard and Premium packages include a thumbnail. On Basic, add one for $5 in the order builder." },
    ],
  },
  vox: {
    keyword: "Vox style map animation explainer editor",
    seoTitle: "Vox-Style Map Animation Explainer Editor | JayTee Creations",
    seoDescription: "Vox and Johnny Harris style explainer videos with animated maps, charts and clean typography. From $50, AI voiceover and captions included.",
    heroLine: "Maps that explain themselves.",
    intro: [
      "Some stories only make sense on a map. Borders draw themselves, routes light up, and data lands exactly when the voice mentions it — the Vox / Johnny Harris explainer language, built for your topic.",
      "Charts, labels and diagrams are animated in the same clean system, so a complex subject feels simple without losing accuracy.",
    ],
    included: ["Animated maps (borders, routes, regions)", "Charts, diagrams and data labels", "Clean explainer typography", "AI voiceover included", "Captions and music", "Thumbnail on Premium package"],
    sampleCategories: ["Documentary", "Motion Graphics"],
    faqs: [
      { q: "What do you need to start an explainer?", a: "Your script (or topic + key points), any data or sources you want shown, and a reference explainer if you have a style in mind." },
      { q: "Is the voiceover included?", a: "Yes, an AI voiceover is included in every package. Prefer your own voice? Send the recording and the animation will be synced to it." },
      { q: "How accurate are the maps?", a: "Borders, labels and routes are checked against your script and sources. If a detail matters for your story, flag it in the brief and it will be verified before delivery." },
      { q: "How long does it take?", a: "Up to 2 minutes is about 3 days, 5 minutes about 5 days, 10 minutes about 7 days." },
    ],
  },
  ads: {
    keyword: "direct response video ad and VSL editor",
    seoTitle: "Video Ads & VSL Editor — Direct Response | JayTee Creations",
    seoDescription: "Direct-response ads and VSLs that lead with the problem and land the offer: hook variants, pattern interrupts, CTA end cards. From $50.",
    heroLine: "Ads that sell, not just show.",
    intro: [
      "An ad has one job: move a stranger from problem to offer before they scroll. The edit leads with the pain, stacks proof, and lands one clear call to action — nothing decorative, everything earning its seconds.",
      "Hook variants let you test angles without reshooting, and captions make sure the offer lands even on mute.",
    ],
    included: ["Problem → proof → offer structure", "Hook variants for testing (Standard+)", "Pattern interrupts to hold attention", "Captions and brand end card with CTA", "Music and sound design", "Exports for Meta, TikTok and YouTube"],
    sampleCategories: ["Advertisement", "Social Media"],
    faqs: [
      { q: "What footage do you need?", a: "Product shots, UGC clips, testimonials — whatever you have. Send a drive link and the strongest moments will be structured into the ad." },
      { q: "Can I test different hooks?", a: "Yes. Standard includes one extra hook variant, Premium includes three, so you can A/B test the opening without a new edit." },
      { q: "Which platforms are exports sized for?", a: "Tell me where the ad runs — Meta, TikTok, YouTube — and exports are sized for those placements (9:16, 1:1 or 16:9)." },
      { q: "How fast can an ad be ready?", a: "A 60-second ad is about 3 days; rush delivery (+25%) is available when a launch date is fixed." },
    ],
  },
  aidoc: {
    keyword: "AI faceless documentary video editor history",
    seoTitle: "AI Faceless Documentary Editor — History & Stories | JayTee Creations",
    seoDescription: "AI-generated visuals edited into faceless documentary stories with voiceover sync, captions and music. History and story verticals. From $30.",
    heroLine: "AI visuals, documentary soul.",
    intro: [
      "AI can generate a scene; it cannot tell a story. Scenes are generated for the exact beat being narrated, then edited with documentary pacing, voiceover sync and sound design so the film feels directed, not assembled.",
      "History is the flagship vertical — empires rising, cities falling — with the same treatment available for mysteries, biographies and story channels.",
    ],
    included: ["AI scene generation matched to narration", "AI narration or sync to your voiceover", "Documentary story pacing", "Captions and cinematic music", "Consistent visual style across scenes", "Thumbnail + 1 Short cut on Premium"],
    sampleCategories: ["AI Content", "Documentary"],
    faqs: [
      { q: "Do I need to generate the AI clips myself?", a: "No — scenes are generated and edited end to end. You approve the story direction, the film arrives finished." },
      { q: "Will characters look consistent?", a: "Style and character references are locked per video so scenes feel like one film, not a slideshow of unrelated generations." },
      { q: "What length works best?", a: "5–15 minutes is the sweet spot for AI documentaries. Packages cover up to 5, 10 and 15 minutes." },
      { q: "Can I get a Short from the same video?", a: "Premium includes one Short cut from the documentary. Extra cuts can be added as short-form videos in the order builder." },
    ],
  },
  saas: {
    keyword: "AI SaaS product demo explainer video editor",
    seoTitle: "AI SaaS & Product Demo Explainer Editor | JayTee Creations",
    seoDescription: "SaaS and product demo explainers that show your product in action: UI animation, screen mockups, benefit-led flow. From $30, fast delivery.",
    heroLine: "Demos people actually finish.",
    intro: [
      "A product demo fails when it tours features instead of selling outcomes. The edit follows the user's win: problem, click, result — with clean UI animation and zooms that guide the eye.",
      "Screen recordings, mockups and motion graphics are blended in your branding, with voiceover and captions so the demo works on a landing page, in an ad, or in a sales deck.",
    ],
    included: ["UI animation and screen mockups", "Benefit-led script flow", "Clean zooms that guide the eye", "AI voiceover (Standard+) or your recording", "Your branding, colors and logo", "Captions and music"],
    sampleCategories: ["Motion Graphics", "Animation"],
    faqs: [
      { q: "What do you need from me?", a: "A screen recording of your product (or access to record one), your logo/colors, and the one outcome the demo must sell." },
      { q: "Can you help with the script?", a: "Premium includes script help — a tight benefit-led flow written around your product's strongest moment." },
      { q: "Where can I use the demo?", a: "Landing pages, Product Hunt launches, ads and sales calls. Exports are sized for wherever it will live." },
      { q: "How fast is delivery?", a: "30-second demos in about 2 days, 60 seconds in 3, up to 2 minutes in 5." },
    ],
  },
};

export type Project = {
  title: string;
  category: string;
  homeCategory?: string;
  client: string;
  youtubeId: string | null; // null = embed not found on Framer page text; TODO confirm
  thumbnail?: string; // uploaded image path; empty = auto YouTube thumbnail
  featured?: boolean;
  description: string;
};
// All 28 projects from jaytee.framer.website/projects (pulled Dec 15, 2026),
// now stored in content/projects.json and editable in the admin panel.
// 22 have confirmed YouTube IDs; 6 embeds were not in the fetched page text.
export const allProjects: Project[] = (projectsJson.projects as any[]).map((p) => ({
  ...p,
  youtubeId: p.youtubeId ? p.youtubeId : null,
}));

export const projects = HOME_ORDER
  .map((t) => allProjects.find((p) => p.title === t))
  .filter((p): p is Project => Boolean(p))
  .map((p) => ({
    title: p.title,
    category: p.homeCategory || p.category,
    client: p.client,
    description: p.description,
    img: p.thumbnail || (p.youtubeId ? `https://i.ytimg.com/vi/${p.youtubeId}/hqdefault.jpg` : ""),
    video: p.youtubeId ? `https://www.youtube.com/watch?v=${p.youtubeId}` : "",
    youtubeId: p.youtubeId,
  }));

export const tools = {
  main: ["After Effects", "DaVinci Resolve", "Premiere Pro", "CapCut", "Photoshop", "Audition"],
  ai: ["Higgsfield", "Runway", "Kling AI", "Google Flow", "Seedance", "ElevenLabs", "Midjourney"],
};

export const expandedFaqs = faqsJson.expandedFaqs;
