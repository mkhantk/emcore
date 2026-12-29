"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowDown, ArrowRight, Check, Copy } from "lucide-react";
import { CAPABILITY_GROUPS, EXPERIENCE, SITE_PROFILE } from "@/data/portfolio";
import { Header } from "./Header";
import { Preloader } from "./Preloader";
import { QaCraftBand } from "./QaCraftBand";
import { QaXrayHud } from "./QaXrayHud";
import { SecretKoiModal } from "./SecretKoiModal";
import { SelectedWork } from "./SelectedWork";
import { SmoothScrollProvider } from "./SmoothScrollProvider";

gsap.registerPlugin(ScrollTrigger);

const CubeStrandCanvas = dynamic(
  () => import("./CubeStrandCanvas").then((mod) => mod.CubeStrandCanvas),
  { ssr: false },
);

const SERIF_ACCENT_WORDS = new Set([
  "clear",
  "communication,",
  "curiosity,",
  "reliable",
]);

export function PortfolioExperience() {
  const scrollProgressRef = useRef(0);
  const scrollVelocityRef = useRef(0);
  const pageRef = useRef<HTMLDivElement>(null);
  const approachCursorRef = useRef<HTMLSpanElement>(null);
  const [sceneReady, setSceneReady] = useState(false);
  const [preloaderDone, setPreloaderDone] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const [qaXray, setQaXray] = useState(false);
  const [secretModalOpen, setSecretModalOpen] = useState(false);
  const [companionUnlocked, setCompanionUnlocked] = useState(false);

  // Sync saved theme preference & session companion unlock on mount
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("emcore-theme");
      if (saved === "dark") {
        setIsDark(true);
        document.documentElement.dataset.theme = "dark";
      } else {
        document.documentElement.dataset.theme = "light";
      }
      if (window.sessionStorage.getItem("mk-twin-koi") === "1") {
        setCompanionUnlocked(true);
      }
    } catch {
      document.documentElement.dataset.theme = "light";
    }
  }, []);

  const handleUnlockCompanion = useCallback(() => {
    setCompanionUnlocked(true);
    try {
      window.sessionStorage.setItem("mk-twin-koi", "1");
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleResetCompanion = useCallback(() => {
    setCompanionUnlocked(false);
    try {
      window.sessionStorage.removeItem("mk-twin-koi");
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleToggleQaXray = useCallback(() => {
    setQaXray((prev) => {
      const next = !prev;
      if (next) {
        document.documentElement.dataset.qaXray = "true";
      } else {
        delete document.documentElement.dataset.qaXray;
      }
      return next;
    });
  }, []);

  const handleToggleTheme = useCallback(
    (origin?: { x: number; y: number }) => {
      const next = !isDark;
      const themeValue = next ? "dark" : "light";

      const applyTheme = () => {
        document.documentElement.dataset.theme = themeValue;
        setIsDark(next);
        try {
          window.localStorage.setItem("emcore-theme", themeValue);
        } catch {
          // Ignore storage errors in private browsing
        }
      };

      const prefersReducedMotion =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const docWithTransition = document as Document & {
        startViewTransition?: (cb: () => void) => { ready: Promise<void> };
      };

      if (
        !docWithTransition.startViewTransition ||
        prefersReducedMotion ||
        !origin
      ) {
        applyTheme();
        return;
      }

      const x = origin.x;
      const y = origin.y;
      const endRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y),
      );

      const transition = docWithTransition.startViewTransition(() => {
        applyTheme();
      });

      transition.ready
        .then(() => {
          document.documentElement.animate(
            {
              clipPath: [
                `circle(0px at ${x}px ${y}px)`,
                `circle(${endRadius}px at ${x}px ${y}px)`,
              ],
            },
            {
              duration: 580,
              easing: "cubic-bezier(0.22, 1, 0.36, 1)",
              pseudoElement: "::view-transition-new(root)",
            },
          );
        })
        .catch(() => {
          // Ignore view transition cancellation errors
        });
    },
    [isDark],
  );

  const handleSceneReady = useCallback(() => {
    setSceneReady(true);
  }, []);

  const handlePreloaderComplete = useCallback(() => {
    setPreloaderDone(true);
  }, []);

  // Editorial GSAP scroll reveals once preloader lifts
  useEffect(() => {
    if (!preloaderDone || !pageRef.current) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.from(".hero-reveal", {
        y: 26,
        opacity: 0,
        duration: 0.85,
        stagger: 0.09,
        ease: "power3.out",
        clearProps: "transform,opacity",
      });

      // Scroll-scrubbed living ink illumination + gliding playing cursor across 01 / Approach
      const approachWords = gsap.utils.toArray<HTMLElement>(".approach-word");
      const cursorEl = approachCursorRef.current;
      if (approachWords.length > 0) {
        const updateApproachPlayhead = (progress: number) => {
          const total = approachWords.length;
          const clamped = Math.max(0, Math.min(1, progress));

          for (let i = 0; i < total; i++) {
            const w = approachWords[i];
            const start = i / total;
            const end = (i + 1) / total;
            const local = Math.max(0, Math.min(1, (clamped - start) / (end - start)));
            w.style.opacity = String(0.2 + local * 0.8);
          }

          if (cursorEl) {
            if (clamped <= 0.005) {
              const first = approachWords[0];
              cursorEl.style.opacity = "0.9";
              cursorEl.style.height = `${Math.max(18, first.offsetHeight - 6)}px`;
              cursorEl.style.transform = `translate3d(${Math.max(0, first.offsetLeft - 4)}px, ${first.offsetTop + 3}px, 0)`;
              cursorEl.classList.add("animate-terminal-blink");
            } else {
              const activeIdx = Math.min(total - 1, Math.floor(clamped * total));
              const activeWord = approachWords[activeIdx];
              const x = activeWord.offsetLeft + activeWord.offsetWidth + 2;
              const y = activeWord.offsetTop + 3;
              cursorEl.style.opacity = "1";
              cursorEl.style.height = `${Math.max(18, activeWord.offsetHeight - 6)}px`;
              cursorEl.style.transform = `translate3d(${x}px, ${y}px, 0)`;
              if (clamped >= 0.99) {
                cursorEl.classList.add("animate-terminal-blink");
              } else {
                cursorEl.classList.remove("animate-terminal-blink");
              }
            }
          }
        };

        updateApproachPlayhead(0);

        ScrollTrigger.create({
          trigger: "#approach-statement",
          start: "top 82%",
          end: "bottom 48%",
          scrub: 0.35,
          onUpdate: (self) => updateApproachPlayhead(self.progress),
          onRefresh: (self) => updateApproachPlayhead(self.progress),
        });
      }

      gsap.utils.toArray<HTMLElement>(".reveal-up").forEach((el) => {
        gsap.from(el, {
          y: 28,
          opacity: 0,
          duration: 0.8,
          ease: "power3.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: el,
            start: "top 86%",
            once: true,
          },
        });
      });

      // Subtle scroll-scrubbed parallax drift on section labels for physical depth
      gsap.utils.toArray<HTMLElement>(".parallax-label").forEach((el) => {
        gsap.fromTo(
          el,
          { y: 12 },
          {
            y: -12,
            ease: "none",
            scrollTrigger: {
              trigger: el,
              start: "top bottom",
              end: "bottom top",
              scrub: 0.6,
            },
          },
        );
      });
    }, pageRef);

    return () => ctx.revert();
  }, [preloaderDone]);

  const handleSpotlightMove = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (e.pointerType === "touch") return;
      const rect = e.currentTarget.getBoundingClientRect();
      e.currentTarget.style.setProperty("--mx", `${e.clientX - rect.left}px`);
      e.currentTarget.style.setProperty("--my", `${e.clientY - rect.top}px`);
    },
    [],
  );

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(SITE_PROFILE.email);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      window.location.href = `mailto:${SITE_PROFILE.email}`;
    }
  };

  return (
    <SmoothScrollProvider
      scrollProgressRef={scrollProgressRef}
      scrollVelocityRef={scrollVelocityRef}
    >
      <Preloader
        sceneReady={sceneReady}
        onComplete={handlePreloaderComplete}
      />

      {/* Architectural daylight catchlight & soft shade pocket in Light Mode */}
      <div
        aria-hidden="true"
        className="day-architectural-shade pointer-events-none fixed inset-0 z-0"
      />

      {/* Ambient underwater radial depth active in Night-Water mode */}
      <div
        aria-hidden="true"
        className="night-water-glow pointer-events-none fixed inset-0 z-0"
      />

      {/* Ultra-faint architectural hairline grid for quiet depth */}
      <div
        aria-hidden="true"
        className="architectural-grid pointer-events-none fixed inset-0 z-0"
      />

      {/* Continuous Scroll-Responsive Sculptural Silver-Obsidian Koi 3D Scene */}
      <CubeStrandCanvas
        isDark={isDark}
        companionUnlocked={companionUnlocked}
        scrollProgressRef={scrollProgressRef}
        scrollVelocityRef={scrollVelocityRef}
        onReady={handleSceneReady}
      />

      <SecretKoiModal
        open={secretModalOpen}
        unlocked={companionUnlocked}
        onClose={() => setSecretModalOpen(false)}
        onUnlock={handleUnlockCompanion}
        onReset={handleResetCompanion}
      />

      <QaXrayHud
        active={qaXray}
        isDark={isDark}
        onClose={handleToggleQaXray}
      />

      <div id="top" ref={pageRef} className="relative min-h-screen">
        <Header
          isDark={isDark}
          qaXray={qaXray}
          onToggleTheme={handleToggleTheme}
          onToggleQaXray={handleToggleQaXray}
          onSecretTrigger={() => setSecretModalOpen(true)}
        />

        <main>
          {/* HERO SECTION */}
          <section
            data-qa-badge="hero · a11y-h1"
            className="relative z-20 mx-auto flex min-h-[calc(100vh-73px)] max-w-6xl flex-col justify-between px-6 pb-10 pt-10 sm:px-10 sm:pt-16"
          >
            <div className="grid flex-1 grid-cols-1 items-center gap-8 sm:grid-cols-12">
              {/* Mobile-only top pocket so the 3D 3x3x3 cube sits cleanly above the headline */}
              <div className="h-56 sm:hidden" aria-hidden="true" />

              <div className="sm:col-span-7">
                <p className="hero-reveal inline-flex items-center gap-2 rounded-full bg-[var(--bg-card)] px-3 py-1 font-mono text-[11px] tracking-[0.14em] text-[var(--ink-secondary)] uppercase backdrop-blur-md hairline-all">
                  <span className="relative flex h-2 w-2 items-center justify-center">
                    <span className="animate-status-ping absolute inline-flex h-full w-full rounded-full bg-[var(--accent-emerald)]" />
                    <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[var(--accent-emerald)]" />
                  </span>
                  <span>{SITE_PROFILE.roleLabel}</span>
                </p>

                <h1
                  aria-label={`${SITE_PROFILE.name}.`}
                  className="font-display hero-reveal mt-5 whitespace-nowrap text-[clamp(2.1rem,8.4vw,4.6rem)] font-bold leading-none tracking-[-0.04em] text-[var(--ink-primary)] sm:text-[clamp(2.6rem,4.7vw,4.6rem)]"
                >
                  {Array.from(SITE_PROFILE.name).map((ch, idx) => (
                    <span
                      key={idx}
                      aria-hidden="true"
                      className="inline-block transition-transform duration-300 ease-out hover:-translate-y-1.5 hover:text-[var(--accent-emerald)]"
                    >
                      {ch === " " ? "\u00A0" : ch}
                    </span>
                  ))}
                  <span
                    aria-hidden="true"
                    className="inline-block text-[var(--accent-emerald)]"
                  >
                    .
                  </span>
                </h1>

                <div className="hero-reveal mt-9 flex flex-wrap items-center gap-3">
                  <a
                    href="#work"
                    className="inline-flex items-center gap-2 rounded-full bg-[var(--ink-primary)] px-5 py-2.5 text-xs font-medium tracking-wide text-[var(--bg-paper)] shadow-sm transition-all hover:-translate-y-0.5 hover:bg-[var(--accent-emerald)] hover:text-[#070c10]"
                  >
                    View Projects
                    <ArrowRight className="h-3.5 w-3.5" />
                  </a>
                  <a
                    href="#qa-craft"
                    className="elevated-card inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-medium tracking-wide text-[var(--ink-primary)] transition-all hover:-translate-y-0.5 hover:border-[var(--accent-emerald)]"
                  >
                    QA Craft &amp; Pipeline
                  </a>
                </div>
              </div>

              {/* Right column breathing room for the 3D 3x3x3 EM Core cube on tablet & desktop */}
              <div className="hidden sm:col-span-5 sm:block" aria-hidden="true" />
            </div>

            {/* Bottom Hero Bar */}
            <div className="hero-reveal mt-12 flex flex-col justify-between gap-4 border-t border-[var(--border-light)] pt-5 sm:flex-row sm:items-center">
              <a
                href="#approach"
                className="group inline-flex items-center gap-2 font-mono text-[11px] tracking-widest text-[var(--ink-secondary)] uppercase transition-colors hover:text-[var(--accent-emerald)]"
              >
                <span>Scroll</span>
                <ArrowDown className="animate-gentle-float h-3.5 w-3.5 text-[var(--accent-emerald)]" />
              </a>

              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[11px] text-[var(--ink-secondary)]">
                {SITE_PROFILE.heroStack.map((item, i) => (
                  <span key={item} className="inline-flex items-center gap-2.5">
                    {i > 0 && <span className="text-[var(--ink-faint)]">·</span>}
                    <span>{item}</span>
                  </span>
                ))}
              </div>
            </div>
          </section>

          {/* 01 / APPROACH SECTION — Frosted blur backdrop + scroll-alive typography */}
          <section
            id="approach"
            data-qa-badge="01/approach · scroll-scrub"
            className="relative z-20 mx-auto max-w-6xl px-6 py-20 hairline-t sm:px-10 sm:py-28"
          >
            <div className="reveal-up grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
              <div className="parallax-label lg:col-span-4 lg:pt-3">
                <p className="inline-flex items-center gap-2 rounded-full bg-[var(--bg-card)] px-3.5 py-1.5 font-mono text-xs tracking-wider text-[var(--ink-secondary)] uppercase backdrop-blur-md hairline-all">
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-emerald)]" />
                  <span>01 / Approach</span>
                </p>
              </div>

              <div
                onPointerMove={handleSpotlightMove}
                className="frosted-editorial-panel spotlight-surface rounded-2xl p-6 sm:p-10 lg:col-span-8"
              >
                <p
                  id="approach-statement"
                  className="font-display relative text-xl font-bold leading-[1.35] tracking-[-0.025em] text-[var(--ink-primary)] sm:text-2xl lg:text-[1.95rem]"
                >
                  <span
                    ref={approachCursorRef}
                    aria-hidden="true"
                    className="pointer-events-none absolute left-0 top-0 w-[2.5px] rounded-full bg-[var(--accent-emerald)] shadow-[0_0_12px_var(--accent-emerald-bright)] transition-[transform,opacity] duration-100 ease-out will-change-transform"
                    style={{ opacity: 0, height: 24 }}
                  />
                  {SITE_PROFILE.approachStatement.split(" ").map((word, idx) => {
                    const isAccent = SERIF_ACCENT_WORDS.has(
                      word.toLowerCase(),
                    );
                    return (
                      <span
                        key={`${word}-${idx}`}
                        className={`approach-word inline-block mr-[0.27em] ${
                          isAccent ? "text-[var(--accent-emerald)]" : ""
                        }`}
                      >
                        {word}
                      </span>
                    );
                  })}
                </p>

                <p className="mt-6 max-w-2xl text-base leading-relaxed text-[var(--ink-secondary)]">
                  {SITE_PROFILE.approachDetail}
                </p>

                {/* Categorized Stack Overview */}
                <div className="mt-10 grid grid-cols-1 gap-6 border-t border-[var(--border-light)] pt-8 sm:grid-cols-3">
                  {CAPABILITY_GROUPS.map((group) => (
                    <div key={group.title}>
                      <h3 className="font-mono text-[11px] font-medium tracking-wider text-[var(--ink-primary)] uppercase">
                        {group.title}
                      </h3>
                      <ul className="mt-3 space-y-1.5 text-sm text-[var(--ink-secondary)]">
                        {group.items.map((skill) => (
                          <li key={skill}>{skill}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>

                {/* Experience & Background Timeline */}
                <div className="mt-10 border-t border-[var(--border-light)] pt-8">
                  <h3 className="font-mono text-[11px] font-medium tracking-wider text-[var(--ink-primary)] uppercase">
                    Background &amp; Experience
                  </h3>
                  <div className="mt-5 divide-y divide-[var(--border-light)]">
                    {EXPERIENCE.map((item) => (
                      <div
                        key={item.role}
                        className="grid grid-cols-1 gap-2 py-5 first:pt-0 last:pb-0 sm:grid-cols-12 sm:gap-6"
                      >
                        <p className="font-mono text-xs text-[var(--ink-secondary)] sm:col-span-4">
                          {item.period}
                        </p>
                        <div className="sm:col-span-8">
                          <p className="font-display text-sm font-semibold text-[var(--ink-primary)]">
                            {item.role}
                          </p>
                          <p className="font-mono text-[11px] text-[var(--accent-emerald)]">
                            {item.context}
                          </p>
                          <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                            {item.summary}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* SELECTED WORK SECTION */}
          <div className="hairline-t">
            <SelectedWork />
          </div>

          {/* 02 / QA CRAFT CONTRAST BAND */}
          <QaCraftBand
            qaXray={qaXray}
            onToggleQaXray={handleToggleQaXray}
          />

          {/* CONTACT & FOOTER */}
          <section
            id="contact"
            data-qa-badge="contact · mailto+copy"
            className="relative z-20 mx-auto max-w-6xl px-6 pb-12 pt-24 sm:px-10 sm:pt-32"
          >
            <div className="reveal-up">
              <h2 className="font-display text-3xl font-bold tracking-[-0.03em] text-[var(--ink-primary)] sm:text-5xl">
                Let&apos;s build something{" "}
                <span className="text-[var(--accent-emerald)]">reliable.</span>
              </h2>

              <div className="mt-6 flex flex-wrap items-center gap-4">
                <a
                  href={`mailto:${SITE_PROFILE.email}`}
                  className="font-display group inline-flex items-center gap-3 border-b-2 border-[var(--ink-primary)] pb-1 text-2xl font-bold tracking-tight text-[var(--ink-primary)] transition-colors hover:border-[var(--accent-emerald)] sm:text-4xl"
                >
                  <span>{SITE_PROFILE.email}</span>
                  <ArrowRight className="h-6 w-6 text-[var(--accent-emerald)] transition-transform duration-300 group-hover:translate-x-1 sm:h-8 sm:w-8" />
                </a>

                <button
                  type="button"
                  onClick={handleCopyEmail}
                  aria-label="Copy email address"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-card)] px-3.5 py-1.5 font-mono text-xs text-[var(--ink-secondary)] hairline-all transition-colors hover:text-[var(--ink-primary)]"
                >
                  {copiedEmail ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[var(--accent-emerald)]" />
                      <span className="text-[var(--accent-emerald)]">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <footer className="mt-20 flex flex-col justify-between gap-4 border-t border-[var(--border-light)] pt-6 text-xs text-[var(--ink-secondary)] sm:flex-row sm:items-center">
              <div className="flex items-center gap-4 font-mono">
                <a
                  href={SITE_PROFILE.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-colors hover:text-[var(--ink-primary)]"
                >
                  GitHub
                </a>
                <span className="text-[var(--ink-faint)]">·</span>
                <a
                  href={SITE_PROFILE.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-colors hover:text-[var(--ink-primary)]"
                >
                  LinkedIn
                </a>
                <span className="text-[var(--ink-faint)]">·</span>
                <a
                  href="#top"
                  className="transition-colors hover:text-[var(--ink-primary)]"
                >
                  Back to Top
                </a>
              </div>

              <p className="font-mono">
                © {new Date().getFullYear()} {SITE_PROFILE.name}
              </p>
            </footer>
          </section>
        </main>
      </div>
    </SmoothScrollProvider>
  );
}
