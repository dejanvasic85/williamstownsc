import Image from 'next/image';
import Link from 'next/link';
import { Calendar, Users } from 'lucide-react';
import { GradientBackground } from '@/components/ui';
import { getFeaturedPrograms } from '@/lib/content';
import type { TeamDescription } from '@/lib/content/teamDescription';
import { sanityImageLoader } from '@/lib/sanityImageLoader';
import type { Tenant } from '@/tenants/schema/tenantSchema';

function formatDate(dateString: string): string {
	const date = new Date(dateString);
	return date.toLocaleDateString('en-AU', { day: 'numeric', month: 'short' });
}

function extractTextFromPortableText(blocks: TeamDescription | undefined): string {
	if (!blocks || blocks.length === 0) return '';

	return blocks
		.map((block) => {
			const children = block.children || [];
			return children.map((child) => ('text' in child ? child.text : '')).join('');
		})
		.join(' ');
}

type FootballSectionProps = {
	tenant: Tenant;
};

export async function FootballSection({ tenant }: FootballSectionProps) {
	const programs = await getFeaturedPrograms(tenant, 3);
	if (programs.length === 0) {
		return null;
	}

	return (
		<GradientBackground className="py-16">
			<div className="container mx-auto px-4">
				<div className="mb-12 text-center">
					<h2 className="mb-4 text-4xl font-bold text-white">Football Programs</h2>
					<p className="mx-auto max-w-2xl text-lg text-white">
						Williamstown SC fields teams across all age groups and genders. Join us and be part of
						our proud football tradition.
					</p>
				</div>

				<div>
					<div className="mb-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
						{programs.map((program) => (
							<div
								key={program._id}
								className="bg-base-100 group relative overflow-hidden rounded-lg shadow-lg transition-all hover:shadow-xl"
							>
								{program.imageUrl && (
									<div className="relative h-64 w-full">
										<Image
											loader={sanityImageLoader}
											src={program.imageUrl}
											alt={program.imageAlt || program.name || 'Program image'}
											fill
											className="object-cover transition-transform duration-300 group-hover:scale-105"
											sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
										/>
										<div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/40 to-transparent" />
										<div className="absolute inset-0 flex flex-col justify-end p-6 text-white">
											<h3 className="mb-2 text-2xl font-bold">{program.name}</h3>
											<div className="flex items-center gap-4 text-sm">
												{program.startDate && program.endDate && (
													<div className="flex items-center gap-1.5">
														<Calendar className="h-4 w-4" />
														<span>
															{formatDate(program.startDate)} - {formatDate(program.endDate)}
														</span>
													</div>
												)}
												{program.minAge !== undefined && program.maxAge !== undefined && (
													<div className="flex items-center gap-1.5">
														<Users className="h-4 w-4" />
														<span>
															Ages {program.minAge}-{program.maxAge}
														</span>
													</div>
												)}
											</div>
											{program.description && (
												<p className="mt-3 line-clamp-2 text-sm text-white/90">
													{extractTextFromPortableText(program.description)}
												</p>
											)}
										</div>
									</div>
								)}
							</div>
						))}
					</div>
					<div className="flex justify-center md:justify-end">
						<Link href="/football/programs" className="btn btn-secondary">
							View all programs
						</Link>
					</div>
				</div>
			</div>
		</GradientBackground>
	);
}
