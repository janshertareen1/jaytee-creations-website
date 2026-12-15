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
  y = 812; text("JAYTEE CREATIONS", 50, 22, bold, rgb(1, 0.98, 0.94));
  y = 788; text("Video editing - shorts, documentaries, explainers, ads", 50, 10, regular, rgb(1, 0.75, 0.45));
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
