import type { Metadata } from 'next';
import { draftMode } from 'next/headers';
import { PropsWithChildren } from 'react';
import clsx from 'clsx';
import { Banner, Footer, Navbar } from '@/components/layout';
import { DraftPreview } from '@/components/preview/DraftPreview';
import { SearchModal, SearchModalProvider } from '@/components/search';
import { formatAddress } from '@/lib/address';
import { getAnnouncements, getNavigationVisibility, getSiteSettings } from '@/lib/content';
import { navItems } from '@/lib/navigation';
import { buildFooterNavLinks, filterNavItems } from '@/lib/navigationTransformer';
import { QueryProvider } from '@/lib/providers/QueryProvider';
import { generateOrganizationSchema } from '@/lib/structuredData';
import { buildUrl } from '@/lib/url/buildUrl';
import { urlFor } from '@/sanity/lib/image';
import { getCurrentTenant } from '@/tenants/current';

export async function generateMetadata(): Promise<Metadata> {
	const tenant = await getCurrentTenant();
	const siteSettings = await getSiteSettings(tenant);

	const ogImageUrl = siteSettings?.seoDefaults?.ogImage
		? urlFor(tenant.sanity, siteSettings.seoDefaults.ogImage).width(1200).height(630).url()
		: undefined;

	const title = siteSettings?.seoDefaults?.siteTitle;
	const description = siteSettings?.seoDefaults?.siteDescription;
	const siteUrl = buildUrl(siteSettings?.canonicalUrl || 'https://www.williamstownsc.com');

	return {
		title,
		description,
		alternates: {
			types: {
				'application/rss+xml': `${siteUrl}/feed.xml`
			}
		},
		openGraph: {
			title,
			description,
			images: ogImageUrl ? [{ url: ogImageUrl }] : [],
			siteName: siteSettings?.clubName,
			type: 'website'
		},
		twitter: {
			card: 'summary_large_image',
			title,
			description,
			images: ogImageUrl ? [ogImageUrl] : []
		}
	};
}

export default async function SiteLayout({ children }: PropsWithChildren) {
	const tenant = await getCurrentTenant();
	const { isEnabled: isPreview } = await draftMode();
	const [siteSettings, announcements, visibility] = await Promise.all([
		getSiteSettings(tenant),
		getAnnouncements(tenant),
		getNavigationVisibility(tenant)
	]);

	const hasAnnouncements = announcements.length > 0;

	const filteredNavItems = filterNavItems(navItems, visibility);
	const footerNavLinks = buildFooterNavLinks(visibility);

	const logoUrl = siteSettings?.logo
		? urlFor(tenant.sanity, siteSettings.logo).width(80).height(80).url()
		: undefined;
	const logoAlt = siteSettings?.logo?.alt;

	const homeGround = siteSettings?.locations?.find(
		(location: { facilityType?: string }) => location.facilityType === 'home'
	);

	const homeGroundAddress = formatAddress(homeGround);
	const homeGroundLink = homeGround?.mapLink
		? homeGround.mapLink
		: homeGroundAddress
			? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(homeGroundAddress)}`
			: undefined;

	const organizationSchema = generateOrganizationSchema(tenant.sanity, siteSettings);

	return (
		<QueryProvider>
			<SearchModalProvider>
				{organizationSchema && (
					<script
						id="organization-schema"
						type="application/ld+json"
						dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
					/>
				)}
				<a
					href="#main-content"
					className="bg-primary text-primary-content fixed top-0 left-1/2 z-[100] -translate-x-1/2 -translate-y-full rounded-b-lg px-4 py-2 font-medium transition-transform focus:translate-y-0"
				>
					Skip to main content
				</a>
				<Banner
					messages={announcements.map(({ _id, message, type }) => ({
						id: _id,
						message,
						type
					}))}
				/>
				<Navbar
					navItems={filteredNavItems}
					logoUrl={logoUrl}
					logoAlt={logoAlt}
					clubName={siteSettings?.clubName}
					socials={siteSettings?.socials}
					homeGroundLink={homeGroundLink}
					hasAnnouncements={hasAnnouncements}
				/>
				<main
					id="main-content"
					className={clsx('mb-8', hasAnnouncements ? 'mt-(--banner-height)' : 'mt-0')}
				>
					{children}
				</main>
				<Footer
					clubName={siteSettings?.clubName}
					socials={siteSettings?.socials}
					navLinks={footerNavLinks}
				/>
				<SearchModal />
				{isPreview && <DraftPreview />}
			</SearchModalProvider>
		</QueryProvider>
	);
}
