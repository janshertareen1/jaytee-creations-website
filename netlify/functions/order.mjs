// JayTee Creations — order endpoint (Netlify Function)
// Receives the order panel submission, recomputes the price SERVER-SIDE
// from content/pricing.json (the client's total is never trusted),
// builds a branded PDF invoice (PAYMENT PENDING), emails it to the
// client and a copy (with client details) to the business inbox via
// Brevo, and returns the PDF as base64 so the browser can offer a
// download even if email is not configured yet.
//
// Env vars (Netlify > Site configuration > Environment variables):
//   BREVO_API_KEY     Brevo API key (free account at brevo.com)
//   ORDER_FROM_EMAIL  verified sender in Brevo (default business email)
//   PAYMENT_DETAILS   account details printed on the invoice
//                     (multi-line text; fallback message if unset)
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import pricing from "../../content/pricing.json" with { type: "json" };

// JayTee logo (Version C badge) 180px PNG, embedded for invoice header
const LOGO_PNG_B64 = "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";

const BUSINESS_EMAIL = "businessjaytee.co@gmail.com";
const WHATSAPP = "+923111786067";
const money = (n) => "$" + (Math.round(n * 100) / 100).toFixed(2).replace(/\.00$/, "");
const clean = (v, max = 300) => String(v ?? "").trim().slice(0, max);

// Estimated delivery scales with quantity: per-video time x qty
// (1 video 2 days -> 2 videos 4 days -> 3 videos 6 days).
// Recomputed here server-side from pricing.json — never from the client.
// Rush does not change the number of days; it moves the order to the
// front of the queue (same as the site copy). Keep in sync with
// scaleDelivery() in app/page.tsx.
function scaleDelivery(delivery, qty) {
  if (qty <= 1) return delivery;
  const suffix = delivery.includes("·") ? " ·" + delivery.split("·")[1] : "";
  const core = delivery.split("·")[0].trim();
  const fmtDays = (d) => `${d} day${d === 1 ? "" : "s"}`;
  const range = core.match(/^(\d+)\s*[–-]\s*(\d+)\s*hours?$/i);
  if (range) return `${(+range[1] * qty) / 24}-${(+range[2] * qty) / 24} days${suffix}`;
  const hours = core.match(/^(\d+)\s*hours?$/i);
  if (hours) {
    const h = +hours[1] * qty;
    return (h >= 48 ? fmtDays(h / 24) : `${h} hours`) + suffix;
  }
  const days = core.match(/^(\d+)\s*days?$/i);
  if (days) return fmtDays(+days[1] * qty) + suffix;
  return delivery;
}

function computeOrder(body) {
  const svc = pricing.services.find((s) => s.id === body.service);
  if (!svc) throw new Error("Unknown video type.");
  const pkg = ["Basic", "Standard", "Premium"].find(
    (p) => p.toLowerCase() === clean(body.package).toLowerCase());
  if (!pkg) throw new Error("Unknown package.");
  const qty = Math.floor(Number(body.quantity));
  if (!Number.isFinite(qty) || qty < 1 || qty > 20) throw new Error("Quantity must be 1–20.");
  const extras = pricing.extras || [];
  const priceOf = (id) => (extras.find((e) => e.id === id) || {}).price ?? 0;

  const unit = svc.prices[pkg];
  const editingSubtotal = unit * qty;
  const bulk = [...(pricing.bulkDiscounts || [])]
    .sort((a, b) => b.minVideos - a.minVideos)
    .find((d) => qty >= d.minVideos);
  const bulkOff = bulk ? bulk.off : 0;
  const bulkAmt = editingSubtotal * bulkOff;
  const thumbAmt = body.thumbnail ? priceOf("thumbnail") * qty : 0;
  const sourceAmt = body.sourceFiles ? priceOf("source") : 0;
  // rush = +25% of the editing price after bulk discount (matches site)
  const rushAmt = body.rush ? (editingSubtotal - bulkAmt) * 0.25 : 0;
  const total = editingSubtotal - bulkAmt + thumbAmt + sourceAmt + rushAmt;

  const items = [{ label: `${svc.name} — ${pkg} (${svc.packages[pkg].duration}) x ${qty}`, amount: editingSubtotal }];
  if (bulkAmt > 0) items.push({ label: `Bulk discount -${bulkOff * 100}%`, amount: -bulkAmt });
  if (thumbAmt > 0) items.push({ label: `Custom thumbnails x ${qty}`, amount: thumbAmt });
  if (sourceAmt > 0) items.push({ label: "Source / project files", amount: sourceAmt });
  if (rushAmt > 0) items.push({ label: "Rush delivery (+25%)", amount: rushAmt });
  const perVideoDelivery = svc.packages[pkg].delivery;
  return { svc, pkg, qty, items, total, advance: total / 2,
    delivery: scaleDelivery(perVideoDelivery, qty), perVideoDelivery, rush: !!body.rush };
}

