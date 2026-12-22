# AGENTS Guide

The rules for the whole repo are in this file. The docs below hold the detail for one area each. Read the one that matches your task before you start.

| Doc                                                              | Read it when                                                                    |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| [docs/local-development.md](docs/local-development.md)           | Working in a git worktree, or running two dev servers at once.                  |
| [docs/sanity-content.md](docs/sanity-content.md)                 | Changing a Sanity schema, a query, or how content reaches a page.               |
| [docs/cache-invalidation.md](docs/cache-invalidation.md)         | Changing a cache tag or a revalidation webhook, or content looks out of date.   |
| [docs/multi-tenancy.md](docs/multi-tenancy.md)                   | Touching `src/tenants`, `src/proxy.ts`, club secrets, or anything set per club. |
| [docs/deployment.md](docs/deployment.md)                         | Adding an env var, or changing CI, a deploy workflow, or a redirect.            |
| [docs/e2e.md](docs/e2e.md)                                       | Writing, running, or fixing a Playwright test.                                  |
| [docs/facebook-access-tokens.md](docs/facebook-access-tokens.md) | Facebook or Instagram publishing fails, or its token needs replacing.           |
| [docs/decisions/](docs/decisions/)                               | Changing an area a decision record covers. Read the record first.               |

## Commands

See `package.json` for the full list. The Node version is pinned in `.nvmrc`.

- `pnpm run dev`: dev server on port **3003**, not 3000. Set `PORT` to change it. Sanity Studio is at `/studio`
- `pnpm run test`: Vitest unit tests
- `pnpm run test:e2e[:ui|:debug|:report]`: Playwright tests
- `pnpm run type:gen`: regenerate the Sanity and route types. Lint and the type check need them
- `pnpm wt <branch>` and `pnpm wt:remove <branch>`: create and remove a git worktree
- `pnpm wt:clean`: remove every worktree whose PR has merged
- `pnpm run dead-code`: find unused files, exports and dependencies (Fallow)

## Writing

These rules cover everything a person reads: chat, code comments, commits, issues, PRs and docs.

- **Never use em dashes.** Use a comma, full stop, colon or brackets
- **MUST** use plain language (ISO 24495-1:2023): main point first, common words, short and direct sentences, verbs over nouns ("decide", not "make a decision")
- **Use conventional PR titles**: `feat:`, `fix:`, `chore:`, `docs:`, `refactor:` or `test:`, then a short plain summary

## Where logic lives

- **`src/app`**: routes are glue. Resolve the club, call a content function or service, pass the result to components
- **`src/components`**: render props. No data fetching rules or business logic
- **`src/lib/content`**: fetches from Sanity. **MUST** hold every Sanity query and write, never a component or action. ESLint blocks Sanity client imports outside here and `src/sanity`
- **`src/lib/transformers`**: turn fetched data into the shapes the app uses
- **Services** (`src/lib/**/*Service.ts`): business logic and calls to other systems, such as Matchday
- **`src/tenants`**: decides which club a request is for, and holds each club's config
- **`src/sanity`**: schema, Studio setup and Sanity clients

**Return a `Result` (`src/lib/result.ts`) from a service that can fail in ways you expect**, such as a rejected token or another system being down. List every failure code in the return type, and test each one. Throw only for bugs and missing config. Content fetches still throw, so `error.tsx` catches them.

**NEVER** create "helpers" or "utils". Name the module for what it does: a service, mapper or transformer.

## Product requirements

- SEO friendly titles, descriptions and meta tags
- Works in light and dark themes
- Can be installed and used as a PWA
- Meets accessibility (a11y) level AA
- Responsive, mobile first

## Code style

- Prefer alias imports over relative ones: `@/*` for `src`, `@data/*` for `data`
- Name TypeScript files in camelCase, such as `myService.ts`
- Prefer a functional style: small, named functions over inline code
- **IMPORTANT**: never duplicate logic. When a pattern repeats (nested ternaries, object mapping), extract it straight away
- Use `switch` over long if/else chains when branching on one value
- Use constants, not magic numbers or strings. Name them in camelCase (`contactTypes`), never SCREAMING_CASE, and end object constants with `Value` (`defaultConfigValue`)
- **NEVER** write inline types in function parameters. Declare a named type
- Comment only when the code is not clear, and keep it short. Do not comment out code
- Validate env vars with a zod schema in `src/lib/config.ts`
- Keep components and modules under about 200 lines

## React and components

- Always use the Next.js `<Image />`, never `<img />`
- **MUST** add `unoptimized` to any `<Image />` with an external URL (club logos, fixture images), to avoid Vercel image charges
- **MUST** use `loader={sanityImageLoader}` from `@/lib/sanityImageLoader` on any `<Image />` from the Sanity CDN
- Declare prop types in the component's own file, and constants outside the component function
- Use Tailwind CSS classes, not inline styles
- Start event handler names with `handle`, such as `handleClick`

## Testing

- Prefer a unit test when the logic is a pure function. Put it beside the code as `<name>.test.ts`
- Use Playwright when the test needs a browser, a real request or a rendered page

## Workflow

Start a task with the [`/task-start`](.agents/skills/task-start/SKILL.md) skill. Once its PR merges, clean up with [`/task-finish`](.agents/skills/task-finish/SKILL.md).

**MUST** run these in order after code changes and **before every push**. Commit any formatting changes first.

1. `pnpm run format`
2. `pnpm run lint`
3. `pnpm run type:check`
4. `pnpm run build`
5. `pnpm run dead-code`. Delete what it finds. If you must keep something, ignore it with a reason, in the code or in `.fallowrc.json`
6. `pnpm run test:e2e`, only when the application changed
7. The [`/wsc-security-review`](.agents/skills/wsc-security-review/SKILL.md) skill, when the change touches webhooks, API routes, the contact form, social publishing, revalidation, `src/tenants` or secrets. The skill has the full list. Note the result in the PR
8. The `/caveman-review` skill. Fix the issues you agree with

Husky runs prettier and eslint on commit. If the work has a plan file, update its progress.

## Dependencies

- Look up the latest version of a package before adding it
- Avoid deprecated packages and APIs

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
