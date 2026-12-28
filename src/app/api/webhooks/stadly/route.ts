import { revalidateTag } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import * as Sentry from '@sentry/nextjs';
import logger from '@/lib/logger';
import { buildStadlyCacheTag } from '@/lib/stadly/stadlyCacheService';
import { type StadlyWebhookError, readStadlyWebhook } from '@/lib/stadly/stadlyWebhookService';
import { getTenantFromHeaders } from '@/tenants/request';
import { getOptionalTenantSecret } from '@/tenants/secrets/tenantSecrets';

const log = logger.child({ route: '/api/webhooks/stadly' });

function createFailureResponse(error: StadlyWebhookError): NextResponse {
	switch (error) {
		case 'unauthorized':
			log.warn('stadly webhook secret rejected');
			return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
		case 'invalid-payload':
			log.warn('stadly webhook payload rejected');
			return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
	}
}

// Stadly sends no headers of its own, so the secret is in the URL. Never log the request URL.
export async function POST(request: NextRequest): Promise<NextResponse> {
	try {
		const tenant = await getTenantFromHeaders();
		if (!tenant) {
			return NextResponse.json({ error: 'Unknown club' }, { status: 400 });
		}

		const result = readStadlyWebhook({
			expectedSecret: getOptionalTenantSecret('stadlyWebhookSecret', tenant),
			givenSecret: request.nextUrl.searchParams.get('secret'),
			rawBody: await request.text()
		});
		if (!result.ok) {
			return createFailureResponse(result.error);
		}

		const { change, resource } = result.value;
		if (resource) {
			revalidateTag(buildStadlyCacheTag(tenant, resource), 'max');
		}

		const revalidated = resource !== null;
		log.info({ tenant: tenant.slug, ...change, revalidated }, 'stadly webhook accepted');
		return NextResponse.json({ accepted: true, revalidated });
	} catch (error) {
		Sentry.captureException(error);
		log.error({ err: error }, 'stadly webhook failed');
		return NextResponse.json({ error: 'Failed to process webhook' }, { status: 500 });
	}
}
