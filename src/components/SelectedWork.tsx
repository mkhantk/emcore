"use client";

import { useCallback, useState } from "react";
import { ArrowUpRight, Lock } from "lucide-react";
import { PROJECTS, type ProjectCategory } from "@/data/portfolio";

const CATEGORIES: ProjectCategory[] = [
  "All",
  "Development",
  "QA & Automation",
];

export function SelectedWork() {
  const [activeCategory, setActiveCategory] = useState<ProjectCategory>("All");

  const visibleProjects =
    activeCategory === "All"
      ? PROJECTS
      : PROJECTS.filter((p) => p.category === activeCategory);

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
      id="work"
      data-qa-badge={`work · ${visibleProjects.length}-rows`}
      className="relative z-20 mx-auto max-w-6xl px-6 py-20 sm:px-10 sm:py-28"
    >
      <div className="reveal-up flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
        <div className="flex items-baseline gap-3">
          <h2 className="font-display text-3xl font-bold tracking-[-0.03em] text-[var(--ink-primary)] sm:text-4xl">
            Projects
          </h2>
          <span className="font-mono text-xs text-[var(--ink-secondary)]">
            ({String(visibleProjects.length).padStart(2, "0")})
          </span>
        </div>

        <div
          role="tablist"
          aria-label="Filter projects"
          className="flex flex-wrap items-center gap-2"
        >
          {CATEGORIES.map((category) => {
            const isActive = activeCategory === category;
            return (
              <button
                key={category}
                role="tab"
                type="button"
                aria-selected={isActive}
                onClick={() => setActiveCategory(category)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  isActive
                    ? "bg-[var(--ink-primary)] text-[var(--bg-paper)]"
                    : "hairline-all bg-[var(--bg-card)] text-[var(--ink-secondary)] backdrop-blur-sm hover:text-[var(--ink-primary)]"
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>
      </div>

      {/* Full-Width Swiss Editorial Index Rows */}
      <div
        onPointerMove={handleSpotlightMove}
        className="frosted-editorial-panel spotlight-surface reveal-up mt-10 overflow-hidden rounded-2xl divide-y divide-[var(--border-light)]"
      >
        {visibleProjects.map((project, rowIdx) => {
          const primaryHref = project.liveUrl ?? project.repoUrl;
          const primaryLabel = project.liveUrl ? "Live" : "GitHub";

          return (
            <article
              key={`${activeCategory}-${project.id}`}
              data-testid={`project-card-${project.id}`}
              style={{ animationDelay: `${rowIdx * 45}ms` }}
              className="animate-row-enter group relative grid grid-cols-1 gap-4 px-5 py-6 transition-colors duration-300 hover:bg-[var(--accent-emerald-soft)]/55 sm:px-8 sm:py-7 lg:grid-cols-12 lg:items-center lg:gap-6"
            >
              {/* Left-edge sapphire accent bar sweeping in on hover */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 w-[3px] origin-center scale-y-0 bg-[var(--accent-emerald)] transition-transform duration-300 ease-out group-hover:scale-y-100"
              />
              {/* Left: Index + Editorial Title + Category */}
              <div className="flex items-baseline gap-4 lg:col-span-4">
                <span className="font-mono text-xs text-[var(--ink-secondary)] tabular-nums">
                  {project.index}
                </span>
                <div>
                  <h3 className="font-display text-xl font-bold tracking-[-0.02em] text-[var(--ink-primary)] transition-transform duration-300 ease-out group-hover:translate-x-1 sm:text-2xl">
                    {primaryHref ? (
                      <a
                        href={primaryHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="transition-colors hover:text-[var(--accent-emerald)]"
                      >
                        {project.title}
                      </a>
                    ) : (
                      project.title
                    )}
                  </h3>
                  <p className="mt-1 font-mono text-[11px] text-[var(--ink-secondary)]">
                    {project.category}
                  </p>
                </div>
              </div>

              {/* Center: Concise Engineering Summary + Tech Stack */}
              <div className="pl-8 lg:col-span-5 lg:pl-0">
                <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {project.summary}
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] text-[var(--ink-secondary)]/90">
                  {project.tags.map((tag, i) => (
                    <span key={tag} className="inline-flex items-center gap-2">
                      {i > 0 && <span className="text-[var(--ink-faint)]">·</span>}
                      <span>{tag}</span>
                    </span>
                  ))}
                </div>
              </div>

              {/* Right: Proof Metric + Action Link */}
              <div className="flex flex-wrap items-center justify-between gap-3 pl-8 lg:col-span-3 lg:flex-col lg:items-end lg:justify-center lg:gap-2 lg:pl-0">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-emerald-soft)] px-3 py-1 font-mono text-[11px] font-medium text-[var(--accent-emerald)]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-emerald)]" />
                  {project.outcome}
                </span>

                {primaryHref ? (
                  <a
                    href={primaryHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-xs text-[var(--ink-primary)] transition-colors hover:text-[var(--accent-emerald)]"
                  >
                    <span>{primaryLabel}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </a>
                ) : (
                  project.isPrivateRepo && (
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--ink-secondary)]">
                      <Lock className="h-3 w-3" />
                      <span>Private</span>
                    </span>
                  )
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
