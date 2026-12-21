# 0001. One codebase and one deployment for every club

- Status: decided
- Date: 2026-09-16

## Context

The site was built for Williamstown alone. The club's name, colours, Sanity project and secrets were fixed in the code or in global env vars.

These sites are becoming an addon to Stadly, so other clubs need one too. Each club has its own domain, content and branding. We expect two to five clubs.

## Decision

- **One codebase and one Vercel project** serve every club. Every club's domain is attached to that project.
- **The domain picks the club.** `src/proxy.ts` matches the `Host` header to a club and rewrites the request to `/<slug>/...`.
- **Each club has its own Sanity project.** All clubs share one schema.
- **Each club has one typed config file** in `src/tenants/clubs`. Adding a club takes a code change, a review and a deploy.

[multi-tenancy.md](../multi-tenancy.md) explains how it works, and lists the rules that keep clubs apart.

## Why

- **One Vercel project, not one per club:** there is one build, one deploy and one set of shared secrets to look after. A fix reaches every club at once.
- **One Sanity project per club, not a shared dataset with a club field:** a missed filter in a query cannot show one club's content on another's site. Billing and editor access stay separate, and a club can leave and take its project with it.
- **The proxy picks the club, not the page:** it runs before the cache. Reading the `Host` header inside a page would make every page dynamic.
- **Config in the repo, not a database or a sign-up form:** it is type-checked and reviewed, which suits a handful of clubs. Adding clubs without a deploy would mean finding clubs at request time and giving up prebuilt pages for each club.
