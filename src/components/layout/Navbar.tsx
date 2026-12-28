import { NavItem } from '@/lib/navigation';
import { DesktopNavbar } from './DesktopNavbar';
import { MobileNavbar } from './MobileNavbar';

type NavbarProps = {
	navItems: NavItem[];
	logoUrl?: string;
	logoAlt?: string;
	clubName?: string;
	socials?: {
		facebook?: string;
		instagram?: string;
		youtube?: string;
	};
	homeGroundLink?: string;
	hasBanner?: boolean;
};

export function Navbar({
	navItems,
	logoUrl,
	logoAlt,
	clubName,
	socials,
	homeGroundLink,
	hasBanner
}: NavbarProps) {
	return (
		<>
			<MobileNavbar />
			<DesktopNavbar
				navItems={navItems}
				logoUrl={logoUrl}
				logoAlt={logoAlt}
				clubName={clubName}
				socials={socials}
				homeGroundLink={homeGroundLink}
				hasBanner={hasBanner}
			/>
		</>
	);
}
