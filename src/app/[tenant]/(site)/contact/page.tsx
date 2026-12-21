import { type Metadata } from 'next';
import { ContactForm } from '@/components/contact/ContactForm';
import { JoinClubSection } from '@/components/contact/JoinClubSection';
import { ScrollToJoinClub } from '@/components/contact/ScrollToJoinClub';
import { PageContainer } from '@/components/layout';
import { isJoinClubType, toMessageType } from '@/lib/contact/messageType';
import { getActivePrograms } from '@/lib/content';
import { getContactPageData, getEditablePageMetadata } from '@/lib/content/page';
import { getOpenStadlyForms } from '@/lib/stadly/stadlyFormsService';
import { getCurrentTenant } from '@/tenants/current';

const introValue =
	"Join a team, offer a hand, or just ask us something. We'd love to hear from you.";
const messageHeadingId = 'send-message-heading';

export async function generateMetadata(): Promise<Metadata> {
	const tenant = await getCurrentTenant();
	return getEditablePageMetadata(tenant, 'contactPage');
}

type ContactPageProps = {
	searchParams: Promise<{ type?: string; name?: string }>;
};

export default async function ContactPage({ searchParams }: ContactPageProps) {
	const params = await searchParams;
	const tenant = await getCurrentTenant();
	const [pageData, programs, openForms] = await Promise.all([
		getContactPageData(tenant),
		getActivePrograms(tenant),
		getOpenStadlyForms(tenant)
	]);

	if (!pageData) {
		throw new Error('Contact page is missing critical content');
	}

	const programsForForm = programs
		.filter((p) => p.name)
		.map((p) => ({ _id: p._id, name: p.name as string }));

	return (
		<PageContainer tenant={tenant} heading={pageData.heading} intro={introValue} layout="article">
			{isJoinClubType(params.type) && <ScrollToJoinClub />}
			<JoinClubSection forms={openForms} />

			<section aria-labelledby={messageHeadingId} className="border-base-300 mt-10 border-t pt-8">
				<h2 id={messageHeadingId} className="mb-4 text-xl font-bold lg:text-2xl">
					Send us a message
				</h2>
				<ContactForm
					initialType={toMessageType(params.type)}
					initialProgramName={params.name}
					programs={programsForForm}
				/>
			</section>
		</PageContainer>
	);
}
