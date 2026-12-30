'use client';

import Link from 'next/link';
import { type FocusEvent, type KeyboardEvent, useEffect, useId, useRef, useState } from 'react';
import clsx from 'clsx';
import { Check, ChevronDown } from 'lucide-react';
import type { SeasonOption } from '@/lib/teams/pastSeasonService';

type SeasonPickerProps = {
	selectedName: string;
	/** Newest first. */
	options: SeasonOption[];
};

/** Shows nothing when there is only one season to pick. */
export function SeasonPicker({ selectedName, options }: SeasonPickerProps) {
	const [isOpen, setIsOpen] = useState(false);
	const containerRef = useRef<HTMLDivElement>(null);
	const buttonRef = useRef<HTMLButtonElement>(null);
	const listId = useId();

	// Safari does not focus a tapped button, so leaving it fires no blur event.
	useEffect(() => {
		if (!isOpen) return;

		const handlePointerDown = (event: PointerEvent) => {
			if (event.target instanceof Node && !containerRef.current?.contains(event.target)) {
				setIsOpen(false);
			}
		};
		document.addEventListener('pointerdown', handlePointerDown);
		return () => document.removeEventListener('pointerdown', handlePointerDown);
	}, [isOpen]);

	if (options.length < 2) {
		return null;
	}

	const handleToggle = () => setIsOpen((open) => !open);
	const handleSelect = () => setIsOpen(false);
	const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
		if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) {
			setIsOpen(false);
		}
	};
	const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
		if (event.key === 'Escape' && isOpen) {
			setIsOpen(false);
			buttonRef.current?.focus();
		}
	};

	return (
		<div
			ref={containerRef}
			className="relative shrink-0"
			onBlur={handleBlur}
			onKeyDown={handleKeyDown}
		>
			<button
				ref={buttonRef}
				type="button"
				onClick={handleToggle}
				aria-expanded={isOpen}
				aria-controls={listId}
				className="border-base-content/20 bg-surface hover:border-base-content/40 flex h-11 cursor-pointer items-center gap-2 rounded-full border px-4 text-sm transition-colors"
			>
				<span className="text-(--color-base-content-secondary)">Season</span>
				<span className="font-bold">{selectedName}</span>
				<ChevronDown
					className={clsx('h-4 w-4 transition-transform', isOpen && 'rotate-180')}
					aria-hidden="true"
				/>
			</button>
			<ul
				id={listId}
				hidden={!isOpen}
				className="border-base-content/20 bg-surface absolute top-full left-0 z-50 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-2xl border p-2 shadow-xl sm:right-0 sm:left-auto"
			>
				{options.map(({ name, href, detail }) => {
					const isSelected = name === selectedName;
					return (
						<li key={href}>
							<Link
								href={href}
								onClick={handleSelect}
								aria-current={isSelected ? 'page' : undefined}
								className={clsx(
									'flex items-center gap-3 rounded-lg px-3 py-3 transition-colors',
									isSelected ? 'bg-base-100' : 'hover:bg-base-100'
								)}
							>
								<span className="font-bold">{name}</span>
								<span className="text-sm text-(--color-base-content-secondary)">{detail}</span>
								{isSelected && <Check className="ml-auto h-4 w-4" aria-hidden="true" />}
							</Link>
						</li>
					);
				})}
			</ul>
		</div>
	);
}
