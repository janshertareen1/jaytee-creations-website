"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { brand, services, projects, allProjects, testimonials, faqs, serviceSlugs, type PkgName } from "../src/data/site-data";
import { VideoCard, VideoModal, type VideoItem } from "./components/widgets";
import { WhatsAppFloat, ToolsDropdown, ToolsMobileSection } from "./components/Shell";

const money = (n: number) => "$" + (Number.isInteger(n) ? n.toLocaleString() : n.toFixed(2));

// Estimated delivery scales with quantity: per-video time x qty
// (1 video 2 days -> 2 videos 4 days -> 3 videos 6 days).
// Keep in sync with scaleDelivery() in netlify/functions/order.mjs,
// which recomputes the same value server-side for the invoice PDF.
function scaleDelivery(delivery: string, qty: number): string {
  if (qty <= 1) return delivery;
  const suffix = delivery.includes("·") ? " ·" + delivery.split("·")[1] : "";
  const core = delivery.split("·")[0].trim();
  const fmtDays = (d: number) => `${d} day${d === 1 ? "" : "s"}`;
  const range = core.match(/^(\d+)\s*[–-]\s*(\d+)\s*hours?$/i);
  if (range) {
    const lo = (+range[1] * qty) / 24, hi = (+range[2] * qty) / 24;
    return `${lo}–${hi} days${suffix}`;
  }
  const hours = core.match(/^(\d+)\s*hours?$/i);
  if (hours) {
    const h = +hours[1] * qty;
    return (h >= 48 ? fmtDays(h / 24) : `${h} hours`) + suffix;
  }
  const days = core.match(/^(\d+)\s*days?$/i);
  if (days) return fmtDays(+days[1] * qty) + suffix;
  return delivery;
}

function useParallax(ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const onMove = (e: MouseEvent) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        el.querySelectorAll<HTMLElement>("[data-depth]").forEach((n) => {
          const d = parseFloat(n.dataset.depth || "0");
          n.style.transform = `translate(${(-x * d).toFixed(1)}px, ${(-y * d).toFixed(1)}px)`;
        });
      });
    };
    el.addEventListener("mousemove", onMove);
    return () => { el.removeEventListener("mousemove", onMove); cancelAnimationFrame(raf); };
  }, [ref]);
}

function useReveal() {
  // No dep array: re-observe after every render so elements mounted later
  // (e.g. Selected Work cards after a category filter click) still reveal.
  // The old mount-only observer left re-rendered .rv cards at opacity:0 —
  // projects "disappeared" after a few category clicks.
  useEffect(() => {
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && e.target.classList.add("in")),
      { threshold: 0.1 }
    );
    document.querySelectorAll(".rv:not(.in)").forEach((n) => io.observe(n));
    return () => io.disconnect();
  });
}

/* ---------- hero rotating word ---------- */
const HERO_WORDS = ["SHORTS", "DOCS", "MAPS", "ADS", "AI FILMS", "EXPLAINERS"];

/* ---------- hook analyzer data ---------- */
const SCORE_LABELS = ["Curiosity", "Clarity", "Stakes"];
const REWRITE_STYLES = ["Curiosity", "Direct", "Story"];
const HOOKS = [
  { weak: "Hi guys, welcome back to my channel. Today we will talk about money.",
    scores: [18, 42, 10, 15, 12], fixed: [92, 88, 90, 86, 84],
    verdict: "Greeting + topic announcement. Zero reason to stay.",
    rewrites: ["Your salary is leaking $400 every month — and you can't see the hole.",
               "Stop budgeting. Fix this one leak and keep $400 a month.",
               "He earned $5,000 a month and still went broke. Here's the leak."] },
  { weak: "In this video, I will show you how to edit videos step by step.",
    scores: [22, 55, 14, 20, 18], fixed: [90, 91, 86, 88, 85],
    verdict: "Describes the video instead of promising a result.",
    rewrites: ["Your first 3 seconds are killing your views. Fix this one cut.",
               "Cut this. Your retention doubles by tonight.",
               "Two editors, same footage. One got 40 views, one got 400K."] },
  { weak: "This is a documentary about a very famous company and its history.",
    scores: [26, 48, 18, 12, 20], fixed: [94, 89, 93, 95, 90],
    verdict: "No stakes, no mystery, no number to anchor curiosity.",
    rewrites: ["This company lost $2 billion in 11 days — and nobody noticed.",
               "The biggest company on Earth almost died in one week.",
               "In 1997, one meeting saved a company worth $3 trillion today."] },
  { weak: "Please watch till the end, it gets really interesting later on.",
    scores: [15, 38, 8, 10, 25], fixed: [88, 85, 84, 80, 92],
    verdict: "Begging for watch time signals the start is boring.",
    rewrites: ["The last step is the one 90% of people get wrong.",
               "Skip the end and this whole trick stops working.",
               "Everyone quits at step 4. Step 5 is where the money is."] },
  { weak: "Hello everyone, today I am going to tell you about my morning routine.",
    scores: [20, 50, 9, 18, 14], fixed: [89, 90, 82, 87, 83],
    verdict: "A routine is not a promise. Where is the viewer's win?",
    rewrites: ["I wake up at 4 AM and it made me $10K richer. Here's why.",
               "Your morning is why you're tired by noon. Fix 3 things.",
               "One habit before 7 AM changed my whole business."] },
  { weak: "This video is about a small village where something happened long ago.",
    scores: [30, 44, 16, 8, 22], fixed: [95, 87, 91, 93, 89],
    verdict: "“Something happened” hides the only interesting part.",
    rewrites: ["In 1947, this village vanished from every map. On purpose.",
               "Nobody in this village has slept past 3 AM in 80 years.",
               "A stranger arrived in 1962. The village still won't say his name."] },
];

