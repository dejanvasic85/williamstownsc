import { resolve } from 'path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	test: {
		environment: 'node',
		include: ['src/**/*.test.ts', 'scripts/**/*.test.ts'],
		setupFiles: ['./src/testEnv.ts'],
		coverage: {
			provider: 'v8',
			reporter: ['text', 'html'],
			// Listed so files with no test still show, at 0%. Components are left to Playwright.
			include: ['src/**/*.ts', 'scripts/**/*.ts'],
			exclude: [
				'**/*.test.ts',
				'**/*.d.ts',
				'src/testEnv.ts',
				'src/sanity/sanity.types.ts',
				'src/sanity/schema/**'
			]
		}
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
