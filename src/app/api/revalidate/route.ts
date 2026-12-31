import { revalidateTag } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import * as Sentry from '@sentry/nextjs';
import { z } from 'zod';
import logger from '@/lib/logger';
import { buildTenantCacheTag } from '@/tenants/cacheTagService';
import { getTenantFromHeaders } from '@/tenants/request';
import { getTenantSecret } from '@/tenants/secrets/tenantSecrets';

const log = logger.child({ route: '/api/revalidate' });

const webhookPayloadSchema = z.object({ _type: z.string().min(1) });

const allowedContentTypes = new Set([
	'newsArticle',
	'sponsor',
	'sponsorType',
	'program',
	'policyDocument',
	'page',
	'committeePage',
	'contactPage',
	'siteSettings',
	'navigationSettings'
]);

const searchCacheTag = 'search';

const pageNamePattern = /^[a-zA-Z]+Page$/;

function isValidContentType(contentType: string): boolean {
	return allowedContentTypes.has(contentType) || pageNamePattern.test(contentType);
}

export async function POST(request: NextRequest) {
	try {
		// The club comes from the validated Host the proxy carries in x-tenant, never the caller.
		const tenant = await getTenantFromHeaders();
		if (!tenant) {
			return NextResponse.json({ error: 'Unknown club' }, { status: 400 });
		}

		// Verify authentication against that club's own secret
		const revalidateSecret = request.headers.get('x-revalidate-secret');
		const expectedSecret = getTenantSecret('revalidateSecret', tenant);

		if (revalidateSecret !== expectedSecret) {
			return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
		}

		// Extract content type from request body
		const payload = webhookPayloadSchema.safeParse(await request.json());

		if (!payload.success) {
			return NextResponse.json(
				{ error: 'Content type required in request body (_type field)' },
				{ status: 400 }
			);
		}

		const { _type: contentType } = payload.data;
		log.info({ contentType }, 'revalidation request received');

		// Validate content type against allowlist
		if (!isValidContentType(contentType)) {
			return NextResponse.json(
				{
					error: 'Invalid content type',
					allowedContentTypes: Array.from(allowedContentTypes),
					allowedPageNamePattern: pageNamePattern.source
				},
				{ status: 400 }
			);
		}

		revalidateTag(buildTenantCacheTag(tenant, contentType), 'max');
		// Search reads several content types under one tag, so any publish may change its results.
		revalidateTag(buildTenantCacheTag(tenant, searchCacheTag), 'max');

		return NextResponse.json({
			revalidated: true,
			contentType,
			timestamp: new Date().toISOString()
		});
	} catch (error) {
		Sentry.captureException(error);
		log.error({ err: error }, 'revalidation error');

		const isDev = process.env.NODE_ENV !== 'production';
		const responseBody: { error: string; details?: string } = {
			error: 'Failed to revalidate'
		};

		if (isDev) {
			responseBody.details = error instanceof Error ? error.message : 'Unknown error';
		}

		return NextResponse.json(responseBody, { status: 500 });
	}
}

export function GET() {
	return NextResponse.json({
		message: 'Revalidation API is working',
		endpoint: '/api/revalidate',
		method: 'POST',
		expectedHeaders: {
			'x-revalidate-secret': 'secret token for authentication'
		},
		expectedBody: {
			_type: 'content type to revalidate (e.g., newsArticle, program, sponsor, etc.)'
		}
	});
}
