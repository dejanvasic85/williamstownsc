import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import prettier from 'eslint-config-prettier/flat';
import { defineConfig, globalIgnores } from 'eslint/config';

const dependencyCheckConfigValue = {
	files: ['**/*.{js,mjs,cjs,jsx,ts,tsx}'],
	settings: {
		'import/internal-regex': '^(@/|@data/)',
		'import/resolver': {
			typescript: {
				project: './tsconfig.json'
			}
		}
	},
	rules: {
		'import/no-extraneous-dependencies': [
			'error',
			{
				packageDir: ['.'],
				devDependencies: [
					'bin/**/*.{js,mjs,cjs,ts,tsx}',
					'**/*.test.{js,jsx,ts,tsx}',
					'**/*.spec.{js,jsx,ts,tsx}',
					'src/testEnv.ts',
					'**/tests/**/*.{js,jsx,ts,tsx}',
					'playwright.config.ts',
					'eslint.config.mjs',
					'next.config.ts',
					'sanity.config.ts',
					'sanity.cli.ts'
				],
				optionalDependencies: false,
				peerDependencies: false
			}
		]
	}
};

const contentLayerMessageValue =
	'Only src/lib/content may talk to Sanity. Import a function from @/lib/content instead.';

const contentLayerConfigValue = {
	files: ['src/**/*.{js,mjs,cjs,jsx,ts,tsx}'],
	ignores: ['src/lib/content/**', 'src/sanity/**'],
	rules: {
		'no-restricted-imports': [
			'error',
			{
				paths: [
					{
						// Rendering exports such as PortableText stay allowed.
						name: 'next-sanity',
						importNames: ['createClient', 'defineQuery', 'groq', 'default', 'SanityClient'],
						message: contentLayerMessageValue
					}
				],
				patterns: [
					{
						group: [
							'**/sanity/lib/client',
							'**/sanity/lib/client.*',
							'**/sanity/lib/writeClient',
							'**/sanity/lib/writeClient.*',
							'@sanity/client',
							'@sanity/client/**',
							'next-sanity/live',
							'next-sanity/live/**',
							'groq'
						],
						message: contentLayerMessageValue
					}
				]
			}
		]
	}
};

const loggingConfigValue = {
	files: ['src/**/*.{js,mjs,cjs,jsx,ts,tsx}'],
	rules: { 'no-console': 'error' }
};

const eslintConfig = defineConfig([
	...nextVitals,
	...nextTs,
	prettier,
	dependencyCheckConfigValue,
	contentLayerConfigValue,
	loggingConfigValue,
	// Override default ignores of eslint-config-next.
	globalIgnores([
		// Default ignores of eslint-config-next:
		'.next/**',
		'.sanity/**',
		'out/**',
		'build/**',
		'dist/**',
		'next-env.d.ts',
		// Playwright:
		'test-results/**',
		'playwright-report/**',
		'playwright/.cache/**',
		// Root config files (not app code):
		'*.config.ts',
		'*.config.mjs',
		'sanity.cli.ts',
		// Auto-generated files:
		'src/sanity/sanity.types.ts',
		'src/sanity/schema.json',
		// Static assets and data:
		'public/**',
		'data/**'
	])
]);

export default eslintConfig;
