"use client";
import { useRef, useState } from "react";

/* Free AI Voice Generator (Dec 18, 2026) — SAFE license route only:
   Kokoro-82M model (Apache-2.0) run directly with onnxruntime-web (MIT),
   phonemes from misaki-js (Apache-2.0). No kokoro-js bundle, no eSpeak NG,
   no GPL code anywhere. Everything runs in the visitor's browser; the
   script never leaves the device. Model/voices load lazily on Generate. */

const ORT_CDN = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/";
const MISAKI_ESM = "https://cdn.jsdelivr.net/npm/misaki-js@0.2.0/src/index.js";
const MISAKI_DATA = "https://cdn.jsdelivr.net/npm/misaki-js@0.2.0/data/";
const HF = "https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main/";
const MODEL_URL = HF + "onnx/model_quantized.onnx"; // ~92 MB, 8-bit
const SAMPLE_RATE = 24000;
const MAX_CHARS = 2000;

/* 12 best English voices by Kokoro quality grade (Dec 18, 2026):
   Heart A, Bella A-, Nicole B-, Emma B-, Aoede/Kore/Fenrir/Michael/Puck C+,
   Isabella/Fable-class C, George C, Onyx kept for deep narration. */
const VOICES = [
  { id: "af_heart", label: "Heart — American female (best quality)", lang: "us" },
  { id: "af_bella", label: "Bella — American female", lang: "us" },
  { id: "af_nicole", label: "Nicole — American female, soft", lang: "us" },
  { id: "af_aoede", label: "Aoede — American female, warm", lang: "us" },
  { id: "af_kore", label: "Kore — American female, clear", lang: "us" },
  { id: "am_fenrir", label: "Fenrir — American male, strong", lang: "us" },
  { id: "am_michael", label: "Michael — American male", lang: "us" },
  { id: "am_puck", label: "Puck — American male, energetic", lang: "us" },
  { id: "am_onyx", label: "Onyx — American male, deep", lang: "us" },
  { id: "bf_emma", label: "Emma — British female", lang: "gb" },
  { id: "bf_isabella", label: "Isabella — British female, elegant", lang: "gb" },
  { id: "bm_george", label: "George — British male", lang: "gb" },
] as const;

/* Kokoro phoneme -> token id map (hexgrad/Kokoro-82M config.json, Apache-2.0) */
const VOCAB: Record<string, number> = {
  ";": 1, ":": 2, ",": 3, ".": 4, "!": 5, "?": 6, "—": 9, "…": 10, '"': 11,
  "(": 12, ")": 13, "“": 14, "”": 15, " ": 16, "̃": 17, "ʣ": 18, "ʥ": 19,
  "ʦ": 20, "ʨ": 21, "ᵝ": 22, "ꭧ": 23, A: 24, I: 25, O: 31, Q: 33, S: 35,
  T: 36, W: 39, Y: 41, "ᵊ": 42, a: 43, b: 44, c: 45, d: 46, e: 47, f: 48,
  h: 50, i: 51, j: 52, k: 53, l: 54, m: 55, n: 56, o: 57, p: 58, q: 59,
  r: 60, s: 61, t: 62, u: 63, v: 64, w: 65, x: 66, y: 67, z: 68, "ɑ": 69,
  "ɐ": 70, "ɒ": 71, "æ": 72, "β": 75, "ɔ": 76, "ɕ": 77, "ç": 78, "ɖ": 80,
  "ð": 81, "ʤ": 82, "ə": 83, "ɚ": 85, "ɛ": 86, "ɜ": 87, "ɟ": 90, "ɡ": 92,
  "ɥ": 99, "ɨ": 101, "ɪ": 102, "ʝ": 103, "ɯ": 110, "ɰ": 111, "ŋ": 112,
  "ɳ": 113, "ɲ": 114, "ɴ": 115, "ø": 116, "ɸ": 118, "θ": 119, "œ": 120,
  "ɹ": 123, "ɾ": 125, "ɻ": 126, "ʁ": 128, "ɽ": 129, "ʂ": 130, "ʃ": 131,
  "ʈ": 132, "ʧ": 133, "ʊ": 135, "ʋ": 136, "ʌ": 138, "ɣ": 139, "ɤ": 140,
  "χ": 142, "ʎ": 143, "ʒ": 147, "ʔ": 148, "ˈ": 156, "ˌ": 157, "ː": 158,
  "ʰ": 162, "ʲ": 164, "↓": 169, "→": 171, "↗": 172, "↘": 173, "ᵻ": 177,
};

declare global {
  interface Window { ort?: any }
}

function loadOrt(): Promise<any> {
  if (window.ort) return Promise.resolve(window.ort);
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = ORT_CDN + "ort.min.js";
    s.onload = () => resolve(window.ort);
    s.onerror = () => reject(new Error("Could not load the AI engine. Check your connection and try again."));
    document.head.appendChild(s);
  });
}

