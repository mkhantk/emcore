"use client";

import { useEffect, useRef, useState } from "react";
import { Menu, Moon, ScanLine, Sun, X } from "lucide-react";
import { SITE_PROFILE } from "@/data/portfolio";

const NAV_LINKS = [
  { label: "Projects", href: "#work" },
  { label: "QA Craft", href: "#qa-craft" },
  { label: "About", href: "#approach" },
  { label: "Contact", href: "#contact" },
];

interface HeaderProps {
  isDark: boolean;
  qaXray: boolean;
  onToggleTheme: (origin?: { x: number; y: number }) => void;
  onToggleQaXray: () => void;
  onSecretTrigger: () => void;
}

export function Header({
  isDark,
  qaXray,
  onToggleTheme,
  onToggleQaXray,
  onSecretTrigger,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const tapTimestampsRef = useRef<number[]>([]);
  const progressBarRef = useRef<HTMLDivElement>(null);

  // Lightweight 60fps scroll progress hairline (direct DOM transform, zero React re-renders)
  useEffect(() => {
    let rafId = 0;
    const updateProgress = () => {
      rafId = 0;
      const bar = progressBarRef.current;
      if (!bar) return;
      const maxScroll =
        document.documentElement.scrollHeight - window.innerHeight;
      const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
      bar.style.transform = `scaleX(${ratio})`;
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateProgress);
    };

    updateProgress();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const handleThemeButtonClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    onToggleTheme({
      x: rect.left + rect.width * 0.5,
      y: rect.top + rect.height * 0.5,
    });
  };

  const handleBrandClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const now = performance.now();
    // Keep taps within a rolling 2.2-second window; 5 quick taps opens the secret prompt
    const recent = tapTimestampsRef.current.filter((ts) => now - ts < 2200);
    recent.push(now);
    tapTimestampsRef.current = recent;

    if (recent.length >= 5) {
      e.preventDefault();
      tapTimestampsRef.current = [];
      onSecretTrigger();
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-[var(--bg-header)] backdrop-blur-md hairline-b transition-colors duration-500">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4 sm:px-10">
        <a
          href="#top"
          onClick={handleBrandClick}
          aria-label="Min Khant Kyaw — Home"
          className="font-display group inline-flex select-none items-baseline text-xl font-extrabold tracking-[-0.04em] text-[var(--ink-primary)] focus:outline-none"
        >
          <span>{SITE_PROFILE.brand}</span>
          <span className="text-[var(--accent-emerald)] transition-transform duration-300 group-hover:scale-125">
            .
          </span>
        </a>

        <nav
          aria-label="Primary"
          className="hidden items-center gap-7 md:flex"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-sm text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink-primary)]"
            >
              {link.label}
            </a>
          ))}

          <button
            type="button"
            onClick={onToggleQaXray}
            aria-pressed={qaXray}
            aria-label={qaXray ? "Disable QA X-Ray overlay" : "Enable QA X-Ray overlay"}
            title={qaXray ? "Disable QA X-Ray overlay" : "Enable QA X-Ray overlay"}
            className={`inline-flex h-9 w-9 items-center justify-center rounded-full hairline-all transition-all ${
              qaXray
                ? "border-[var(--accent-emerald)] bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)]"
                : "bg-[var(--bg-surface)]/70 text-[var(--ink-primary)] hover:border-[var(--accent-emerald)] hover:text-[var(--accent-emerald)]"
            }`}
          >
            <ScanLine className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={handleThemeButtonClick}
            aria-label={isDark ? "Switch to light mode" : "Switch to night water mode"}
            title={isDark ? "Switch to light mode" : "Switch to night water mode"}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full hairline-all bg-[var(--bg-surface)]/70 text-[var(--ink-primary)] transition-all hover:border-[var(--accent-emerald)] hover:text-[var(--accent-emerald)]"
          >
            {isDark ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>

          <a
            href="#contact"
            className="rounded-full bg-[var(--ink-primary)] px-4 py-2 text-xs font-medium tracking-wide text-[var(--bg-paper)] transition-colors hover:bg-[var(--accent-emerald)] hover:text-[#070c10]"
          >
            Let&apos;s Talk
          </a>
        </nav>

        <div className="flex items-center gap-2 md:hidden">
          <button
            type="button"
            onClick={onToggleQaXray}
            aria-pressed={qaXray}
            aria-label={qaXray ? "Disable QA X-Ray overlay" : "Enable QA X-Ray overlay"}
            title={qaXray ? "Disable QA X-Ray overlay" : "Enable QA X-Ray overlay"}
            className={`inline-flex h-9 w-9 items-center justify-center rounded-full hairline-all transition-all ${
              qaXray
                ? "border-[var(--accent-emerald)] bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)]"
                : "bg-[var(--bg-surface)]/70 text-[var(--ink-primary)] hover:border-[var(--accent-emerald)] hover:text-[var(--accent-emerald)]"
            }`}
          >
            <ScanLine className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={handleThemeButtonClick}
            aria-label={isDark ? "Switch to light mode" : "Switch to night water mode"}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full hairline-all text-[var(--ink-primary)]"
          >
            {isDark ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full hairline-all text-[var(--ink-primary)]"
          >
            {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="bg-[var(--bg-paper)] px-6 pb-6 pt-2 hairline-b md:hidden">
          <nav aria-label="Mobile" className="flex flex-col gap-4">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="text-base font-medium text-[var(--ink-primary)]"
              >
                {link.label}
              </a>
            ))}
            <a
              href="#contact"
              onClick={() => setMenuOpen(false)}
              className="mt-2 inline-flex w-fit rounded-full bg-[var(--ink-primary)] px-5 py-2.5 text-xs font-medium text-[var(--bg-paper)]"
            >
              Let&apos;s Talk
            </a>
          </nav>
        </div>
      )}
      {/* Razor-thin live scroll progress hairline */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] overflow-hidden"
      >
        <div
          ref={progressBarRef}
          className="h-full w-full origin-left bg-gradient-to-r from-[var(--accent-emerald)] via-[var(--accent-emerald-bright)] to-[var(--accent-emerald)] opacity-85 will-change-transform"
          style={{ transform: "scaleX(0)" }}
        />
      </div>
    </header>
  );
}
