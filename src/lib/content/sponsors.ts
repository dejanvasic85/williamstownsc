import { defineQuery } from 'next-sanity';
import { type NullToUndefined, nullToUndefined } from '@/lib/transformers/nullToUndefined';
import { getSanityClient } from '@/sanity/lib/client';
import { type SanityImageProject, urlFor } from '@/sanity/lib/image';
import type { AllSponsorsQueryResult, Sponsor } from '@/sanity/sanity.types';
import { buildTenantCacheTag } from '@/tenants/cacheTagService';
import type { Tenant } from '@/tenants/schema/tenantSchema';

type CardSize = 'large' | 'medium' | 'small';

type SponsorWithExpandedType = NullToUndefined<AllSponsorsQueryResult[number]>;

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

export type SponsorTypeData = {
	name: string;
	description: string;
	order: number;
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

const allSponsorsQuery = defineQuery(`*[_type == "sponsor"] | order(order asc, name asc) {
	${sponsorFields}
}`);

const featuredSponsorsQuery =
	defineQuery(`*[_type == "sponsor" && showOnHomepage == true] | order(order asc, name asc) {
	${sponsorFields}
}`);

const sponsorsByTierQuery =
	defineQuery(`*[_type == "sponsor"] | order(type->order asc, order asc, name asc) {
	${sponsorFields}
}`);

const sponsorTypesQuery = defineQuery(`*[_type == "sponsorType"] | order(order asc) {
	name,
	description,
	order
}`);

export async function getAllSponsors(tenant: Tenant): Promise<TransformedSponsor[]> {
	const sponsors = nullToUndefined(
		await getSanityClient(tenant).fetch(
			allSponsorsQuery,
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

export async function getFeaturedSponsors(tenant: Tenant): Promise<TransformedSponsor[]> {
	const sponsors = nullToUndefined(
		await getSanityClient(tenant).fetch(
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
	const sponsors = nullToUndefined(
		await getSanityClient(tenant).fetch(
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

export async function getAllSponsorTypes(tenant: Tenant): Promise<SponsorTypeData[]> {
	const sponsorTypes = nullToUndefined(
		await getSanityClient(tenant).fetch(
			sponsorTypesQuery,
			{},
			{ next: { tags: [buildTenantCacheTag(tenant, 'sponsorType')] } }
		)
	);

	return sponsorTypes.flatMap((sponsorType) =>
		sponsorType.name
			? [
					{
						name: sponsorType.name,
						description: sponsorType.description ?? '',
						order: sponsorType.order ?? defaultTierOrder
					}
				]
			: []
	);
}
