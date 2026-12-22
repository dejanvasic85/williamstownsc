<h1 align="center">Williamstown SC – Soccer Club Website</h1>

<p align="center">
  A modern soccer club website built with Next.js and Sanity CMS, showcasing teams, programs, and club news.
</p>

<p align="center">
  <a href="#features"><strong>Features</strong></a> ·
  <a href="#tooling"><strong>Tooling</strong></a> ·
  <a href="#developing-and-running-locally"><strong>Developing and Running Locally</strong></a>
</p>
<br/>

## Features

- Modern, responsive design with mobile-first approach
- Content management powered by Sanity CMS
- Blog/news posts with rich text content and images
- Team and program information pages
- Fixtures and scheduling
- AA-compliant accessibility (a11y)
- SEO-friendly architecture
- Type-safe development with TypeScript
- Code quality tooling with ESLint, Prettier, and Husky
- Deployed on Vercel for fast, global delivery

## Tooling

- **Next.js**: React framework for production-grade applications
- **Sanity CMS**: Headless CMS for flexible content management
- **Tailwind CSS**: Utility-first CSS framework
- **DaisyUI**: Tailwind CSS component library
- **TypeScript**: Type-safe development
- **Zod**: Schema validation for environment variables
- **Prettier**: Code formatting
- **ESLint**: Code linting
- **Fallow**: Finds unused files, exports and dependencies
- **Husky**: Git hooks for code quality
- **Vercel**: Hosting and deployment

## Why We Built This

This site is the digital home for Williamstown Soccer Club. It shares information about our teams, programs, and community. We built it with modern web technologies so it stays fast, accessible, and easy to maintain as the club grows.

## Developing and Running Locally

To run the site locally, follow these steps:

### Prerequisites

- Node.js installed (version pinned in `.nvmrc`, e.g. via nvm/fnm)
- pnpm
- A Sanity account and project set up

### Install dependencies

```bash
pnpm install
```

Fixtures, results and league tables come from the matchday API; there is no local data to
generate. Set `MATCHDAY_API_TOKEN` and `MATCHDAY_API_BASE_URL` (see `.env.example`), and set each
team's League field in Sanity Studio.

## Content Management

Sanity URLs:

- [http://localhost:3003/studio](http://localhost:3003/studio)
- [Sanity cloud](https://www.sanity.io/@oYyCUFPtA/studio/q0zt4f7qoqrj6b19qxgnfu8e/default/structure)

### Creating Blog Posts

1. Navigate to [http://localhost:3003/studio](http://localhost:3003/studio)

## More Docs

- [Local development](docs/local-development.md): git worktrees and dev ports
- [Sanity content](docs/sanity-content.md): the schema and how to change it
- [Deployment and env vars](docs/deployment.md): Vercel, CI and the standalone Studio
- [AGENTS.md](AGENTS.md): the rules for working in this repo, and every other doc

---

Building community through soccer. Feedback and contributions are welcome!

## License

Copyright © 2026 Dejan Vasic. All rights reserved.

Licensed under the [PolyForm Strict License 1.0.0](https://polyformproject.org/licenses/strict/1.0.0/).

You may use this software for noncommercial purposes only.
Modification and redistribution are not permitted.
