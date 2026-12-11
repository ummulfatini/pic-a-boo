"use client";

import { useRef, useState } from "react";
import Link from "next/link";

type Item = { name: string; progress: number; status: "waiting" | "uploading" | "done" | "error" };

const EVENT_ID = "demo";
const MAX_MB = 15;

function putFile(url: string, file: File, onProgress: (p: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.setRequestHeader("Content-Type", file.type);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error("Upload failed")));
    xhr.onerror = () => reject(new Error("Network error"));
    xhr.send(file);
  });
}

export default function Home() {
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<Item[]>([]);

  const update = (i: number, patch: Partial<Item>) =>
    setItems((prev) => prev.map((it, idx) => (idx === i ? { ...it, ...patch } : it)));

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    const list = Array.from(files);
    const start = items.length;
    setItems((prev) => [...prev, ...list.map((f) => ({ name: f.name, progress: 0, status: "waiting" as const }))]);

    for (let n = 0; n < list.length; n++) {
      const file = list[n];
      const i = start + n;
      try {
        if (file.size > MAX_MB * 1024 * 1024) throw new Error("Too large");
        update(i, { status: "uploading" });
        const res = await fetch("/api/upload-url", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ fileType: file.type, eventId: EVENT_ID }),
        });
        if (!res.ok) throw new Error("Not allowed");
        const { uploadUrl } = await res.json();
        await putFile(uploadUrl, file, (p) => update(i, { progress: p }));
        update(i, { progress: 100, status: "done" });
      } catch {
        update(i, { status: "error" });
      }
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col gap-6 px-6 py-12">
      <header className="text-center">
        <h1 className="text-3xl font-bold">Pic-a-Boo</h1>
        <p className="mt-2 text-gray-500">Share your photos from the celebration.</p>
      </header>

      <div className="flex flex-col gap-3">
        <button
          onClick={() => cameraRef.current?.click()}
          className="rounded-xl bg-indigo-600 px-5 py-4 font-medium text-white transition hover:bg-indigo-500"
        >
          Take a photo
        </button>
        <button
          onClick={() => galleryRef.current?.click()}
          className="rounded-xl border border-gray-300 px-5 py-4 font-medium transition hover:border-indigo-400"
        >
          Choose from gallery
        </button>
        <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden
          onChange={(e) => { handleFiles(e.target.files); e.target.value = ""; }} />
        <input ref={galleryRef} type="file" accept="image/*" multiple hidden
          onChange={(e) => { handleFiles(e.target.files); e.target.value = ""; }} />
      </div>

      <ul className="flex flex-col gap-3">
        {items.map((it, i) => (
          <li key={i} className="rounded-lg border border-gray-200 p-3 text-sm">
            <div className="flex justify-between gap-3">
              <span className="truncate">{it.name}</span>
              <span className={it.status === "error" ? "text-red-600" : it.status === "done" ? "text-green-600" : "text-gray-500"}>
                {it.status === "done" ? "Uploaded" : it.status === "error" ? "Failed" : it.status === "uploading" ? `${it.progress}%` : "Waiting"}
              </span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded bg-gray-100">
              <div className="h-full bg-indigo-500 transition-all" style={{ width: `${it.progress}%` }} />
            </div>
          </li>
        ))}
      </ul>

      <Link href="/gallery" className="text-center text-sm text-indigo-600 underline">
        View gallery
      </Link>
    </main>
  );
}