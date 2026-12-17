"use client";
import { useRef, useState } from "react";

/* Free AI BG Remover (experiment, Dec 18, 2026).
   100% in the visitor's browser: open-source u2netp model (rembg, MIT)
   self-hosted at /models/u2netp.onnx, run with onnxruntime-web (MIT)
   loaded lazily from CDN only when the visitor clicks Remove.
   No paid API, no key, the photo never leaves the device. */

const ORT_CDN = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/";
const MODEL_URL = "/models/u2netp.onnx";
const SIZE = 320;

declare global {
  interface Window { ort?: any }
}

let sessionPromise: Promise<any> | null = null;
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
async function getSession() {
  if (!sessionPromise) {
    sessionPromise = (async () => {
      const ort = await loadOrt();
      ort.env.wasm.wasmPaths = ORT_CDN;
      ort.env.wasm.numThreads = 1;
      return ort.InferenceSession.create(MODEL_URL, { executionProviders: ["wasm"] });
    })();
  }
  return sessionPromise;
}

async function removeBackground(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 2048 / Math.max(bmp.width, bmp.height));
  const W = Math.max(1, Math.round(bmp.width * scale));
  const H = Math.max(1, Math.round(bmp.height * scale));

  // Preprocess like rembg: resize 320x320, normalize by max, ImageNet mean/std
  const small = document.createElement("canvas");
  small.width = SIZE; small.height = SIZE;
  const sctx = small.getContext("2d")!;
  sctx.drawImage(bmp, 0, 0, SIZE, SIZE);
  const px = sctx.getImageData(0, 0, SIZE, SIZE).data;
  let max = 0;
  for (let i = 0; i < px.length; i += 4) max = Math.max(max, px[i], px[i + 1], px[i + 2]);
  if (!max) max = 255;
  const mean = [0.485, 0.456, 0.406], std = [0.229, 0.224, 0.225];
  const input = new Float32Array(3 * SIZE * SIZE);
  for (let i = 0, j = 0; i < px.length; i += 4, j++) {
    for (let c = 0; c < 3; c++) {
      input[c * SIZE * SIZE + j] = (px[i + c] / max - mean[c]) / std[c];
    }
  }

  const ort = await loadOrt();
  const session = await getSession();
  const feeds: Record<string, any> = {};
  feeds[session.inputNames[0]] = new ort.Tensor("float32", input, [1, 3, SIZE, SIZE]);
  const out = await session.run(feeds);
  const pred: Float32Array = out[session.outputNames[0]].data;

  // Min-max normalize the mask (rembg does the same)
  let mn = Infinity, mx = -Infinity;
  for (const v of pred) { if (v < mn) mn = v; if (v > mx) mx = v; }
  const range = mx - mn || 1;
  const maskSmall = document.createElement("canvas");
  maskSmall.width = SIZE; maskSmall.height = SIZE;
  const mctx = maskSmall.getContext("2d")!;
  const mimg = mctx.createImageData(SIZE, SIZE);
  for (let j = 0; j < SIZE * SIZE; j++) {
    const a = Math.round(((pred[j] - mn) / range) * 255);
    mimg.data[j * 4 + 3] = a;
  }
  mctx.putImageData(mimg, 0, 0);

  // Composite at full (capped) size: original pixels x mask alpha
  const full = document.createElement("canvas");
  full.width = W; full.height = H;
  const fctx = full.getContext("2d")!;
  fctx.drawImage(bmp, 0, 0, W, H);
  const img = fctx.getImageData(0, 0, W, H);

  const maskFull = document.createElement("canvas");
  maskFull.width = W; maskFull.height = H;
  const mfctx = maskFull.getContext("2d")!;
  mfctx.imageSmoothingEnabled = true;
  mfctx.drawImage(maskSmall, 0, 0, W, H);
  const alpha = mfctx.getImageData(0, 0, W, H).data;
  for (let i = 0; i < img.data.length; i += 4) img.data[i + 3] = alpha[i + 3];
  fctx.putImageData(img, 0, 0);

  return new Promise((resolve, reject) =>
    full.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not create the PNG."))), "image/png"));
}

export default function BgRemover() {
  const [origUrl, setOrigUrl] = useState<string | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState("");
  const [status, setStatus] = useState<"idle" | "working" | "done" | "error">("idle");
  const [message, setMessage] = useState("");
  const fileRef = useRef<File | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const pick = (f: File | undefined) => {
    if (!f) return;
    if (!f.type.startsWith("image/")) { setStatus("error"); setMessage("Please choose an image file (JPG or PNG)."); return; }
    fileRef.current = f;
    setFileName(f.name.replace(/\.[^.]+$/, ""));
    setOrigUrl(URL.createObjectURL(f));
    setResultUrl(null);
    setStatus("idle"); setMessage("");
  };

  const run = async () => {
    if (!fileRef.current) return;
    setStatus("working");
    setMessage("Loading the AI model and removing the background… first time takes a few seconds.");
    try {
      const blob = await removeBackground(fileRef.current);
      setResultUrl(URL.createObjectURL(blob));
      setStatus("done"); setMessage("Done — background removed. Download your transparent PNG below.");
    } catch (e: any) {
      setStatus("error");
      setMessage(e?.message || "Something went wrong. Try a different image.");
    }
  };

  return (
    <div className="bgr">
      <div className="bgr-badges" aria-hidden="true">
        <span>✦ Free</span><span>✦ Unlimited</span><span>✦ No sign-up</span><span>✦ Private — runs on your device</span>
      </div>
      <div className="bgr-drop"
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files?.[0]); }}
        role="button" tabIndex={0}
        onKeyDown={(e) => e.key === "Enter" && inputRef.current?.click()}>
        <span className="bgr-icon" aria-hidden="true">✂</span>
        <b>{origUrl ? "Choose a different image" : "Drop your image here, or tap to choose"}</b>
        <span>JPG or PNG · free · unlimited · your photo never leaves your device</span>
        <input ref={inputRef} type="file" accept="image/*" hidden
          onChange={(e) => pick(e.target.files?.[0])} />
      </div>

      {message && <p className={"bgr-msg" + (status === "error" ? " err" : "")}>{message}</p>}

      {origUrl && (
        <>
          <div className="bgr-previews">
            <figure>
              <div className="bgr-frame"><img src={origUrl} alt="Original" /></div>
              <figcaption>Before</figcaption>
            </figure>
            <figure>
              <div className="bgr-frame checker">
                {resultUrl
                  ? <img src={resultUrl} alt="Background removed" />
                  : <span className="bgr-wait">{status === "working" ? "Removing…" : "Your result will appear here"}</span>}
              </div>
              <figcaption>After</figcaption>
            </figure>
          </div>
          <div className="bgr-actions">
            <button className="btn btn-amber big" onClick={run} disabled={status === "working"}>
              {status === "working" ? "Working…" : "Remove Background"}
            </button>
            {resultUrl && (
              <a className="btn btn-line big" href={resultUrl} download={(fileName || "image") + "-no-bg.png"}>
                Download PNG ↓
              </a>
            )}
          </div>
        </>
      )}
    </div>
  );
}
