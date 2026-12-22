import type {
	DocumentLocationResolverObject,
	DocumentLocationResolvers,
	DocumentResolver,
	PresentationPluginOptions
} from 'sanity/presentation';
import { contentTypeRoutes, routes } from '@/lib/routes';

type SlugType = {
	type: string;
	titleField: string;
	buildRoute: (slug: string) => string;
};

type SlugDocument = { title?: string; slug?: string };

const homeRoute = '/';

// Types that search does not list, but that still show on a page.
const extraRoutesValue: Record<string, string> = {
	homePage: homeRoute,
	siteSettings: homeRoute,
	announcement: homeRoute,
	sponsor: routes.sponsors(),
	policyDocument: routes.policies()
};

// These have a page per document, so their address needs the slug.
const slugTypesValue: SlugType[] = [
	{ type: 'newsArticle', titleField: 'title', buildRoute: routes.newsArticle },
	{ type: 'team', titleField: 'name', buildRoute: routes.team }
];

const isSlugType = (type: string) => slugTypesValue.some((slugType) => slugType.type === type);

const fixedRoutesValue: Record<string, string> = {
	...Object.fromEntries(
		Object.entries(contentTypeRoutes).flatMap(([type, buildRoute]) =>
			buildRoute && !isSlugType(type) ? [[type, buildRoute()]] : []
		)
	),
	...extraRoutesValue
};

function buildSlugLocations({
	titleField,
	buildRoute
}: SlugType): DocumentLocationResolverObject<'title' | 'slug'> {
	return {
		select: { title: titleField, slug: 'slug.current' },
		resolve: (document: SlugDocument | null) =>
			document?.slug
				? { locations: [{ title: document.title || 'Untitled', href: buildRoute(document.slug) }] }
				: { message: 'Add a slug to preview this page', tone: 'caution' }
	};
}

/** Where each document shows on the site, for the preview links on its form. */
const locationsValue: DocumentLocationResolvers = {
	...Object.fromEntries(
		Object.entries(fixedRoutesValue).map(([type, href]) => [
			type,
			{ locations: [{ title: href === homeRoute ? 'Home page' : href, href }] }
		])
	),
	...Object.fromEntries(
		slugTypesValue.map((slugType) => [slugType.type, buildSlugLocations(slugType)])
	)
};

/** Which document to open beside each page. Page documents use their type as their id. */
const mainDocumentsValue: DocumentResolver[] = [
	...slugTypesValue.map(({ type, buildRoute }) => ({
		route: buildRoute(':slug'),
		filter: `_type == "${type}" && slug.current == $slug`
	})),
	...Object.entries(fixedRoutesValue)
		.filter(([type]) => type.endsWith('Page'))
		.map(([type, route]) => ({ route, filter: `_type == "${type}" && _id == "${type}"` }))
];

export const presentationOptionsValue: PresentationPluginOptions = {
	title: 'Preview',
	previewUrl: { previewMode: { enable: '/api/draft-mode/enable' } },
	resolve: { locations: locationsValue, mainDocuments: mainDocumentsValue }
};
