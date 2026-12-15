"use client";
import { useEffect, useMemo, useState } from "react";
import { allProjects, brand, services, type Project } from "../../src/data/site-data";

/* ---------- Shared video card + modal (Work, homepage, service samples) ---------- */
export type VideoItem = { title: string; category: string; client: string; youtubeId: string | null; img?: string; thumbnail?: string; description?: string };

/* YouTube Error 153 ("Video player configuration error") fires when the
   embed request carries no usable HTTP referrer/origin — e.g. a preview
   file opened from file:// or a file-hosting domain that strips referrers.
   Robust embed config: explicit referrerPolicy so the browser sends the
   origin, full allow list, playsinline, and an origin param only on real
   http(s) pages (a file:// origin would itself break the player). */
export function youtubeEmbedSrc(id: string) {
  const params = new URLSearchParams({ autoplay: "1", rel: "0", playsinline: "1" });
  if (typeof window !== "undefined" && /^https?:$/.test(window.location.protocol)) {
    params.set("origin", window.location.origin);
  }
  return `https://www.youtube.com/embed/${id}?${params.toString()}`;
}

export function VideoModal({ item, onClose }: { item: VideoItem; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  if (!item.youtubeId) return null;
  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label={item.title} onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <b>{item.title}</b>
          <button className="modal-x" aria-label="Close video" onClick={onClose}>✕</button>
        </div>
        <div className="modal-video">
          <iframe
            src={youtubeEmbedSrc(item.youtubeId)}
            title={item.title}
            referrerPolicy="strict-origin-when-cross-origin"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
        {item.description && <p className="modal-desc">{item.description}</p>}
        <p className="fine">{item.category} · {item.client} · <a href={`https://www.youtube.com/watch?v=${item.youtubeId}`} target="_blank" rel="noreferrer">Watch on YouTube ↗</a></p>
      </div>
    </div>
  );
}

export function VideoCard({ item, index, onOpen }: { item: VideoItem; index?: number; onOpen: (p: VideoItem) => void }) {
  return (
    <button type="button" className="work work-btn"
      onClick={() => item.youtubeId && onOpen(item)}
      aria-label={item.youtubeId ? `Watch ${item.title}` : `${item.title} (video link coming soon)`}>
      <span className="work-img">
        {item.youtubeId ? (
          <img src={item.thumbnail || item.img || `https://i.ytimg.com/vi/${item.youtubeId}/hqdefault.jpg`} alt={`${item.title} — ${item.category} video thumbnail`} loading="lazy" />
        ) : (
          <span className="work-noimg" aria-hidden="true">🎬</span>
        )}
        <span className="work-play" aria-hidden="true">▶</span>
        {index !== undefined && <span className="work-no">DWG-{String(index + 1).padStart(2, "0")}</span>}
      </span>
      <span className="work-meta"><h3>{item.title}</h3><p>{item.category} · {item.client}{item.youtubeId ? "" : " · video on request"}</p></span>
    </button>
  );
}

/* Service-page sample work: same cards + in-site popup player as /work */
export function SampleWork({ items }: { items: Project[] }) {
  const [open, setOpen] = useState<VideoItem | null>(null);
  return (
    <>
      <div className="work-grid">
        {items.map((p) => <VideoCard key={p.title} item={p} onOpen={setOpen} />)}
      </div>
      {open && <VideoModal item={open} onClose={() => setOpen(null)} />}
    </>
  );
}

