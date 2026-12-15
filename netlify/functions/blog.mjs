// JayTee Creations — blog likes + name-only comments (no login).
// Storage: Netlify Blobs (auto-available on Netlify, no setup or keys).
// One blob per post slug: { likes: number, comments: [{id,name,text,ts}] }
//
//   GET  /.netlify/functions/blog?slug=<slug>   -> { likes, comments }
//   POST { action:"like", slug, delta: 1|-1 }   -> { likes }
//   POST { action:"comment", slug, name, text, website:"" } -> { comment }
//        ("website" is a honeypot field — real visitors never fill it)
import { getStore } from "@netlify/blobs";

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
  if (!data || typeof data !== "object") return { likes: 0, comments: [] };
  return {
    likes: Math.max(0, Math.floor(Number(data.likes) || 0)),
    comments: Array.isArray(data.comments) ? data.comments : [],
  };
}

export default async (req) => {
  const store = getStore("blog-engagement");

  if (req.method === "GET") {
    const slug = new URL(req.url).searchParams.get("slug") || "";
    if (!SLUG_RE.test(slug)) return json(400, { error: "Bad slug." });
    const data = await load(store, slug);
    return json(200, { likes: data.likes, comments: data.comments.slice(0, 100) });
  }

  if (req.method !== "POST") return json(405, { error: "Method not allowed." });

  let body;
  try { body = await req.json(); } catch { return json(400, { error: "Bad request." }); }
  const slug = String(body.slug || "");
  if (!SLUG_RE.test(slug)) return json(400, { error: "Bad slug." });

  const data = await load(store, slug);

  if (body.action === "like") {
    const delta = body.delta === -1 ? -1 : 1;
    data.likes = Math.max(0, data.likes + delta);
    await store.setJSON(slug, data);
    return json(200, { likes: data.likes });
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

    const comment = {
      id: `${now.toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      name, text, ts: now,
    };
    data.comments = [comment, ...data.comments].slice(0, 500);
    await store.setJSON(slug, data);
    return json(200, { comment });
  }

  return json(400, { error: "Unknown action." });
};

export const config = { path: "/.netlify/functions/blog" };
