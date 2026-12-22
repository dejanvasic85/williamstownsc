import { type NextRequest, NextResponse } from 'next/server';
import { enableDraftPreview } from '@/lib/content/draftPreview';
import { getTenantFromHeaders } from '@/tenants/request';

/** The Studio's Presentation tool calls this to open the site with drafts showing. */
export async function GET(request: NextRequest) {
	const tenant = await getTenantFromHeaders();
	if (!tenant) {
		return NextResponse.json({ error: 'Unknown club' }, { status: 400 });
	}

	const result = await enableDraftPreview(tenant, request);
	if (!result.ok) {
		return NextResponse.json({ error: 'Draft previews are not set up' }, { status: 503 });
	}

	return result.value;
}
