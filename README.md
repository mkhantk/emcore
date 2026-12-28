# emcore.top

Personal portfolio of **Min Khant Kyaw** — Developer & QA Engineer.

## Architecture

- **Framework:** Next.js (App Router), React, TypeScript, Tailwind CSS v4.
- **3D & Motion:** Interactive articulated 3D Koi canvas (React Three Fiber / Three.js) with scroll choreography, cursor steering, and click water-ripple physics, paired with `Lenis` smooth scrolling and `GSAP ScrollTrigger`.
- **Theming:** Light architectural stone default + Night-Water dark mode with persisted preference and dynamic 3D lighting.
- **Preloader:** Waits for document load, web fonts, and initial WebGL readiness with a guaranteed fallback ceiling.
- **Automated QA & CI:** Strict TypeScript, ESLint, Desktop + Mobile Playwright E2E suite (`tests/portfolio.spec.ts`), and GitHub Actions CI publishing live HTML test reports to GitHub Pages.

## Scripts

```bash
npm run dev         # Start local dev server (http://localhost:3000)
npm run typecheck   # Strict TypeScript verification
npm run lint        # ESLint check
npm run build       # Production build
npm run test:e2e    # Run Desktop & Mobile Playwright E2E suite
npm run test:report # Open the local Playwright HTML report
```
