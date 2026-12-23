"use client";

import { useEffect, useRef, useState } from "react";

type LinkStats = {
  code: string;
  clickCount: number;
};

type TopLink = {
  originalUrl: string;
  code: string;
  clickCount: number;
};

type CopyStar = {
  id: number;
  left: number;
  top: number;
};

const API_URL = "https://url-shortener-n9nu.onrender.com";

export default function Home() {
  const [url, setUrl] = useState("");
  const [customCode, setCustomCode] = useState("");
  const [shortUrl, setShortUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "failed">(
    "idle"
  );
  const [copyStars, setCopyStars] = useState<CopyStar[]>([]);
  const [stats, setStats] = useState<LinkStats | null>(null);
  const [topLinks, setTopLinks] = useState<TopLink[]>([]);
  const copiedTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const nextCopyStarId = useRef(0);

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

  useEffect(() => {
    return () => {
      if (copiedTimeout.current) clearTimeout(copiedTimeout.current);
    };
  }, []);

  // Refresh click counts after a link is created.
  useEffect(() => {
    if (!stats?.code) return;

    async function refreshStats() {
      try {
        const totalResponse = await fetch(
          `${API_URL}/api/links/${stats!.code}/stats`,
          { cache: "no-store" }
        );

        if (totalResponse.ok) {
          const data = await totalResponse.json();

          setStats({
            code: data.code,
            clickCount: data.clickCount,
          });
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
    setCopyStatus("idle");
    if (copiedTimeout.current) clearTimeout(copiedTimeout.current);
    copiedTimeout.current = null;
    setStats(null);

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

      if (!response.ok) {
        if (response.status === 400) {
          setError("Please enter a valid http or https URL.");
        } else if (response.status === 409) {
          setError("That custom code is already taken. Try another.");
        } else if (response.status === 429) {
          setError("Too many requests. Please wait a moment and try again.");
        } else {
          setError(
            "Something went wrong. The server may be waking up, please try again in a minute."
          );
        }
        return;
      }

      const data = await response.json();

      setShortUrl(data.shortUrl);

      setStats({
        code: data.code,
        clickCount: 0,
      });
    } catch {
      setError(
        "Something went wrong. The server may be waking up, please try again in a minute."
      );
    } finally {
      setLoading(false);
    }
  }

  async function copyShortUrl(button: HTMLButtonElement) {
    if (copiedTimeout.current) clearTimeout(copiedTimeout.current);
    copiedTimeout.current = null;

    try {
      await navigator.clipboard.writeText(shortUrl);
    } catch {
      setCopyStatus("failed");
      copiedTimeout.current = setTimeout(() => {
        setCopyStatus("idle");
        copiedTimeout.current = null;
      }, 2000);
      return;
    }

    setCopyStatus("copied");
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const bounds = button.getBoundingClientRect();
      setCopyStars((current) => [
        ...current,
        {
          id: nextCopyStarId.current++,
          left: bounds.left + bounds.width / 2,
          top: bounds.top + bounds.height / 2,
        },
      ]);
    }

    copiedTimeout.current = setTimeout(() => {
      setCopyStatus("idle");
      copiedTimeout.current = null;
    }, 2000);
  }

  return (
    <main className="relative z-10 min-h-screen bg-transparent px-6 py-16 text-text">
      <div className="mx-auto max-w-3xl">

        <header className="mb-16 text-center">
          <p className="mb-4 text-sm font-semibold uppercase tracking-[0.3em] text-muted">
            Simple · Fast · Powerful
          </p>

          <h1 className="logo-glow text-5xl font-bold tracking-tight sm:text-6xl">
            Link<span className="text-accent">Shrink.</span>
          </h1>

          <p className="mt-5 text-lg text-muted">
            Turn long URLs into short, shareable links.
          </p>
        </header>

        <section className="rounded-2xl border border-border bg-card p-8 shadow-[0_0_40px_rgba(255,255,255,0.04)]">

          <h2 className="mb-6 text-2xl font-semibold">
            Create your short link
          </h2>

          <label className="mb-2 block text-sm text-muted">
            Destination URL
          </label>

          <input
            type="url"
            value={url}
            onChange={(event) => {
              setUrl(event.target.value);
              setError("");
            }}
            placeholder="https://example.com/your/long/url"
            className="mb-6 w-full rounded-xl border border-border bg-bg px-4 py-4 text-text outline-none transition focus:border-accent"
          />

          <label className="mb-2 block text-sm text-muted">
            Custom code (optional)
          </label>

          <input
            type="text"
            value={customCode}
            onChange={(event) => {
              setCustomCode(event.target.value);
              setError("");
            }}
            placeholder="myLink123"
            className="mb-6 w-full rounded-xl border border-border bg-bg px-4 py-4 text-text outline-none transition focus:border-accent"
          />

          <button
            onClick={createShortLink}
            disabled={loading || !url.trim()}
            className="w-full rounded-xl bg-accent px-6 py-4 font-bold text-bg transition hover:bg-[#E5E5E5] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Shortening…" : "Shorten URL →"}
          </button>

          <p className="mt-3 text-xs text-muted">
            The server runs on a free tier and may take up to a minute to wake up
            on the first request.
          </p>

          {error && (
            <p className="mt-5 rounded-lg bg-error/10 p-4 text-error">
              {error}
            </p>
          )}

          {stats && (
            <div className="mt-6 space-y-5">

              <div className="rounded-xl border border-border bg-card p-5 shadow-[0_0_40px_rgba(255,255,255,0.04)]">
                <p className="text-sm text-accent">
                  Total clicks
                </p>

                <p className="mt-2 text-3xl font-bold text-accent">
                  {stats.clickCount}
                </p>

                <p className="mt-2 text-xs text-muted">
                  Automatically updates every 3 seconds
                </p>
              </div>

            </div>
          )}

          {shortUrl && (
            <div className="mt-6 rounded-xl border border-yellow-400/40 bg-card p-5 shadow-[0_0_40px_rgba(255,255,255,0.04)]">
              <p className="mb-2 text-sm text-yellow-400">
                Your short link is ready!
              </p>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <a
                  href={shortUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="break-all font-semibold text-text underline"
                >
                  {shortUrl}
                </a>

                <button
                  onClick={(event) => copyShortUrl(event.currentTarget)}
                  className="w-32 min-w-32 shrink-0 whitespace-nowrap rounded-lg bg-accent px-4 py-2 font-semibold text-bg transition hover:bg-[#E5E5E5]"
                >
                  {copyStatus === "copied"
                    ? "Copied!"
                    : copyStatus === "failed"
                      ? "Copy failed"
                      : "Copy"}
                </button>
              </div>
            </div>
          )}
        </section>

        {/* TOP 10 LEADERBOARD */}
        <section className="mt-10 rounded-2xl border border-border bg-card p-8 shadow-[0_0_40px_rgba(255,255,255,0.04)]">

          <h2 className="mb-2 text-2xl font-bold">
            Top 10 Most-Clicked Links
          </h2>

          <p className="mb-6 text-sm text-muted">
            The most-clicked links across LinkShrink.
          </p>

          {topLinks.length === 0 ? (
            <p className="text-sm text-muted">
              No links yet. Create the first one above.
            </p>
          ) : (
            <div className="space-y-4">
              {topLinks.map((link, index) => (
                <div
                  key={link.code}
                  className="rounded-xl border border-border bg-card p-4 shadow-[0_0_40px_rgba(255,255,255,0.04)]"
                >
                  <div className="flex items-center justify-between gap-3">

                    <div className="min-w-0">
                      <p className="font-semibold text-accent">
                        #{index + 1} · {link.code}
                      </p>

                      <p
                        className="mt-1 truncate text-sm text-muted"
                        title={link.originalUrl}
                      >
                        {link.originalUrl.length > 50
                          ? `${link.originalUrl.slice(0, 50)}…`
                          : link.originalUrl}
                      </p>
                    </div>

                    <div className="shrink-0 text-right">
                      <p                       className="text-xl font-bold text-accent">
                        {link.clickCount}
                      </p>

                      <p className="text-xs text-muted">
                        clicks
                      </p>
                    </div>

                  </div>
                </div>
              ))}
            </div>
          )}

          <p className="mt-5 text-xs text-muted">
            Leaderboard refreshes automatically every 3 seconds.
          </p>

        </section>

        <footer className="mt-10 text-center text-sm text-muted">
          Built with Next.js, Spring Boot, PostgreSQL and Redis.
        </footer>

      </div>
      {copyStars.map((star) => (
        <div
          key={star.id}
          aria-hidden="true"
          className="copy-shooting-star"
          style={{ left: star.left, top: star.top }}
          onAnimationEnd={(event) => {
            if (event.target === event.currentTarget) {
              setCopyStars((current) =>
                current.filter((item) => item.id !== star.id)
              );
            }
          }}
        >
          <div className="copy-shooting-star__tail" />
          <svg
            className="copy-shooting-star__icon"
            viewBox="0 0 24 24"
            fill="#FACC15"
          >
            <path d="M12 2.5 14.93 8.44l6.57.95-4.75 4.63 1.12 6.54L12 17.47l-5.87 3.09 1.12-6.54L2.5 9.39l6.57-.95L12 2.5Z" />
          </svg>
          {[1, 2, 3, 4].map((sparkle) => (
            <span
              key={sparkle}
              className={`copy-shooting-star__sparkle copy-shooting-star__sparkle--${sparkle}`}
            />
          ))}
        </div>
      ))}
    </main>
  );
}