const MAIN_TOOLS = [
  { name: "After Effects", role: "Motion graphics · VFX · maps" },
  { name: "DaVinci Resolve", role: "Colour grade · finishing" },
  { name: "Premiere Pro", role: "Fast narrative cuts" },
  { name: "CapCut", role: "Shorts · captions · trends" },
  { name: "Photoshop", role: "Thumbnails · posters" },
  { name: "Audition", role: "Voice cleanup · mix" },
];
const AI_TOOLS = [
  { name: "Higgsfield", role: "AI video for big projects" },
  { name: "Runway", role: "AI scenes & effects" },
  { name: "Kling AI", role: "Cinematic AI clips" },
  { name: "Google Flow", role: "AI filmmaking shots" },
  { name: "Seedance", role: "Long AI takes · style lock" },
  { name: "ElevenLabs", role: "AI voiceover" },
  { name: "Midjourney", role: "Key art · concepts" },
];

/* V7 pipeline phases, same behavior */
const PHASES = [
  { g: "✉", t: "Brief Received", s: "footage + style notes" },
  { g: "✂", t: "Editing", s: "hook, pacing, captions" },
  { g: "◎", t: "Quality Check", s: "every second reviewed" },
  { g: "✓", t: "Delivered", s: "ready to post, 24–48h" },
];

