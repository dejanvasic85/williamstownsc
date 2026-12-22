import { defineQuery } from 'next-sanity';
import { type NullToUndefined, nullToUndefined } from '@/lib/transformers/nullToUndefined';
import { getPageClient } from '@/sanity/lib/pageClient';
import type { ActiveProgramsQueryResult } from '@/sanity/sanity.types';
import { buildTenantCacheTag } from '@/tenants/cacheTagService';
import type { Tenant } from '@/tenants/schema/tenantSchema';

export type ProgramWithImage = NullToUndefined<ActiveProgramsQueryResult[number]>;

const defaultFeaturedProgramLimitValue = 3;

const programFields = `
	_id,
	name,
	slug,
	startDate,
	endDate,
	minAge,
	maxAge,
	description,
	"imageUrl": image.asset->url,
	"imageAlt": image.alt,
	active
`;

const activeProgramsQuery =
	defineQuery(`*[_type == "program" && active == true] | order(startDate asc) {
	${programFields}
}`);

const limitedActiveProgramsQuery =
	defineQuery(`*[_type == "program" && active == true] | order(startDate asc) [0...$limit] {
	${programFields}
}`);

function buildFetchOptions(tenant: Tenant) {
	return { next: { tags: [buildTenantCacheTag(tenant, 'program')] } };
}

export async function getActivePrograms(
	tenant: Tenant,
	limit?: number
): Promise<ProgramWithImage[]> {
	const client = await getPageClient(tenant);

	const programs = limit
		? await client.fetch(limitedActiveProgramsQuery, { limit }, buildFetchOptions(tenant))
		: await client.fetch(activeProgramsQuery, {}, buildFetchOptions(tenant));

	return nullToUndefined(programs);
}

export async function getFeaturedPrograms(
	tenant: Tenant,
	limit: number = defaultFeaturedProgramLimitValue
): Promise<ProgramWithImage[]> {
	return getActivePrograms(tenant, limit);
}
