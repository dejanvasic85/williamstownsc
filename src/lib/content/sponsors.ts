import { defineQuery } from 'next-sanity';
import { type NullToUndefined, nullToUndefined } from '@/lib/transformers/nullToUndefined';
import { type SanityImageProject, urlFor } from '@/sanity/lib/image';
import { getPageClient } from '@/sanity/lib/pageClient';
import type { Sponsor, SponsorsByTierQueryResult } from '@/sanity/sanity.types';
import { buildTenantCacheTag } from '@/tenants/cacheTagService';
import type { Tenant } from '@/tenants/schema/tenantSchema';

type CardSize = 'large' | 'medium' | 'small';

type SponsorWithExpandedType = NullToUndefined<SponsorsByTierQueryResult[number]>;

export type TransformedSponsor = Pick<Sponsor, '_id' | 'website'> & {
	name: string;
	logo: {
		url: string;
		alt?: string;
	};
	type: string;
	description: string;
};

export type SponsorTier = {
	_id: string;
	name: string;
	order: number;
	description: string;
	cardSize: CardSize;
	sponsors: TransformedSponsor[];
};

const defaultTierOrder = 999;

function transformSponsor(
	sanity: SanityImageProject,
	sponsor: SponsorWithExpandedType
): TransformedSponsor {
	return {
		_id: sponsor._id,
		name: sponsor.name || '',
		logo: {
			url: sponsor.logo
				? urlFor(sanity, sponsor.logo).width(400).height(300).fit('crop').url()
				: '',
			alt: sponsor.logo?.alt
		},
		type: sponsor.type?.name ?? '',
		description: sponsor.description || '',
		website: sponsor.website
	};
}

function groupSponsorsByTier(
	sanity: SanityImageProject,
	sponsors: SponsorWithExpandedType[]
): SponsorTier[] {
	const tierMap = new Map<string, SponsorTier>();

	for (const sponsor of sponsors) {
		const tierId = sponsor.type?._id ?? 'other';
		const existing = tierMap.get(tierId);

		if (existing) {
			existing.sponsors.push(transformSponsor(sanity, sponsor));
		} else {
			tierMap.set(tierId, {
				_id: tierId,
				name: sponsor.type?.name ?? 'Other',
				order: sponsor.type?.order ?? defaultTierOrder,
				description: sponsor.type?.description ?? '',
				cardSize: sponsor.type?.cardSize ?? 'medium',
				sponsors: [transformSponsor(sanity, sponsor)]
			});
		}
	}

	return Array.from(tierMap.values()).sort((a, b) => a.order - b.order);
}

const sponsorFields = `
	_id,
	name,
	logo,
	type->{
		_id,
		name,
		order,
		description,
		cardSize
	},
	description,
	website
`;

const featuredSponsorsQuery =
	defineQuery(`*[_type == "sponsor" && showOnHomepage == true] | order(order asc, name asc) {
	${sponsorFields}
}`);

const sponsorsByTierQuery =
	defineQuery(`*[_type == "sponsor"] | order(type->order asc, order asc, name asc) {
	${sponsorFields}
}`);

export async function getFeaturedSponsors(tenant: Tenant): Promise<TransformedSponsor[]> {
	const client = await getPageClient(tenant);
	const sponsors = nullToUndefined(
		await client.fetch(
			featuredSponsorsQuery,
			{},
			{
				next: {
					tags: [buildTenantCacheTag(tenant, 'sponsor'), buildTenantCacheTag(tenant, 'sponsorType')]
				}
			}
		)
	);

	return sponsors.map((sponsor) => transformSponsor(tenant.sanity, sponsor));
}

export async function getSponsorsGroupedByTier(tenant: Tenant): Promise<SponsorTier[]> {
	const client = await getPageClient(tenant);
	const sponsors = nullToUndefined(
		await client.fetch(
			sponsorsByTierQuery,
			{},
			{
				next: {
					tags: [buildTenantCacheTag(tenant, 'sponsor'), buildTenantCacheTag(tenant, 'sponsorType')]
				}
			}
		)
	);

	return groupSponsorsByTier(tenant.sanity, sponsors);
}
