import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-6 px-6 text-center">
      <h1 className="text-4xl font-bold">Pic-a-Boo</h1>
      <p className="text-gray-500">
        Collect every guest&apos;s photos from your celebration in one place.
        Guests scan a QR code, with no app or account needed.
      </p>
      <Link
        href="/admin"
        className="rounded-xl bg-indigo-600 px-5 py-3 font-medium text-white transition hover:bg-indigo-500"
      >
        Create an event
      </Link>
    </main>
  );
}