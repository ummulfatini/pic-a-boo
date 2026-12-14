"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";

type Item = {
  name: string;
  progress: number;
  status: "waiting" | "uploading" | "done" | "error";
};

const MAX_MB = 15;

function putFile(url: string, file: File, onProgress: (p: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.setRequestHeader("Content-Type", file.type);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () =>
      xhr.status >= 200 && xhr.status < 300
        ? resolve()
        : reject(new Error("Upload failed"));
    xhr.onerror = () => reject(new Error("Network error"));
    xhr.send(file);
  });
}

export default function GuestPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [guestName, setGuestName] = useState("");
  const [eventName, setEventName] = useState("");
  const [state, setState] = useState<"loading" | "ready" | "missing">("loading");

  useEffect(() => {
    fetch(`/api/events?eventId=${encodeURIComponent(eventId)}`)
      .then((r) => {
        if (!r.ok) throw new Error("missing");
        return r.json();
      })
      .then((d) => {
        setEventName(d.name);
        setState("ready");
      })
      .catch(() => setState("missing"));
  }, [eventId]);

  const update = (i: number, patch: Partial<Item>) =>
    setItems((prev) => prev.map((it, idx) => (idx === i ? { ...it, ...patch } : it)));

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    const list = Array.from(files);
    const start = items.length;
    setItems((prev) => [
      ...prev,
      ...list.map((f) => ({ name: f.name, progress: 0, status: "waiting" as const })),
    ]);

    for (let n = 0; n < list.length; n++) {
      const file = list[n];
      const i = start + n;
      try {
        if (file.size > MAX_MB * 1024 * 1024) throw new Error("Too large");
        update(i, { status: "uploading" });

        const res = await fetch("/api/upload-url", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ fileType: file.type, eventId }),
        });
        if (!res.ok) throw new Error("Not allowed");
        const { uploadUrl, key } = await res.json();

        await putFile(uploadUrl, file, (p) => update(i, { progress: p }));

        const save = await fetch("/api/photos", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ eventId, key, guestName }),
        });
        if (!save.ok) throw new Error("Save failed");

        update(i, { progress: 100, status: "done" });
      } catch {
        update(i, { status: "error" });
      }
    }
  }

  if (state === "loading") {
    return (
      <main className="mx-auto flex min-h-screen max-w-md items-center justify-center px-6">
        <p className="text-gray-500">Loading...</p>
      </main>
    );
  }

  if (state === "missing") {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-2 px-6 text-center">
        <h1 className="text-2xl font-bold">Event not found</h1>
        <p className="text-gray-500">
          Check the QR code or link and try again.
        </p>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col gap-6 px-6 py-12">
      <header className="text-center">
        <p className="text-sm uppercase tracking-widest text-indigo-500">
          Pic-a-Boo
        </p>
        <h1 className="mt-1 text-3xl font-bold">{eventName}</h1>
        <p className="mt-2 text-gray-500">
          Share your photos from the celebration.
        </p>
      </header>

      <label className="flex flex-col gap-1 text-sm">
        Your name (optional)
        <input
          value={guestName}
          onChange={(e) => setGuestName(e.target.value)}
          maxLength={50}
          placeholder="e.g. Aunt Siti"
          className="rounded-lg border border-gray-300 px-3 py-2"
        />
      </label>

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
        <input
          ref={cameraRef}
          type="file"
          accept="image/*"
          capture="environment"
          hidden
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = "";
          }}
        />
        <input
          ref={galleryRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </div>

      <ul className="flex flex-col gap-3">
        {items.map((it, i) => (
          <li key={i} className="rounded-lg border border-gray-200 p-3 text-sm">
            <div className="flex justify-between gap-3">
              <span className="truncate">{it.name}</span>
              <span
                className={
                  it.status === "error"
                    ? "text-red-600"
                    : it.status === "done"
                    ? "text-green-600"
                    : "text-gray-500"
                }
              >
                {it.status === "done"
                  ? "Uploaded"
                  : it.status === "error"
                  ? "Failed"
                  : it.status === "uploading"
                  ? `${it.progress}%`
                  : "Waiting"}
              </span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded bg-gray-100">
              <div
                className="h-full bg-indigo-500 transition-all"
                style={{ width: `${it.progress}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}