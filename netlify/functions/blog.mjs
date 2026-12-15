// JayTee Creations — blog likes + name-only comments (no login).
// Storage: Netlify Blobs (auto-available on Netlify, no setup or keys).
// One blob per post slug: { likeIps: [sha256 hashes], comments: [...] }
// Likes are IP-based: one like per IP, toggle to unlike, count = list size.
// Replies are comments with parentId (one level only).
// Admin actions (list-all, delete) need header x-admin-key matching
// Netlify env COMMENTS_ADMIN_KEY (set by Jansher, never in code).
//
//   GET  /.netlify/functions/blog?slug=<slug>   -> { likes, likedByMe, comments }
//   POST { action:"like", slug }  (toggles by visitor IP) -> { likes, likedByMe }
//   POST { action:"comment", slug, name, text, website:"" } -> { comment }
//        ("website" is a honeypot field — real visitors never fill it)
import { getStore } from "@netlify/blobs";
import { createHash } from "node:crypto";

const json = (status, obj) =>
  new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,120}$/;
// Strip angle brackets/control chars so stored text can never become markup.
const clean = (v, max) =>
  String(v ?? "").replace(/[<>\u0000-\u001f\u007f]/g, "").trim().slice(0, max);
// Basic spam gate: link stuffing + common junk phrases.
const SPAM_RE = /\b(casino|viagra|cialis|porn|xxx|free\s+money|crypto\s+giveaway|bitcoin\s+doubler|work\s+from\s+home\s+\$|seo\s+service|buy\s+followers)\b/i;
const linkCount = (s) => (s.match(/https?:\/\/|www\./gi) || []).length;

async function load(store, slug) {
  const data = await store.get(slug, { type: "json" }).catch(() => null);
  if (!data || typeof data !== "object") return { likeIps: [], comments: [] };
  return {
    // Old blobs stored a plain count that could be inflated by refreshes;
    // it is dropped on migration — counting restarts from real IP likes.
    likeIps: Array.isArray(data.likeIps) ? data.likeIps.filter((h) => typeof h === "string") : [],
    comments: Array.isArray(data.comments) ? data.comments : [],
  };
}

// Hashed visitor IP (never stored raw). Salt via env LIKE_IP_SALT if set.
function ipHash(req) {
  const ip = (req.headers.get("x-nf-client-connection-ip") ||
    req.headers.get("cf-connecting-ip") ||
    (req.headers.get("x-forwarded-for") || "").split(",")[0] || "").trim();
  if (!ip) return "";
  const salt = process.env.LIKE_IP_SALT || "jaytee-blog-like-v1";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex");
}

export default async (req) => {
  const store = getStore("blog-engagement");

  if (req.method === "GET") {
    const slug = new URL(req.url).searchParams.get("slug") || "";
    if (!SLUG_RE.test(slug)) return json(400, { error: "Bad slug." });
    const data = await load(store, slug);
    const me = ipHash(req);
    return json(200, { likes: data.likeIps.length, likedByMe: !!me && data.likeIps.includes(me), comments: data.comments.slice(0, 100) });
  }

  if (req.method !== "POST") return json(405, { error: "Method not allowed." });

  let body;
  try { body = await req.json(); } catch { return json(400, { error: "Bad request." }); }

  // ---- Admin-only actions ----
  if (body.action === "list-all" || body.action === "delete") {
    const expected = process.env.COMMENTS_ADMIN_KEY || "";
    const given = req.headers.get("x-admin-key") || "";
    if (!expected) return json(500, { error: "COMMENTS_ADMIN_KEY is not set in Netlify yet." });
    if (!given || given.length !== expected.length ||
        ![...given].every((ch, i) => ch === expected[i]))
      return json(401, { error: "Wrong admin key." });
    if (body.action === "list-all") {
      const { blobs } = await store.list();
      const posts = [];
      for (const b of blobs) {
        if (!SLUG_RE.test(b.key)) continue;
        const d = await load(store, b.key);
        posts.push({ slug: b.key, likes: d.likeIps.length, comments: d.comments });
      }
      posts.sort((a, b) => b.comments.length - a.comments.length);
      return json(200, { posts });
    }
    // delete one comment/reply (deleting a parent also removes its replies)
    const slug = String(body.slug || "");
    if (!SLUG_RE.test(slug)) return json(400, { error: "Bad slug." });
    const id = String(body.id || "");
    const data = await load(store, slug);
    const before = data.comments.length;
    data.comments = data.comments.filter((c) => c.id !== id && c.parentId !== id);
    if (data.comments.length === before) return json(404, { error: "Comment not found." });
    await store.setJSON(slug, data);
    return json(200, { deleted: before - data.comments.length });
  }

  const slug = String(body.slug || "");
  if (!SLUG_RE.test(slug)) return json(400, { error: "Bad slug." });

  const data = await load(store, slug);

  if (body.action === "like") {
    const me = ipHash(req);
    if (!me) return json(400, { error: "Could not identify your connection for the like." });
    const i = data.likeIps.indexOf(me);
    if (i >= 0) data.likeIps.splice(i, 1); else data.likeIps.push(me);
    await store.setJSON(slug, data);
    return json(200, { likes: data.likeIps.length, likedByMe: i < 0 });
  }

  if (body.action === "comment") {
    if (String(body.website || "").trim()) return json(400, { error: "Spam check failed." }); // honeypot
    const name = clean(body.name, 40);
    const text = clean(body.text, 1000);
    if (name.length < 2) return json(400, { error: "Please write your name." });
    if (text.length < 2) return json(400, { error: "Please write a comment first." });
    if (linkCount(text) > 2 || SPAM_RE.test(text) || SPAM_RE.test(name))
      return json(400, { error: "That comment looks like spam and was not posted." });
    // Same name + same text again within 10 minutes = double-submit / spam.
    const now = Date.now();
    const dupe = data.comments.some(
      (c) => c.name === name && c.text === text && now - c.ts < 10 * 60 * 1000);
    if (dupe) return json(400, { error: "You already posted that comment." });

    const parentId = String(body.parentId || "");
    if (parentId) {
      const parent = data.comments.find((c) => c.id === parentId);
      if (!parent || parent.parentId)
        return json(400, { error: "That comment can no longer be replied to." });
    }
    const comment = {
      id: `${now.toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      name, text, ts: now, ...(parentId ? { parentId } : {}),
    };
    data.comments = [comment, ...data.comments].slice(0, 500);
    await store.setJSON(slug, data);
    return json(200, { comment });
  }

  return json(400, { error: "Unknown action." });
};

export const config = { path: "/.netlify/functions/blog" };
