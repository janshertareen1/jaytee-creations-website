"use client";
import { useEffect, useState } from "react";
import { brand, services, serviceSlugs, siteConfig } from "../../src/data/site-data";

const NAV: [string, string][] = [
  ["/#services", "Services"],
  ["/work", "Work"],
  ["/about", "About"],
  ["/blog", "Blog"],
];

/* Tools dropdown (experiment, Dec 18, 2026): expandable nav item.
   Desktop: opens on hover (the menu wrapper carries a padding bridge so
   the pointer can travel down into the menu without it closing) and a
   click pins it open / click again closes. Mobile: tap-to-expand
   section inside the burger menu, collapsed by default. */
export function ToolsDropdown() {
  // closed | hover (pointer inside) | pinned (click-opened) |
  // suppressed (click-closed while pointer still inside; resets on leave)
  const [mode, setMode] = useState<"closed" | "hover" | "pinned" | "suppressed">("closed");
  const open = mode === "hover" || mode === "pinned";
  return (
    <span className={"nav-drop" + (open ? " open" : "")}
      onMouseEnter={() => { if (mode === "closed") setMode("hover"); }}
      onMouseLeave={() => setMode("closed")}>
      <button type="button" className="nav-drop-btn" aria-expanded={open} aria-haspopup="true"
        onClick={() => setMode(open ? "suppressed" : "pinned")}>
        Tools <span className="nav-drop-chev" aria-hidden="true">▾</span>
      </button>
      <span className="nav-drop-menu" hidden={!open}>
        <span className="nav-drop-card">
          <a href="/tools/bg-remover">
            <span className="nav-drop-ico" aria-hidden="true">✂</span>
            <span className="nav-drop-text">BG Remover <small>Free AI background remover</small></span>
            <span className="nav-drop-arrow" aria-hidden="true">→</span>
          </a>
          <a href="/tools/voice-generator">
            <span className="nav-drop-ico" aria-hidden="true">🎙</span>
            <span className="nav-drop-text">Voice Generator <small>Free AI text to speech</small></span>
            <span className="nav-drop-arrow" aria-hidden="true">→</span>
          </a>
        </span>
      </span>
    </span>
  );
}

export function ToolsMobileSection({ onNavigate }: { onNavigate: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={"mobile-tools-btn" + (open ? " open" : "")}
        aria-expanded={open} onClick={() => setOpen(!open)}>
        Tools <span className="mobile-tools-chev" aria-hidden="true">▾</span>
      </button>
      {open && (
        <>
          <a className="mobile-menu-sub" href="/tools/bg-remover" onClick={onNavigate}>BG Remover</a>
          <a className="mobile-menu-sub" href="/tools/voice-generator" onClick={onNavigate}>Voice Generator</a>
        </>
      )}
    </>
  );
}

/* Same rising dots + small theme shapes as the homepage (12 dots, 8 shapes,
   no circles) so every inner page feels alive too. */
const DUST = [
  { left: 4, size: 3, op: .35, dur: 26, delay: -4 }, { left: 11, size: 2, op: .5, dur: 32, delay: -18 },
  { left: 19, size: 4, op: .3, dur: 24, delay: -9 }, { left: 27, size: 2, op: .45, dur: 36, delay: -22 },
  { left: 36, size: 3, op: .4, dur: 28, delay: -2 }, { left: 45, size: 2, op: .55, dur: 30, delay: -14 },
  { left: 54, size: 3, op: .32, dur: 25, delay: -20 }, { left: 63, size: 2, op: .5, dur: 34, delay: -7 },
  { left: 71, size: 4, op: .28, dur: 27, delay: -16 }, { left: 79, size: 2, op: .48, dur: 31, delay: -11 },
  { left: 87, size: 3, op: .38, dur: 29, delay: -25 }, { left: 94, size: 2, op: .52, dur: 33, delay: -6 },
];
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

