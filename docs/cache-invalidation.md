# Cache Invalidation

This document explains how the Williamstown SC website invalidates its cache.

## Overview

The website uses Next.js cache tags to refresh cached content on demand. Sanity refreshes content
tags, while league update webhooks refresh Matchday data for one league.

Each club's tags start with its slug, such as `williamstown:newsArticle`, so a webhook for one club
clears only that club's content. The one tag without a club prefix is `matchday:league:*`, because
league data is shared across clubs. See Rule 8 in [the multi-tenant design](./multi-tenancy.md).

## Sanity Endpoint

**URL:** `/api/revalidate`

**Method:** `POST`

**Headers:**

- `x-revalidate-secret`: Secret token for authentication (must match the club's
  `WILLIAMSTOWN_REVALIDATE_SECRET` env var)

**Request Body:**

- `_type`: The content type to revalidate (e.g., `newsArticle`, `program`, `sponsor`, etc.)`

**Response:**

```json
{
	"revalidated": true,
	"contentType": "newsArticle",
	"timestamp": "2024-01-15T10:30:00.000Z"
}
```

## Usage Examples

### Revalidate News Articles

```bash
curl -X POST http://localhost:3003/api/revalidate \
  -H "Content-Type: application/json" \
  -H "x-revalidate-secret: your-secret-token-here" \
  -d '{"_type": "newsArticle"}'
```

### Revalidate Site Settings

```bash
curl -X POST http://localhost:3003/api/revalidate \
  -H "Content-Type: application/json" \
  -H "x-revalidate-secret: your-secret-token-here" \
  -d '{"_type": "siteSettings"}'
