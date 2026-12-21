import clsx from 'clsx';
import { ArrowRight, ChevronRight, ShieldCheck, UserPlus } from 'lucide-react';
import { type FormAccent, toTeamSummary } from '@/lib/stadly/stadlyFormMapper';
import type { StadlyForm, StadlyFormKind } from '@/lib/stadly/stadlyFormSchema';

type OpenFormCardProps = {
	form: StadlyForm;
	accent: FormAccent;
};

type AccentClasses = {
	card: string;
	icon: string;
	text: string;
};

// Text and icons mix the accent with black in light mode so they pass AA on white.
const accentClassValue: Record<FormAccent, AccentClasses> = {
	primary: {
		card: 'border-primary/20 hover:border-primary/50',
		icon: 'bg-primary/10 text-primary',
		text: 'text-primary'
	},
	secondary: {
		card: 'border-secondary/40 hover:border-secondary/70',
		icon: 'bg-secondary/15 text-[color-mix(in_oklch,var(--color-secondary)_55%,black)] dark:text-secondary',
		text: 'text-[color-mix(in_oklch,var(--color-secondary)_55%,black)] dark:text-secondary'
	},
	accent: {
		card: 'border-accent/40 hover:border-accent/70',
		icon: 'bg-accent/15 text-[color-mix(in_oklch,var(--color-accent)_45%,black)] dark:text-accent',
		text: 'text-[color-mix(in_oklch,var(--color-accent)_45%,black)] dark:text-accent'
	}
};

const kindIconValue: Record<StadlyFormKind, typeof UserPlus> = {
	player: UserPlus,
	coach: ShieldCheck,
	general: UserPlus
};

export function OpenFormCard({ form, accent: accentName }: OpenFormCardProps) {
	const accent = accentClassValue[accentName];
	const Icon = kindIconValue[form.kind];

	return (
		<a
			href={form.url}
			className={clsx(
				'group bg-surface flex min-w-0 items-center gap-3 rounded-xl border-2 p-3 shadow-sm transition-all duration-200 hover:shadow-md',
				'md:flex-col md:items-stretch md:gap-0 md:p-5',
				accent.card
			)}
		>
			<span
				className={clsx(
					'flex size-10 shrink-0 items-center justify-center rounded-full md:mb-4',
					accent.icon
				)}
			>
				<Icon className="size-5" aria-hidden="true" />
			</span>

			<span className="min-w-0 flex-1">
				<span className="block font-bold md:text-lg">{form.name}</span>
				<span className="text-base-content/70 block truncate text-sm md:line-clamp-2 md:whitespace-normal">
					{toTeamSummary(form)}
				</span>
			</span>

			<span
				className={clsx(
					'border-base-300 mt-4 hidden items-center justify-between border-t pt-3 text-sm font-bold md:flex',
					accent.text
				)}
			>
				Start
				<ArrowRight
					className="size-4 transition-transform group-hover:translate-x-1"
					aria-hidden="true"
				/>
			</span>

			<ChevronRight className={clsx('size-5 shrink-0 md:hidden', accent.text)} aria-hidden="true" />
		</a>
	);
}
