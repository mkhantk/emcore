import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Min Khant Kyaw — Developer & QA Engineer | emcore.top",
  description:
    "Portfolio of Min Khant Kyaw (emcore.top). Developer & QA Engineer crafting web systems in PHP, WordPress, JS/TS and automated test suites in Playwright & Cypress.",
  metadataBase: new URL("https://emcore.top"),
  openGraph: {
    title: "Min Khant Kyaw — Developer & QA Engineer",
    description:
      "Crafting web systems built to hold up. PHP · WordPress · TypeScript · Playwright · Cypress.",
    url: "https://emcore.top",
    siteName: "emcore.top",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-[var(--bg-paper)] text-[var(--ink-primary)] antialiased">
        {children}
      </body>
    </html>
  );
}
