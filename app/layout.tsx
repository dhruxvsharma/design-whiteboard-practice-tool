import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Gochi_Hand } from "next/font/google";
import "@fontsource/instrument-serif/400.css";
import "@fontsource/instrument-serif/400-italic.css";
import "./globals.css";
import { Analytics } from "@vercel/analytics/next";

// Landing page type (docs/landing-redesign-plan.md). Exposed as CSS variables only,
// so the learner app keeps its own fonts until it gets its own pass.
const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });
const marker = Gochi_Hand({ subsets: ["latin"], weight: "400", variable: "--font-marker" });

export const metadata: Metadata = {
  title: "Design Decision Gym",
  description:
    "Practice the whiteboard round of a design interview with an AI interviewer, get critique on your reasoning, and see how designers at every level solved the same problem.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f7f7f5",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${geist.variable} ${geistMono.variable} ${marker.variable}`}
    >
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
