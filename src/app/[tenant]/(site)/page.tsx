import type { Metadata } from 'next';
import clsx from 'clsx';
import {
	ContactSection,
	ExpressionOfInterestSection,
	FootballSection,
	HeroSection,
	KeyDatesSection,
	MatchdaySection,
	MobileHeader,
	SponsorsSection
} from '@/components/home';
import { getClosureNotices } from '@/lib/closures/closureNoticesService';
import { getFeaturedSponsors, getNewsArticles, getSiteSettings } from '@/lib/content';
import { getPageMetadata } from '@/lib/content/page';
import { getNextKeyDate } from '@/lib/keyDates/keyDatesService';
import { getMatchdayRows } from '@/lib/matches/matchdayRowsService';
import { buildSocialLinks } from '@/lib/socialLinks';
import { urlFor } from '@/sanity/lib/image';
import { getCurrentTenant } from '@/tenants/current';

// The match rows read live matchday fixtures, so it tracks the team routes' 3600.
export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
	const tenant = await getCurrentTenant();
	return getPageMetadata(tenant, 'homePage');
}

export default async function Home() {
	const tenant = await getCurrentTenant();
	const [
		carouselArticles,
		siteSettings,
		featuredSponsors,
		closureNotices,
		matchdayRows,
		nextKeyDate
	] = await Promise.all([
		getNewsArticles(tenant, { limit: 10, featured: true, imageSize: 'large' }),
		getSiteSettings(tenant),
		getFeaturedSponsors(tenant),
		getClosureNotices(tenant),
		getMatchdayRows(tenant),
		getNextKeyDate(tenant)
	]);

	const hasBanner = closureNotices.length > 0;
	const logoUrl = siteSettings?.logo
		? urlFor(tenant.sanity, siteSettings.logo).width(120).height(120).fit('crop').url()
		: '';

	const socialLinks = buildSocialLinks({
		locations: siteSettings?.locations,
		socials: siteSettings?.socials
	});

	return (
		<div className="bg-base-100 min-h-screen">
			<h1 className="sr-only">{siteSettings?.clubName} Homepage</h1>
			<MobileHeader
				logoUrl={logoUrl}
				logoAlt={siteSettings?.logo?.alt}
				clubName={siteSettings?.clubName}
				socialLinks={socialLinks}
			/>

			<div className="grid gap-12">
				<div
					className={clsx(
						'container mx-auto lg:mb-4',
						hasBanner ? 'lg:pt-(--navbar-with-banner-height)' : 'lg:pt-(--navbar-with-offset)'
					)}
				>
					<HeroSection articles={carouselArticles} />
				</div>

				<div className="container mx-auto grid gap-8">
					<div className="grid gap-8 md:grid-cols-2">
						<ContactSection />
						<KeyDatesSection nextKeyDate={nextKeyDate} />
					</div>
					<SponsorsSection sponsors={featuredSponsors} />
					<MatchdaySection rows={matchdayRows} />
				</div>

				{/* Football Section */}
				<FootballSection tenant={tenant} />

				{/* Expression of Interest Section */}
				<ExpressionOfInterestSection />
			</div>
		</div>
	);
}
