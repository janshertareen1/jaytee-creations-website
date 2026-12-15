"use client";
import { useEffect, useRef, useState } from "react";

/* Blog share button + like + name-only comments (no login).
   Data lives in a Netlify Function backed by Netlify Blobs
   (netlify/functions/blog.mjs). If the function is unreachable
   (local preview file, offline), the UI still renders and fails soft. */

const API = "/.netlify/functions/blog";

type Comment = { id: string; name: string; text: string; ts: number; parentId?: string };

/* ---------- Share button (top side of the post) ---------- */
export function ShareButton({ title, url }: { title: string; url: string }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDoc); document.removeEventListener("keydown", onKey); };
  }, [open]);

  const pageUrl = () =>
    typeof window !== "undefined" && /^https?:$/.test(window.location.protocol)
      ? window.location.href.split("#")[0]
      : url;

  const copyLink = async () => {
    const link = pageUrl();
    try { await navigator.clipboard.writeText(link); }
    catch {
      const ta = document.createElement("textarea");
      ta.value = link; document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); } catch { /* clipboard blocked */ }
      ta.remove();
    }
    setCopied(true);
    setTimeout(() => { setCopied(false); setOpen(false); }, 1400);
  };

  const shareText = encodeURIComponent(`${title} — ${pageUrl()}`);
  const fbUrl = encodeURIComponent(pageUrl());

  return (
    <div className="share-wrap" ref={boxRef}>
      <button type="button" className="share-btn" aria-haspopup="menu" aria-expanded={open}
        onClick={() => setOpen((v) => !v)}>
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" />
          <path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" />
        </svg>
        Share
      </button>
      {open && (
        <div className="share-menu" role="menu">
          <button type="button" role="menuitem" onClick={copyLink}>
            {copied ? "✓ Link copied!" : "🔗 Copy link"}
          </button>
          <a role="menuitem" href={`https://wa.me/?text=${shareText}`} target="_blank" rel="noopener noreferrer"
            onClick={() => setOpen(false)}>💬 Send on WhatsApp</a>
          <a role="menuitem" href={`https://www.facebook.com/sharer/sharer.php?u=${fbUrl}`} target="_blank" rel="noopener noreferrer"
            onClick={() => setOpen(false)}>📘 Share on Facebook</a>
        </div>
      )}
    </div>
  );
}

