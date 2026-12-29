import type { Metadata } from 'next';
import { CommitteeMemberGrid } from '@/components/committee';
import { PortableTextContent } from '@/components/content/PortableTextContent';
import { PageContainer } from '@/components/layout';
import { getCommittee } from '@/lib/committee/committeeService';
import { getCommitteePageData } from '@/lib/content/committeePage';
import { getEditablePageMetadata } from '@/lib/content/page';
import { getCurrentTenant } from '@/tenants/current';

const unavailableMessage = "We can't load the committee right now. Please try again soon.";

export async function generateMetadata(): Promise<Metadata> {
	const tenant = await getCurrentTenant();
	return getEditablePageMetadata(tenant, 'committeePage');
}

export default async function ClubOrganizationsPage() {
	const tenant = await getCurrentTenant();
	const [pageData, committeeResult] = await Promise.all([
		getCommitteePageData(tenant),
		getCommittee(tenant)
	]);

	if (!pageData) {
		throw new Error('Page is missing critical content');
	}

	return (
		<PageContainer
			tenant={tenant}
			heading={pageData.heading}
			featuredImage={pageData.featuredImage}
			intro={pageData.introduction}
			layout="article"
		>
			{pageData.body && pageData.body.length > 0 && (
				<PortableTextContent blocks={pageData.body} sanity={tenant.sanity} />
			)}

			<div className="mt-16">
				{committeeResult.ok ? (
					<CommitteeMemberGrid members={committeeResult.value} />
				) : (
					<p className="text-base-content/70 text-center text-lg">{unavailableMessage}</p>
				)}
			</div>
		</PageContainer>
	);
}
