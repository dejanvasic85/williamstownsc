import { describe, expect, it } from 'vitest';
import { remoteImageHostsValue } from './remoteImageHosts';
import { buildSecurityHeaderRules, buildSentryReportUri } from './securityHeaders';

const cspHeaderName = 'Content-Security-Policy-Report-Only';
const sentryDsn = 'https://publickey@o1.ingest.us.sentry.io/42';

type Config = Parameters<typeof buildSecurityHeaderRules>[0];

function getPolicies(config: Partial<Config> = {}) {
	const rules = buildSecurityHeaderRules({
		isDevelopment: false,
		vercelEnv: 'production',
		sentryDsn,
		...config
	});
	const [site, studio] = rules.map(
		({ headers }) => headers.find(({ key }) => key === cspHeaderName)?.value ?? ''
	);
	return { site, studio };
}

function getDirective(policy: string, name: string): string[] {
	const directive = policy.split('; ').find((entry) => entry.startsWith(`${name} `));
	return directive?.split(' ').slice(1) ?? [];
}

describe('buildSentryReportUri', () => {
	it('turns a DSN into the Sentry security endpoint', () => {
		expect(buildSentryReportUri(sentryDsn, 'production')).toBe(
			'https://o1.ingest.us.sentry.io/api/42/security/?sentry_key=publickey&sentry_environment=production'
		);
	});
});

describe('buildSecurityHeaderRules', () => {
	it('lists the Studio rule last, so its policy replaces the site one', () => {
		const sources = buildSecurityHeaderRules({ isDevelopment: false }).map(({ source }) => source);

		expect(sources).toEqual(['/:path*', '/studio/:path*']);
	});

	it('allows every remote image host', () => {
		const imageSources = getDirective(getPolicies().site, 'img-src');

		remoteImageHostsValue.forEach((hostname) => {
			expect(imageSources).toContain(`https://${hostname}`);
		});
	});

	it('keeps Google scripts out of the Studio', () => {
		const { site, studio } = getPolicies();

		expect(getDirective(site, 'script-src')).toContain('https://www.googletagmanager.com');
		expect(getDirective(studio, 'script-src').join(' ')).not.toContain('google');
	});

	it('sends reports from production only', () => {
		expect(getPolicies().site).toContain('report-uri');
		expect(getPolicies({ vercelEnv: 'preview' }).site).not.toContain('report-uri');
		expect(getPolicies({ isDevelopment: true }).site).not.toContain('report-uri');
		expect(getPolicies({ sentryDsn: undefined }).site).not.toContain('report-uri');
	});

	it('allows the Vercel toolbar on previews only', () => {
		expect(getPolicies({ vercelEnv: 'preview' }).site).toContain('https://vercel.live');
		expect(getPolicies().site).not.toContain('https://vercel.live');
	});

	it('allows eval in development only', () => {
		expect(getPolicies({ isDevelopment: true }).site).toContain("'unsafe-eval'");
		expect(getPolicies().site).not.toContain("'unsafe-eval'");
	});
});
