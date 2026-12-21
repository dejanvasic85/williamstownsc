'use client';

import { useEffect } from 'react';
import { joinClubSectionId } from '@/components/contact/contactSectionIds';

/** Old /contact?type=player and ?type=coach links land on the open forms. */
export function ScrollToJoinClub() {
	useEffect(() => {
		document.getElementById(joinClubSectionId)?.scrollIntoView({ block: 'start' });
	}, []);

	return null;
}
