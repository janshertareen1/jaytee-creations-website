import fs from "node:fs";
import path from "node:path";

/* Blog posts live in content/blog/*.md (edited via the admin panel).
   Frontmatter: title, date, description, cover, tags, seoTitle,
   seoDescription, draft. Body is a small markdown subset rendered below —
   no extra dependencies, keeps the site light. */

export type BlogPost = {
  slug: string;
  title: string;
  date: string;
  description: string;
  cover: string;
  tags: string[];
  seoTitle: string;
  seoDescription: string;
  draft: boolean;
  body: string;
  readingMinutes: number;
};

const BLOG_DIR = path.join(process.cwd(), "content", "blog");

function parseFrontmatter(raw: string): { data: Record<string, string>; body: string } {
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) return { data: {}, body: raw };
  const data: Record<string, string> = {};
  for (const line of m[1].split("\n")) {
    const i = line.indexOf(":");
    if (i > 0) data[line.slice(0, i).trim()] = line.slice(i + 1).trim().replace(/^"|"$/g, "");
  }
  return { data, body: m[2].trim() };
}

export function getAllPosts(includeDrafts = false): BlogPost[] {
  if (!fs.existsSync(BLOG_DIR)) return [];
  return fs.readdirSync(BLOG_DIR)
    .filter((f) => f.endsWith(".md"))
    .map((f) => {
      const slug = f.replace(/\.md$/, "");
      const { data, body } = parseFrontmatter(fs.readFileSync(path.join(BLOG_DIR, f), "utf8"));
      return {
        slug,
        title: data.title || slug,
        date: data.date || "2026-12-15",
        description: data.description || "",
        cover: data.cover || "",
        tags: (data.tags || "").split(",").map((t) => t.trim()).filter(Boolean),
        seoTitle: data.seoTitle || `${data.title || slug} | JayTee Creations Blog`,
        seoDescription: data.seoDescription || data.description || "",
        draft: data.draft === "true",
        body,
        readingMinutes: Math.max(1, Math.round(body.split(/\s+/).length / 200)),
      };
    })
    .filter((p) => includeDrafts || !p.draft)
    .sort((a, b) => (a.date < b.date ? 1 : -1));
}

export function getPost(slug: string): BlogPost | null {
  return getAllPosts().find((p) => p.slug === slug) || null;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
function inline(s: string): string {
  return esc(s)
    .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>")
    .replace(/\[([^\]]+)\]\((\/[^)\s]*|https?:[^)\s]+)\)/g, '<a class="inline-link" href="$2">$1</a>');
}

/** Tiny markdown subset: ## / ### headings, - lists, paragraphs, **bold**, links, images. */
export function renderMarkdown(md: string): string {
  const out: string[] = [];
  let list: string[] = [];
  const flush = () => { if (list.length) { out.push("<ul>" + list.map((i) => `<li>${inline(i)}</li>`).join("") + "</ul>"); list = []; } };
  for (const rawLine of md.split("\n")) {
    const line = rawLine.trim();
    if (!line) { flush(); continue; }
    const img = line.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);
    if (img) { flush(); out.push(`<img class="blog-img" src="${esc(img[2])}" alt="${esc(img[1])}" loading="lazy" />`); continue; }
    if (line.startsWith("### ")) { flush(); out.push(`<h3>${inline(line.slice(4))}</h3>`); continue; }
    if (line.startsWith("## ")) { flush(); out.push(`<h2>${inline(line.slice(3))}</h2>`); continue; }
    if (line.startsWith("- ")) { list.push(line.slice(2)); continue; }
    flush(); out.push(`<p>${inline(line)}</p>`);
  }
  flush();
  return out.join("\n");
}