/* draggable constant-motion lane (hold + drag to scrub, momentum on release) */
function DragLane({ items, reverse, ai }: { items: typeof MAIN_TOOLS; reverse?: boolean; ai?: boolean }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const state = useRef({ off: 0, vel: 0, drag: false, lastX: 0, lastT: 0, hover: false });
  useEffect(() => {
    const track = trackRef.current; if (!track) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const base = reduced ? 0 : (reverse ? -34 : 30); // px per second, gentle idle drift
    let raf = 0, prev = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - prev) / 1000); prev = now;
      const st = state.current;
      if (!st.drag) {
        const target = st.hover ? 0 : base;
        st.vel += (target - st.vel) * Math.min(1, dt * 2.2); // momentum eases back to idle
        st.off += st.vel * dt;
      }
      const half = track.scrollWidth / 2;
      if (half > 0) {
        let x = -((st.off % half) + half) % half;
        track.style.transform = `translateX(${x.toFixed(1)}px)`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [reverse]);
  const down = (e: React.PointerEvent) => {
    const st = state.current;
    st.drag = true; st.lastX = e.clientX; st.lastT = performance.now(); st.vel = 0;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const move = (e: React.PointerEvent) => {
    const st = state.current; if (!st.drag) return;
    const now = performance.now(), dx = e.clientX - st.lastX;
    st.off -= dx;
    const dt = Math.max(1, now - st.lastT) / 1000;
    st.vel = -dx / dt; // fling velocity
    st.lastX = e.clientX; st.lastT = now;
  };
  const up = () => { state.current.drag = false; };
  return (
    <div className="lane drag-lane" role="group" aria-label="Tools — drag to explore"
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
      onMouseEnter={() => (state.current.hover = true)} onMouseLeave={() => (state.current.hover = false)}>
      <div className="lane-track drag-track" ref={trackRef}>
        {[0, 1].map((half) => (
          <div className="lane-group" key={half} aria-hidden={half === 1}>
            {items.map((t, i) => (
              <div className={"tool-card" + (ai ? " ai" : " main")} key={i}><b>{ai ? "✦ " : ""}{t.name}</b><span>{t.role}</span></div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

const DUST = [
  { left: 4, size: 3, op: .35, dur: 26, delay: -4 }, { left: 11, size: 2, op: .5, dur: 32, delay: -18 },
  { left: 19, size: 4, op: .3, dur: 24, delay: -9 }, { left: 27, size: 2, op: .45, dur: 36, delay: -22 },
  { left: 36, size: 3, op: .4, dur: 28, delay: -2 }, { left: 45, size: 2, op: .55, dur: 30, delay: -14 },
  { left: 54, size: 3, op: .32, dur: 25, delay: -20 }, { left: 63, size: 2, op: .5, dur: 34, delay: -7 },
  { left: 71, size: 4, op: .28, dur: 27, delay: -16 }, { left: 79, size: 2, op: .48, dur: 31, delay: -11 },
  { left: 87, size: 3, op: .38, dur: 29, delay: -25 }, { left: 94, size: 2, op: .52, dur: 33, delay: -6 },
];

/* small theme shapes rising with the dots (dots count unchanged) */
const FLOATERS = [
  { kind: "play", left: 7, size: 11, op: .30, dur: 38, delay: -12 },
  { kind: "spark", left: 23, size: 12, op: .34, dur: 34, delay: -26 },
  { kind: "plus", left: 41, size: 11, op: .28, dur: 42, delay: -6 },
  { kind: "frame", left: 58, size: 15, op: .26, dur: 40, delay: -20 },
  { kind: "spark", left: 74, size: 10, op: .32, dur: 36, delay: -16 },
  { kind: "play", left: 90, size: 10, op: .30, dur: 44, delay: -30 },
  { kind: "plus", left: 15, size: 9, op: .24, dur: 46, delay: -34 },
  { kind: "frame", left: 83, size: 13, op: .24, dur: 48, delay: -10 },
];
const FLOATER_GLYPH: Record<string, string> = { play: "▶", spark: "✦", plus: "✚", frame: "" };

export default function Home() {
  useReveal();
  const heroRef = useRef<HTMLElement>(null);
  const wallRef = useRef<HTMLElement>(null);
  useParallax(heroRef); useParallax(wallRef);

  /* hero word swap */
  const [wordIdx, setWordIdx] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => {
      if (!document.hidden) setWordIdx((i) => (i + 1) % HERO_WORDS.length);
    }, 2300);
    return () => clearInterval(id);
  }, []);

  const [showFloat, setShowFloat] = useState(false);
  useEffect(() => {
    const on = () => setShowFloat(window.scrollY > 500);
    on(); window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  const cats = ["All", ...Array.from(new Set(projects.map((p) => p.category)))];
  const [cat, setCat] = useState("All");
  const shown = cat === "All" ? projects : projects.filter((p) => p.category === cat);
  const [openVideo, setOpenVideo] = useState<VideoItem | null>(null);
  const toVideoItem = (p: (typeof projects)[number]): VideoItem => ({
    title: p.title, category: p.category, client: p.client, img: p.img, description: p.description,
    youtubeId: p.video.match(/[?&]v=([A-Za-z0-9_-]{11})/)?.[1] ?? null,
  });

  /* services package selection (default Standard) */
  const [svcPkg, setSvcPkg] = useState<Record<string, PkgName>>(
    () => Object.fromEntries(services.map((s) => [s.id, "Standard" as PkgName]))
  );

  /* hook analyzer */
  const [hookIdx, setHookIdx] = useState(0);
  const [custom, setCustom] = useState("");
  const [analyzed, setAnalyzed] = useState(false);
  const [styleIdx, setStyleIdx] = useState(0);
  const [copied, setCopied] = useState(false);
  const hook = HOOKS[hookIdx];
  const isCustom = custom.trim().length > 0;
  const customScores = useMemo(() => {
    const t = custom.trim();
    if (!t) return null;
    const words = t.split(/\s+/).length;
    const hasNum = /\d/.test(t), hasQ = /\?/.test(t), hasYou = /\b(you|your)\b/i.test(t);
    const greet = /(hi guys|hello everyone|welcome|in this video|today (we|i) (will|am))/i.test(t);
    const curiosity = Math.min(95, 18 + (hasNum ? 28 : 0) + (hasQ ? 18 : 0) + (/(secret|never|wrong|stop|why|how|nobody|vanish)/i.test(t) ? 26 : 0) - (greet ? 10 : 0));
    const clarity = Math.max(12, Math.min(95, 100 - Math.max(0, words - 12) * 6 - (greet ? 35 : 0)));
    const stakes = Math.min(95, 10 + (/\$|\d+%/.test(t) ? 38 : hasNum ? 20 : 0) + (hasYou ? 25 : 0) + (/(lose|kill|fail|grow|money|views|broke|rich)/i.test(t) ? 22 : 0));
    return [curiosity, clarity, stakes].map((n) => Math.max(5, Math.round(n)));
  }, [custom]);
  const scores = (isCustom && customScores ? customScores : hook.scores).slice(0, 3);
  const overall = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
  const grade = overall >= 75 ? "STRONG HOOK" : overall >= 45 ? "NEEDS WORK" : "SWIPE RISK";
  const customRewrites = useMemo(() => {
    const t = custom.trim().replace(/^(hi guys|hello everyone|welcome back)[^a-z0-9]*/i, "");
    const topic = t.split(/\s+/).slice(0, 6).join(" ").replace(/[.!?]+$/, "") || "this";
    return [
      `Nobody talks about this side of ${topic} — and it changes everything.`,
      `Stop. ${topic.charAt(0).toUpperCase() + topic.slice(1)} is costing you more than you think.`,
      `It started with ${topic}. It ended somewhere nobody expected.`,
    ];
  }, [custom]);
  const rewrites = isCustom ? customRewrites : hook.rewrites;
  const copyRewrite = async () => {
    const text = rewrites[styleIdx];
    try { await navigator.clipboard.writeText(text); }
    catch {
      const ta = document.createElement("textarea");
      ta.value = text; document.body.appendChild(ta); ta.select();
      document.execCommand("copy"); ta.remove();
    }
    setCopied(true); setTimeout(() => setCopied(false), 1600);
  };
  const pickHook = (i: number) => { setHookIdx(i); setCustom(""); setAnalyzed(false); setStyleIdx(0); };

  /* order — two linked boxes */
  const [oService, setOService] = useState("documentary");
  const [oTier, setOTier] = useState<PkgName>("Standard"); // length tier = package duration
  const [invoiceNo, setInvoiceNo] = useState<string | null>(null);
  const [client, setClient] = useState({ name: "", email: "", whatsapp: "", country: "", footage: "", deadline: "", note: "", website: "" });
  const [orderState, setOrderState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [orderMsg, setOrderMsg] = useState("");
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  useEffect(() => {
    // Preselect BOTH service and package tier, e.g. a service page's
    // "Order Premium" arrives as /?service=documentary&package=premium#order
    const pick = (service: string | null, pkg: string | null) => {
      if (service && services.some((x) => x.id === service)) setOService(service);
      const match = (["Basic", "Standard", "Premium"] as PkgName[])
        .find((p) => p.toLowerCase() === (pkg || "").toLowerCase());
      if (match) setOTier(match);
      setInvoiceNo(null);
    };
    const q = new URLSearchParams(window.location.search);
    pick(q.get("service"), q.get("package"));
    // preview bundle (hash routing) preselects via event instead of query string
    const onPick = (e: Event) => {
      const d = (e as CustomEvent<string | { service?: string; package?: string }>).detail;
      if (typeof d === "string") pick(d, null);
      else pick(d?.service ?? null, d?.package ?? null);
    };
    window.addEventListener("jaytee-preselect-service", onPick);
    return () => window.removeEventListener("jaytee-preselect-service", onPick);
  }, []);
  const [qty, setQty] = useState(1);
  const [thumb, setThumb] = useState(false);
  const [rush, setRush] = useState(false);
  const [source, setSource] = useState(false);
  const oSvc = services.find((s) => s.id === oService)!;
  const oPkgInfo = oSvc.packages[oTier];
  const unit = oSvc.prices[oTier];
  const editingSubtotal = unit * qty;
  const bulkBase = editingSubtotal;
  const bulkOff = qty >= 10 ? 0.15 : qty >= 5 ? 0.1 : 0;
  const bulkAmt = bulkBase * bulkOff;
  const thumbAmt = thumb ? 5 * qty : 0;
  const sourceAmt = source ? 15 : 0;
  const rushAmt = rush ? (bulkBase - bulkAmt) * 0.25 : 0;
  const total = bulkBase - bulkAmt + thumbAmt + sourceAmt + rushAmt;
  const touch = () => { setInvoiceNo(null); setOrderState("idle"); setPdfUrl(null); };
  const jumpOrder = (id: string, pkg: PkgName) => {
    setOService(id); setOTier(pkg); setInvoiceNo(null);
    document.getElementById("order")?.scrollIntoView({ behavior: "smooth" });
  };
  const placeOrder = async () => {
    if (!client.name.trim()) { setOrderState("error"); setOrderMsg("Please enter your name in Your Details."); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(client.email.trim())) { setOrderState("error"); setOrderMsg("Please enter a valid email address."); return; }
    setOrderState("sending"); setOrderMsg("");
    try {
      const res = await fetch("/.netlify/functions/order", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ service: oService, package: oTier, quantity: qty,
          thumbnail: thumb, rush, sourceFiles: source, ...client }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error(data.error || "Something went wrong. Please try again or WhatsApp us.");
      setInvoiceNo(data.invoiceNo);
      if (data.pdfBase64) {
        const bytes = Uint8Array.from(atob(data.pdfBase64), (c) => c.charCodeAt(0));
        setPdfUrl(URL.createObjectURL(new Blob([bytes], { type: "application/pdf" })));
      }
      setOrderState("done");
      setOrderMsg(data.warning || "Invoice emailed to you — check your inbox (and spam folder).");
    } catch (e) {
      setOrderState("error");
      setOrderMsg(e instanceof Error ? e.message : "Something went wrong. Please try again or WhatsApp us.");
    }
  };

  const [phase, setPhase] = useState(1);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setPhase(3); return; }
    const t = setInterval(() => setPhase((p) => (p + 1) % 4), 2100);
    return () => clearInterval(t);
  }, []);
  const ringC = 2 * Math.PI * 26;
  const [openFaq, setOpenFaq] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);

  const [theme, setTheme] = useState<"light" | "dark">("light");
  useEffect(() => {
    // Re-assert the saved choice on mount so it survives page changes.
    let saved: string | null = null;
    try { saved = localStorage.getItem("jaytee-theme"); } catch {}
    if (saved !== "dark" && saved !== "light") {
      const m = document.cookie.match(/(?:^|; )jaytee-theme=(dark|light)/);
      saved = m ? m[1] : null;
    }
    const current = saved === "dark" || saved === "light"
      ? saved
      : (document.documentElement.dataset.theme === "dark" ? "dark" : "light");
    document.documentElement.dataset.theme = current;
    document.documentElement.style.colorScheme = current;
    setTheme(current);
  }, []);
  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    document.documentElement.style.colorScheme = next;
    try { localStorage.setItem("jaytee-theme", next); } catch {}
    document.cookie = `jaytee-theme=${next}; path=/; max-age=31536000; SameSite=Lax`;
  };

  const navLinks: [string, string][] = [
    ["#services", "Services"], ["/work", "Work"], ["/about", "About"], ["/blog", "Blog"],
  ];

  return (
    <main>
      <div className="dust-layer" aria-hidden="true">
        {DUST.map((d, i) => (
          <span key={i} className="dust" style={{ left: d.left + "%", width: d.size, height: d.size, opacity: d.op, animationDuration: d.dur + "s", animationDelay: d.delay + "s" }} />
        ))}
        {FLOATERS.map((f, i) => (
          <span key={"f" + i} className={"floater floater-" + f.kind} style={{ left: f.left + "%", fontSize: f.size, width: f.kind === "frame" ? f.size : undefined, height: f.kind === "frame" ? Math.round(f.size * 0.72) : undefined, opacity: f.op, animationDuration: f.dur + "s", animationDelay: f.delay + "s" }}>{FLOATER_GLYPH[f.kind]}</span>
        ))}
      </div>
      <header className={"hdr" + (showFloat ? " hdr-scrolled" : "")}>
        <a className="logo" href="/"><img className="logo-mark-img" src="/logo.svg" alt="JayTee Creations logo" width={40} height={40} /><span>JayTee Creations<small>VIDEO EDITING STUDIO</small></span></a>
        <nav>{navLinks.map(([h, l]) => <a key={h} href={h}>{l}</a>)}<ToolsDropdown /><a href="/contact">Contact</a></nav>
        <div className="hdr-actions">
        <button className="theme-btn" onClick={toggleTheme}
          aria-label={theme === "dark" ? "Switch to day mode" : "Switch to night mode"}
          aria-pressed={theme === "dark"}
          title={theme === "dark" ? "Day mode" : "Night mode"}>
          <span className="sun" aria-hidden="true">☀️</span>
          <span className="moon" aria-hidden="true">🌙</span>
        </button>
        <div className="hdr-book" aria-hidden={showFloat}>
          <a className="btn btn-ghost" href="/contact" tabIndex={showFloat ? -1 : 0}>Book a Call</a>
        </div>
        <a className="btn btn-amber hdr-order" href="#order">Order Now</a>
        <button className="burger" aria-label="Menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? "✕" : "☰"}</button>
        </div>
      </header>
      {menuOpen && (
        <nav className="mobile-menu">
          {navLinks.map(([h, l]) => <a key={h} href={h} onClick={() => setMenuOpen(false)}>{l}</a>)}
          <ToolsMobileSection onNavigate={() => setMenuOpen(false)} />
          <a href="/contact" onClick={() => setMenuOpen(false)}>Contact</a>
          <a href="/contact" onClick={() => setMenuOpen(false)}>Book a Call</a>
          <a className="menu-order" href="#order" onClick={() => setMenuOpen(false)}>Order Now →</a>
        </nav>
      )}

      {/* ===== HERO ===== */}
      <section className="hero" id="top" ref={heroRef}>
        <div className="hero-inner">
          <p className="kicker rv">✚ {brand.person} — {brand.role}</p>
          <h1 className="title3d rv" aria-label="I make shorts, docs, maps, ads and AI films people can't skip">
            <span className="hero-line">I MAKE</span>
            <span className="hero-line hero-word-wrap" aria-hidden="true">
              <span className="hero-word amber" key={wordIdx}>{HERO_WORDS[wordIdx]}</span>
            </span>
            <span className="hero-line hero-line-people">PEOPLE</span>
            <span className="hero-line hero-line-skip">CAN'T SKIP<span className="amber">.</span></span>
          </h1>
          <p className="hero-sub rv">Shorts, faceless documentaries, Vox-style map explainers, ads and AI demos — engineered frame by frame for watch time, not guesswork.</p>
          <div className="hero-cta rv">
            <a className="btn btn-amber big" href="#order">Start a Project →</a>
            <a className="btn btn-line big" href="/work">See the Work</a>
          </div>
          <div className="stats rv">
            {brand.stats.map((s) => (
              <div className="stat" key={s.label}><b>{s.value}</b><span>{s.label}</span></div>
            ))}
          </div>
        </div>
        <div className="chip-float cf1" data-depth="26">HOOK ≤ 3.0s ✓</div>
        <div className="chip-float cf2" data-depth="16">CAPTIONS: WORD-BY-WORD</div>
        <div className="chip-float cf3" data-depth="34">RETENTION +38%</div>
        <div className="chip-float cf4" data-depth="12">24–48H DELIVERY</div>
        <div className="stamp" data-depth="20">APPROVED<br />FOR EDIT</div>
      </section>

      <div className="marquee" aria-hidden="true"><div className="marquee-track">
        {Array(2).fill(0).map((_, i) => <span key={i}>{"SHORTS ✚ DOCUMENTARY ✚ VOX / MAPS ✚ ADS & VSL ✚ FACELESS ✚ AI DEMOS ✚ ".repeat(2)}</span>)}
      </div></div>

      {/* ===== 01 EDIT BAY ===== */}
      <section className="sec sec-plain" id="suite" ref={wallRef}>
        <div className="sec-head rv"><span className="sec-no">01</span><h2 className="title3d sm">THE EDIT BAY</h2></div>
        <div className="wall rv">
          <div className="monitor side" data-depth="10">
            <div className="mon-bar"><i /><i /><i /><span>PROJECT BIN</span></div>
            <div className="bin">{["A-roll_01.mp4", "B-roll_city.mp4", "map_anim_v3.mov", "VO_final.wav", "sfx_whoosh.wav", "thumb_v2.png"].map((f) => <div key={f} className="bin-row">▸ {f}</div>)}</div>
          </div>
          <div className="monitor main-mon" data-depth="4">
            <div className="mon-bar"><i /><i /><i /><span>PROGRAM — SEQUENCE 01</span><span className="rec">● REC</span></div>
            <div className="program">
              <div className="prog-play">▶</div>
              <div className="prog-caption">“your first <b>3 seconds</b> decide everything”</div>
              <div className="safe-frame" />
            </div>
            <div className="timeline">
              <div className="tl-row"><span>V2</span>{[18, 26, 14, 30].map((w, i) => <i key={i} className="clip c2" style={{ width: w + "%" }} />)}</div>
              <div className="tl-row"><span>V1</span>{[30, 20, 34].map((w, i) => <i key={i} className="clip c1" style={{ width: w + "%" }} />)}</div>
              <div className="tl-row"><span>A1</span><div className="wave">{Array.from({ length: 42 }).map((_, i) => <i key={i} style={{ height: 20 + ((i * 37) % 70) + "%" }} />)}</div></div>
              <div className="playhead" />
            </div>
          </div>
          <div className="monitor side" data-depth="10">
            <div className="mon-bar"><i /><i /><i /><span>EFFECTS</span></div>
            <div className="fx">{["Zoom punch-in", "Caption pop", "Map draw-on", "Speed ramp", "Glow title", "SFX hit"].map((f) => <span key={f} className="fx-chip">{f}</span>)}</div>
            <div className="meters"><span>AUDIO LEVELS</span><div className="meter"><i className="m1" /></div><div className="meter"><i className="m2" /></div></div>
          </div>
          <div className="float-panel fp1" data-depth="30">RETENTION<b>▂▅▇█ 82%</b></div>
          <div className="float-panel fp2" data-depth="38">EXPORT<b>4K · H.264 ✓</b></div>
          <div className="float-panel fp3" data-depth="24">COLOR<b>◐ GRADE ON</b></div>
        </div>
      </section>

      {/* ===== 02 SERVICES with packages ===== */}
      <section className="sec sec-tintpanel" id="services">
        <div className="sec-head rv"><span className="sec-no">02</span><h2 className="title3d sm">SERVICES</h2><p>Seven services, three packages each — tap Basic, Standard or Premium to see duration, what's included and the price.</p></div>
        <div className="svc-grid">
          {services.map((s, i) => {
            const sel = svcPkg[s.id];
            const info = s.packages[sel];
            return (
              <article className="svc rv" key={s.id}>
                <div className="svc-top"><span className="mono">SVC-{String(i + 1).padStart(2, "0")}</span><span className="svc-tag">{s.tag}</span></div>
                <h3><a href={`/services/${serviceSlugs[s.id]}`}>{s.name}</a></h3><p>{s.blurb}</p>
                <div className="svc-pkgs" role="tablist" aria-label={`${s.name} packages`}>
                  {(["Basic", "Standard", "Premium"] as PkgName[]).map((p) => (
                    <button key={p} role="tab" aria-selected={sel === p}
                      className={"svc-pkg" + (sel === p ? " on" : "")}
                      onClick={() => setSvcPkg((m) => ({ ...m, [s.id]: p }))}>
                      {p}<b>{money(s.prices[p])}</b>
                    </button>
                  ))}
                </div>
                <div className="svc-info" key={sel}>
                  <div className="svc-dur">⏱ {info.duration}</div>
                  <ul>{info.includes.map((x) => <li key={x}>✓ {x}</li>)}</ul>
                  <div className="svc-meta"><span>↻ {info.revisions}</span><span>⚡ {info.delivery}</span></div>
                </div>
                <div className="svc-foot"><span>{sel} · <b>{money(s.prices[sel])}</b></span>
                  <span style={{display:"flex",gap:8}}><a className="mini-btn" href={`/services/${serviceSlugs[s.id]}`}>Details</a><button className="mini-btn" onClick={() => jumpOrder(s.id, sel)}>Order →</button></span></div>
              </article>
            );
          })}
          <article className="svc svc-cta rv"><h3>Not sure which fits?</h3><p>Build your order below — pick a type and length, the price updates live. Bulk: 5+ videos −10%, 10+ −15%.</p><a className="btn btn-amber" href="#order">Build my order ↓</a></article>
        </div>
      </section>

      {/* ===== 03 SELECTED WORK ===== */}
      <section className="sec" id="work">
        <div className="sec-head rv"><span className="sec-no">03</span><h2 className="title3d sm">SELECTED WORK</h2>
          <a className="view-all-btn" href="/work">View all projects <span className="va-count">{allProjects.length} WORKS</span><span className="va-arrow" aria-hidden="true">→</span></a></div>
        <div className="filters rv">{cats.map((c) => <button key={c} className={cat === c ? "on" : ""} onClick={() => setCat(c)}>{c}</button>)}</div>
        <div className="work-grid" key={cat}>
          {shown.map((p, i) => (
            <VideoCard key={p.title} item={toVideoItem(p)} index={i} onOpen={setOpenVideo} />
          ))}
        </div>
        {openVideo && <VideoModal item={openVideo} onClose={() => setOpenVideo(null)} />}
      </section>

      {/* ===== 04 HOOK ANALYZER ===== */}
      <section className="sec" id="hook">
        <div className="sec-head rv"><span className="sec-no">04</span><h2 className="title3d sm">HOOK ANALYZER</h2><p>Pick a weak line or type your own. Get the score + three rewrites.</p></div>
        <div className="hook-box rv">
          <div className="hook-left">
            <p className="mono-label">STEP 1 — PICK OR TYPE</p>
            {HOOKS.slice(0, 4).map((h, i) => (
              <button key={i} className={"hook-opt" + (hookIdx === i && !isCustom ? " on" : "")} onClick={() => pickHook(i)}>“{h.weak}”</button>
            ))}
            <input className="hook-input" placeholder="…or type your own hook line here" value={custom}
              onChange={(e) => { setCustom(e.target.value); setAnalyzed(false); setStyleIdx(0); }} />
            <div className="hook-actions">
              <button className="btn btn-amber big" onClick={() => { setAnalyzed(true); setStyleIdx(0); }}>Analyze Hook ⚙</button>
              <button className="btn btn-line" onClick={() => pickHook((hookIdx + 1) % HOOKS.length)}>🎲 Another one</button>
            </div>
          </div>
          <div className="hook-right">
            <div className="hook-score-head">
              <p className="mono-label">STEP 2 — SCORE</p>
              {analyzed && (
                <div className="hook-overall">
                  <b>{overall}</b><span>/100</span>
                  <em className={"grade-stamp" + (overall >= 75 ? " good" : overall >= 45 ? " mid" : "")}>{grade}</em>
                </div>
              )}
            </div>
            {SCORE_LABELS.map((label, i) => (
              <div className="score-row" key={label}>
                <span>{label}</span>
                <div className="score-bar"><i style={{ width: analyzed ? scores[i] + "%" : "0%", transitionDelay: i * 0.12 + "s" }} /></div>
                <b>{analyzed ? scores[i] : "—"}/100</b>
              </div>
            ))}
            {analyzed && (
              <div className="hook-result">
                <p className="verdict">⚠ {isCustom
                  ? "Add a number, a “you”, and a cost of ignoring it."
                  : hook.verdict}</p>
                <div className="rewrite-head">
                  <p className="mono-label">REWRITE — {REWRITE_STYLES[styleIdx].toUpperCase()}</p>
                  <div className="rewrite-nav">
                    <button aria-label="Previous rewrite style" onClick={() => setStyleIdx((styleIdx + REWRITE_STYLES.length - 1) % REWRITE_STYLES.length)}>‹</button>
                    {REWRITE_STYLES.map((s, i) => (
                      <button key={s} className={"rw-dot" + (i === styleIdx ? " on" : "")} aria-label={`${s} style`} onClick={() => setStyleIdx(i)} />
                    ))}
                    <button aria-label="Next rewrite style" onClick={() => setStyleIdx((styleIdx + 1) % REWRITE_STYLES.length)}>›</button>
                  </div>
                </div>
                <p className="rewrite" key={`${styleIdx}-${isCustom ? "c" : hookIdx}`}>“{rewrites[styleIdx]}”</p>
                <div className="rewrite-foot">
                  {!isCustom && (
                    <div className="fixed-scores">{SCORE_LABELS.map((l, i) => <span key={l}>{l} <b>{hook.fixed[i]}</b></span>)}</div>
                  )}
                  <button className="mini-btn" onClick={copyRewrite}>{copied ? "Copied ✓" : "Copy rewrite"}</button>
                </div>
              </div>
            )}
            {!analyzed && <p className="hook-hint">Under 45 = viewers swipe before your point lands.</p>}
          </div>
        </div>
      </section>

      {/* ===== 05 TOOLS (compact conveyor) ===== */}
      <section className="sec sec-tools" id="tools">
        <div className="sec-head rv"><span className="sec-no">05</span><h2 className="title3d sm">THE STACK</h2><p>Nine years in the main tools — plus the big AI tools now used on large projects.</p></div>
        <div className="tools-box rv">
          <p className="mono-label">MAIN SOFTWARE — DAILY DRIVERS <span className="drag-hint">✋ hold &amp; drag</span></p>
          <DragLane items={MAIN_TOOLS} />
          <p className="mono-label">AI TOOLS — FOR BIG PROJECTS</p>
          <DragLane items={AI_TOOLS} reverse ai />
        </div>
      </section>

      {/* ===== 06 ORDER (two linked boxes) ===== */}
      <section className="sec" id="order">
        <div className="sec-head rv"><span className="sec-no">06</span><h2 className="title3d sm">BUILD YOUR ORDER</h2><p>Pick your video, add your details, place the order — clear pricing, no hidden charges. Download your invoice PDF instantly; we will contact you.</p></div>
        <div className="order-grid">
          <div className="panel rv">
            <p className="mono-label">1 · YOUR VIDEO</p>
            <label>Video type
              <select value={oService} onChange={(e) => { setOService(e.target.value); touch(); }}>
                {services.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select></label>
            <p className="field-label">Length</p>
            <div className="pkg-row">
              {(["Basic", "Standard", "Premium"] as PkgName[]).map((p) => (
                <button key={p} className={"pkg" + (oTier === p ? " on" : "")} onClick={() => { setOTier(p); touch(); }}>
                  {s_duration(oSvc, p)}<b>{money(oSvc.prices[p])}</b><small>{p}</small></button>
              ))}
            </div>
            <label>Quantity — <b>{qty} video{qty > 1 ? "s" : ""}</b>
              {bulkOff > 0 && <span className="bulk-tag">bulk −{bulkOff * 100}% applied</span>}
              <input type="range" min={1} max={20} value={qty} aria-label="Quantity" onChange={(e) => { setQty(+e.target.value); touch(); }} /></label>
            <p className="discount-note"><b>5+ videos = 10% off · 10+ videos = 15% off</b></p>
            <p className="field-label">Extras</p>
            <div className="extras">
              <label><input type="checkbox" checked={thumb} onChange={(e) => { setThumb(e.target.checked); touch(); }} /> Custom thumbnail <b>+$5/video</b></label>
              <label><input type="checkbox" checked={rush} onChange={(e) => { setRush(e.target.checked); touch(); }} /> Rush delivery <b>+25%</b></label>
              <label><input type="checkbox" checked={source} onChange={(e) => { setSource(e.target.checked); touch(); }} /> Source / project files <b>+$15</b></label>
            </div>
            <p className="fine">Est. delivery: <b>{scaleDelivery(oPkgInfo.delivery, qty)}</b>{qty > 1 ? ` for ${qty} videos (${oPkgInfo.delivery} per video)` : ""}{rush ? " · rush moves you to the front of the queue" : ""}. Exact deadline confirmed on your invoice.</p>
          </div>

          <div className="panel rv">
            <p className="mono-label">2 · INVOICE DETAIL</p>
            <div className="summary">
              <div><span>{oSvc.name} · {oPkgInfo.duration} × {qty}</span><b>{money(editingSubtotal)}</b></div>
              {bulkAmt > 0 && <div className="save"><span>Bulk discount −{bulkOff * 100}% (you save)</span><b>−{money(bulkAmt)}</b></div>}
              {thumbAmt > 0 && <div><span>Thumbnails × {qty}</span><b>{money(thumbAmt)}</b></div>}
              {sourceAmt > 0 && <div><span>Source / project files</span><b>{money(sourceAmt)}</b></div>}
              {rushAmt > 0 && <div><span>Rush delivery +25%</span><b>{money(rushAmt)}</b></div>}
              <div className="sum-total"><span>TOTAL</span><b>{money(total)}</b></div>
              <div><span>Advance to start (50%)</span><b>{money(total / 2)}</b></div>
              <div><span>Est. delivery</span><b>{scaleDelivery(oPkgInfo.delivery, qty)}</b></div>
            </div>
            <p className="mono-label" style={{marginTop:24}}>3 · YOUR DETAILS</p>
            <div className="client-fields">
              <label>Your name *<input value={client.name} onChange={(e) => setClient({ ...client, name: e.target.value })} placeholder="Full name" autoComplete="name" /></label>
              <label>Email *<input type="email" value={client.email} onChange={(e) => setClient({ ...client, email: e.target.value })} placeholder="you@example.com" autoComplete="email" /></label>
              <label>WhatsApp (optional)<input value={client.whatsapp} onChange={(e) => setClient({ ...client, whatsapp: e.target.value })} placeholder="+92 ..." autoComplete="tel" /></label>
              <label>Country<input value={client.country} onChange={(e) => setClient({ ...client, country: e.target.value })} placeholder="Country" autoComplete="country-name" /></label>
              <label>Footage / brief link<input value={client.footage} onChange={(e) => setClient({ ...client, footage: e.target.value })} placeholder="Google Drive / WeTransfer link" /></label>
              <label>Deadline<input value={client.deadline} onChange={(e) => setClient({ ...client, deadline: e.target.value })} placeholder="e.g. 20 Dec" /></label>
              <label className="wide">Note<textarea rows={3} value={client.note} onChange={(e) => setClient({ ...client, note: e.target.value })} placeholder="Style references, script, anything we should know" /></label>
              <input className="hp-field" tabIndex={-1} autoComplete="off" aria-hidden="true" value={client.website} onChange={(e) => setClient({ ...client, website: e.target.value })} />
            </div>
            <button className="btn btn-amber big full" style={{marginTop:14}} onClick={placeOrder} disabled={orderState === "sending"}>
              {orderState === "sending" ? "Placing order…" : "Place Order"}</button>
            {orderState === "error" && <p className="order-error">{orderMsg}</p>}
            {orderState === "done" && invoiceNo && (
              <div className="invoice">
                <p className="mono-label">✓ ORDER PLACED — INVOICE {invoiceNo} · PAYMENT PENDING</p>
                <div><span>{oSvc.name} · {oPkgInfo.duration} × {qty}</span><b>{money(bulkBase)}</b></div>
                {bulkAmt > 0 && <div><span>Bulk discount −{bulkOff * 100}%</span><b>−{money(bulkAmt)}</b></div>}
                {thumbAmt > 0 && <div><span>Thumbnails × {qty}</span><b>{money(thumbAmt)}</b></div>}
                {sourceAmt > 0 && <div><span>Source / project files</span><b>{money(sourceAmt)}</b></div>}
                {rushAmt > 0 && <div><span>Rush delivery +25%</span><b>{money(rushAmt)}</b></div>}
                <div className="inv-total"><span>Total</span><b>{money(total)}</b></div>
                <div><span>Advance to start (50%)</span><b>{money(total / 2)}</b></div>
                <p className="fine">{orderMsg}</p>
                <p className="fine">Next: pay the 50% advance using the payment details on your invoice PDF, then send the receipt to {brand.email} or WhatsApp, quoting {invoiceNo}. Work starts after payment confirmation.</p>
                {pdfUrl && <a className="btn btn-amber full" href={pdfUrl} download={`invoice-${invoiceNo}.pdf`}>Download Invoice PDF</a>}
              </div>
            )}
          </div>
        </div>

        {/* how it works — V7 pipeline animation, small box, current theme */}
        <div className="pipe-small rv">
          <div className="pipe-top">
            <div className="file">
              <i>🎬</i>
              <div><b>your-video.mp4</b></div>
            </div>
            <div className="clock">
              <svg width="46" height="46" viewBox="0 0 64 64" aria-hidden="true">
                <circle className="ring-bg" cx="32" cy="32" r="26" />
                <circle className="ring-fg" cx="32" cy="32" r="26"
                  strokeDasharray={ringC} strokeDashoffset={ringC * (1 - (phase + 1) / 4)} />
              </svg>
              <div><b>24–48h</b><small>typical turnaround</small></div>
            </div>
          </div>
          <div className="phases">
            <div className="fill" style={{ width: `${(phase / 3) * 76}%` }} />
            {PHASES.map((p, i) => (
              <div key={p.t} className={`phase${i < phase ? " done" : i === phase ? " now" : ""}`}>
                <div className="node">{i < phase ? "✓" : p.g}</div>
                <b>{p.t}</b>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== 07 CLIENT NOTES ===== */}
      <section className="sec" id="voices">
        <div className="sec-head rv"><span className="sec-no">07</span><h2 className="title3d sm">CLIENT NOTES</h2></div>
        <div className="testi-grid">
          {testimonials.map((t, i) => (
            <blockquote className="testi rv" key={i}><div className="stars">★★★★★</div><p>“{t.quote}”</p><footer>— {t.role}</footer></blockquote>
          ))}
        </div>
      </section>

      {/* ===== 08 FAQ ===== */}
      <section className="sec" id="faq">
        <div className="sec-head rv"><span className="sec-no">08</span><h2 className="title3d sm">FAQ</h2></div>
        <div className="faq-list rv">
          {faqs.map((f, i) => (
            <div className={"faq" + (openFaq === i ? " open" : "")} key={f.q}>
              <button onClick={() => setOpenFaq(openFaq === i ? -1 : i)}>{f.q}<span>{openFaq === i ? "−" : "+"}</span></button>
              {openFaq === i && <p>{f.a}</p>}
            </div>
          ))}
        </div>
        <div className="faq-more rv">
          <a className="btn btn-line" href="/faq">See all FAQs →</a>
        </div>
      </section>

      <footer className="foot">
        <h2 className="title3d sm">READY WHEN<br /><span className="amber">YOU ARE.</span></h2>
        <p>Send your footage link and the invoice summary — the first cut is closer than you think.</p>
        <div className="hero-cta">
          <a className="btn btn-amber big" href="#order">Start a Project</a>
          <a className="btn btn-line big" href="/contact">Book a Call</a>
        </div>
        <nav className="foot-links" aria-label="Footer">
          <div><b>Services</b>{services.map((s) => <a key={s.id} href={`/services/${serviceSlugs[s.id]}`}>{s.name}</a>)}</div>
          <div><b>Studio</b><a href="/work">Work</a><a href="/about">About</a><a href="/blog">Blog</a><a href="/faq">FAQ</a><a href="/contact">Contact</a><a href="/terms">Terms</a><a href="/privacy">Privacy</a></div>
          <div><b>Contact</b><a href={`mailto:${brand.email}`}>{brand.email}</a><a href="https://www.instagram.com/jaytee_creations1" target="_blank" rel="noreferrer">Instagram · @jaytee_creations1</a></div>
        </nav>
        <div className="foot-bar">
          <span className="foot-brand"><img src="/logo.svg" alt="" width={26} height={26} />© 2026 {brand.name} · {brand.person}. All rights reserved.</span>
          <span><a href="/terms">Terms</a> · <a href="/privacy">Privacy</a> · <a href="/contact">Contact</a></span>
          <span>{brand.email}</span>
        </div>
      </footer>

      <div className={"float-cta" + (showFloat ? " show" : "")}>
        <a className="btn btn-ghost" href="/contact">Book a Call</a>
        <a className="btn btn-amber" href="#order">Start a Project</a>
      </div>
      <WhatsAppFloat />
    </main>
  );
}

function s_duration(svc: (typeof services)[number], p: PkgName) {
  return svc.packages[p].duration.replace(/^1 video · /, "");
}
