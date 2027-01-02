import { notFound } from 'next/navigation';
import { ContentStudio } from '@/components/studio/ContentStudio';
import { getPublishedSiteSettings } from '@/lib/content';
import { getTenantFromHeaders } from '@/tenants/request';

export default async function StudioPage() {
	const tenant = await getTenantFromHeaders();
	if (!tenant) {
		notFound();
	}

	const siteSettings = await getPublishedSiteSettings(tenant);
	const { projectId, dataset } = tenant.sanity;

	return (
		<ContentStudio
			projectId={projectId}
			dataset={dataset}
			title={siteSettings?.clubName ?? 'Content Studio'}
		/>
	);
}
