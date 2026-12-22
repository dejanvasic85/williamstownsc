import { format } from 'date-fns';
import { defineQuery } from 'next-sanity';
import { filterPresent } from '@/lib/transformers/listTransformer';
import { getPageClient } from '@/sanity/lib/pageClient';
import type { AnnouncementsQueryResult } from '@/sanity/sanity.types';
import { buildTenantCacheTag } from '@/tenants/cacheTagService';
import type { Tenant } from '@/tenants/schema/tenantSchema';

export type AnnouncementType = 'info' | 'warning' | 'alert';

export interface AnnouncementData {
	_id: string;
	type: AnnouncementType;
	message: string;
	endDate: string;
}

const announcementsQuery = defineQuery(`*[_type == "announcement" && endDate >= $today]{
	_id,
	type,
	message,
	endDate
}`);

function toAnnouncement(row: AnnouncementsQueryResult[number]): AnnouncementData | null {
	if (!row.type || !row.message || !row.endDate) {
		return null;
	}

	return { _id: row._id, type: row.type, message: row.message, endDate: row.endDate };
}

export async function getAnnouncements(tenant: Tenant): Promise<AnnouncementData[]> {
	const today = format(new Date(), 'yyyy-MM-dd');

	const client = await getPageClient(tenant);
	const rows = await client.fetch(
		announcementsQuery,
		{ today },
		{ next: { tags: [buildTenantCacheTag(tenant, 'announcement')] } }
	);

	return filterPresent(rows.map(toAnnouncement));
}