/* Fetch with progress + Cache API so the ~92 MB model downloads only once. */
async function fetchCached(url: string, onProgress?: (mb: number, pct: number) => void): Promise<ArrayBuffer> {
  let cache: Cache | null = null;
  try { cache = await caches.open("jaytee-voice-v1"); } catch {}
  if (cache) {
    const hit = await cache.match(url);
    if (hit) return hit.arrayBuffer();
  }
  const res = await fetch(url);
  if (!res.ok || !res.body) throw new Error("Download failed. Check your connection and try again.");
  const total = Number(res.headers.get("content-length")) || 0;
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let got = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value); got += value.length;
    if (onProgress) onProgress(got / 1048576, total ? Math.round((got / total) * 100) : 0);
  }
  const buf = new Uint8Array(got);
  let off = 0;
  for (const c of chunks) { buf.set(c, off); off += c.length; }
  if (cache) {
    try { await cache.put(url, new Response(buf.slice().buffer)); } catch {}
  }
  return buf.buffer;
}

let sessionPromise: Promise<any> | null = null;
const g2pCache: Record<string, Promise<(t: string) => string>> = {};
const voiceCache: Record<string, Promise<Float32Array>> = {};

async function getSession(onProgress: (msg: string) => void) {
  if (!sessionPromise) {
    sessionPromise = (async () => {
      const ort = await loadOrt();
      ort.env.wasm.wasmPaths = ORT_CDN;
      ort.env.wasm.numThreads = Math.min(4, navigator.hardwareConcurrency || 1);
      onProgress("Downloading the voice model (first time only, about 92 MB)…");
      const buf = await fetchCached(MODEL_URL, (mb, pct) =>
        onProgress(`Downloading the voice model… ${mb.toFixed(0)} MB${pct ? ` (${pct}%)` : ""} — first time only, keep this tab open.`));
      onProgress("Preparing the voice model…");
      return ort.InferenceSession.create(new Uint8Array(buf), { executionProviders: ["wasm"] });
    })().catch((e) => { sessionPromise = null; throw e; });
  }
  return sessionPromise;
}

function getG2p(lang: string) {
  if (!g2pCache[lang]) {
    g2pCache[lang] = (async () => {
      // Dynamic ESM import from CDN; webpackIgnore keeps it out of the bundle.
      const mod: any = await import(/* webpackIgnore: true */ MISAKI_ESM);
      return mod.fromUrl(MISAKI_DATA)(lang);
    })().catch((e) => { delete g2pCache[lang]; throw e; });
  }
  return g2pCache[lang];
}

function getVoice(id: string) {
  if (!voiceCache[id]) {
    voiceCache[id] = fetchCached(HF + "voices/" + id + ".bin")
      .then((b) => new Float32Array(b))
      .catch((e) => { delete voiceCache[id]; throw e; });
  }
  return voiceCache[id];
}

function splitScript(text: string): string[] {
  const sentences = text.replace(/\s+/g, " ").match(/[^.!?…]+[.!?…]*/g) || [text];
  const chunks: string[] = [];
  let cur = "";
  for (const s of sentences) {
    const t = s.trim();
    if (!t) continue;
    if (cur && (cur.length + t.length > 350)) { chunks.push(cur); cur = t; }
    else cur = cur ? cur + " " + t : t;
  }
  if (cur) chunks.push(cur);
  return chunks;
}

