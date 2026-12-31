import { navigationSettings } from './navigationSettings';
import { newsArticle } from './newsArticle';
// Objects
import { contactTypeContent } from './objects/contactTypeContent';
import { seo } from './objects/seo';
// Pages
import {
	aboutPage,
	accessibilityPage,
	committeePage,
	contactPage,
	homePage,
	locationsPage,
	merchandisePage,
	newsPage,
	policiesPage,
	privacyPage,
	programsPage,
	sponsorsPage,
	teamsPage,
	termsPage
} from './pages';
import { policyDocument } from './policyDocument';
import { program } from './program';
import { siteSettings } from './siteSettings';
import { sponsor } from './sponsor';
import { sponsorType } from './sponsorType';

export const schemaTypes = [
	// Objects
	contactTypeContent,
	seo,

	// Pages
	aboutPage,
	accessibilityPage,
	committeePage,
	contactPage,
	homePage,
	locationsPage,
	merchandisePage,
	newsPage,
	policiesPage,
	privacyPage,
	programsPage,
	sponsorsPage,
	teamsPage,
	termsPage,

	// Content types
	navigationSettings,
	newsArticle,
	policyDocument,
	program,
	siteSettings,
	sponsor,
	sponsorType
];
