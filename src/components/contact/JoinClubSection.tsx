import { CalendarDays } from 'lucide-react';
import { OpenFormCard } from '@/components/contact/OpenFormCard';
import { joinClubSectionId } from '@/components/contact/contactSectionIds';
import { groupForms, toFormAccents } from '@/lib/stadly/stadlyFormMapper';
import type { StadlyForm } from '@/lib/stadly/stadlyFormSchema';

type JoinClubSectionProps = {
	forms: StadlyForm[];
};

type FormGridProps = {
	forms: StadlyForm[];
};

const headingId = 'join-the-club-heading';

function FormGrid({ forms }: FormGridProps) {
	const accents = toFormAccents(forms);

	return (
		<ul className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4 lg:grid-cols-3">
			{forms.map((form, index) => (
				<li key={form.url} className="grid min-w-0">
					<OpenFormCard form={form} accent={accents[index]} />
				</li>
			))}
		</ul>
	);
}

function NoOpenForms() {
	return (
		<div className="border-base-300 flex items-center gap-4 rounded-xl border-2 border-dashed p-5">
			<span className="bg-base-200 flex size-12 shrink-0 items-center justify-center rounded-full">
				<CalendarDays className="text-base-content/70 size-6" aria-hidden="true" />
			</span>
			<div>
				<p className="font-bold">{`Registrations aren't open right now`}</p>
				<p className="text-base-content/70 text-sm">
					{`Send us a message below and we'll let you know as soon as they open.`}
				</p>
			</div>
		</div>
	);
}

function OpenForms({ forms }: FormGridProps) {
	const groups = groupForms(forms);
	if (!groups) {
		return <FormGrid forms={forms} />;
	}

	return (
		<div className="space-y-6">
			{groups.map((group) => (
				<div key={group.kind}>
					<h3 className="text-base-content/70 mb-3 text-xs font-bold tracking-wider uppercase">
						{group.heading}
					</h3>
					<FormGrid forms={group.forms} />
				</div>
			))}
		</div>
	);
}

export function JoinClubSection({ forms }: JoinClubSectionProps) {
	const hasForms = forms.length > 0;

	return (
		<section id={joinClubSectionId} aria-labelledby={headingId} className="scroll-mt-32">
			<div className="mb-1 flex items-center gap-3">
				<h2 id={headingId} className="text-xl font-bold lg:text-2xl">
					Join the club
				</h2>
				{hasForms && (
					<span className="bg-secondary text-secondary-content rounded-full px-2.5 py-0.5 text-xs font-bold">
						{forms.length} open
					</span>
				)}
			</div>
			{hasForms && (
				<p className="text-base-content/80 mb-4">
					Pick the one that fits. Each opens our secure registration form.
				</p>
			)}
			<div className={hasForms ? undefined : 'mt-4'}>
				{hasForms ? <OpenForms forms={forms} /> : <NoOpenForms />}
			</div>
		</section>
	);
}
