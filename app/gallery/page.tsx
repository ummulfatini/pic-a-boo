"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function Gallery() {
  const [photos, setPhotos] = useState<{ key: string; url: string }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/photos?eventId=demo")
      .then((r) => r.json())
      .then((d) => setPhotos(d.photos ?? []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <main className="mx-auto max-w-4xl px-6 py-12">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Gallery</h1>
        <Link href="/" className="text-sm text-indigo-600 underline">Upload photos</Link>
      </div>

      {loading && <p className="mt-6 text-gray-500">Loading...</p>}
      {!loading && photos.length === 0 && <p className="mt-6 text-gray-500">No photos yet.</p>}

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {photos.map((p) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={p.key} src={p.url} alt="Guest photo" className="aspect-square w-full rounded-lg object-cover" />
        ))}
      </div>
    </main>
  );
}