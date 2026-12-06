"use client";
import { useRef, useState } from "react";

async function compressImage(file: File) {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, 1400 / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  const data = canvas.toDataURL("image/webp", 0.78);
  if (data.length > 700_000) throw new Error("Image is still too large. Choose a smaller image.");
  return data;
}

export default function VisionImageInput({ initial = "" }: { initial?: string }) {
  const [image, setImage] = useState(initial);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  async function setFile(file?: File) {
    if (!file || !file.type.startsWith("image/")) return;
    setError("");
    try { setImage(await compressImage(file)); } catch (e) { setError(e instanceof Error ? e.message : "Could not load image."); }
  }
  return <div onPaste={(event) => { const file = Array.from(event.clipboardData.files).find((item) => item.type.startsWith("image/")) ?? Array.from(event.clipboardData.items).find((item) => item.type.startsWith("image/"))?.getAsFile() ?? undefined; if (file) { event.preventDefault(); void setFile(file); } }} className="space-y-2 rounded-lg border border-dashed border-slate-300 p-3">
    <input type="hidden" name="boardImageData" value={image} />
    <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={(event) => void setFile(event.target.files?.[0])} />
    <div className="flex flex-wrap items-center justify-between gap-2"><span className="text-xs text-slate-600">Vision image · upload or paste here</span><div className="flex gap-2"><button type="button" onClick={() => inputRef.current?.click()} className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs text-slate-700 hover:bg-slate-50">Choose image</button>{image && <button type="button" onClick={() => setImage("")} className="rounded-lg px-2 py-1 text-xs text-rose-600 hover:bg-rose-50">Remove</button>}</div></div>
    {image && <img src={image} alt="Vision board preview" className="max-h-48 w-full rounded-lg object-cover" />}
    {error && <p role="alert" className="text-xs text-rose-600">{error}</p>}
  </div>;
}
