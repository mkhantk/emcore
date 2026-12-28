import type { Metadata } from "next";
import { DM_Sans, IBM_Plex_Mono, Space_Grotesk } from "next/font/google";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-space",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-dm",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-plex-mono",
  display: "swap",
});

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
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${dmSans.variable} ${ibmPlexMono.variable}`}
    >
      <body className="bg-[var(--bg-paper)] text-[var(--ink-primary)] antialiased">
        {children}
      </body>
    </html>
  );
}
