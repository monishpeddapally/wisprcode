# Wispr Code

Product and download site for **Wispr Code**, a voice-to-code app for macOS.

Built with Next.js (App Router) + TypeScript + Tailwind v4. Light, cool-neutral
paper palette with a single vermilion accent; `Newsreader` serif for the human
voice, `JetBrains Mono` for the machine.

## Develop

```bash
npm run dev     # http://localhost:3000
npm run build   # production build
npm run start   # serve the production build
```

## Structure

```
app/
  layout.tsx            fonts + metadata
  page.tsx              composes the landing sections
  globals.css           design tokens, atmosphere, animations
  api/waitlist/route.ts legacy waitlist endpoint (not linked publicly)
components/
  Terminal.tsx          the animated voice -> code centerpiece
  Hero.tsx · Nav.tsx · Features.tsx · HowItWorks.tsx · Metrics.tsx
  DownloadCta.tsx · DownloadButtons.tsx · Faq.tsx · Footer.tsx · Reveal.tsx
lib/
  downloads.ts          current version and public macOS release URLs
  validate-email.ts     normalize + validate (+ disposable-domain check)
  waitlist-store.ts     pluggable store — file-based by default
```

## Publishing a desktop release

The download buttons point to versioned DMG files in `lib/downloads.ts`. For
each desktop release:

1. Build the signed, notarized, and stapled Apple Silicon and Intel DMGs.
2. Upload both files using the exact public paths configured in
   `lib/downloads.ts`.
3. Confirm both URLs download successfully before deploying the website.

Each DMG contains Wispr Code and an Applications shortcut. A user opens the
DMG, drags Wispr Code to Applications, then launches it from Applications.

## Waitlist storage

Signups go to **Supabase** in production, and fall back to a local
`.data/waitlist.json` for development (when no Supabase env vars are set — the
serverless filesystem is ephemeral, so the file store is dev-only).

### One-time Supabase setup

1. Create a project at [supabase.com](https://supabase.com).
2. Run [`supabase/schema.sql`](supabase/schema.sql) in **Dashboard → SQL Editor**
   (creates the `waitlist` table with RLS + an insert-only policy).
3. Copy `.env.example` → `.env.local` and fill in:
   - `SUPABASE_URL` — your project URL
   - `SUPABASE_KEY` — the **publishable** key (`sb_publishable_…`)
4. For deploys, set the same two vars in your host (e.g. `vercel env add`).

Security model: the app uses the publishable key with an **insert-only** RLS
policy, so it can add signups but never read them. View/export the list from the
Supabase dashboard. The **secret** key is never used by the app.

## Anti-spam

The waitlist form ships with a hidden honeypot field, server-side email
validation/normalization, and a best-effort per-instance rate limit.
