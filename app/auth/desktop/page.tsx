import type { Metadata } from "next";
import DesktopHandoff from "@/components/DesktopHandoff";

export const metadata: Metadata = { title: "Sign in — wisprcode" };

export default function DesktopAuthPage() {
  return (
    <main className="mx-auto min-h-screen max-w-3xl px-6 py-24">
      <h1 className="mb-10 font-serif text-3xl text-ink">Sign in to wisprcode</h1>
      <DesktopHandoff />
    </main>
  );
}
