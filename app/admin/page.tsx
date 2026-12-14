"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { QRCodeCanvas } from "qrcode.react";

type Created = { eventId: string; name: string };

export default function Admin() {
  const [passcode, setPasscode] = useState("");
  const [name, setName] = useState("");
  const [created, setCreated] = useState<Created | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const qrWrap = useRef<HTMLDivElement>(null);

  async function createEvent(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/events", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-passcode": passcode,
        },
        body: JSON.stringify({ name }),
      });
      if (res.status === 401) throw new Error("Wrong passcode");
      if (!res.ok) throw new Error("Could not create the event");
      setCreated(await res.json());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  function downloadQR() {
    const src = qrWrap.current?.querySelector("canvas");
    if (!src || !created) return;
    const pad = 24;
    const out = document.createElement("canvas");
    out.width = src.width + pad * 2;
    out.height = src.height + pad * 2;
    const ctx = out.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(src, pad, pad);
    const a = document.createElement("a");
    a.href = out.toDataURL("image/png");
    a.download = `${created.eventId}-qr.png`;
    a.click();
  }

  const guestUrl = created
    ? `${window.location.origin}/e/${created.eventId}`
    : "";

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col gap-6 px-6 py-12">
      <h1 className="text-2xl font-bold">Create an event</h1>

      <form onSubmit={createEvent} className="flex flex-col gap-3">
        <label className="flex flex-col gap-1 text-sm">
          Admin passcode
          <input
            type="password"
            value={passcode}
            onChange={(e) => setPasscode(e.target.value)}
            className="rounded-lg border border-gray-300 px-3 py-2"
            required
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Event name
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={80}
            placeholder="e.g. Aina & Faiz Wedding"
            className="rounded-lg border border-gray-300 px-3 py-2"
            required
          />
        </label>
        <button
          type="submit"
          disabled={busy}
          className="rounded-xl bg-indigo-600 px-5 py-3 font-medium text-white transition hover:bg-indigo-500 disabled:opacity-50"
        >
          {busy ? "Creating..." : "Create event"}
        </button>
        {error && <p className="text-sm text-red-600">{error}</p>}
      </form>

      {created && (
        <section className="rounded-xl border border-gray-300 p-5">
          <h2 className="text-lg font-semibold">{created.name}</h2>
          <p className="mt-1 break-all text-sm text-gray-500">{guestUrl}</p>

          <div ref={qrWrap} className="mt-4 flex justify-center">
            <div className="rounded-lg bg-white p-3">
              <QRCodeCanvas value={guestUrl} size={220} />
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-2 text-sm">
            <button
              onClick={downloadQR}
              className="rounded-lg border border-gray-300 px-4 py-2 transition hover:border-indigo-400"
            >
              Download QR code
            </button>
            <Link
              href={`/e/${created.eventId}`}
              className="text-center text-indigo-600 underline"
            >
              Open guest page
            </Link>
            <Link
              href={`/e/${created.eventId}/gallery`}
              className="text-center text-indigo-600 underline"
            >
              View photos (admin)
            </Link>
          </div>
        </section>
      )}
    </main>
  );
}