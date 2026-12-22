import { remoteImageHostsValue } from './remoteImageHosts';

type CspDirectives = Record<string, string[]>;

type CspOptions = {
	isDevelopment: boolean;
	isPreview: boolean;
	reportUri?: string;
};

const self = "'self'";
const none = "'none'";
const unsafeInline = "'unsafe-inline'";
const unsafeEval = "'unsafe-eval'";
const tagManagerOrigin = 'https://www.googletagmanager.com';
const googleAnalyticsOrigin = 'https://*.google-analytics.com';
const sentryIngestOrigin = 'https://*.ingest.us.sentry.io';

// Pages are cached, so a nonce per request is not possible and inline scripts must be allowed.
const baseDirectivesValue: CspDirectives = {
	'default-src': [self],
	'script-src': [self, unsafeInline],
	'style-src': [self, unsafeInline],
	'img-src': [
		self,
		'data:',
		'blob:',
		...remoteImageHostsValue.map((hostname) => `https://${hostname}`)
	],
	'font-src': [self, 'data:'],
	'connect-src': [self, sentryIngestOrigin],
	'frame-src': [self],
	'worker-src': [self, 'blob:'],
	'object-src': [none],
	'base-uri': [self],
	'form-action': [self],
	'frame-ancestors': [self]
};

const siteDirectivesValue: CspDirectives = {
	'script-src': [
		tagManagerOrigin,
		'https://www.google.com/recaptcha/',
		'https://www.gstatic.com/recaptcha/'
	],
	'img-src': [tagManagerOrigin, googleAnalyticsOrigin],
	'connect-src': [
		tagManagerOrigin,
		googleAnalyticsOrigin,
		'https://*.analytics.google.com',
		'https://www.google.com'
	],
	// www.google.com also covers the maps on the locations page.
	'frame-src': ['https://www.google.com', 'https://maps.google.com', 'https://recaptcha.google.com']
};

const studioDirectivesValue: CspDirectives = {
	'script-src': ['https://sanity-cdn.com', 'https://*.sanity-cdn.com'],
	'img-src': ['https://*.sanity.io'],
	'font-src': ['https://design-system-static.sanity.io'],
	'connect-src': [
		'https://*.sanity.io',
		'wss://*.api.sanity.io',
		'https://sanity-cdn.com',
		'https://*.sanity-cdn.com'
	]
};

const vercelToolbarDirectivesValue: CspDirectives = {
	'script-src': ['https://vercel.live'],
	'style-src': ['https://vercel.live'],
	'img-src': ['https://vercel.live', 'https://vercel.com'],
	'font-src': ['https://vercel.live', 'https://assets.vercel.com'],
	'connect-src': ['https://vercel.live', 'wss://ws-us3.pusher.com'],
	'frame-src': ['https://vercel.live']
};

const developmentDirectivesValue: CspDirectives = {
	'script-src': [unsafeEval],
	'connect-src': ['ws:']
};

function mergeDirectives(sets: CspDirectives[]): CspDirectives {
	return sets.reduce<CspDirectives>(
		(merged, directives) =>
			Object.entries(directives).reduce(
				(result, [name, sources]) => ({ ...result, [name]: [...(result[name] ?? []), ...sources] }),
				merged
			),
		{}
	);
}

function buildPolicy(surfaceDirectives: CspDirectives, options: CspOptions): string {
	const { isDevelopment, isPreview, reportUri } = options;
	const directives = mergeDirectives([
		baseDirectivesValue,
		surfaceDirectives,
		isPreview ? vercelToolbarDirectivesValue : {},
		isDevelopment ? developmentDirectivesValue : {},
		reportUri ? { 'report-uri': [reportUri] } : {}
	]);

	return Object.entries(directives)
		.map(([name, sources]) => `${name} ${sources.join(' ')}`)
		.join('; ');
}

export function buildSitePolicy(options: CspOptions): string {
	return buildPolicy(siteDirectivesValue, options);
}

export function buildStudioPolicy(options: CspOptions): string {
	return buildPolicy(studioDirectivesValue, options);
}
