import type { Metadata, Viewport } from "next";
import { Newsreader, JetBrains_Mono } from "next/font/google";
import "./globals.css";

// Serif = the human voice. Mono = the machine writing back.
const serif = Newsreader({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-newsreader",
  display: "swap",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  display: "swap",
});

const title = "Wispr Code: your voice is the fastest way to write code";
const description =
  "Hold Right Option, describe the code you need, and insert it at your cursor. Download the private beta for macOS.";

export const metadata: Metadata = {
  title,
  description,
  applicationName: "Wispr Code",
  keywords: [
    "voice coding",
    "dictation for developers",
    "speech to code",
    "AI coding",
    "wisprcode",
  ],
  openGraph: {
    title,
    description,
    siteName: "Wispr Code",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
  metadataBase: new URL("https://wisprcode.live"),
};

export const viewport: Viewport = {
  themeColor: "#f5f4f0",
  colorScheme: "light",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${serif.variable} ${mono.variable}`}>
      <body>
        {/* If JS is off, reveal-on-scroll content must still be visible. */}
        <noscript>
          <style>{`.reveal-on{opacity:1!important;transform:none!important}`}</style>
        </noscript>
        {children}
      </body>
    </html>
  );
}
