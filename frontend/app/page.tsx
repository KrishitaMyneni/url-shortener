
"use client";

import { useState } from "react";

export default function Home() {
  const [url, setUrl] = useState("");
  const [customCode, setCustomCode] = useState("");
  const [shortUrl, setShortUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [stats, setStats] = useState<{
    code: string;
    clicks: number;
  } | null>(null);

  async function createShortLink() {
    setLoading(true);
    setError("");
    setShortUrl("");
    setStats(null);

    try {
      const response = await fetch("http://localhost:8080/api/links", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          url,
          customCode: customCode || null,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Could not create short link");
      }

      setShortUrl(data.shortUrl);
      setStats({
        code: data.code,
        clicks: 0,
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 px-6 py-16 text-white">
      <div className="mx-auto max-w-3xl">
        <header className="mb-16 text-center">
          <p className="mb-4 text-sm font-semibold uppercase tracking-[0.3em] text-cyan-400">
            Simple · Fast · Powerful
          </p>

          <h1 className="text-5xl font-bold tracking-tight sm:text-6xl">
            Link<span className="text-cyan-400">Shrink.</span>
          </h1>

          <p className="mt-5 text-lg text-slate-400">
            Turn long URLs into short, shareable links.
          </p>
        </header>

        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-8 shadow-2xl">
          <h2 className="mb-6 text-2xl font-semibold">
            Create your short link
          </h2>

          <label className="mb-2 block text-sm text-slate-300">
            Destination URL
          </label>

          <input
            type="url"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            placeholder="https://example.com/your/long/url"
            className="mb-6 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-4 text-white outline-none transition focus:border-cyan-400"
          />

          <label className="mb-2 block text-sm text-slate-300">
            Custom code (optional)
          </label>

          <input
            type="text"
            value={customCode}
            onChange={(event) => setCustomCode(event.target.value)}
            placeholder="myLink123"
            className="mb-6 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-4 text-white outline-none transition focus:border-cyan-400"
          />

          <button
            onClick={createShortLink}
            disabled={loading || !url.trim()}
            className="w-full rounded-xl bg-cyan-500 px-6 py-4 font-bold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Creating..." : "Shorten URL →"}
          </button>

          {error && (
            <p className="mt-5 rounded-lg bg-red-500/10 p-4 text-red-400">
              {error}
            </p>
          )}

          {shortUrl && (
            <div className="mt-6 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-5">
              <p className="mb-2 text-sm text-emerald-400">
                Your short link is ready!
              </p>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <a
                  href={shortUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="break-all font-semibold text-white underline"
                >
                  {shortUrl}
                </a>

                <button
                  onClick={() => navigator.clipboard.writeText(shortUrl)}
                  className="rounded-lg bg-emerald-500 px-4 py-2 font-semibold text-slate-950 hover:bg-emerald-400"
                >
                  Copy
                </button>
              </div>
            </div>
          )}
        </section>

        <footer className="mt-10 text-center text-sm text-slate-500">
          Built with Next.js, Spring Boot, PostgreSQL and Redis.
        </footer>
      </div>
    </main>
  );
}
