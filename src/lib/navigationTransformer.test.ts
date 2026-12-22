import { describe, expect, it } from 'vitest';
import type { NavigationVisibility } from '@/lib/content/navigationSettings';
import type { NavItem } from '@/lib/navigation';
import { buildFooterNavLinks, filterMenuLinks, filterNavItems } from '@/lib/navigationTransformer';

const allVisibleValue: NavigationVisibility = {
	programs: true,
	merchandise: true,
	about: true,
	committee: true,
	policies: true,
	locations: true,
	sponsors: true,
	contact: true,
	keyDates: true
};

const allHiddenValue: NavigationVisibility = {
	programs: false,
	merchandise: false,
	about: false,
	committee: false,
	policies: false,
	locations: false,
	sponsors: false,
	contact: false,
	keyDates: false
};

const home: NavItem = { name: 'Home', href: '/' };
const sponsors: NavItem = { name: 'Sponsors', href: '/sponsors' };
const teams: NavItem = { name: 'Teams', href: '/football/teams' };
const programs: NavItem = { name: 'Programs', href: '/football/programs' };
const football: NavItem = { name: 'Football', href: '/football', submenu: [teams, programs] };
const club: NavItem = {
	name: 'Club',
	href: '/club',
	submenu: [
		{ name: 'About', href: '/club/about' },
		{ name: 'Committee', href: '/club/committee' }
	]
};

describe('filterNavItems', () => {
	it('keeps every item when everything is visible', () => {
		const items = [home, football, club, sponsors];

		expect(filterNavItems(items, allVisibleValue)).toEqual(items);
	});

	it('drops a hidden top-level item and keeps items that cannot be hidden', () => {
		expect(filterNavItems([home, sponsors], allHiddenValue)).toEqual([home]);
	});

	it('drops only the hidden items of a submenu', () => {
		expect(filterNavItems([football], { ...allVisibleValue, programs: false })).toEqual([
			{ ...football, submenu: [teams] }
		]);
	});

	it('drops Club when its whole submenu is hidden', () => {
		expect(filterNavItems([club], allHiddenValue)).toEqual([]);
	});
});

describe('buildFooterNavLinks', () => {
	it('lists every link when everything is visible', () => {
		expect(buildFooterNavLinks(allVisibleValue)).toEqual({
			navigation: [
				{ name: 'Home', href: '/' },
				{ name: 'News', href: '/news' },
				{ name: 'Sponsors', href: '/sponsors' }
			],
			football: [
				{ name: 'Teams', href: '/football/teams' },
				{ name: 'Programs', href: '/football/programs' },
				{ name: 'Merchandise', href: '/football/merchandise' }
			],
			club: [
				{ name: 'About', href: '/club/about' },
				{ name: 'Committee', href: '/club/committee' },
				{ name: 'Policies', href: '/club/policies-and-regulations' },
				{ name: 'Locations', href: '/club/locations' }
			],
			contact: [{ name: 'Get in Touch', href: '/contact' }]
		});
	});

	it('keeps only the links that cannot be hidden when everything is hidden', () => {
		expect(buildFooterNavLinks(allHiddenValue)).toEqual({
			navigation: [
				{ name: 'Home', href: '/' },
				{ name: 'News', href: '/news' }
			],
			football: [{ name: 'Teams', href: '/football/teams' }],
			club: [],
			contact: []
		});
	});
});

describe('filterMenuLinks', () => {
	it('drops hidden links and keeps links that cannot be hidden', () => {
		const teamsLink = { ...teams, description: 'Our teams' };
		const programsLink = { ...programs, description: 'Our programs' };

		expect(
			filterMenuLinks([teamsLink, programsLink], { ...allVisibleValue, programs: false })
		).toEqual([teamsLink]);
	});
});
