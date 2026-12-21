# 0002. Each club's config says where its secrets live

- Status: decided
- Date: 2026-09-16

## Context

With one club, the code read secrets from global env vars such as `REVALIDATE_SECRET`. With several clubs in one deployment ([0001](0001-one-codebase-for-every-club.md)), each club needs its own Sanity write token, webhook secret and Facebook details. Using the wrong club's secret could write to that club's content or post to its Facebook page.

## Decision

- **Each club's config file lists its secrets by name and source**, such as `{ from: 'env', key: 'WILLIAMSTOWN_REVALIDATE_SECRET' }`. It never holds the value.
- **`getTenantSecret` and `getOptionalTenantSecret` are the only ways to read a club's secret.** A missing required value fails with an error that names the club, the secret and the key.
- **A club leaves out what it does not use.** With no `socialPublishing` block, social publishing is off for that club.
- **A secret that belongs to a shared service stays a plain env var**, such as Matchday, AWS SES, reCAPTCHA and Sentry.

[multi-tenancy.md](../multi-tenancy.md#secrets) lists which secrets are which.

## Why

- **Write the key down, rather than build it from the club's slug:** you can see and review which env var a club uses, and a script can check that every one is set. The build also fails if two clubs name the same key.
- **Name the source as well as the key:** env vars are enough today. If one club later needs a secret store, only its config and `getTenantSecret` change, not the code that uses the secret.
- **Make the Facebook details one optional block:** a club cannot end up half set up, with a page id but no token.
- **Give each club its own webhook secret:** a leaked secret can clear only that club's cache.
