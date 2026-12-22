# End-to-end tests

Playwright tests live in `tests/` and run in desktop Chrome.

## Where they run

| Where        | Tests against                        | Server                                                         |
| ------------ | ------------------------------------ | -------------------------------------------------------------- |
| Your machine | `http://williamstown.localhost:3003` | Playwright starts `next dev`, or uses the one already running. |
| Pull request | The Vercel preview for that commit   | The deployed build.                                            |
| `main`       | `https://www.williamstownsc.com`     | The live site.                                                 |

Use the `williamstown.` address, not plain `localhost`. The host decides which club loads, and plain `localhost` matches none.

To test another address, set `PLAYWRIGHT_TEST_BASE_URL`. To use another port on your machine, set `PORT`, see [local development](local-development.md#ports).

## Writing a test

- **Tests on `main` use the live site.** Never submit a form or change data.
- **Content is real and editors change it.** Check that a section, heading or table is there, not the exact words of an article.
- **Find elements by role or label**, not by CSS class.
- **Wait with `await expect(...)`**, never a fixed delay.
- Go to paths such as `/contact`, so the same test works at every address.

## When a test fails only on your machine

- `search.spec.ts`, "opens search modal with keyboard shortcut", fails on Linux because the Meta key does not come through. It passes in CI.
- If clicks do nothing, look at the failure screenshot for something covering the page. Then check for a component that reads the time or a random number on first render, which makes the server and browser disagree.

`pnpm run test:e2e:report` opens the last local report. CI makes no report, so read the job log instead.