/* ---------- Like + comments (bottom of the post) ---------- */
export function LikeComments({ slug }: { slug: string }) {
  const [likes, setLikes] = useState<number | null>(null);
  const [liked, setLiked] = useState(false);
  const [comments, setComments] = useState<Comment[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "offline">("loading");
  const [name, setName] = useState("");
  const [text, setText] = useState("");
  const [trap, setTrap] = useState(""); // honeypot — humans never see/fill this
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [justPosted, setJustPosted] = useState(false);
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyName, setReplyName] = useState("");
  const [replyText, setReplyText] = useState("");
  const [replySending, setReplySending] = useState(false);
  const [replyError, setReplyError] = useState("");

  useEffect(() => {
    let dead = false;
    fetch(`${API}?slug=${encodeURIComponent(slug)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d) => {
        if (dead) return;
        setLikes(typeof d.likes === "number" ? d.likes : 0);
        setLiked(!!d.likedByMe); // server (IP-based) is the source of truth
        setComments(Array.isArray(d.comments) ? d.comments : []);
        setState("ready");
      })
      .catch(() => { if (!dead) { setLikes(0); setState("offline"); } });
    return () => { dead = true; };
  }, [slug]);

  const toggleLike = async () => {
    // IP-based toggle on the server: refresh/other browser on same
    // connection cannot like twice. Optimistic UI, then server sync.
    const prevLiked = liked, prevLikes = likes;
    setLiked(!liked);
    setLikes((n) => Math.max(0, (n ?? 0) + (liked ? -1 : 1)));
    try {
      const r = await fetch(API, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "like", slug }),
      });
      if (!r.ok) throw new Error(String(r.status));
      const d = await r.json();
      if (typeof d.likes === "number") setLikes(d.likes);
      if (typeof d.likedByMe === "boolean") setLiked(d.likedByMe);
    } catch { setLiked(prevLiked); setLikes(prevLikes); }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (name.trim().length < 2) { setError("Please write your name."); return; }
    if (text.trim().length < 2) { setError("Please write a comment first."); return; }
    setSending(true);
    try {
      const r = await fetch(API, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "comment", slug, name: name.trim(), text: text.trim(), website: trap }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || "Could not post. Please try again.");
      if (d.comment) setComments((c) => [d.comment, ...c]);
      setText(""); setJustPosted(true);
      setTimeout(() => setJustPosted(false), 4000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not post. Please try again.");
    } finally { setSending(false); }
  };

  const when = (ts: number) =>
    new Date(ts).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

  const submitReply = async (e: React.FormEvent, parentId: string) => {
    e.preventDefault(); setReplyError("");
    if (replyName.trim().length < 2) { setReplyError("Please write your name."); return; }
    if (replyText.trim().length < 2) { setReplyError("Please write a reply first."); return; }
    setReplySending(true);
    try {
      const r = await fetch(API, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "comment", slug, parentId,
          name: replyName.trim(), text: replyText.trim(), website: trap }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || "Could not post. Please try again.");
      if (d.comment) setComments((c) => [d.comment, ...c]);
      setReplyText(""); setReplyTo(null);
    } catch (err) {
      setReplyError(err instanceof Error ? err.message : "Could not post. Please try again.");
    } finally { setReplySending(false); }
  };

  const topLevel = comments.filter((c) => !c.parentId);
  const repliesOf = (id: string) =>
    comments.filter((c) => c.parentId === id).sort((a, b) => a.ts - b.ts);
  const openReply = (c: Comment) => {
    setReplyTo(replyTo === c.id ? null : c.id);
    setReplyError(""); setReplyText("");
    if (!replyName && name) setReplyName(name);
  };

  return (
    <section className="engage panel" aria-label="Likes and comments">
      <div className="engage-head">
        <div>
          <p className="mono-label">ENJOYED THIS POST?</p>
          <h3 className="engage-title">Leave a like &amp; a comment</h3>
          <p className="engage-sub">No login needed — just your name.</p>
        </div>
        <button type="button" className={`like-btn${liked ? " liked" : ""}`} onClick={toggleLike}
          aria-pressed={liked} aria-label={liked ? "Remove your like" : "Like this post"}>
          <span className="like-heart" aria-hidden="true">{liked ? "♥" : "♡"}</span>
          <span>{likes === null ? "…" : likes}</span>
          <span className="like-word">{liked ? "Liked" : "Like"}</span>
        </button>
      </div>

      <form className="comment-form" onSubmit={submit}>
        <input className="comment-name" type="text" placeholder="Your name" value={name}
          maxLength={40} autoComplete="name" onChange={(e) => setName(e.target.value)} aria-label="Your name" />
        <textarea className="comment-text" placeholder="Write your comment…" value={text}
          maxLength={1000} rows={3} onChange={(e) => setText(e.target.value)} aria-label="Your comment" />
        {/* honeypot: hidden from people, bots fill it and get rejected */}
        <input type="text" name="website" value={trap} onChange={(e) => setTrap(e.target.value)}
          tabIndex={-1} autoComplete="off" aria-hidden="true" className="hp-field" />
        {error && <p className="comment-error" role="alert">{error}</p>}
        {justPosted && <p className="comment-ok">✓ Thanks! Your comment is live below.</p>}
        <button type="submit" className="btn btn-amber comment-send" disabled={sending}>
          {sending ? "Posting…" : "Post comment"}
        </button>
      </form>

      <div className="comment-list">
        <p className="mono-label">
          {state === "loading" ? "LOADING COMMENTS…" : `💬 COMMENTS (${comments.length})`}
        </p>
        {state === "offline" && (
          <p className="engage-sub">Comments could not load right now — please refresh the page in a moment.</p>
        )}
        {state === "ready" && comments.length === 0 && (
          <p className="engage-sub">No comments yet — be the first to share your thoughts.</p>
        )}
        {topLevel.map((c) => (
          <div className="comment-thread" key={c.id}>
            <article className="comment">
              <div className="comment-avatar" aria-hidden="true">{(c.name.trim()[0] || "?").toUpperCase()}</div>
              <div className="comment-body">
                <p className="comment-meta"><b>{c.name}</b><span>{when(c.ts)}</span></p>
                <p className="comment-txt">{c.text}</p>
                <button type="button" className="reply-btn" onClick={() => openReply(c)}>
                  {replyTo === c.id ? "Cancel" : "↩ Reply"}
                </button>
              </div>
            </article>
            {repliesOf(c.id).map((r) => (
              <article className="comment comment-reply" key={r.id}>
                <div className="comment-avatar reply-avatar" aria-hidden="true">{(r.name.trim()[0] || "?").toUpperCase()}</div>
                <div className="comment-body">
                  <p className="comment-meta"><b>{r.name}</b><span>{when(r.ts)}</span></p>
                  <p className="comment-txt">{r.text}</p>
                </div>
              </article>
            ))}
            {replyTo === c.id && (
              <form className="reply-form" onSubmit={(e) => submitReply(e, c.id)}>
                <input className="comment-name" type="text" placeholder="Your name" value={replyName}
                  maxLength={40} autoComplete="name" onChange={(e) => setReplyName(e.target.value)} aria-label="Your name" />
                <textarea className="comment-text" placeholder={`Reply to ${c.name}…`} value={replyText}
                  maxLength={1000} rows={2} autoFocus onChange={(e) => setReplyText(e.target.value)} aria-label="Your reply" />
                {replyError && <p className="comment-error" role="alert">{replyError}</p>}
                <button type="submit" className="btn btn-amber comment-send" disabled={replySending}>
                  {replySending ? "Posting…" : "Post reply"}
                </button>
              </form>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
