"use client";

import { useEffect, useState } from "react";

interface PreloaderProps {
  sceneReady: boolean;
  onComplete: () => void;
}

export function Preloader({ sceneReady, onComplete }: PreloaderProps) {
  const [fontsReady, setFontsReady] = useState(false);
  const [domReady, setDomReady] = useState(false);
  const [fallbackReady, setFallbackReady] = useState(false);
  const [progress, setProgress] = useState(0);
  const [exiting, setExiting] = useState(false);
  const [unmounted, setUnmounted] = useState(false);

  // Track real browser readiness: fonts + document load
  useEffect(() => {
    let active = true;

    if (document.readyState === "complete") {
      setDomReady(true);
    } else {
      const handleLoad = () => {
        if (active) setDomReady(true);
      };
      window.addEventListener("load", handleLoad, { once: true });
      return () => {
        active = false;
        window.removeEventListener("load", handleLoad);
      };
    }

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const fontCap = window.setTimeout(() => {
      if (active) setFontsReady(true);
    }, 500);

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (active) setFontsReady(true);
      });
    } else {
      setFontsReady(true);
    }
    return () => {
      active = false;
      window.clearTimeout(fontCap);
    };
  }, []);

  // Safety ceiling so preloader never delays LCP on slow or headless/non-WebGL devices
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setFontsReady(true);
      setDomReady(true);
      setFallbackReady(true);
    }, 1200);
    return () => window.clearTimeout(timer);
  }, []);

  // Compute real target progress from readiness signals
  useEffect(() => {
    const effectiveSceneReady = sceneReady || fallbackReady;
    const target =
      (domReady ? 35 : 15) +
      (fontsReady ? 30 : 0) +
      (effectiveSceneReady ? 35 : 0);

    if (fallbackReady && target >= 100) {
      setProgress(100);
      return;
    }

    const frame = window.setInterval(() => {
      setProgress((prev) => {
        if (prev >= target) {
          window.clearInterval(frame);
          return prev;
        }
        const step = Math.max(8, Math.ceil((target - prev) / 2));
        return Math.min(target, prev + step);
      });
    }, 24);

    return () => window.clearInterval(frame);
  }, [domReady, fontsReady, sceneReady, fallbackReady]);

  // Lock body scroll while preloader is visible
  useEffect(() => {
    if (unmounted) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [unmounted]);

  // Step 1: Start curtain lift once 100% ready
  useEffect(() => {
    if (progress < 100 || exiting) return;
    const holdTimer = window.setTimeout(() => {
      setExiting(true);
      onComplete();
    }, 120);
    return () => window.clearTimeout(holdTimer);
  }, [progress, exiting, onComplete]);

  // Step 2: Unmount preloader cleanly after the 550ms slide-up transition finishes
  useEffect(() => {
    if (!exiting) return;
    const unmountTimer = window.setTimeout(() => {
      setUnmounted(true);
    }, 600);
    return () => window.clearTimeout(unmountTimer);
  }, [exiting]);

  if (unmounted) return null;

  return (
    <div
      data-testid="preloader"
      aria-label="Loading Min Khant Kyaw portfolio"
      aria-busy={!exiting}
      className={`fixed inset-0 z-50 flex flex-col justify-between bg-[var(--bg-paper)] px-6 py-8 text-[var(--ink-primary)] transition-transform duration-500 ease-[cubic-bezier(0.76,0,0.24,1)] sm:px-12 sm:py-10 ${
        exiting ? "-translate-y-full pointer-events-none" : "translate-y-0"
      }`}
    >
      <div className="flex items-center justify-between text-xs text-[var(--ink-secondary)]">
        <span className="font-display text-lg font-extrabold tracking-[-0.04em] text-[var(--ink-primary)]">
          mk<span className="text-[var(--accent-emerald)]">.</span>
        </span>
        <span className="font-mono text-[11px]">Min Khant Kyaw</span>
      </div>

      <div className="mx-auto flex w-full max-w-xl flex-col gap-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-2xl font-semibold tracking-[-0.03em] text-[var(--ink-primary)] sm:text-4xl">
              Min Khant Kyaw
              <span className="text-[var(--accent-emerald)]">.</span>
            </p>
            <p className="mt-2 text-sm text-[var(--ink-secondary)]">
              {progress < 100
                ? "Just a moment — setting the space."
                : "Welcome."}
            </p>
          </div>
          <span
            data-testid="preloader-percent"
            className="font-mono text-2xl font-normal tabular-nums tracking-tight text-[var(--ink-secondary)] sm:text-3xl"
          >
            {String(progress).padStart(2, "0")}
          </span>
        </div>

        <div className="h-[1.5px] w-full overflow-hidden bg-[var(--track-subtle)]">
          <div
            className="h-full bg-[var(--accent-emerald)] transition-[width] duration-200 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <div className="flex items-center justify-between text-xs text-[var(--ink-secondary)]">
        <span>Yangon, Myanmar</span>
        <span className="font-mono text-[11px]">Portfolio v2</span>
      </div>
    </div>
  );
}
