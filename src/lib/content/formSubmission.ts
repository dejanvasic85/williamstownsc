import type { ContactFormData } from '@/lib/contact/contactFormSchema';
import { getSanityWriteClient } from '@/sanity/lib/writeClient';
import type { FormSubmission } from '@/sanity/sanity.types';
import type { Tenant } from '@/tenants/schema/tenantSchema';

export type SubmissionMetadata = {
	userAgent?: string;
	ipAddress?: string;
};

type TypeSpecificFields = Pick<
	FormSubmission,
	| 'ageGroup'
	| 'experience'
	| 'position'
	| 'qualifications'
	| 'coachExperience'
	| 'ageGroupsInterest'
	| 'organization'
	| 'sponsorshipTier'
	| 'programId'
	| 'subject'
>;

function buildTypeSpecificFields(data: ContactFormData): TypeSpecificFields {
	switch (data.contactType) {
		case 'player':
			return {
				ageGroup: data.ageGroup || undefined,
				experience: data.experience || undefined,
				position: data.position || undefined
			};
		case 'coach':
			return {
				qualifications: data.qualifications || undefined,
				coachExperience: data.experience || undefined,
				ageGroupsInterest: data.ageGroupsInterest || undefined
			};
		case 'sponsor':
			return {
				organization: data.organization || undefined,
				sponsorshipTier: data.sponsorshipTier || undefined
			};
		case 'program':
			return { programId: data.programId || undefined };
		case 'general':
			return { subject: data.subject || undefined };
	}
}

/** Saves a contact form enquiry to the club's own Sanity project. Server only. */
export async function saveFormSubmission(
	data: ContactFormData,
	metadata: SubmissionMetadata,
	tenant: Tenant
): Promise<void> {
	await getSanityWriteClient(tenant).create({
		_type: 'formSubmission',
		contactType: data.contactType,
		submittedAt: new Date().toISOString(),
		status: 'new',
		name: data.name,
		email: data.email,
		phone: data.phone || undefined,
		message: data.message,
		metadata,
		...buildTypeSpecificFields(data)
	});
}
