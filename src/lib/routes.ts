/**
 * Centralized route configuration.
 * Single source of truth for all application routes used by navigation and search.
 */

export const routes = {
	// Dynamic routes
	newsArticle: (slug: string) => `/news/${slug}`,
	team: (slug: string) => `/football/teams/${slug}`,
	teamSeason: (slug: string, season: string) => `/football/teams/${slug}/${season}`,

	// Football section
	program: () => '/football/programs',
	programs: () => '/football/programs',
	merchandise: () => '/football/merchandise',
	teams: () => '/football/teams',

	// Club section
	about: () => '/club/about',
	committee: () => '/club/committee',
	locations: () => '/club/locations',
	policies: () => '/club/policies-and-regulations',

	// Root-level pages
	accessibility: () => '/accessibility',
	contact: () => '/contact',
	keyDates: () => '/key-dates',
	news: () => '/news',
	privacy: () => '/privacy',
	sponsors: () => '/sponsors',
	terms: () => '/terms'
};

/**
 * Maps Sanity content types to route functions.
 * Used by search to generate URLs for results.
 */
export const contentTypeRoutes: Partial<Record<string, (slug?: string) => string>> = {
	// Dynamic content - fall back to list page when slug is missing
	newsArticle: (slug) => (slug ? routes.newsArticle(slug) : routes.news()),
	team: (slug) => (slug ? routes.team(slug) : routes.teams()),
	program: () => routes.program(),

	// Page types
	aboutPage: () => routes.about(),
	accessibilityPage: () => routes.accessibility(),
	committeePage: () => routes.committee(),
	contactPage: () => routes.contact(),
	locationsPage: () => routes.locations(),
	merchandisePage: () => routes.merchandise(),
	newsPage: () => routes.news(),
	policiesPage: () => routes.policies(),
	privacyPage: () => routes.privacy(),
	programsPage: () => routes.programs(),
	sponsorsPage: () => routes.sponsors(),
	teamsPage: () => routes.teams(),
	termsPage: () => routes.terms()
};
