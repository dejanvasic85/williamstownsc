---
name: wsc-security-review
description: Use when a change touches a webhook, an API route, cache revalidation, the contact form, reCAPTCHA, email, social publishing, access tokens, env vars or club secrets, before opening the PR or when reviewing one.
---

# Security review

A short review of the risk a change adds. The site has no user accounts, so what matters is who can trigger an action, what a visitor can send, and whether a secret or one club's data can leak.

## When to run it

Run it when the diff touches any of these:

- `src/app/api/`, `src/proxy.ts` or a server action
- `src/components/contact/`, `src/lib/contact/`, `src/lib/recaptcha/` or `src/lib/content/formSubmission.ts`
- `src/lib/social/` or `src/lib/matchday/matchdayWebhookService.ts`
- `src/tenants/`, `src/lib/config.ts`, `.env.example`, or how anything reads an env var

Skip it when the diff is only styling, copy, docs or tests.

## Steps

1. **Collect.** Run `git fetch origin main`, then `git diff origin/main...HEAD` and `git status`. Include changes you have not committed.
2. **Check.** Answer every question below that fits the diff. Read the code around the change, not the PR description. Follow each input from the request to where it is used.
3. **Filter.** Drop anything listed under "Not a finding". Keep a finding only if you can name who does what, and what they get.
4. **Fix.** Fix every High before opening the PR. Fix each Medium, or say in the PR why not.
5. **Note it in the PR** with one line: `Security review: no findings`, or `Security review: N found, N fixed`. Give the reason for each one left open.

## Checks

**Webhooks and API routes**

- Does the route check the signature or secret before it parses, logs or acts on the body? A signature is checked against the raw body (`request.text()`), never re-encoded JSON.
- Does a missing, empty or unset secret fail the check? An empty header must never match an empty env var.
- Is every body and query value parsed with zod, or checked against an allowlist, before use? In GROQ, pass values as parameters, never in the query string.
- Does the club come from `getTenantFromHeaders()`, with a 400 when there is none? Never take it from the body, a query value or a default. Match the rules in [docs/multi-tenancy.md](../../../docs/multi-tenancy.md) ("Rules that keep clubs apart").
- Does an error response hide messages, stack traces and upstream replies in production?

**Revalidation**

- Is the secret that club's own `revalidateSecret`?
- Is the tag built with `buildTenantCacheTag` or `buildMatchdayLeagueCacheTag`, from an allowed value? A caller must not be able to name any tag.

**Contact form**

- Does the server run zod, then reCAPTCHA, before it saves, emails or forwards anything? Browser checks do not count.
- Does reCAPTCHA fail closed? A missing token, a Google outage, the wrong action and a low score must all stop the enquiry. Only a missing site key skips the check.
- Is each visitor value escaped with `escapeHtml` in email HTML, and does each new field have a `max` length?
- Do the sender and club recipient come from `siteSettings`, never the form? The confirmation email goes to an address nobody has verified, so it must not repeat the visitor's message. Otherwise the form can send spam as the club.
- Do logs, Sentry and responses leave out the name, email, phone and message?

**Social publishing**

- Is the secret checked before any call to Meta? A post is public and cannot be taken back quietly.
- Does the post come from the published Sanity article, with only its `_id` taken from the request?
- Are the tokens this club's own, read with `getTenantSecret`? Can a club without `socialPublishing` never fall back to another club's page?
- Is the token sent only in the `Authorization` header, never in a URL, log, error or response?

**Secrets and env vars**

- Is a club secret declared in its manifest and read with `getTenantSecret`? Is a shared one read through a zod schema in `src/lib/config.ts` that rejects an empty value?
- Does nothing secret start with `NEXT_PUBLIC_` or `SANITY_STUDIO_`? Both reach the browser. The same goes for passing a secret as a prop to a client component.
- Does `.env.example` hold placeholders only?
- Some URLs hold a secret, such as `WILLIAMSTOWN_STADLY_ENQUIRY_URL` and the reCAPTCHA assessment URL. Are they kept out of logs and errors?

**Tests**

- Does each new check have a test that it rejects: a bad signature, a wrong or empty secret, a failed reCAPTCHA, an unknown club?

## Not a finding

- Something the change did not add. Mention a serious one separately, and do not fix it in the same PR.
- A missing rate limit, or any denial of service.
- Comparing a secret with `!==`. The timing attack is theoretical.
- Old dependencies. Renovate handles them.
- A public value: the reCAPTCHA site key, the Sentry DSN, a Sanity project id.
- Missing hardening with no way to exploit it.

## Report

List the worst first. When nothing is left, write `No findings`.

```markdown
**High: reCAPTCHA is skipped when Google is down** `src/lib/contact/contactFormService.ts:42`

- Who and how: a bot sends a form while the check returns `service-unavailable`.
- Impact: spam reaches the club inbox, and confirmation emails go to any address.
- Fix: return `recaptcha-failed` for every error. Add a test for it.
```

- **High:** a stranger can trigger an action, read private data or a secret, or cross from one club to another.
- **Medium:** the same, but only under certain conditions, such as an unset secret. A missing rejection test is also Medium. If that code already has a finding, put the test in its fix instead.
- Leave out anything lower.
