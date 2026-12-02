"use client";

import { useEffect, useState } from "react";

type LinkStats = {
  code: string;
  clickCount: number;
};

type DailyStat = {
  date: string;
  clickCount: number;
};

type TopLink = {
  originalUrl: string;
  code: string;
  clickCount: number;
};

const API_URL = "https://url-shortener-n9nu.onrender.com";

export default function Home() {
  const [url, setUrl] = useState("");
  const [customCode, setCustomCode] = useState("");
  const [shortUrl, setShortUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [stats, setStats] = useState<LinkStats | null>(null);
  const [dailyStats, setDailyStats] = useState<DailyStat[]>([]);
  const [topLinks, setTopLinks] = useState<TopLink[]>([]);

  // Load Top 10 immediately and refresh every 3 seconds.
  useEffect(() => {
    async function refreshTopLinks() {
      try {
        const response = await fetch(
          `${API_URL}/api/stats/top?limit=10`,
          { cache: "no-store" }
        );

        if (response.ok) {
          const data = await response.json();
          setTopLinks(data.value ?? data);
        }
      } catch {
        // Keep the last successfully loaded leaderboard.
      }
    }

    refreshTopLinks();

    const interval = setInterval(refreshTopLinks, 3000);

    return () => clearInterval(interval);
  }, []);

  // Refresh individual link analytics after a link is created.
  useEffect(() => {
    if (!stats?.code) return;

    async function refreshStats() {
      try {
        const [totalResponse, dailyResponse] = await Promise.all([
          fetch(
            `${API_URL}/api/links/${stats!.code}/stats`,
            { cache: "no-store" }
          ),
          fetch(
            `${API_URL}/api/links/${stats!.code}/daily-stats`,
            { cache: "no-store" }
          ),
        ]);

        if (totalResponse.ok) {
          const data = await totalResponse.json();

          setStats({
            code: data.code,
            clickCount: data.clickCount,
          });
        }

        if (dailyResponse.ok) {
          const data = await dailyResponse.json();
          setDailyStats(data);
        }
      } catch {
        // Keep the last successfully loaded statistics.
      }
    }

    refreshStats();

    const interval = setInterval(refreshStats, 3000);

    return () => clearInterval(interval);
  }, [stats?.code]);

  async function createShortLink() {
    setLoading(true);
    setError("");
    setShortUrl("");
    setStats(null);
    setDailyStats([]);

    try {
      const response = await fetch(`${API_URL}/api/links`, {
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
        clickCount: 0,
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  }

  const maxDailyClicks = Math.max(
    1,
    ...dailyStats.map((item) => item.clickCount)
  );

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

          {stats && (
            <div className="mt-6 space-y-5">

              <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/10 p-5">
                <p className="text-sm text-cyan-400">
                  Total clicks
                </p>

                <p className="mt-2 text-3xl font-bold">
                  {stats.clickCount}
                </p>

                <p className="mt-2 text-xs text-slate-500">
                  Automatically updates every 3 seconds
                </p>
              </div>

              <div className="rounded-xl border border-slate-700 bg-slate-950 p-5">
                <h3 className="mb-5 text-lg font-semibold">
                  Daily click analytics
                </h3>

                {dailyStats.length === 0 ? (
                  <p className="text-sm text-slate-400">
                    No clicks recorded yet.
                  </p>
                ) : (
                  <div className="space-y-5">
                    {dailyStats.map((item) => (
                      <div key={item.date}>
                        <div className="mb-2 flex justify-between text-sm">
                          <span className="text-slate-300">
                            {item.date}
                          </span>

                          <span className="font-semibold text-cyan-400">
                            {item.clickCount} clicks
                          </span>
                        </div>

                        <div className="h-3 overflow-hidden rounded-full bg-slate-800">
                          <div
                            className="h-full rounded-full bg-cyan-400 transition-all duration-500"
                            style={{
                              width: `${
                                (item.clickCount / maxDailyClicks) * 100
                              }%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </div>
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

        {/* TOP 10 LEADERBOARD */}
        <section className="mt-10 rounded-2xl border border-slate-800 bg-slate-900 p-8 shadow-2xl">

          <h2 className="mb-2 text-2xl font-bold">
            Top 10 Most-Clicked Links
          </h2>

          <p className="mb-6 text-sm text-slate-400">
            Your most popular shortened links.
          </p>

          {topLinks.length === 0 ? (
            <p className="text-sm text-slate-400">
              No links available yet.
            </p>
          ) : (
            <div className="space-y-4">
              {topLinks.map((link, index) => (
                <div
                  key={link.code}
                  className="rounded-xl border border-slate-700 bg-slate-950 p-4"
                >
                  <div className="flex items-center justify-between gap-3">

                    <div className="min-w-0">
                      <p className="font-semibold text-cyan-400">
                        #{index + 1} · {link.code}
                      </p>

                      <p className="mt-1 truncate text-sm text-slate-400">
                        {link.originalUrl}
                      </p>
                    </div>

                    <div className="shrink-0 text-right">
                      <p className="text-xl font-bold">
                        {link.clickCount}
                      </p>

                      <p className="text-xs text-slate-500">
                        clicks
                      </p>
                    </div>

                  </div>
                </div>
              ))}
            </div>
          )}

          <p className="mt-5 text-xs text-slate-500">
            Leaderboard refreshes automatically every 3 seconds.
          </p>

        </section>

        <footer className="mt-10 text-center text-sm text-slate-500">
          Built with Next.js, Spring Boot, PostgreSQL and Redis.
        </footer>

      </div>
    </main>
  );
}