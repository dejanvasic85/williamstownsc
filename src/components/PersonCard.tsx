import Image from 'next/image';
import clsx from 'clsx';
import { sanityImageLoader } from '@/lib/sanityImageLoader';

type PersonCardVariant = 'standard' | 'highlighted';

type PersonCardProps = {
	photoUrl: string;
	photoAlt: string;
	variant?: PersonCardVariant;
	children: React.ReactNode;
};

const variantStyles: Record<PersonCardVariant, string> = {
	standard: 'bg-surface text-base-content',
	highlighted: 'bg-primary text-primary-content border-base-300 dark:border-primary border'
};

const sanityImageOrigin = 'https://cdn.sanity.io/';

export function PersonCard({
	photoUrl,
	photoAlt,
	variant = 'standard',
	children
}: PersonCardProps) {
	const isSanityPhoto = photoUrl.startsWith(sanityImageOrigin);

	return (
		<div
			className={clsx(
				'relative mx-auto w-full overflow-hidden rounded-xl transition-shadow hover:shadow-xl sm:max-w-72',
				variantStyles[variant]
			)}
		>
			<div className="relative aspect-square">
				<Image
					loader={isSanityPhoto ? sanityImageLoader : undefined}
					unoptimized={!isSanityPhoto}
					src={photoUrl}
					alt={photoAlt}
					fill
					className="object-cover object-top"
					sizes="(max-width: 639px) calc(100vw - 2rem), 288px"
				/>
			</div>

			{children}
		</div>
	);
}
