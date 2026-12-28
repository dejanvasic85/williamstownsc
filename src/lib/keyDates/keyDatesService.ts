import 'server-only';
import {
	type KeyDateItem,
	filterShownKeyDates,
	findNextKeyDate,
	toKeyDate
} from '@/lib/keyDates/keyDateMapper';
import { type Result, ok } from '@/lib/result';
import { type StadlyReadError, readFromStadly } from '@/lib/stadly/stadlyClient';
import { stadlyEventsResponseSchema } from '@/lib/stadly/stadlyEventSchema';
import type { Tenant } from '@/tenants/schema/tenantSchema';

const eventsRevalidateSeconds = 300;

async function getAllKeyDates(tenant: Tenant): Promise<Result<KeyDateItem[], StadlyReadError>> {
	const result = await readFromStadly({
		tenant,
		resource: 'events',
		schema: stadlyEventsResponseSchema,
		revalidateSeconds: eventsRevalidateSeconds
	});

	return result.ok ? ok(result.value.events.map(toKeyDate)) : result;
}

/** The club's public Stadly events, from the past year on. */
export async function getKeyDates(tenant: Tenant): Promise<Result<KeyDateItem[], StadlyReadError>> {
	const result = await getAllKeyDates(tenant);
	return result.ok ? ok(filterShownKeyDates(result.value, new Date())) : result;
}

/** The next event going ahead. Null when there is none, or Stadly cannot be read. */
export async function getNextKeyDate(tenant: Tenant): Promise<KeyDateItem | null> {
	const result = await getAllKeyDates(tenant);
	return result.ok ? findNextKeyDate(result.value, new Date()) : null;
}
