import { describe, expect, it } from 'vitest';
import { presentationOptionsValue } from './presentation';

const { locations, mainDocuments } = presentationOptionsValue.resolve ?? {};

function resolveLocation(type: string, document: Record<string, string>) {
	const resolver = (locations as Record<string, { resolve: (value: unknown) => unknown }>)[type];
	return resolver.resolve(document);
}

describe('presentation options', () => {
	it('links an article to its own page', () => {
		expect(resolveLocation('newsArticle', { title: 'Trials open', slug: 'trials-open' })).toEqual({
			locations: [{ title: 'Trials open', href: '/news/trials-open' }]
		});
	});

	it('asks for a slug when a document has none', () => {
		expect(resolveLocation('newsArticle', { title: 'Trials open' })).toMatchObject({
			tone: 'caution'
		});
	});

	it('links a page document to its fixed address', () => {
		expect(locations).toHaveProperty('aboutPage', {
			locations: [{ title: '/club/about', href: '/club/about' }]
		});
	});

	it('opens the matching document for a page', () => {
		expect(mainDocuments).toContainEqual({
			route: '/news/:slug',
			filter: '_type == "newsArticle" && slug.current == $slug'
		});
		expect(mainDocuments).toContainEqual({
			route: '/',
			filter: '_type == "homePage" && _id == "homePage"'
		});
	});
});