async function buildPdf({ invoiceNo, date, client, order, paymentDetails }) {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([595, 842]); // A4
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const ink = rgb(0.16, 0.11, 0.06), amber = rgb(0.85, 0.45, 0.05), muted = rgb(0.45, 0.38, 0.3);
  const W = 595; let y = 790;
  const text = (s, x, size = 11, font = regular, color = ink) =>
    page.drawText(String(s).replace(/[^\x20-\x7E]/g, "-"), { x, y, size, font, color });
  const right = (s, size = 11, font = regular, color = ink) => {
    const t = String(s); text(t, W - 50 - font.widthOfTextAtSize(t, size), size, font, color);
  };
  const line = () => page.drawLine({ start: { x: 50, y: y + 14 }, end: { x: W - 50, y: y + 14 }, thickness: 1, color: rgb(0.9, 0.82, 0.7) });

  // header band
  page.drawRectangle({ x: 0, y: 770, width: W, height: 72, color: rgb(0.09, 0.07, 0.05) });
  const logoPng = await pdf.embedPng(Buffer.from(LOGO_PNG_B64, "base64"));
  page.drawImage(logoPng, { x: 42, y: 779, width: 54, height: 54 });
  y = 812; text("JAYTEE CREATIONS", 112, 22, bold, rgb(1, 0.98, 0.94));
  y = 788; text("Video editing - shorts, documentaries, explainers, ads", 112, 10, regular, rgb(1, 0.75, 0.45));
  y = 812; right("INVOICE", 22, bold, rgb(1, 0.62, 0.15));

  y = 735; text(`Invoice: ${invoiceNo}`, 50, 12, bold); right(`Date: ${date}`, 11);
  y -= 20; text("Status:", 50, 11); 
  page.drawRectangle({ x: 100, y: y - 4, width: 150, height: 20, borderColor: amber, borderWidth: 1.5 });
  text("PAYMENT PENDING", 108, 11, bold, amber);
  right(`Est. delivery: ${order.delivery}${order.qty > 1 ? ` (${order.perVideoDelivery} per video x ${order.qty})` : ""}${order.rush ? " - rush" : ""}`, 11, regular, muted);

  y -= 44; text("BILLED TO", 50, 10, bold, amber);
  const clientLines = [
    client.name, client.email,
    client.whatsapp && `WhatsApp: ${client.whatsapp}`,
    client.country && `Country: ${client.country}`,
    client.deadline && `Deadline: ${client.deadline}`,
    client.footage && `Footage/brief: ${client.footage}`,
  ].filter(Boolean);
  for (const l of clientLines) { y -= 17; text(l, 50, 11); }
  if (client.note) {
    y -= 17; text("Note:", 50, 11, bold);
    const words = client.note.split(/\s+/); let cur = "";
    for (const w of words) {
      if ((cur + " " + w).length > 78) { y -= 15; text(cur, 50, 10, regular, muted); cur = w; }
      else cur = cur ? cur + " " + w : w;
    }
    if (cur) { y -= 15; text(cur, 50, 10, regular, muted); }
  }

  y -= 34; line(); text("ORDER", 50, 10, bold, amber); right("AMOUNT", 10, bold, amber);
  for (const item of order.items) {
    y -= 22; text(item.label, 50, 11);
    right((item.amount < 0 ? "-" : "") + money(Math.abs(item.amount)), 11);
  }
  y -= 12; line(); y -= 14;
  text("TOTAL", 50, 14, bold); right(money(order.total), 14, bold);
  y -= 24; text("Advance to start (50%)", 50, 12, bold, amber); right(money(order.advance), 12, bold, amber);
  y -= 20; text("Remaining 50% on delivery, before final files.", 50, 10, regular, muted);

  y -= 40; text("PAYMENT DETAILS", 50, 10, bold, amber);
  for (const l of paymentDetails.split("\n").slice(0, 8)) { y -= 17; text(l, 50, 11); }

  y -= 36; text("NEXT STEPS", 50, 10, bold, amber);
  const steps = [
    `1. Pay the 50% advance (${money(order.advance)}) using the details above.`,
    `2. Send your payment receipt to ${BUSINESS_EMAIL} or WhatsApp ${WHATSAPP},`,
    `   quoting invoice ${invoiceNo}.`,
    "3. Work starts as soon as payment is confirmed. Remaining 50% on delivery.",
  ];
  for (const s of steps) { y -= 17; text(s, 50, 11); }

  y = 56; line(); y = 40;
  text(`JayTee Creations - ${BUSINESS_EMAIL} - WhatsApp ${WHATSAPP}`, 50, 9, regular, muted);
  return Buffer.from(await pdf.save()).toString("base64");
}

