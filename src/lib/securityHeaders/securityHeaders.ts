import type { SecurityHeadersConfig } from '../config';
import { buildSitePolicy, buildStudioPolicy } from './contentSecurityPolicy';

type Header = { key: string; value: string };
type HeaderRule = { source: string; headers: Header[] };

// Browsers report what this policy would block, but block nothing.
const cspHeaderName = 'Content-Security-Policy-Report-Only';

const baseHeadersValue: Header[] = [
	{ key: 'X-Content-Type-Options', value: 'nosniff' },
	{ key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
	{ key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
	{ key: 'Strict-Transport-Security', value: 'max-age=63072000' },
	{ key: 'X-Frame-Options', value: 'SAMEORIGIN' }
];

export function buildSentryReportUri(dsn: string, environment: string): string {
	const { protocol, host, username, pathname } = new URL(dsn);
	const query = new URLSearchParams({ sentry_key: username, sentry_environment: environment });
	return `${protocol}//${host}/api${pathname}/security/?${query}`;
}

export function buildSecurityHeaderRules(config: SecurityHeadersConfig): HeaderRule[] {
	const { isDevelopment, vercelEnv, sentryDsn } = config;
	const shouldReport = !isDevelopment && vercelEnv === 'production' && sentryDsn;
	const options = {
		isDevelopment,
		isPreview: vercelEnv === 'preview',
		reportUri: shouldReport ? buildSentryReportUri(sentryDsn, vercelEnv) : undefined
	};

	// When two rules set the same header, the later one wins.
	return [
		{
			source: '/:path*',
			headers: [...baseHeadersValue, { key: cspHeaderName, value: buildSitePolicy(options) }]
		},
		{
			source: '/studio/:path*',
			headers: [{ key: cspHeaderName, value: buildStudioPolicy(options) }]
		}
	];
}
