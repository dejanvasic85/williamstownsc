# Sanity content

How content is modelled in Sanity and how it reaches a page. Each club has its own Sanity project, but every club shares this schema ([multi-tenancy.md](multi-tenancy.md)).

## What is in the schema

The schema lives in `src/sanity/schema/`. `index.ts` registers every type.

| Kind           | Types                                                                                  | Notes                                                                       |
| -------------- | -------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Settings       | `siteSettings`, `navigationSettings`                                                   | One document each. The document id is the type name.                        |
| Pages          | `homePage`, `newsPage`, `contactPage` and the rest of `pages.ts`                       | One document each. Most share the same heading, intro, body and SEO fields. |
| Content        | `newsArticle`, `team`, `person`, `program`, `sponsor`, `sponsorType`, `policyDocument` | Many documents each.                                                        |
| Nested objects | `coach`, `player`, `contactTypeContent`, `seo`                                         | Live inside another document.                                               |

How they link:

- A `sponsor` points to a `sponsorType`, which sets its tier.
- Contact form enquiries are not in Sanity. The site emails them to the club and queues them for Stadly ([deployment.md](deployment.md#contact-enquiry-queue)).
- Ground closures are not in Sanity. The banner on every page shows the club's closures in Stadly, from 7 days before they start (`src/lib/closures`).
- Key dates are not in Sanity. They are the club's public events in Stadly, for the past 12 months and everything ahead (`src/lib/keyDates`). The page's words are in the code. Only the switch that shows it in the menu is in Sanity.
- The committee is not in Sanity. Names, titles, photos and order come from the club's committee list in Stadly (`src/lib/committee`). The page's heading, intro and body are still in Sanity.
- Teams, coaches, players and team photos are not in Sanity. They come from Stadly, by season (`src/lib/teams`, see [Team pages](#team-pages)). A Sanity `team` still holds the team page's description. Nothing else in it is read, and neither is `person`.
- Fixtures, results and tables are not in Sanity. They come from the Matchday API. Stadly says which league, and which side in it, belongs to a team.

`src/sanity/structure.ts` sets the Studio menu. A type that has only one document needs an entry there, and in the filter at the bottom of that file.

## How content reaches a page

1. A function in `src/lib/content` takes the club (`tenant`) and runs a `defineQuery` query with `getPageClient(tenant)`. Typegen creates the result type from the query.
2. The fetch carries a cache tag from `buildTenantCacheTag`, so a publish can clear it.
3. `nullToUndefined` turns Sanity's `null` values into optional fields.
4. A transformer maps the result to an app type and leaves out records missing a field the page needs.

`src/lib/content/teamDescription.ts` is a good example to copy.

## Team pages

| Address                           | Shows                                                                                            |
| --------------------------------- | ------------------------------------------------------------------------------------------------ |
| `/football/teams/<team>`          | The team this season. While it is forming, a message takes the place of the players.             |
| `/football/teams/<team>/<season>` | That season's results and table, never people. `<team>` is the name the squad had **that year**. |
| An address no current team uses   | A temporary redirect to the latest season with results under that name, or to the list of teams. |

- **Publishing a team in Stadly only adds its players.** Coaches, the team photo and matches never wait for it. Stadly decides which players may show. The site also drops every player of an Under 14 or younger team, in case Stadly sends one.
- **A past season needs published scores.** Without them it is not in the season picker. MiniRoos (Under 11 and below) have none.
- **Our side is found by its Matchday team id**, not by club, because the club can have several sides in one league. When Stadly does not know the id, the site shows no results for that team and does not guess.
- **The homepage match rows need no setup.** They show the top men's and women's teams and their reserves: in Stadly's Seniors or Reserves age group, first by name (`src/lib/teams/seniorTeamService.ts`). Until one of them has a match, the homepage lists the same teams as links.
- A Sanity description shows on the team with the same address or the same name.

## Draft previews

Editors can see a draft on the site before they publish it. In the Studio at `/studio`, open **Preview**, or use the page link at the top of a document.

1. The Studio calls `/api/draft-mode/enable` with a secret it just made. The route checks that secret against the club's Sanity project, then sets the Next.js draft mode cookie.
2. `getPageClient(tenant)` sees draft mode and reads drafts, with no caching. Everyone else still gets the cached, published page.
3. The page refreshes after each edit. In its own tab it also shows an "Exit preview" button.

**Choosing a client:** use `getPageClient` for content on a page. Use `getSanityClient` for feeds, the sitemap, search, emails and social posts, which must never use a draft. Site settings have a reader for each: `getSiteSettings` and `getPublishedSiteSettings`.

**Setting it up for a club:**

- Create a Sanity API token with the **Viewer** permission and save it as the club's `sanityViewerToken`, such as `WILLIAMSTOWN_SANITY_VIEWER_TOKEN`. Without it, previews are off and the route returns 503.
- In the Sanity project's API settings, add the site's address as a CORS origin with credentials allowed. The Studio at `/studio` cannot sign in without it.

**Adding a document type:** add where it shows on the site to `src/sanity/presentation.ts`.

The standalone Studio at `williamstownsc.sanity.studio` has no Preview tool. The site only lets its own pages show it in a frame (`X-Frame-Options: SAMEORIGIN`).

## Changing the schema

1. Edit the type in `src/sanity/schema/`. Register a new type in `index.ts`.
2. Run `pnpm run type:gen`. It writes `src/sanity/sanity.types.ts`, which git ignores. If it says the schema file already exists, delete `src/sanity/schema.json` and run it again.
3. Update the query and transformer that use the field.
4. For a new type, add it to `allowedContentTypes` in `src/app/api/revalidate/route.ts`. Otherwise publishing it does not clear the cache. A query that reads another type through a reference needs that type's cache tag too.

Existing documents do not change when the schema does. Expect a new field to be empty on old documents, even if it is required in Studio.

## The `wsc-sanity-cms` skill

Its examples are generic. Types such as `blogPost` and `fixture`, and its folder layout, do not exist here. Follow this doc and the code where they differ.
