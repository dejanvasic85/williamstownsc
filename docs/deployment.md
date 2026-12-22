# Deployment and env vars

## What deploys where

| Part                                     | Deployed by                           | When                                                                                                       |
| ---------------------------------------- | ------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Site and the Studio at `/studio`         | Vercel                                | A preview for each pull request, and production on a push to `main`.                                       |
| Studio at `williamstownsc.sanity.studio` | `.github/workflows/deploy-sanity.yml` | A push to `main` that changes `src/sanity/**` or the Sanity config files, or by hand from the Actions tab. |

`vercel.json` holds the install command and the redirects from the old site's URLs.

To undo a bad deploy, promote the previous deployment in Vercel.

## CI

`.github/workflows/ci.yml` runs on every pull request and on `main`:

1. **Verify**: build, lint, dead code, type check, format check and unit tests. The unit tests step prints a coverage summary. Low coverage does not fail CI.
2. **E2E Tests**: waits for the Vercel deployment, then tests it ([e2e.md](e2e.md)).

Both jobs pull their env vars from Vercel, so CI has no copy of its own to update.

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

## Values kept in GitHub

| Name                                                            | Kind     | Used for                        |
| --------------------------------------------------------------- | -------- | ------------------------------- |
| `VERCEL_TOKEN`                                                  | Secret   | Pulling env vars in CI          |
| `SANITY_AUTH_TOKEN`                                             | Secret   | Deploying the standalone Studio |
| `SANITY_PROJECT_ID`, `SANITY_DATASET`, `SANITY_STUDIO_SITE_URL` | Variable | Building the standalone Studio  |

To replace `SANITY_AUTH_TOKEN`, create a token with the "Deploy studio" permission in the [Sanity project settings](https://sanity.io/manage/project/1ougwkz1/api/tokens). Save it as the `SANITY_AUTH_TOKEN` repository secret in GitHub, run the deploy workflow to check it works, then delete the old token.
