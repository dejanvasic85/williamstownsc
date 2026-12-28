'use client';

import { useSyncExternalStore } from 'react';
import clsx from 'clsx';
import { LucideX } from 'lucide-react';
import type { ClosureNotice } from '@/lib/closures/closureNoticeMapper';

type BannerProps = {
	notices: ClosureNotice[];
};

const dismissedNoticesKey = 'dismissed_closures';
const dismissedNoticesEvent = 'wsc:closure-dismissed';

const emptyDismissed: string[] = [];

let cachedRaw: string | null = null;
let cachedParsed: string[] = emptyDismissed;

function parseDismissed(raw: string | null): string[] {
	if (!raw) return emptyDismissed;
	try {
		const parsed: unknown = JSON.parse(raw);
		return Array.isArray(parsed)
			? parsed.filter((id): id is string => typeof id === 'string')
			: emptyDismissed;
	} catch {
		return emptyDismissed;
	}
}

function subscribeToDismissed(callback: () => void): () => void {
	window.addEventListener(dismissedNoticesEvent, callback);
	return () => window.removeEventListener(dismissedNoticesEvent, callback);
}

function readDismissedNotices(): string | null {
	try {
		return localStorage.getItem(dismissedNoticesKey);
	} catch {
		return null;
	}
}

function writeDismissedNotices(raw: string): void {
	try {
		localStorage.setItem(dismissedNoticesKey, raw);
	} catch {
		// storage unavailable (privacy mode, blocked storage, etc.) - dismissal won't persist
	}
}

function getDismissedSnapshot(): string[] {
	const raw = readDismissedNotices();
	if (raw !== cachedRaw) {
		cachedRaw = raw;
		cachedParsed = parseDismissed(raw);
	}
	return cachedParsed;
}

function getDismissedServerSnapshot(): string[] {
	return emptyDismissed;
}

const bannerHeightProperty = '--banner-height';

// The navbar and page sit below the banner by this height, and a long notice takes more lines.
function trackBannerHeight(banner: HTMLDivElement): () => void {
	const { style } = document.documentElement;
	const observer = new ResizeObserver(() => {
		style.setProperty(bannerHeightProperty, `${banner.offsetHeight}px`);
	});
	observer.observe(banner);

	return () => {
		observer.disconnect();
		style.removeProperty(bannerHeightProperty);
	};
}

export const Banner = ({ notices }: BannerProps) => {
	const dismissedIds = useSyncExternalStore(
		subscribeToDismissed,
		getDismissedSnapshot,
		getDismissedServerSnapshot
	);

	const handleDismiss = (noticeId: string) => {
		const current = parseDismissed(readDismissedNotices());
		const updated = Array.from(new Set([...current, noticeId]));
		writeDismissedNotices(JSON.stringify(updated));
		window.dispatchEvent(new Event(dismissedNoticesEvent));
	};

	const activeNotices = notices.filter(({ id }) => !dismissedIds.includes(id));

	if (!activeNotices.length) return null;

	const [notice] = activeNotices;

	return (
		<div
			ref={trackBannerHeight}
			className="bg-base-100 fixed top-0 right-0 left-0 z-50 flex min-h-12 lg:min-h-8"
		>
			<div className="mx-auto flex w-full text-sm lg:container">
				<div
					key={notice.id}
					role={notice.type === 'alert' ? 'alert' : 'status'}
					aria-live={notice.type === 'alert' ? 'assertive' : 'polite'}
					className={clsx(
						'dark:text-base-100 flex w-full items-center justify-between gap-1 px-2 lg:mx-auto lg:w-11/12 lg:justify-center lg:rounded-lg',
						{
							'bg-amber-400': notice.type === 'warning',
							'bg-red-300': notice.type === 'alert'
						}
					)}
				>
					<span className="py-1">{notice.message}</span>
					<button
						className="btn-ghost btn btn-sm shrink-0 text-inherit"
						onClick={() => handleDismiss(notice.id)}
						aria-label="Dismiss ground closure"
					>
						<LucideX size={16} />
					</button>
				</div>
			</div>
		</div>
	);
};