function wavBlob(samples: Float32Array): Blob {
  const buf = new ArrayBuffer(44 + samples.length * 2);
  const v = new DataView(buf);
  const wstr = (o: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  wstr(0, "RIFF"); v.setUint32(4, 36 + samples.length * 2, true); wstr(8, "WAVE");
  wstr(12, "fmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true);
  v.setUint16(22, 1, true); v.setUint32(24, SAMPLE_RATE, true);
  v.setUint32(28, SAMPLE_RATE * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  wstr(36, "data"); v.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return new Blob([buf], { type: "audio/wav" });
}

export default function VoiceGenerator() {
  const [text, setText] = useState("Welcome to JayTee Creations. This voice was generated free, right in your browser.");
  const [voice, setVoice] = useState<string>("af_heart");
  const [speed, setSpeed] = useState(1);
  const [status, setStatus] = useState<"idle" | "working" | "done" | "error">("idle");
  const [message, setMessage] = useState("");
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [seconds, setSeconds] = useState(0);
  const busyRef = useRef(false);

  const generate = async () => {
    const script = text.trim();
    if (!script || busyRef.current) return;
    if (script.length > MAX_CHARS) {
      setStatus("error");
      setMessage(`Script is too long — keep it under ${MAX_CHARS} characters (about 2 minutes of speech) per generation.`);
      return;
    }
    busyRef.current = true;
    setStatus("working"); setAudioUrl(null);
    try {
      const v = VOICES.find((x) => x.id === voice) || VOICES[0];
      setMessage("Loading the voice engine… first time downloads about 110 MB in total, then it is saved in your browser.");
      const [ort, session, phonemize, style] = await Promise.all([
        loadOrt(), getSession(setMessage), getG2p(v.lang), getVoice(v.id),
      ]);
      const chunks = splitScript(script);
      const parts: Float32Array[] = [];
      for (let i = 0; i < chunks.length; i++) {
        setMessage(`Generating voice… part ${i + 1} of ${chunks.length}. Keep this tab open.`);
        const phonemes = phonemize(chunks[i]);
        const ids = [...phonemes].map((ch) => VOCAB[ch]).filter((n) => n !== undefined).slice(0, 510);
        if (!ids.length) continue;
        const offset = 256 * Math.min(Math.max(ids.length, 0), 509);
        const out = await session.run({
          input_ids: new ort.Tensor("int64", BigInt64Array.from([0n, ...ids.map(BigInt), 0n]), [1, ids.length + 2]),
          style: new ort.Tensor("float32", style.slice(offset, offset + 256), [1, 256]),
          speed: new ort.Tensor("float32", Float32Array.from([speed]), [1]),
        });
        parts.push(out[session.outputNames[0]].data as Float32Array);
        // small pause between sentences
        parts.push(new Float32Array(Math.round(SAMPLE_RATE * 0.25)));
      }
      if (!parts.length) throw new Error("Could not generate voice from that text. Try plain English sentences.");
      const total = parts.reduce((a, p) => a + p.length, 0);
      const all = new Float32Array(total);
      let off = 0;
      for (const p of parts) { all.set(p, off); off += p.length; }
      setAudioUrl(URL.createObjectURL(wavBlob(all)));
      setSeconds(Math.round(total / SAMPLE_RATE));
      setStatus("done");
      setMessage("Done — your voiceover is ready. Play it or download the WAV below.");
    } catch (e: any) {
      setStatus("error");
      setMessage(e?.message || "Something went wrong. Check your connection and try again.");
    } finally {
      busyRef.current = false;
    }
  };

  return (
    <div className="bgr">
      <div className="bgr-badges" aria-hidden="true">
        <span>✦ Free</span><span>✦ No sign-up</span><span>✦ Unlimited</span><span>✦ Private — runs on your device</span>
      </div>

      <label className="vg-label" htmlFor="vg-script">Your script (English)</label>
      <textarea id="vg-script" className="vg-text" rows={5} maxLength={MAX_CHARS + 200}
        value={text} onChange={(e) => setText(e.target.value)}
        placeholder="Type or paste your script here…" />
      <p className="vg-count">{text.trim().length} / {MAX_CHARS} characters · about {Math.max(1, Math.round(text.trim().split(/\s+/).filter(Boolean).length / 2.5))} seconds of speech</p>

      <div className="vg-row">
        <div className="vg-field">
          <label className="vg-label" htmlFor="vg-voice">Voice</label>
          <select id="vg-voice" className="vg-select" value={voice} onChange={(e) => setVoice(e.target.value)}>
            {VOICES.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
          </select>
        </div>
        <div className="vg-field vg-speed">
          <label className="vg-label" htmlFor="vg-speed">Speed · {speed.toFixed(2)}×</label>
          <input id="vg-speed" type="range" min={0.7} max={1.4} step={0.05}
            value={speed} onChange={(e) => setSpeed(Number(e.target.value))} />
        </div>
      </div>

      <p className="sub-note">
        Heads up: the first generation downloads the AI voice model (about <b>110 MB</b> in total)
        into your browser. After that it is saved on your device and starts fast.
        Your script is never uploaded anywhere.
      </p>

      {message && <p className={"bgr-msg" + (status === "error" ? " err" : "")}>{message}</p>}

      <div className="bgr-actions">
        <button className="btn btn-amber big" onClick={generate} disabled={status === "working" || !text.trim()}>
          {status === "working" ? "Generating…" : "🎙 Generate Voice"}
        </button>
        {audioUrl && (
          <a className="btn btn-line big" href={audioUrl} download="jaytee-voiceover.wav">Download WAV ↓</a>
        )}
      </div>

      {audioUrl && (
        <div className="vg-player">
          <audio controls src={audioUrl} preload="metadata" />
          <span>{seconds} seconds · WAV · 24 kHz · free for commercial use</span>
        </div>
      )}

      <p className="vg-credits">
        Built with open-source AI: Kokoro-82M voice model (Apache-2.0) · misaki-js (Apache-2.0) ·
        ONNX Runtime Web (MIT). Generated audio is yours to use, including commercially.
      </p>
    </div>
  );
}
