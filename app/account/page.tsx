import type { Metadata } from "next";
import AccountPanel from "@/components/AccountPanel";

export const metadata: Metadata = { title: "Account — wisprcode" };

export default function AccountPage() {
  return (
    <main className="mx-auto min-h-screen max-w-3xl px-6 py-24">
      <h1 className="mb-10 font-serif text-3xl text-ink">Account</h1>
      <AccountPanel />
    </main>
  );
}
