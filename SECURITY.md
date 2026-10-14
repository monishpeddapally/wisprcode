# Security maintenance

Runtime dependencies are checked with `npm audit --omit=dev` in CI and before deployment. On October 14, 2026 the production dependency audit reported no known vulnerabilities.

The development-only Next.js lint toolchain includes `braces` 3.0.3, which has a stack-exhaustion advisory and no patched published version at this review. It is used for local file globbing during linting, not by the deployed application. Do not downgrade the application framework with `npm audit fix --force` to silence this advisory. Reassess the lint dependency when a compatible upstream fix is available.

The old waitlist endpoint returns HTTP 410 and accepts no data. Production does not depend on Supabase or a hosted model service. Never place provider credentials in a public environment variable, sample fixture, source file, or screenshot.
