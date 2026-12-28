import type { Metadata } from 'next';
import { Calendar } from 'lucide-react';
import { KeyDatesIntro } from '@/components/keyDates/KeyDatesIntro';
import { KeyDatesTimeline } from '@/components/keyDates/KeyDatesTimeline';
import { PageContainer } from '@/components/layout';
import { getSiteSettings } from '@/lib/content';
import { getFixedPageMetadata } from '@/lib/content/page';
import { getKeyDates } from '@/lib/keyDates/keyDatesService';
import { getCurrentTenant } from '@/tenants/current';

const heading = 'Key Dates';
const description =
	'Upcoming club events, season dates, social functions and fundraisers, all in one place.';
const noKeyDatesMessage = 'Key dates for the upcoming season will be announced soon.';
const unavailableMessage = "We can't load the key dates right now. Please try again soon.";

export async function generateMetadata(): Promise<Metadata> {
	const tenant = await getCurrentTenant();
	return getFixedPageMetadata(tenant, { title: heading, description });
}

export default async function KeyDatesPage() {
	const tenant = await getCurrentTenant();
	const [siteSettings, keyDatesResult] = await Promise.all([
		getSiteSettings(tenant),
		getKeyDates(tenant)
	]);

	const keyDates = keyDatesResult.ok ? keyDatesResult.value : [];
	const emptyMessage = keyDatesResult.ok ? noKeyDatesMessage : unavailableMessage;

	return (
		<PageContainer tenant={tenant} heading={heading} layout="article">
			<KeyDatesIntro clubName={siteSettings?.clubName} />

			{keyDates.length > 0 ? (
				<KeyDatesTimeline items={keyDates} />
			) : (
				<div className="bg-base-100 mt-10 rounded-xl p-12 text-center">
					<Calendar className="text-base-content/30 mx-auto h-16 w-16" />
					<p className="text-base-content/70 mt-4 text-lg">{emptyMessage}</p>
				</div>
			)}
		</PageContainer>
	);
}
