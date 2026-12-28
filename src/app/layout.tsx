import type { Metadata } from "next";
import {
  Instrument_Serif,
  JetBrains_Mono,
  Plus_Jakarta_Sans,
} from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
  variable: "--font-instrument",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-jetbrains",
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
      className={`${plusJakarta.variable} ${instrumentSerif.variable} ${jetbrainsMono.variable}`}
    >
      <body className="bg-[var(--bg-paper)] text-[var(--ink-primary)] antialiased">
        {children}
      </body>
    </html>
  );
}