export function AliveBackground() {
  return (
    <div className="dust-layer" aria-hidden="true">
      {DUST.map((d, i) => (
        <span key={i} className="dust" style={{ left: d.left + "%", width: d.size, height: d.size, opacity: d.op, animationDuration: d.dur + "s", animationDelay: d.delay + "s" }} />
      ))}
      {FLOATERS.map((f, i) => (
        <span key={"f" + i} className={"floater floater-" + f.kind} style={{ left: f.left + "%", fontSize: f.size, width: f.kind === "frame" ? f.size : undefined, height: f.kind === "frame" ? Math.round(f.size * 0.72) : undefined, opacity: f.op, animationDuration: f.dur + "s", animationDelay: f.delay + "s" }}>{FLOATER_GLYPH[f.kind]}</span>
      ))}
    </div>
  );
}

export function ThemeToggle() {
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
  const toggle = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    document.documentElement.style.colorScheme = next;
    try { localStorage.setItem("jaytee-theme", next); } catch {}
    document.cookie = `jaytee-theme=${next}; path=/; max-age=31536000; SameSite=Lax`;
  };
  return (
    <button className="theme-btn" onClick={toggle}
      aria-label={theme === "dark" ? "Switch to day mode" : "Switch to night mode"}
      aria-pressed={theme === "dark"}
      title={theme === "dark" ? "Day mode" : "Night mode"}>
      <span className="sun" aria-hidden="true">☀️</span>
      <span className="moon" aria-hidden="true">🌙</span>
    </button>
  );
}

export function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  // Past 500px the bottom floating pill appears, so ONLY header Book a Call
  // hides (smooth width collapse); Order Now always stays. Back at the top
  // Book a Call returns. Same threshold as the floating pill in Shell below.
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 500);
    on(); window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <>
      <header className={"hdr" + (scrolled ? " hdr-scrolled" : "")}>
        <a className="logo" href="/"><img className="logo-mark-img" src="/logo.svg" alt="JayTee Creations logo" width={40} height={40} /><span>JayTee Creations<small>VIDEO EDITING STUDIO</small></span></a>
        <nav>{NAV.map(([h, l]) => <a key={h} href={h}>{l}</a>)}<ToolsDropdown /><a href="/contact">Contact</a></nav>
        <div className="hdr-actions">
          <ThemeToggle />
          <div className="hdr-book" aria-hidden={scrolled}>
            <a className="btn btn-ghost" href="/contact" tabIndex={scrolled ? -1 : 0}>Book a Call</a>
          </div>
          <a className="btn btn-amber hdr-order" href="/#order">Order Now</a>
          <button className="burger" aria-label="Menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? "✕" : "☰"}</button>
        </div>
      </header>
      {menuOpen && (
        <nav className="mobile-menu">
          {NAV.map(([h, l]) => <a key={h} href={h} onClick={() => setMenuOpen(false)}>{l}</a>)}
          <ToolsMobileSection onNavigate={() => setMenuOpen(false)} />
          <a href="/contact" onClick={() => setMenuOpen(false)}>Contact</a>
          <a href="/contact" onClick={() => setMenuOpen(false)}>Book a Call</a>
          <a className="menu-order" href="/#order" onClick={() => setMenuOpen(false)}>Order Now →</a>
        </nav>
      )}
    </>
  );
}

