import 'server-only';
import { type Result, ok } from '@/lib/result';
import { type StadlyReadError, readFromStadly } from '@/lib/stadly/stadlyClient';
import {
	type CommitteeMember,
	stadlyCommitteeResponseSchema
} from '@/lib/stadly/stadlyCommitteeSchema';
import type { Tenant } from '@/tenants/schema/tenantSchema';

const committeeRevalidateSeconds = 300;

/** The club's committee from Stadly, in the club's order. */
export async function getCommittee(
	tenant: Tenant
): Promise<Result<CommitteeMember[], StadlyReadError>> {
	const result = await readFromStadly({
		tenant,
		resource: 'committee',
		schema: stadlyCommitteeResponseSchema,
		revalidateSeconds: committeeRevalidateSeconds
	});

	return result.ok ? ok(result.value.committee) : result;
}
