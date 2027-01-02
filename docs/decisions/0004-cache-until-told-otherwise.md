# 0004. Cache pages, and clear them when content changes

- Status: decided
- Date: 2025-12-28, extended for match data on 2026-08-30, for several clubs on 2026-10-06, for Stadly on 2026-12-28, and for the overnight hold on 2027-01-02

## Context

Most pages change a few times a week, but editors expect a publish in Sanity to show up quickly. Building every page on each request would be slower and cost more. Rebuilding the whole site on each publish would be slow too.

## Decision

- **Pages are cached, and every Sanity, Matchday and Stadly fetch carries a cache tag.** A webhook clears the tag when the content behind it changes.
- **Sanity content is tagged by club and content type**, such as `williamstown:newsArticle`. Sanity calls `/api/revalidate` on publish. Visitors get the old page while the new one is built.
- **Match data is tagged by league**, such as `matchday:league:<leagueId>`, with no club in the tag. Matchday's webhook expires it at once ([0003](0003-match-data-from-matchday.md)).
- **Stadly lists are tagged by club and list**, such as `williamstown:stadly-events`. Stadly's webhook clears events and forms the same way as Sanity content, and expires ground closures and the committee at once.
- **Match data and Stadly lists also expire after an hour**, in case a webhook is lost. Past season teams expire after 5 minutes, because Stadly sends no webhook for them. From midnight to 7 AM, Melbourne time, Stadly lists are held until 7 AM.
- **Shared layouts and pages do not read cookies or headers.** That would make every page dynamic and turn the cache off. Keep per-visitor state, such as a dismissed banner, in the browser.

[cache-invalidation.md](../cache-invalidation.md) covers the endpoints and setup.

## Why

- **Clear by tag, not on a timer alone:** a short timer refetches content that has not changed, and a long one leaves editors waiting.
- **Put the club in Sanity tags:** one club's publish must not clear another club's pages.
- **Leave the club out of league tags:** the data is the same whichever club asks. A tag per club would store it twice and call the API more. The test for any new tag is: does the response depend on which club is asking?
- **Serve old Sanity content for a moment, but not old scores:** a slightly old news page is fine, and nobody waits for the rebuild. An old score is wrong, so the next visitor waits for the new one.
- **Hold Stadly lists overnight:** they rarely change then, and the timers kept Stadly's database awake all night, which costs money.

What we accept: if Sanity's webhook fails, some pages keep the old content until the next publish or deploy. A new content type also needs adding to the list in `/api/revalidate`, or publishing it clears nothing. If a Stadly webhook is lost, an old list can stay up for an hour, or until 7 AM overnight.
