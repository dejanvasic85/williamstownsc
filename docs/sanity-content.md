# Sanity content

How content is modelled in Sanity and how it reaches a page. Each club has its own Sanity project, but every club shares this schema ([multi-tenancy.md](multi-tenancy.md)).

## What is in the schema

The schema lives in `src/sanity/schema/`. `index.ts` registers every type.

| Kind           | Types                                                                                                  | Notes                                                                       |
| -------------- | ------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------- |
| Settings       | `siteSettings`, `navigationSettings`                                                                   | One document each. The document id is the type name.                        |
| Pages          | `homePage`, `newsPage`, `contactPage` and the rest of `pages.ts`                                       | One document each. Most share the same heading, intro, body and SEO fields. |
| Content        | `announcement`, `newsArticle`, `team`, `person`, `program`, `sponsor`, `sponsorType`, `policyDocument` | Many documents each.                                                        |
| Form data      | `formSubmission`                                                                                       | Written by the contact form, not by editors.                                |
| Nested objects | `coach`, `player`, `committeeMember`, `keyDateItem`, `contactTypeContent`, `seo`                       | Live inside another document.                                               |

How they link:

- `coach` and `player` sit inside a `team`. They and `committeeMember` each point to a `person`, so a name is edited in one place.
- A `sponsor` points to a `sponsorType`, which sets its tier.
- Fixtures, results and tables are not in Sanity. They come from the Matchday API. A `team` only stores its league.

`src/sanity/structure.ts` sets the Studio menu. A type that has only one document needs an entry there, and in the filter at the bottom of that file.

## How content reaches a page

1. A function in `src/lib/content` takes the club (`tenant`) and runs a `defineQuery` query with `getSanityClient(tenant)`. Typegen creates the result type from the query.
2. The fetch carries a cache tag from `buildTenantCacheTag`, so a publish can clear it.
3. `nullToUndefined` turns Sanity's `null` values into optional fields.
4. A transformer maps the result to an app type and leaves out records missing a field the page needs.

`src/lib/content/teams.ts` is a good example to copy.

## Changing the schema

1. Edit the type in `src/sanity/schema/`. Register a new type in `index.ts`.
2. Run `pnpm run type:gen`. It writes `src/sanity/sanity.types.ts`, which git ignores. If it says the schema file already exists, delete `src/sanity/schema.json` and run it again.
3. Update the query and transformer that use the field.
4. For a new type, add it to `allowedContentTypes` in `src/app/api/revalidate/route.ts`. Otherwise publishing it does not clear the cache. A query that reads another type through a reference needs that type's cache tag too.

Existing documents do not change when the schema does. Expect a new field to be empty on old documents, even if it is required in Studio.

## The `wsc-sanity-cms` skill

Its examples are generic. Types such as `blogPost` and `fixture`, and its folder layout, do not exist here. Follow this doc and the code where they differ.