```

## Available Content Types

The following content types can be revalidated:

- `newsArticle` - News articles
- `sponsor` - Sponsor information
- `sponsorType` - Sponsor tiers
- `program` - Programs
- `policyDocument` - Policy documents
- `page` - Generic pages
- `committeePage` - Committee page's own words
- `contactPage` - Contact page
- `siteSettings` - Site-wide settings
- `navigationSettings` - Menu settings
- Individual page types: `homePage`, `aboutPage`, `teamsPage`, etc.

Every valid request also clears the club's `search` tag, because search results come from several content types.

## Stadly

Stadly calls the site when a club's public data changes, once per changed item.

**URL:** `/api/webhooks/stadly?secret=<secret>`

**Method:** `POST`

**Request body:**

```json
{ "type": "events.changed", "id": "cev_trivia00001", "action": "updated" }
```

| Type                | What the site clears      |
| ------------------- | ------------------------- |
| `events.changed`    | `<club>:stadly-events`    |
| `forms.changed`     | `<club>:stadly-forms`     |
| `closures.changed`  | `<club>:stadly-closures`  |
| `committee.changed` | `<club>:stadly-committee` |
| `teams.changed`     | `<club>:stadly-teams`     |
| `seasons.changed`   | `<club>:stadly-teams`     |
| Any other type      | Nothing                   |

- **The secret is in the URL**, because Stadly cannot send a header. Treat the whole URL as a secret and keep it out of logs.
- **The body is only a hint.** The site clears the list, then reads it again with the club's API key.
- **A type the site does not know gets a 200**, so a new Stadly message never fails. A known type with a bad body still gets a 400.
- **The season list and every season's teams share one tag**, so either message reads them all again. When the club turns off a season, its pages return 404. When a newer season starts to show, the old one's team addresses redirect to its past season.
- **Visitors may see old events and forms until the new list has loaded**, the same as Sanity content. A closure changes at once, because an old one could send someone to a closed ground. So do the committee and teams, because Stadly closes a photo's link as soon as the photo changes, and a hidden player must go at once.
- **A timer covers a lost call**, because Stadly does not retry. By day, events, the committee and teams expire after 5 minutes, open forms after 1 minute and closures after 15 minutes. The first visitor after that can still see the old list while the new one loads. Stadly sends nothing when a team in a past season changes, so only the timer covers that.
- **Every list is held from midnight to 7 AM, Melbourne time**, so Stadly's database can sleep. `readFromStadly` does this for all lists. A call from Stadly still clears a list at any hour. If a call is lost overnight, the old list can stay until 7 AM. A failed read is tried again after the daytime timer.

### Stadly Setup

1. Generate a secret with `openssl rand -hex 32`.
2. Add it in Vercel as the club's `stadlyWebhookSecret`, such as `WILLIAMSTOWN_STADLY_WEBHOOK_SECRET`, for Production.
3. Deploy.
4. In Stadly, open **Club settings**, then **Club website**, and save the webhook URL with the secret in it. Use the club's `www` address. Stadly does not follow redirects, and the address without `www` redirects.

Only production Stadly sends these calls.

## League Updates Endpoint

Matchday sends one signed notification after it crawls a subscribed league for Williamstown's
followed club.

**URL:** `/api/webhooks/league-updates`

**Method:** `POST`

**Headers:**

- `X-Matchday-Signature`: HMAC-SHA256 signature in the form `sha256=<hex>`
- `Content-Type`: `application/json`

**Request body:**

```json
{
	"leagueId": "lea_abc123",
	"hasChanges": true,
	"crawledAt": "2026-08-29T12:00:00.000Z"
}
```

The route verifies the signature against the exact request body before it parses or trusts
`leagueId`. When `hasChanges` is `true`, it immediately expires the
`matchday:league:<leagueId>` cache tag. When it is `false`, the route accepts the notification
without changing the cache.

Tag expiry does not rebuild every page during the webhook request. Next.js regenerates an
affected page when it is next requested.

### Matchday Setup

1. Deploy the endpoint.
2. Run `mday client set-webhook --client <name> --club <name> --url <production-url>`.
3. Copy the secret shown by the command into `MATCHDAY_WEBHOOK_SECRET` in Vercel.
4. Redeploy the website with the new environment variable.

The command shows the secret once. Running it again rotates the secret, so update Vercel and
redeploy after each rotation.

## Sanity Security and Authentication

**IMPORTANT:** The `/api/revalidate` endpoint must be protected. Never expose it without authentication.

### Why Authentication Matters

Without authentication, anyone who finds this endpoint could:

- Trigger the cache to invalidate repeatedly and slow the site down
- Force constant regeneration of cached pages and overload the server
- Use the endpoint to run a denial-of-service attack

### Authentication Setup

The endpoint requires a secret token in the `x-revalidate-secret` header. The route resolves the club from the requested host, then checks the token against **that club's** `revalidateSecret`, which its manifest reads from an env var such as `WILLIAMSTOWN_REVALIDATE_SECRET`. Each club has its own Sanity project and points its webhook at its own domain.

#### Environment Configuration

**Development (.env.local):**

```bash
WILLIAMSTOWN_REVALIDATE_SECRET=your-secret-token-here
```

**Production (Vercel):**

1. Go to your Vercel project settings
2. Navigate to **Environment Variables**
3. Add `WILLIAMSTOWN_REVALIDATE_SECRET` with a secure random value
4. Use a strong, randomly generated secret (e.g., `openssl rand -base64 32`)

### Security Best Practices

1. **Use HTTPS in production** - Prevents the secret from leaking in transit
2. **Generate strong secrets** - Use a random value at least 32 characters long
3. **Rotate secrets periodically** - Change the token regularly
4. **Never commit secrets** - Keep `.env.local` in `.gitignore`
5. **Add a Sanity webhook signature** - For extra protection, verify Sanity's webhook signature

### Rate Limiting

For high-traffic production sites, add rate limiting to prevent abuse:

- Use Vercel Edge Config for distributed rate limiting
- Add rate limiting in middleware
- Limit Sanity webhook retries

## Integration with Sanity CMS

To automatically trigger cache invalidation when content is published in Sanity, set up a webhook in your Sanity project. See [Sanity's webhook documentation](https://www.sanity.io/docs/webhooks) for detailed setup instructions.

### Required Configuration

When creating your Sanity webhook, use these settings:

- **URL:** `https://your-domain.com/api/revalidate`
- **HTTP method:** POST
- **Custom Headers:**
  - `x-revalidate-secret`: Your secret token (must match that club's `WILLIAMSTOWN_REVALIDATE_SECRET` env var)

### How It Works

Our API reads the `_type` field from the Sanity webhook payload. You don't need extra headers — Sanity includes the full document in the webhook body by default.

**Optional:** Use a GROQ projection `{_type}` to keep the payload small.

## Testing

To test if the API is working, you can make a GET request:

```bash
curl http://localhost:3003/api/revalidate
```

This will return information about the endpoint:

```json
{
	"message": "Revalidation API is working",
	"endpoint": "/api/revalidate",
	"method": "POST",
	"expectedHeaders": {
		"x-revalidate-secret": "secret token for authentication"
	},
	"expectedBody": {
		"_type": "content type to revalidate (e.g., newsArticle, siteSettings, page, etc.)"
	}
}
```

## Implementation Details

### Cache Tags

Each content fetching function builds a club-scoped tag with `buildTenantCacheTag`, so cached
content is keyed by both the club and the content type:

```typescript
const articles = await client.fetch<NewsArticle[]>(
	query,
	{},
	{ next: { tags: [buildTenantCacheTag(tenant, 'newsArticle')] } }
);
```

### Revalidation

When the `/api/revalidate` endpoint receives a POST request, it calls Next.js `revalidateTag()` with
the requesting club's tag and the `'max'` profile:

```typescript
revalidateTag(buildTenantCacheTag(tenant, contentType), 'max');
```

This clears all cached data for that tag. Visitors keep seeing the cached page while the site fetches fresh data in the background (stale-while-revalidate).

League update webhooks instead use immediate expiry because scores and tables should not remain
stale after an authenticated change:

```typescript
revalidateTag(`matchday:league:${leagueId}`, { expire: 0 });
```

## Benefits

- **On-demand updates:** Content changes show up right away, with no full rebuild
- **Improved performance:** Only the affected content type is invalidated, not the whole cache
- **Better user experience:** Visitors see fresh content with no manual cache clearing
- **Efficient caching:** Static generation speed, with dynamic content updates
