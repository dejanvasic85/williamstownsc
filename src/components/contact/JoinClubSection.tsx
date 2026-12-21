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

const sectionLabel = 'Open registrations';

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
					<h2 className="text-base-content/70 mb-3 text-xs font-bold tracking-wider uppercase">
						{group.heading}
					</h2>
					<FormGrid forms={group.forms} />
				</div>
			))}
		</div>
	);
}

export function JoinClubSection({ forms }: JoinClubSectionProps) {
	const hasForms = forms.length > 0;

	return (
		<section id={joinClubSectionId} aria-label={sectionLabel} className="scroll-mt-32">
			{hasForms && (
				<p className="text-base-content/80 mb-4 flex flex-wrap items-center gap-x-3 gap-y-1">
					<span className="bg-secondary text-secondary-content rounded-full px-2.5 py-0.5 text-xs font-bold">
						{forms.length} open
					</span>
					Pick the one that fits. Each opens our secure registration form.
				</p>
			)}
			{hasForms ? <OpenForms forms={forms} /> : <NoOpenForms />}
		</section>
	);
}
