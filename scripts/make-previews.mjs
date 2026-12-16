// Regenerates the standalone preview HTML files from the static export.
//
// Why this exists: the first preview inliner missed the services/[slug]
// chunk (its URL is percent-encoded: %5Bslug%5D) and left the CSS <link>
// behind, so preview-final-service.html crashed with ChunkLoadError and
// every preview logged a failed CSS load. This script inlines EVERY
// /_next/ script + stylesheet (decoding percent-encoded paths), drops
// preload links, and fails loudly if any /_next/ reference remains.
//
// Usage: node scripts/make-previews.mjs
//   1. copies tools/preview-all into app/ (preview-only route, all pages)
//   2. next build
//   3. inlines previews: home, service (documentary), work, about, contact,
//      and preview-final-all-v17.html (all pages incl. blog, hash navigation)
//   4. removes app/preview-all and rebuilds so out/ is the real site only
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "out");

function inline(htmlRel, destName) {
  let html = fs.readFileSync(path.join(out, htmlRel), "utf8");
  const asset = (url) => {
    const rel = decodeURIComponent(url.replace(/^\//, ""));
    const file = path.join(out, rel);
    if (!fs.existsSync(file)) throw new Error(`missing asset ${url} -> ${file}`);
    return fs.readFileSync(file, "utf8");
  };
  // stylesheet link -> inline <style>
  html = html.replace(/<link[^>]+rel="stylesheet"[^>]+href="(\/_next\/[^"]+)"[^>]*>/g,
    (_, href) => `<style>${asset(href)}</style>`);
  // preload links for scripts/css are useless once inlined
  html = html.replace(/<link[^>]+rel="preload"[^>]*>/g, "");
  // script src -> inline script (escape closing tags inside JS strings)
  html = html.replace(/<script[^>]+src="(\/_next\/[^"]+)"[^>]*><\/script>/g,
    (_, src) => `<script>${asset(src).replace(/<\/script/gi, "<\\/script")}</script>`);
  // Webpack's CSS loader still tries to fetch the stylesheet at runtime even
  // though it is inlined above; satisfy that request with an empty data URI
  // so previews open with a clean console (no ERR_FILE_NOT_FOUND / Event).
  const cssGuard = `<script>(function(){var p=Element.prototype.appendChild;Element.prototype.appendChild=function(n){if(n&&n.tagName==="LINK"&&/\\/_next\\/static\\/css\\//.test(n.href||"")){n.href="data:text/css;base64,"}return p.call(this,n)}})();</script>`;
  html = html.replace(/<head>/, `<head>${cssGuard}`);
  // React flight data also carries the stylesheet href (HL hint + hoisted
  // <link>); point those at an empty data URI — real CSS is inlined above.
  html = html.replace(/\/_next\/static\/css\/[A-Za-z0-9_-]+\.css/g, "data:text/css;base64,");
  // local blog images -> data URIs so previews work offline
  html = html.replace(/\/images\/blog\/[A-Za-z0-9_-]+\.png/g, (url) => {
    const file = path.join(out, url.replace(/^\//, ""));
    return fs.existsSync(file)
      ? `data:image/png;base64,${fs.readFileSync(file).toString("base64")}` : url;
  });
  const leftovers = html.match(/(?:src|href)="\/_next\/[^"]*"/g);
  if (leftovers) throw new Error(`${destName}: uninlined refs remain: ${leftovers.join(", ")}`);
  fs.writeFileSync(path.join(root, destName), html);
  console.log(`${destName}: ${(html.length / 1024).toFixed(0)} KB`);
}

const build = () => execSync("npx next build", { cwd: root, stdio: "inherit" });

fs.cpSync(path.join(root, "tools/preview-all"), path.join(root, "app/preview-all"), { recursive: true });
try {
  build();
  inline("index.html", "preview-final-home.html");
  inline("services/documentary-video-editing.html", "preview-final-service.html");
  inline("work.html", "preview-final-work.html");
  inline("about.html", "preview-final-about.html");
  inline("contact.html", "preview-final-contact.html");
  inline("preview-all.html", "preview-final-all-v17.html");
} finally {
  fs.rmSync(path.join(root, "app/preview-all"), { recursive: true, force: true });
}
console.log("Rebuilding without preview route so out/ is the real site only…");
build();
