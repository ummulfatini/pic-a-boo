"use client";

import { useState, type FormEvent } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

type Photo = {
  photoId: string;
  guestName: string;
  createdAt: string;
  url: string;
};

export default function EventGallery() {
  const { eventId } = useParams<{ eventId: string }>();
  const [passcode, setPasscode] = useState("");
  const [photos, setPhotos] = useState<Photo[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function load(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch(
        `/api/photos?eventId=${encodeURIComponent(eventId)}`,
        { headers: { "x-admin-passcode": passcode } }
      );
      if (res.status === 401) throw new Error("Wrong passcode");
      if (!res.ok) throw new Error("Could not load photos");
      const data = await res.json();
      setPhotos(data.photos ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  if (photos === null) {
    return (
      <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-4 px-6">
        <h1 className="text-2xl font-bold">Event photos</h1>
        <form onSubmit={load} className="flex flex-col gap-3">
          <input
            type="password"
            value={passcode}
            onChange={(e) => setPasscode(e.target.value)}
            placeholder="Admin passcode"
            className="rounded-lg border border-gray-300 px-3 py-2"
            required
          />
          <button
            type="submit"
            disabled={busy}
            className="rounded-xl bg-indigo-600 px-5 py-3 font-medium text-white transition hover:bg-indigo-500 disabled:opacity-50"
          >
            {busy ? "Loading..." : "View photos"}
          </button>
          {error && <p className="text-sm text-red-600">{error}</p>}
        </form>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-4xl px-6 py-12">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Gallery ({photos.length})</h1>
        <Link href="/admin" className="text-sm text-indigo-600 underline">
          Admin
        </Link>
      </div>

      {photos.length === 0 && (
        <p className="mt-6 text-gray-500">No photos yet.</p>
      )}

      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3">
        {photos.map((p) => (
          <figure key={p.photoId}>
            <a href={p.url} target="_blank" rel="noopener noreferrer">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={p.url}
                alt={`Photo by ${p.guestName}`}
                className="aspect-square w-full rounded-lg object-cover"
              />
            </a>
            <figcaption className="mt-1 text-xs text-gray-500">
              {p.guestName} · {new Date(p.createdAt).toLocaleString()}
            </figcaption>
          </figure>
        ))}
      </div>
    </main>
  );
}