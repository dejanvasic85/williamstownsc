import Image from 'next/image';
import { ReactNode } from 'react';
import clsx from 'clsx';
import { PortableTextContent } from '@/components/content/PortableTextContent';
import { getClosureNotices } from '@/lib/closures/closureNoticesService';
import { sanityImageLoader } from '@/lib/sanityImageLoader';
import type { Tenant } from '@/tenants/schema/tenantSchema';

type PageContainerProps = {
	tenant: Tenant;
	children?: ReactNode;
	heading?: string;
	intro?: string | unknown[];
	featuredImage?: {
		url: string;
		alt?: string;
	};
	layout?: 'full-width' | 'article';
};

export async function PageContainer({
	tenant,
	children,
	heading,
	intro,
	featuredImage,
	layout = 'full-width'
}: PageContainerProps) {
	const closureNotices = await getClosureNotices(tenant);
	const hasBanner = closureNotices.length > 0;

	return (
		<div
			className={clsx(
				'bg-base-100 min-h-screen',
				'py-6 pb-36',
				hasBanner ? 'lg:pt-(--navbar-with-banner-height)' : 'lg:pt-(--navbar-with-offset)'
			)}
		>
			<div className={clsx('mx-auto px-4', layout === 'article' ? 'max-w-4xl' : 'container')}>
				{heading && (
					<div className="mb-6">
						<div className="border-secondary mb-4 flex items-center gap-3 border-b-4 pb-4">
							<h1 className="text-2xl font-bold lg:text-3xl">{heading}</h1>
						</div>
						{intro && (
							<div className="text-lg">
								{typeof intro === 'string' ? (
									<p>{intro}</p>
								) : (
									<PortableTextContent blocks={intro} sanity={tenant.sanity} />
								)}
							</div>
						)}
					</div>
				)}
				{featuredImage && (
					<div className="mb-8">
						<Image
							loader={sanityImageLoader}
							src={featuredImage.url}
							alt={featuredImage.alt || heading || ''}
							width={1200}
							height={600}
							className="h-auto w-full rounded-lg"
							sizes="(max-width: 768px) 100vw, (max-width: 1280px) calc(100vw - 2rem), 1280px"
							priority
						/>
					</div>
				)}
				<main className="py-3">{children}</main>
			</div>
		</div>
	);
}
