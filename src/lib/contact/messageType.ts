import type { ContactType } from '@/lib/contact/contactEmail';

export const messageTypes = ['general', 'sponsor', 'program'] as const satisfies ContactType[];
export type MessageType = (typeof messageTypes)[number];

// Player and coach enquiries now go through the open stadly forms.
const joinClubTypes: ContactType[] = ['player', 'coach'];

export function toMessageType(type: string | undefined): MessageType {
	return messageTypes.includes(type as MessageType) ? (type as MessageType) : 'general';
}

export function isJoinClubType(type: string | undefined): boolean {
	return joinClubTypes.includes(type as ContactType);
}
