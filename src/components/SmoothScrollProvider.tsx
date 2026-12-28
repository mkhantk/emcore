"use client";

import { useEffect, type ReactNode } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

interface SmoothScrollProviderProps {
  children: ReactNode;
  scrollProgressRef: React.MutableRefObject<number>;
  scrollVelocityRef: React.MutableRefObject<number>;
}

export function SmoothScrollProvider({
  children,
  scrollProgressRef,
  scrollVelocityRef,
}: SmoothScrollProviderProps) {
  useEffect(() => {
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    let lastY = window.scrollY;

    const updateNativeProgress = () => {
      const currentY = window.scrollY;
      const maxScroll =
        document.documentElement.scrollHeight - window.innerHeight;
      scrollProgressRef.current =
        maxScroll > 0 ? Math.max(0, Math.min(1, currentY / maxScroll)) : 0;
      scrollVelocityRef.current = currentY - lastY;
      lastY = currentY;
    };

    if (prefersReducedMotion) {
      window.addEventListener("scroll", updateNativeProgress, {
        passive: true,
      });
      updateNativeProgress();
      return () => window.removeEventListener("scroll", updateNativeProgress);
    }

    const lenis = new Lenis({
      duration: 1.4,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 0.92,
      touchMultiplier: 1.25,
    });

    lenis.on(
      "scroll",
      ({ progress, velocity }: { progress: number; velocity: number }) => {
        scrollProgressRef.current = Number.isFinite(progress) ? progress : 0;
        scrollVelocityRef.current = Number.isFinite(velocity) ? velocity : 0;
        ScrollTrigger.update();
      },
    );

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = window.requestAnimationFrame(raf);
    };
    rafId = window.requestAnimationFrame(raf);

    // Distance-aware silky anchor scrolling (especially Back to Top)
    const handleAnchorClick = (event: MouseEvent) => {
      const target = (event.target as HTMLElement | null)?.closest(
        "a[href^='#']",
      );
      if (!target) return;
      const href = target.getAttribute("href");
      if (!href || href === "#") return;
      const dest = document.querySelector(href);
      if (dest) {
        event.preventDefault();
        const destTop =
          href === "#top"
            ? 0
            : (dest as HTMLElement).getBoundingClientRect().top + window.scrollY;
        const distance = Math.abs(destTop - window.scrollY);
        const maxScroll = Math.max(
          1,
          document.documentElement.scrollHeight - window.innerHeight,
        );
        const ratio = Math.min(1, distance / maxScroll);
        const duration = 1.4 + ratio * 1.25;

        lenis.scrollTo(href === "#top" ? 0 : (dest as HTMLElement), {
          offset: href === "#top" ? 0 : -24,
          duration,
          easing: (t) =>
            t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
        });
      }
    };
    document.addEventListener("click", handleAnchorClick);

    updateNativeProgress();

    return () => {
      document.removeEventListener("click", handleAnchorClick);
      window.cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, [scrollProgressRef, scrollVelocityRef]);

  return <>{children}</>;
}