async function sendEmail({ to, toName, subject, html, pdfBase64, invoiceNo }) {
  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": process.env.BREVO_API_KEY, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      sender: { name: "JayTee Creations", email: process.env.ORDER_FROM_EMAIL || BUSINESS_EMAIL },
      to: [{ email: to, name: toName || to }],
      replyTo: { email: BUSINESS_EMAIL, name: "JayTee Creations" },
      subject, htmlContent: html,
      attachment: [{ name: `invoice-${invoiceNo}.pdf`, content: pdfBase64 }],
    }),
  });
  if (!res.ok) throw new Error(`Brevo ${res.status}: ${(await res.text()).slice(0, 200)}`);
}

export default async (req) => {
  const json = (status, obj) => new Response(JSON.stringify(obj), {
    status, headers: { "content-type": "application/json" } });
  if (req.method !== "POST") return json(405, { error: "Method not allowed" });

  let body;
  try { body = await req.json(); } catch { return json(400, { error: "Invalid request." }); }
  if (clean(body.website)) return json(200, { ok: true }); // honeypot: silently drop bots

  const client = {
    name: clean(body.name, 120), email: clean(body.email, 160),
    whatsapp: clean(body.whatsapp, 40), country: clean(body.country, 80),
    footage: clean(body.footage, 500), deadline: clean(body.deadline, 60),
    note: clean(body.note, 1000),
  };
  if (!client.name) return json(400, { error: "Please enter your name." });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(client.email))
    return json(400, { error: "Please enter a valid email address." });

  let order;
  try { order = computeOrder(body); }
  catch (e) { return json(400, { error: e.message }); }

  const now = new Date();
  const invoiceNo = `JT-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}-${Math.floor(1000 + Math.random() * 9000)}`;
  const date = now.toISOString().slice(0, 10);
  // DUMMY details until Jansher sets PAYMENT_DETAILS in Netlify env —
  // clearly labeled so a test invoice can never be paid by mistake.
  const paymentDetails = clean(process.env.PAYMENT_DETAILS, 800) ||
    "JazzCash: 03XX-XXXXXXX (dummy - real details coming soon)\n" +
    "Easypaisa: 03XX-XXXXXXX (dummy)\n" +
    "Bank / IBAN: PK00 XXXX 0000 0000 0000 0000 (dummy)";

  const pdfBase64 = await buildPdf({ invoiceNo, date, client, order, paymentDetails });
  const base = { ok: true, invoiceNo, total: order.total, advance: order.advance, delivery: order.delivery, pdfBase64 };

  if (!process.env.BREVO_API_KEY) {
    return json(200, { ...base, emailed: false,
      warning: "Invoice created. Email is not configured yet — please download the PDF and send it to " + BUSINESS_EMAIL });
  }
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const detailRows = Object.entries(client).filter(([, v]) => v)
    .map(([k, v]) => `<tr><td><b>${k}</b></td><td>${esc(v)}</td></tr>`).join("");
  try {
    await sendEmail({
      to: client.email, toName: client.name, invoiceNo, pdfBase64,
      subject: `Your JayTee Creations invoice ${invoiceNo} — ${money(order.total)} (50% advance ${money(order.advance)})`,
      html: `<p>Hi ${esc(client.name)},</p><p>Thanks for your order. Your invoice <b>${invoiceNo}</b> is attached (total <b>${money(order.total)}</b>, advance to start <b>${money(order.advance)}</b>, est. delivery <b>${esc(order.delivery)}</b>${order.qty > 1 ? ` for ${order.qty} videos (${esc(order.perVideoDelivery)} per video)` : ""}, status: PAYMENT PENDING).</p><p>Pay the advance using the payment details on the invoice, then send your receipt to ${BUSINESS_EMAIL} or WhatsApp ${WHATSAPP} quoting ${invoiceNo}. Work starts after payment confirmation.</p><p>— JayTee Creations</p>`,
    });
    await sendEmail({
      to: BUSINESS_EMAIL, toName: "JayTee Creations", invoiceNo, pdfBase64,
      subject: `New order ${invoiceNo} — ${client.name} — ${money(order.total)} (advance ${money(order.advance)})`,
      html: `<p>New website order <b>${invoiceNo}</b>: ${esc(order.svc.name)} ${order.pkg} x ${order.qty}, total <b>${money(order.total)}</b>, advance <b>${money(order.advance)}</b>, est. delivery <b>${esc(order.delivery)}</b>${order.rush ? " (rush)" : ""}. Invoice PDF attached (also sent to the client).</p><table>${detailRows}</table><p>Client will send the payment receipt — confirm payment yourself before starting.</p>`,
    });
    return json(200, { ...base, emailed: true });
  } catch (e) {
    return json(200, { ...base, emailed: false,
      warning: "Invoice created but email could not be sent (" + e.message + "). Please download the PDF and send it to " + BUSINESS_EMAIL });
  }
};

export const config = { path: "/.netlify/functions/order" };
