import type { NextConfig } from 'next';
import { withSentryConfig } from '@sentry/nextjs/config';
import { getSecurityHeadersConfig } from './src/lib/config';
import { remoteImageHostsValue } from './src/lib/securityHeaders/remoteImageHosts';
import { buildSecurityHeaderRules } from './src/lib/securityHeaders/securityHeaders';

const nextConfig: NextConfig = {
	devIndicators: false,
	experimental: {
		globalNotFound: true,
		// Vercel restores .next/cache/turbopack between deployments on the same branch. A build
		// that gets killed mid-write (e.g. by a build timeout) can leave that persisted cache
		// corrupted, causing every later build on the branch to hang at the same point. Disable
		// the build-time cache so builds always start clean.
		turbopackFileSystemCacheForBuild: false
	},
	headers: async () => buildSecurityHeaderRules(getSecurityHeadersConfig()),
	serverExternalPackages: ['pino', 'pino-pretty'],
	images: {
		deviceSizes: [640, 828, 1200],
		imageSizes: [48, 128, 256],
		qualities: [75, 90],
		remotePatterns: remoteImageHostsValue.map((hostname) => ({
			protocol: 'https',
			hostname,
			port: '',
			pathname: '/**'
		}))
	}
};

export default withSentryConfig(nextConfig, {
	org: 'vasic-org',
	project: 'williamstown-sc',
	silent: !process.env.CI,
	widenClientFileUpload: true,
	sourcemaps: { deleteSourcemapsAfterUpload: true },
	// reactComponentAnnotation was disabled after upgrading to @sentry/nextjs v11: it caused the
	// Turbopack production build to hang indefinitely on Vercel (build exceeded the maximum time).
	reactComponentAnnotation: { enabled: false }
});
