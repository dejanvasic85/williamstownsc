import Link from 'next/link';
import type { ContactType } from '@/lib/contact/contactEmail';
import { routes } from '@/lib/routes';

const contactType: ContactType = 'player';
const contactHref = `${routes.contact()}?type=${contactType}`;

export function ContactSection() {
	return (
		<div className="bg-primary/10 border-primary/30 dark:bg-surface dark:border-primary flex h-full items-center justify-between gap-4 border p-6 md:rounded-2xl">
			<div>
				<h2 className="text-2xl font-bold">Get in Touch</h2>
				<p className="text-base-content/70 mt-1">Have a question about the club? Ask us.</p>
			</div>
			<Link href={contactHref} className="btn btn-primary shrink-0">
				Contact Us
			</Link>
		</div>
	);
}