/* ---------- Work gallery: filter + YouTube modal ---------- */
export function WorkGallery({ initialCategory }: { initialCategory?: string }) {
  const cats = useMemo(
    () => ["All", ...Array.from(new Set(allProjects.map((p) => p.category)))],
    []
  );
  const [cat, setCat] = useState(initialCategory && cats.includes(initialCategory) ? initialCategory : "All");
  const [open, setOpen] = useState<VideoItem | null>(null);
  const shown = cat === "All" ? allProjects : allProjects.filter((p) => p.category === cat);

  return (
    <>
      <div className="filters" role="tablist" aria-label="Project categories">
        {cats.map((c) => (
          <button key={c} role="tab" aria-selected={cat === c} className={cat === c ? "on" : ""} onClick={() => setCat(c)}>
            {c}
          </button>
        ))}
      </div>
      <div className="work-grid" key={cat}>
        {shown.map((p, i) => <VideoCard key={p.title} item={p} index={i} onOpen={setOpen} />)}
      </div>
      {open && <VideoModal item={open} onClose={() => setOpen(null)} />}
    </>
  );
}

/* ---------- FAQ accordion ---------- */
export function FaqList({ items }: { items: { q: string; a: string }[] }) {
  const [open, setOpen] = useState(0);
  return (
    <div className="faq-list">
      {items.map((f, i) => (
        <div className={"faq" + (open === i ? " open" : "")} key={f.q}>
          <button aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}>
            {f.q}<span>{open === i ? "−" : "+"}</span>
          </button>
          {open === i && <p>{f.a}</p>}
        </div>
      ))}
    </div>
  );
}

/* ---------- Contact form: demo submit -> summary + mailto ---------- */
export function ContactForm() {
  const [sent, setSent] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: "", email: "", service: services[0].name, budget: "", deadline: "", footage: "", message: "",
  });
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const summary = [
    `Name: ${form.name}`,
    `Email: ${form.email}`,
    `Service: ${form.service}`,
    form.budget && `Budget: ${form.budget}`,
    form.deadline && `Deadline: ${form.deadline}`,
    form.footage && `Footage / reference link: ${form.footage}`,
    "",
    form.message,
  ].filter(Boolean).join("\n");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    // TODO before live: replace demo submit with real form backend / email service.
    setSent(summary);
  };

  if (sent) {
    const mailto = `mailto:${brand.email}?subject=${encodeURIComponent("New project — " + form.service)}&body=${encodeURIComponent(sent)}`;
    return (
      <div className="panel">
        <p className="mono-label">✓ READY TO SEND</p>
        <p>Your project summary is ready. One tap sends it by email — reply usually lands within a day.</p>
        <pre className="summary-pre">{sent}</pre>
        <a className="btn btn-amber big full" href={mailto}>Send by email →</a>
        <button className="btn btn-line full" style={{ marginTop: 10 }} onClick={() => setSent(null)}>← Edit details</button>
      </div>
    );
  }

  return (
    <form className="panel contact-form" onSubmit={submit}>
      <p className="mono-label">START A PROJECT / BOOK A CALL</p>
      <label>Your name *
        <input required value={form.name} onChange={set("name")} placeholder="e.g. Alex from FitCoach" autoComplete="name" />
      </label>
      <label>Your email *
        <input required type="email" value={form.email} onChange={set("email")} placeholder="you@company.com" autoComplete="email" />
      </label>
      <label>Service
        <select value={form.service} onChange={set("service")}>
          {services.map((s) => <option key={s.id} value={s.name}>{s.name}</option>)}
          <option value="Not sure yet">Not sure yet — advise me</option>
        </select>
      </label>
      <div className="form-row">
        <label>Budget
          <input value={form.budget} onChange={set("budget")} placeholder="e.g. $150" />
        </label>
        <label>Deadline
          <input value={form.deadline} onChange={set("deadline")} placeholder="e.g. this Friday" />
        </label>
      </div>
      <label>Footage / reference link
        <input value={form.footage} onChange={set("footage")} placeholder="Google Drive / Dropbox / reference video link" />
      </label>
      <label>About the project *
        <textarea required rows={5} value={form.message} onChange={set("message")}
          placeholder="What is the video, who is it for, and what should it make people do?" />
      </label>
      <button className="btn btn-amber big full" type="submit">Prepare my message →</button>
      <p className="fine">No spam, no obligation. Prefer email? Write directly to {brand.email}.</p>
    </form>
  );
}
