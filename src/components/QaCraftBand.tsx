"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight, CheckCircle2 } from "lucide-react";
import { QA_PIPELINE, SITE_PROFILE } from "@/data/portfolio";

export function QaCraftBand() {
  const [activeStageId, setActiveStageId] = useState(QA_PIPELINE[2].id);
  const [autoCycle, setAutoCycle] = useState(true);

  const activeIndex = Math.max(
    0,
    QA_PIPELINE.findIndex((s) => s.id === activeStageId),
  );
  const activeStage = QA_PIPELINE[activeIndex] ?? QA_PIPELINE[0];

  // Living CI/CD pipeline pulse gently steps through stages until user clicks one to inspect
  useEffect(() => {
    if (!autoCycle) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      if (document.hidden) return;
      setActiveStageId((prevId) => {
        const idx = QA_PIPELINE.findIndex((s) => s.id === prevId);
        const nextIdx = (idx + 1) % QA_PIPELINE.length;
        return QA_PIPELINE[nextIdx].id;
      });
    }, 3400);

    return () => window.clearInterval(timer);
  }, [autoCycle]);

  const handleSelectStage = (id: string) => {
    setAutoCycle(false);
    setActiveStageId(id);
  };

  const handleSpotlightMove = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (e.pointerType === "touch") return;
      const rect = e.currentTarget.getBoundingClientRect();
      e.currentTarget.style.setProperty("--mx", `${e.clientX - rect.left}px`);
      e.currentTarget.style.setProperty("--my", `${e.clientY - rect.top}px`);
    },
    [],
  );

  return (
    <section
      id="qa-craft"
      className="relative z-20 border-y border-[var(--border-dark)] bg-[var(--bg-qa-band)] py-24 text-[var(--ink-on-dark)] backdrop-blur-sm transition-colors duration-500 sm:py-32"
    >
      <div className="mx-auto max-w-6xl px-6 sm:px-10">
        <div className="reveal-up">
          <div className="parallax-label flex items-center gap-2 font-mono text-xs tracking-wider text-[var(--ink-muted-on-dark)] uppercase">
            <span className="relative flex h-2 w-2 items-center justify-center">
              <span className="animate-status-ping absolute inline-flex h-full w-full rounded-full bg-[var(--accent-emerald-bright)]" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[var(--accent-emerald-bright)]" />
            </span>
            <span>02 / QA CRAFT</span>
          </div>
          <h2 className="font-display mt-4 max-w-2xl text-3xl font-bold tracking-[-0.03em] sm:text-5xl">
            Quality{" "}
            <span className="text-[var(--accent-emerald-bright)]">
              engineered
            </span>{" "}
            into every commit.
          </h2>
        </div>

        {/* 4-Step Living CI/CD Editorial Pipeline */}
        <div className="reveal-up mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {QA_PIPELINE.map((stage, index) => {
            const isSelected = stage.id === activeStage.id;
            const isPassed = index < activeIndex;
            return (
              <div key={stage.id} className="relative flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => handleSelectStage(stage.id)}
                  onPointerMove={handleSpotlightMove}
                  className={`spotlight-surface flex h-full w-full flex-col justify-between overflow-hidden rounded-xl p-4 text-left transition-all duration-300 ${
                    isSelected
                      ? "border border-[var(--accent-emerald-bright)]/70 bg-[var(--bg-obsidian-elevated)] shadow-[0_0_28px_-10px_rgba(56,189,248,0.45)] -translate-y-0.5"
                      : "hairline-dark bg-white/[0.02] hover:-translate-y-0.5 hover:bg-white/[0.04]"
                  }`}
                >
                  <div className="flex h-20 w-full flex-col justify-between rounded-lg border border-white/10 bg-black/30 p-3 font-mono text-[11px]">
                    <div className="flex items-center justify-between text-[var(--ink-muted-on-dark)]">
                      <span>{stage.step}</span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] transition-colors ${
                          isSelected
                            ? "bg-[var(--accent-emerald)]/25 text-[var(--accent-emerald-bright)]"
                            : "bg-[var(--accent-emerald)]/12 text-[var(--accent-emerald-bright)]/85"
                        }`}
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        {stage.status}
                      </span>
                    </div>
                    <code className="truncate text-[10px] text-[var(--ink-on-dark)]/85">
                      $ {stage.command}
                      {isSelected && (
                        <span
                          aria-hidden="true"
                          className="animate-terminal-blink ml-0.5 inline-block h-2.5 w-1.5 translate-y-[1px] bg-[var(--accent-emerald-bright)]"
                        />
                      )}
                    </code>
                  </div>

                  <div className="mt-4 flex items-center gap-2">
                    <span className="relative flex h-2 w-2 items-center justify-center">
                      {isSelected && (
                        <span className="animate-status-ping absolute inline-flex h-full w-full rounded-full bg-[var(--accent-emerald-bright)]" />
                      )}
                      <span
                        className={`relative inline-flex h-1.5 w-1.5 rounded-full transition-opacity ${
                          isSelected || isPassed
                            ? "bg-[var(--accent-emerald-bright)] opacity-100"
                            : "bg-[var(--accent-emerald-bright)] opacity-50"
                        }`}
                      />
                    </span>
                    <span className="text-sm font-medium text-[var(--ink-on-dark)]">
                      {stage.label}
                    </span>
                  </div>
                </button>

                {index < QA_PIPELINE.length - 1 && (
                  <ArrowRight
                    className={`hidden h-4 w-4 shrink-0 transition-all duration-300 lg:block ${
                      index === activeIndex
                        ? "translate-x-0.5 text-[var(--accent-emerald-bright)]"
                        : isPassed
                          ? "text-[var(--accent-emerald-bright)]/55"
                          : "text-white/25"
                    }`}
                  />
                )}
              </div>
            );
          })}
        </div>

        {/* Selected Stage Readout + Live Report CTA */}
        <div
          onPointerMove={handleSpotlightMove}
          className="spotlight-surface reveal-up mt-8 flex flex-col justify-between gap-6 overflow-hidden rounded-xl hairline-dark bg-white/[0.02] p-5 sm:flex-row sm:items-center"
        >
          <div>
            <p className="font-mono text-xs text-[var(--accent-emerald-bright)]">
              STAGE {activeStage.step} · {activeStage.label.toUpperCase()}
            </p>
            <p className="mt-1 text-sm text-[var(--ink-muted-on-dark)]">
              {activeStage.detail}
            </p>
          </div>
          <a
            href={SITE_PROFILE.testReportUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-fit shrink-0 items-center gap-2 rounded-full bg-[#eef4f6] px-5 py-2.5 text-xs font-medium text-[#070c10] transition-colors hover:bg-[var(--accent-emerald-bright)] hover:text-[#070c10]"
          >
            Inspect Live Test Report
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </section>
  );
}