export function Footer() {
  return (
    <footer className="foot">
      <h2 className="title3d sm">READY WHEN<br /><span className="amber">YOU ARE.</span></h2>
      <p>Send your footage link and the invoice summary — the first cut is closer than you think.</p>
      <div className="hero-cta">
        <a className="btn btn-amber big" href="/#order">Start a Project</a>
        <a className="btn btn-line big" href="/contact">Book a Call</a>
      </div>
      <nav className="foot-links" aria-label="Footer">
        <div>
          <b>Services</b>
          {services.map((s) => (
            <a key={s.id} href={`/services/${serviceSlugs[s.id]}`}>{s.name}</a>
          ))}
        </div>
        <div>
          <b>Studio</b>
          <a href="/work">Work</a>
          <a href="/about">About</a>
          <a href="/blog">Blog</a>
          <a href="/faq">FAQ</a>
          <a href="/contact">Contact</a>
          <a href="/terms">Terms</a>
          <a href="/privacy">Privacy</a>
        </div>
        <div>
          <b>Contact</b>
          <a href={`mailto:${brand.email}`}>{brand.email}</a>
          {siteConfig.socials.map((s) => (
            <a key={s.name} href={s.url} target="_blank" rel="noreferrer">{s.name} · {s.handle}</a>
          ))}
          {siteConfig.whatsapp && (
            <a href={`https://wa.me/${siteConfig.whatsapp}`} target="_blank" rel="noreferrer">WhatsApp</a>
          )}
        </div>
      </nav>
      <div className="foot-bar">
        <span className="foot-brand"><img src="/logo.svg" alt="" width={26} height={26} />© 2026 {brand.name} · {brand.person}. All rights reserved.</span>
        <span><a href="/terms">Terms</a> · <a href="/privacy">Privacy</a> · <a href="/contact">Contact</a></span>
        <span>{brand.email}</span>
      </div>
    </footer>
  );
}

/* Floating WhatsApp button — bottom-right on every page, theme amber
   (not WhatsApp green); hover/focus expands to reveal the label. */
export function WhatsAppFloat() {
  if (!siteConfig.whatsapp) return null;
  return (
    <a className="wa-float" href={`https://wa.me/${siteConfig.whatsapp}`}
      target="_blank" rel="noreferrer" aria-label="Chat on WhatsApp">
      <span className="wa-label">Chat on WhatsApp</span>
      <svg viewBox="0 0 32 32" width="27" height="27" aria-hidden="true" focusable="false">
        <path fill="currentColor" d="M16 3C9.4 3 4 8.3 4 14.9c0 2.4.7 4.7 2 6.7L4.6 27l5.6-1.4c1.8 1 3.8 1.5 5.8 1.5 6.6 0 12-5.3 12-11.9S22.6 3 16 3Zm0 21.6c-1.8 0-3.6-.5-5.1-1.4l-.4-.2-3.8 1 1-3.7-.2-.4a9.6 9.6 0 0 1-1.5-5.1C6 9.6 10.5 5.4 16 5.4s10 4.2 10 9.5-4.5 9.7-10 9.7Zm5.5-7.2c-.3-.2-1.8-.9-2-1-.3-.1-.5-.2-.7.2-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1a8.2 8.2 0 0 1-4-3.5c-.3-.5.3-.5.9-1.7.1-.2 0-.4 0-.5l-1-2.3c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.2.2 2.1 3.3 5.2 4.6.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.8-.7 2-1.4.3-.7.3-1.3.2-1.4-.1-.2-.3-.3-.6-.4Z"/>
      </svg>
    </a>
  );
}

export default function Shell({ children }: { children: React.ReactNode }) {
  const [showFloat, setShowFloat] = useState(false);
  useEffect(() => {
    const on = () => setShowFloat(window.scrollY > 500);
    on(); window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  // reveal-on-scroll for inner pages (same .rv system as homepage)
  useEffect(() => {
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && e.target.classList.add("in")),
      { threshold: 0.08 }
    );
    document.querySelectorAll(".rv:not(.in)").forEach((n) => io.observe(n));
    return () => io.disconnect();
  });
  return (
    <main>
      <AliveBackground />
      <Header />
      {children}
      <Footer />
      <div className={"float-cta" + (showFloat ? " show" : "")} aria-hidden={!showFloat}>
        <a className="btn btn-ghost" href="/contact" tabIndex={showFloat ? 0 : -1}>Book a Call</a>
        <a className="btn btn-amber" href="/#order" tabIndex={showFloat ? 0 : -1}>Start a Project</a>
      </div>
      <WhatsAppFloat />
    </main>
  );
}
