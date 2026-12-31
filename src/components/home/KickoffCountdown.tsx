'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useSyncExternalStore } from 'react';
import { getKickoffCountdown } from '@/lib/matches/kickoffCountdownService';
import type { NextMatch } from '@/lib/matches/nextMatchMapper';

type KickoffCountdownProps = Pick<NextMatch, 'kickoffAt' | 'readAt'>;

const minuteMs = 60_000;
const checkMs = 10_000;
const refreshMs = 5 * minuteMs;

function subscribeToClock(onTick: () => void) {
	const timer = setInterval(onTick, checkMs);
	return () => clearInterval(timer);
}

function getCurrentMinute() {
	return Math.floor(Date.now() / minuteMs) * minuteMs;
}

export function KickoffCountdown({ kickoffAt, readAt }: KickoffCountdownProps) {
	const now = useSyncExternalStore(subscribeToClock, getCurrentMinute, () => readAt);
	const { stage, label } = getKickoffCountdown(kickoffAt, now);
	const router = useRouter();
	const isFinished = stage === 'finished';

	// Brings in the next match on a page left open past full time. The page is cached, so the first
	// refresh can return the same match.
	useEffect(() => {
		if (!isFinished) {
			return;
		}
		router.refresh();
		const timer = setInterval(() => router.refresh(), refreshMs);
		return () => clearInterval(timer);
	}, [isFinished, router]);

	switch (stage) {
		case 'underway':
			return (
				<span className="bg-secondary text-secondary-content inline-flex items-center gap-2 rounded-full px-4 py-1.5 font-bold whitespace-nowrap">
					<span className="h-2 w-2 rounded-full bg-current" aria-hidden="true" />
					{label}
				</span>
			);
		case 'finished':
			return <span className="text-(--color-base-content-secondary)">{label}</span>;
		default:
			return <span className="text-primary text-lg font-bold whitespace-nowrap">{label}</span>;
	}
}
