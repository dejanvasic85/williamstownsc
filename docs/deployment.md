# Deployment and env vars

## What deploys where

| Part                                     | Deployed by                           | When                                                                                                       |
| ---------------------------------------- | ------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Site and the Studio at `/studio`         | Vercel                                | A preview for each pull request, and production on a push to `main`.                                       |
| Studio at `williamstownsc.sanity.studio` | `.github/workflows/deploy-sanity.yml` | A push to `main` that changes `src/sanity/**` or the Sanity config files, or by hand from the Actions tab. |

`vercel.json` holds the install command, the queue trigger and the redirects from the old site's URLs.

To undo a bad deploy, promote the previous deployment in Vercel.

## CI

`.github/workflows/ci.yml` runs on every pull request and on `main`:

1. **Verify**: workflow lint, format check, type generation (lint reads the types), lint, build, dead code, type check and unit tests. The quick checks run first, so a bad PR fails early.
2. **E2E Tests**: waits for the Vercel deployment, runs the smoke test, then runs the Playwright tests ([e2e.md](e2e.md)).

Both jobs pull their env vars from Vercel, so CI has no copy of its own to update.

Workflows can only read the repo by default. If a job needs more, add `permissions` to that job, not to the whole workflow. `main` requires the **Verify** and **E2E Tests** checks by name, so if you rename either job, update the `main` ruleset in GitHub too.

### Smoke test

`scripts/smokeTest.ts` asks the new deployment for `/api/health` up to 6 times, 10 seconds apart. If it never passes, the job fails. On `main` it checks the live site.

`/api/health` returns 200 when Sanity answers for every club, and 503 when it does not. The Vercel logs name the club and the error.

To check a site by hand, run `pnpm run test:smoke https://www.williamstownsc.com`.

## Env vars

`.env.example` lists every variable and what it is for. For local work, copy it to `.env.local` and fill it in, or run `vercel env pull .env.local`.

To add a variable:

1. Add it to `.env.example` with a comment that says what it is for.
2. Add it to a schema and getter in `src/lib/config.ts`. A club's own secret goes in its manifest instead ([multi-tenancy.md](multi-tenancy.md#secrets)).
3. Set it in Vercel for each environment that needs it, then redeploy.

The prefix decides who can read it:

- `NEXT_PUBLIC_`: built into the site's browser code, so never a secret.
- `SANITY_STUDIO_`: the only prefix the standalone Studio can read. Also public.
- No prefix: server only.

## Contact enquiry queue

The contact form emails the club and puts the enquiry on the `contact-enquiries` topic in [Vercel Queues](https://vercel.com/docs/queues). `/api/queues/contact-enquiries` takes it off the queue and posts it to the club's Stadly intake URL. The site keeps no other copy.

- **Stadly is down, slow or rate limiting:** the queue tries again after 1 minute, then waits longer each time, up to an hour. It keeps trying for 7 days.
- **Stadly rejects the enquiry (any other 4xx):** it is dropped, because trying again would not help. Sentry gets an error.
- **An enquiry keeps failing:** Sentry gets an error on the fifth try, and on every try in the last 24 hours before it expires.
- **The enquiry cannot be queued:** the visitor is asked to try again. The emails are still sent.
- **The club has no intake URL:** the enquiry goes by email only, and the site logs an error.

A queued enquiry stays with the deployment that queued it. Do not delete an old deployment while it still has enquiries waiting.

Each enquiry carries an `idempotency-key` header, so Stadly can spot one that arrives twice.

To queue enquiries locally, run `vercel env pull` first. The queue signs in with the token it fetches, which expires after a few hours.

## Security headers

`next.config.ts` sets them on every response, from `src/lib/securityHeaders`. The site and the Studio each have their own Content Security Policy (CSP), the list of places a page may load things from.

**The CSP is report-only.** Browsers block nothing yet. On production they send Sentry a report for anything the policy would block.

- **Adding a script, embed or API that the browser calls:** add its host to `contentSecurityPolicy.ts`. Check the browser console for CSP messages.
- **Adding an image host:** add it to `remoteImageHosts.ts`. This also allows it in `next/image`.
- **Adding a tag in Google Tag Manager:** it needs its host in the CSP too, even though the tag needs no code change.

To enforce the policy after a week with no real reports, change `cspHeaderName` in `securityHeaders.ts` to `Content-Security-Policy`. Ignore reports caused by browser extensions.

## Values kept in GitHub

| Name                                                            | Kind     | Used for                        |
| --------------------------------------------------------------- | -------- | ------------------------------- |
| `VERCEL_TOKEN`                                                  | Secret   | Pulling env vars in CI          |
| `SANITY_AUTH_TOKEN`                                             | Secret   | Deploying the standalone Studio |
| `SANITY_PROJECT_ID`, `SANITY_DATASET`, `SANITY_STUDIO_SITE_URL` | Variable | Building the standalone Studio  |

To replace `SANITY_AUTH_TOKEN`, create a token with the "Deploy studio" permission in the [Sanity project settings](https://sanity.io/manage/project/1ougwkz1/api/tokens). Save it as the `SANITY_AUTH_TOKEN` repository secret in GitHub, run the deploy workflow to check it works, then delete the old token.
