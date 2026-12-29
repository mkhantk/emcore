"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ScanLine, X } from "lucide-react";

interface QaXrayHudProps {
  active: boolean;
  isDark: boolean;
  onClose: () => void;
}

const INSPECT_SELECTOR =
  "[data-testid], [data-qa-badge], article, a, button, h1, h2, section, header, footer";

function formatElementTag(el: HTMLElement): string {
  const tag = el.tagName.toLowerCase();
  const testId = el.getAttribute("data-testid");
  if (testId) return `${tag}[data-testid="${testId}"]`;
  const qaBadge = el.getAttribute("data-qa-badge");
  if (qaBadge) return `${tag} · ${qaBadge}`;
  if (el.id) return `${tag}#${el.id}`;
  const aria = el.getAttribute("aria-label");
  if (aria) return `${tag}[${aria.slice(0, 26)}]`;
  return tag;
}

export function QaXrayHud({ active, isDark, onClose }: QaXrayHudProps) {
  const [fps, setFps] = useState(60);
  const [viewport, setViewport] = useState({ w: 0, h: 0 });
  const [webglOk, setWebglOk] = useState(true);

  // Direct DOM refs for 60fps cursor-reactive QA Inspector box (zero React re-renders on hover)
  const boxRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const hoveredElRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!active) return;

    const updateViewport = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
      const canvas = document.querySelector("canvas");
      setWebglOk(Boolean(canvas && canvas.getBoundingClientRect().width > 0));
    };

    const syncHighlightBox = (target: HTMLElement | null) => {
      const box = boxRef.current;
      const label = labelRef.current;
      if (!box || !label) return;

      if (!target || target.closest("[data-qa-hud='true']")) {
        box.style.opacity = "0";
        return;
      }

      const rect = target.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) {
        box.style.opacity = "0";
        return;
      }

      box.style.opacity = "1";
      box.style.transform = `translate3d(${rect.left}px, ${rect.top}px, 0)`;
      box.style.width = `${rect.width}px`;
      box.style.height = `${rect.height}px`;

      const dims = `${Math.round(rect.width)}×${Math.round(rect.height)}px`;
      label.textContent = `${formatElementTag(target)} · ${dims}`;
      // Flip label inside top edge if element is close to top of viewport
      label.style.top = rect.top < 28 ? "4px" : "-24px";
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const raw = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null;
      if (!raw || raw.closest("[data-qa-hud='true']")) {
        hoveredElRef.current = null;
        syncHighlightBox(null);
        return;
      }
      const match = raw.closest(INSPECT_SELECTOR) as HTMLElement | null;
      hoveredElRef.current = match;
      syncHighlightBox(match);
    };

    const handleScroll = () => {
      if (hoveredElRef.current) {
        syncHighlightBox(hoveredElRef.current);
      }
    };

    const handlePointerLeave = () => {
      hoveredElRef.current = null;
      syncHighlightBox(null);
    };

    updateViewport();
    window.addEventListener("resize", updateViewport, { passive: true });
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("scroll", handleScroll, { passive: true });
    document.addEventListener("mouseleave", handlePointerLeave);

    let rafId = 0;
    let frames = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      frames += 1;
      const elapsed = now - lastTime;
      if (elapsed >= 500) {
        setFps(Math.min(144, Math.round((frames * 1000) / elapsed)));
        frames = 0;
        lastTime = now;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", updateViewport);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("scroll", handleScroll);
      document.removeEventListener("mouseleave", handlePointerLeave);
    };
  }, [active]);

  if (!active || typeof document === "undefined") return null;

  const deviceLabel =
    viewport.w < 640 ? "Mobile" : viewport.w < 1024 ? "Tablet" : "Desktop";

  return createPortal(
    <>
      {/* Cursor-Reactive Hover Inspector Box */}
      <div
        ref={boxRef}
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-[54] rounded-md border border-[var(--accent-emerald-bright)] bg-[var(--accent-emerald-soft)]/35 shadow-[0_0_24px_-6px_rgba(56,189,248,0.55)] transition-[transform,width,height,opacity] duration-100 ease-out will-change-transform"
        style={{ opacity: 0, width: 0, height: 0 }}
      >
        <div
          ref={labelRef}
          className="absolute left-0 whitespace-nowrap rounded-md bg-[var(--bg-obsidian)]/95 px-2 py-0.5 font-mono text-[10px] tracking-wide text-[var(--accent-emerald-bright)] shadow-md border border-[var(--accent-emerald-bright)]/40"
        />
      </div>

      {/* Compact Floating Telemetry Pill */}
      <aside
        data-qa-hud="true"
        aria-label="QA X-Ray Telemetry"
        className="fixed bottom-4 right-4 z-[55] flex flex-wrap items-center gap-x-3 gap-y-1 rounded-full border border-[var(--accent-emerald)]/45 bg-[var(--bg-obsidian)]/92 px-3.5 py-2 font-mono text-[11px] text-[#eef4f6] shadow-xl backdrop-blur-md"
      >
        <span className="inline-flex items-center gap-1.5 text-[var(--accent-emerald-bright)]">
          <ScanLine className="h-3.5 w-3.5" />
          <span>QA X-RAY</span>
        </span>
        <span className="text-white/25">·</span>
        <span className="tabular-nums">{fps} fps</span>
        <span className="text-white/25">·</span>
        <span className="tabular-nums">
          {viewport.w}×{viewport.h} {deviceLabel}
        </span>
        <span className="hidden text-white/25 sm:inline">·</span>
        <span className="hidden sm:inline">
          {isDark ? "Night-Water" : "Day Stone"}
        </span>
        <span className="hidden text-white/25 sm:inline">·</span>
        <span className="hidden sm:inline">
          WebGL {webglOk ? "OK" : "Fallback"}
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Exit QA X-Ray mode"
          className="ml-1 inline-flex h-5 w-5 items-center justify-center rounded-full bg-white/10 text-white/80 transition-colors hover:bg-white/20 hover:text-white"
        >
          <X className="h-3 w-3" />
        </button>
      </aside>
    </>,
    document.body,
  );
}
