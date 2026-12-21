# 0003. Match data comes from Matchday, not our own crawler

- Status: decided
- Date: 2026-08-29

## Context

Fixtures, results and tables start in Dribl, Football Victoria's competition system. This repo used to crawl Dribl itself. A scheduled GitHub Action saved the data as JSON files, opened a pull request, and the site read the files from disk.

That worked for one club. But every data update needed a commit and a deploy, and the crawler took up a lot of this repo. A second club would have needed its own copy of all of it.

## Decision

- **Matchday owns crawling.** It is a separate service that crawls Dribl and serves the data through an API. This repo has no crawler and stores no match data.
- **The site reads from the Matchday API** through `matchday-sdk`. A team in Sanity stores only its Matchday league id. A team without one shows no fixtures.
- **Matchday tells the site when a league changes.** After each crawl of a league we follow, it sends a signed webhook to `/api/webhooks/league-updates` with the league id and whether anything changed.
- **The webhook carries no match data.** The site clears that league's cache, then reads fresh data from the API ([0004](0004-cache-until-told-otherwise.md)).

[cache-invalidation.md](../cache-invalidation.md#league-updates-endpoint) covers the webhook's format and setup.

## Why

- **A separate service, not a crawler per site:** a league spans many clubs, so one crawl can serve them all. Crawler fixes no longer need a change or a deploy here.
- **A webhook, not a short cache time:** scores show soon after a crawl, without asking the API again and again for data that has not changed.
- **Send only the league id, not the data:** the API stays the one source of truth. A repeated or late webhook does no harm, because the site always reads the latest data.
- **One webhook secret for every club, unlike [0002](0002-club-secrets-in-a-manifest.md):** the message names a league, not a club, and clubs can share a league.

What we accept: if Matchday is down, the site cannot get new match data. If a webhook is lost, scores can be up to an hour late, because Matchday sends each one only once.
