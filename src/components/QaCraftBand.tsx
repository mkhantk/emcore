"use client";

import { useState } from "react";
import { ArrowRight, ArrowUpRight, CheckCircle2 } from "lucide-react";
import { QA_PIPELINE, SITE_PROFILE } from "@/data/portfolio";

export function QaCraftBand() {
  const [activeStageId, setActiveStageId] = useState(QA_PIPELINE[2].id);
  const activeStage =
    QA_PIPELINE.find((s) => s.id === activeStageId) ?? QA_PIPELINE[0];

  return (
    <section
      id="qa-craft"
      className="relative z-20 border-y border-[var(--border-dark)] bg-[var(--bg-qa-band)] py-24 text-[var(--ink-on-dark)] backdrop-blur-sm transition-colors duration-500 sm:py-32"
    >
      <div className="mx-auto max-w-6xl px-6 sm:px-10">
        <div className="reveal-up">
          <div className="flex items-center gap-2 font-mono text-xs tracking-wider text-[var(--ink-muted-on-dark)] uppercase">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-emerald-bright)]" />
            <span>02 / QA CRAFT</span>
          </div>
          <h2 className="font-display mt-4 max-w-2xl text-3xl font-bold tracking-[-0.03em] sm:text-5xl">
            Quality{" "}
            <span className="font-editorial italic font-normal text-[1.08em] tracking-normal text-[var(--accent-emerald-bright)]">
              engineered
            </span>{" "}
            into every commit.
          </h2>
        </div>

        {/* 4-Step Editorial Pipeline matching Palette 3 Hi-Fi */}
        <div className="reveal-up mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {QA_PIPELINE.map((stage, index) => {
            const isSelected = stage.id === activeStage.id;
            return (
              <div key={stage.id} className="relative flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setActiveStageId(stage.id)}
                  className={`flex h-full w-full flex-col justify-between rounded-xl p-4 text-left transition-all duration-200 ${
                    isSelected
                      ? "border border-[var(--accent-emerald-bright)]/60 bg-[var(--bg-obsidian-elevated)]"
                      : "hairline-dark bg-white/[0.02] hover:bg-white/[0.04]"
                  }`}
                >
                  <div className="flex h-20 w-full flex-col justify-between rounded-lg border border-white/10 bg-black/30 p-3 font-mono text-[11px]">
                    <div className="flex items-center justify-between text-[var(--ink-muted-on-dark)]">
                      <span>{stage.step}</span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-emerald)]/15 px-2 py-0.5 text-[10px] text-[var(--accent-emerald-bright)]">
                        <CheckCircle2 className="h-3 w-3" />
                        {stage.status}
                      </span>
                    </div>
                    <code className="truncate text-[10px] text-[var(--ink-on-dark)]/85">
                      $ {stage.command}
                    </code>
                  </div>

                  <div className="mt-4 flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-emerald-bright)]" />
                    <span className="text-sm font-medium text-[var(--ink-on-dark)]">
                      {stage.label}
                    </span>
                  </div>
                </button>

                {index < QA_PIPELINE.length - 1 && (
                  <ArrowRight className="hidden h-4 w-4 shrink-0 text-white/25 lg:block" />
                )}
              </div>
            );
          })}
        </div>

        {/* Selected Stage Readout + Live Report CTA */}
        <div className="reveal-up mt-8 flex flex-col justify-between gap-6 rounded-xl hairline-dark bg-white/[0.02] p-5 sm:flex-row sm:items-center">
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
