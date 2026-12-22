import { NextResponse } from 'next/server';
import { checkSanityHealth } from '@/lib/content/health';
import { getAllTenants } from '@/tenants';

const responseHeadersValue = { 'Cache-Control': 'no-store' };

export async function GET() {
	const results = await Promise.all(getAllTenants().map(checkSanityHealth));

	if (results.some((result) => !result.ok)) {
		return NextResponse.json(
			{ status: 'error', sanity: 'unreachable' },
			{ status: 503, headers: responseHeadersValue }
		);
	}

	return NextResponse.json({ status: 'ok', sanity: 'ok' }, { headers: responseHeadersValue });
}
