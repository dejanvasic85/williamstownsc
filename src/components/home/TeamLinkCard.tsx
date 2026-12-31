import Link from 'next/link';
import { ArrowRight, Users } from 'lucide-react';
import { routes } from '@/lib/routes';

type TeamLinkCardProps = { teamSlug: string; title: string; detail: string };

export function TeamLinkCard({ teamSlug, title, detail }: TeamLinkCardProps) {
	return (
		<Link
			href={routes.team(teamSlug)}
			className="bg-primary/10 hover:bg-primary/15 flex h-full items-center gap-4 rounded-xl px-4 py-3 transition-colors"
		>
			<span className="bg-primary/15 text-primary grid h-10 w-10 shrink-0 place-items-center rounded-full">
				<Users className="h-5 w-5" aria-hidden="true" />
			</span>
			<span className="min-w-0 flex-1">
				<span className="block font-bold">{title}</span>
				<span className="block text-sm text-(--color-base-content-secondary)">{detail}</span>
			</span>
			<ArrowRight className="text-primary h-5 w-5 shrink-0" aria-hidden="true" />
		</Link>
	);
}
