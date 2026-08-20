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

const title = "wisprcode — say the change. send only what matters.";
const description =
  "Voice-to-code with task-local context. Select the relevant code, speak the change, and reduce prompt friction and unnecessary input tokens.";

export const metadata: Metadata = {
  title,
  description,
  applicationName: "wisprcode",
  keywords: [
    "voice coding",
    "dictation for developers",
    "speech to code",
    "AI coding",
    "token efficient AI coding",
    "developer productivity",
    "wisprcode",
  ],
  openGraph: {
    title,
    description,
    siteName: "wisprcode",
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
