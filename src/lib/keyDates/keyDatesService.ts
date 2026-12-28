import 'server-only';
import { type KeyDateItem, getSanityKeyDates } from '@/lib/content/keyDates';
import { filterShownKeyDates, findNextKeyDate, toKeyDate } from '@/lib/keyDates/keyDateMapper';
import { readFromStadly } from '@/lib/stadly/stadlyClient';
import { stadlyEventsResponseSchema } from '@/lib/stadly/stadlyEventSchema';
import type { Tenant } from '@/tenants/schema/tenantSchema';

const eventsRevalidateSeconds = 300;

/** The club's public Stadly events. Its Sanity key dates stand in until Stadly has some to show. */
async function getAllKeyDates(tenant: Tenant): Promise<KeyDateItem[]> {
	const result = await readFromStadly({
		tenant,
		resource: 'events',
		schema: stadlyEventsResponseSchema,
		revalidateSeconds: eventsRevalidateSeconds
	});

	return result.ok && result.value.events.length > 0
		? result.value.events.map(toKeyDate)
		: getSanityKeyDates(tenant);
}

export async function getKeyDates(tenant: Tenant): Promise<KeyDateItem[]> {
	return filterShownKeyDates(await getAllKeyDates(tenant), new Date());
}

export async function getNextKeyDate(tenant: Tenant): Promise<KeyDateItem | null> {
	return findNextKeyDate(await getAllKeyDates(tenant), new Date());
}
