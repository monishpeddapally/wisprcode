# Wispr Code portfolio

The portfolio and download site for a macOS voice-to-code engineering project by Monish Peddapally. Feature development is frozen. The site explains the implementation, provides an interactive sample walkthrough, and links signed desktop builds.

## Run and verify

```sh
npm ci
npm run dev
npm run lint
npx tsc --noEmit
npm audit --omit=dev
npm run build
npm start
```

## Routes

- `/`: project overview and interactive sample walkthrough
- `/case-study`: architecture, tradeoffs, validation, and known limitations
- `/install`: signed downloads and a reproducible desktop demo
- `/privacy`: actual data handling for the website and app
- `/api/waitlist`: retired, POST returns HTTP 410 and stores nothing

The site has no runtime Supabase dependency, active signup form, hosted inference, or application analytics. Historical database records are untouched.

## Demo boundary

The browser walkthrough uses fixed instructions and reference code. It makes no microphone, provider, or code-execution requests. Timings illustrate the state transitions and are not performance measurements. Live speech recognition and generation run in the downloadable desktop app with the user's own Groq and Anthropic keys.

## Publishing

The existing production project is `wisprcode` on Vercel. Keep the existing domain and design identity. Deploy only after lint, types, production build, browser checks, and a production dependency audit pass.

`lib/downloads.ts` pins the public desktop release. Upload signed, notarized, stapled builds for both architectures and verify their URLs before updating it. Do not add a feature roadmap, waitlist, paid plan, or unmeasured speed claims.

The historical paywall, token-metering, and token-efficiency pitch branches are outside the portfolio scope. Their pull requests are closed and their branches retained for reference.
