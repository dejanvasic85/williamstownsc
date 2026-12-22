import { resolve } from 'path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	test: {
		environment: 'node',
		include: ['src/**/*.test.ts', 'scripts/**/*.test.ts'],
		setupFiles: ['./src/testEnv.ts'],
		// It imports next/headers without a file extension, which only Vite can resolve.
		server: { deps: { inline: ['next-sanity'] } }
	},
	resolve: {
		alias: {
			'@': resolve(__dirname, './src'),
			'@data': resolve(__dirname, './data'),
			// Marker package: outside a React Server Component build it throws, so tests
			// resolve to the empty variant.
			'server-only': resolve(__dirname, './node_modules/server-only/empty.js')
		}
	}
});
