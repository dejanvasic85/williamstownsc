import type { SiteSettingsData } from '@/lib/content/siteSettings';
import { buildUrl } from '@/lib/url/buildUrl';
import { type SanityImageProject, urlFor } from '@/sanity/lib/image';

type OrganizationSchema = {
	'@context': string;
	'@type': string;
	name: string;
	url: string;
	logo?: string;
	description?: string;
	foundingDate?: string;
	sport?: string;
	email?: string;
	telephone?: string;
	address?: {
		'@type': string;
		streetAddress?: string;
		addressLocality?: string;
		addressRegion?: string;
		postalCode?: string;
		addressCountry?: string;
	};
	sameAs?: string[];
};

export function generateOrganizationSchema(
	sanity: SanityImageProject,
	siteSettings: SiteSettingsData | undefined
): OrganizationSchema | null {
	if (!siteSettings) return null;

	const homeLocation = siteSettings.locations?.find((loc) => loc.facilityType === 'home');

	const logoUrl = siteSettings.logo
		? urlFor(sanity, siteSettings.logo).width(800).height(800).fit('crop').url()
		: undefined;

	const schema: OrganizationSchema = {
		'@context': 'https://schema.org',
		'@type': 'SportsOrganization',
		sport: 'Soccer',
		name: siteSettings.clubName || '',
		url: siteSettings.canonicalUrl ? buildUrl(siteSettings.canonicalUrl) : ''
	};

	if (logoUrl) {
		schema.logo = logoUrl;
	}

	if (siteSettings.description) {
		schema.description = siteSettings.description;
	}

	if (siteSettings.foundingDate) {
		schema.foundingDate = siteSettings.foundingDate;
	}

	if (siteSettings.contact?.email) {
		schema.email = siteSettings.contact.email;
	}

	if (siteSettings.contact?.phone) {
		schema.telephone = siteSettings.contact.phone;
	}

	if (homeLocation) {
		schema.address = {
			'@type': 'PostalAddress',
			streetAddress: homeLocation.streetAddress,
			addressLocality: homeLocation.addressLocality,
			addressRegion: homeLocation.addressRegion,
			postalCode: homeLocation.postalCode,
			addressCountry: homeLocation.addressCountry || 'AU'
		};
	}

	const sameAs = Object.values(siteSettings.socials ?? {}).filter(
		(value): value is string => typeof value === 'string' && Boolean(value)
	);
	if (sameAs.length > 0) {
		schema.sameAs = sameAs;
	}

	return schema;
}
