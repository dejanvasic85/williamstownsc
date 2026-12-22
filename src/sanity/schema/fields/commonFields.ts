import { type Rule, defineField } from 'sanity';

/**
 * Common page heading field (H1 displayed on page and used in Studio preview)
 */
export const pageHeadingField = defineField({
	name: 'heading',
	title: 'Page Heading',
	type: 'string',
	description: 'Main H1 heading displayed on the page',
	validation: (Rule) => Rule.required()
});

/**
 * Common introduction field (simple portable text)
 */
export const introductionField = defineField({
	name: 'introduction',
	title: 'Introduction',
	type: 'array',
	of: [{ type: 'block' }],
	description: 'Opening/leading paragraph or introduction text'
});

/**
 * Rich text body configuration (no H1, has H2/H3, lists, links, images)
 */
const richTextBlockConfig = {
	type: 'block' as const,
	styles: [
		{ title: 'Normal', value: 'normal' },
		{ title: 'H2', value: 'h2' },
		{ title: 'H3', value: 'h3' }
	],
	lists: [
		{ title: 'Bullet', value: 'bullet' },
		{ title: 'Numbered', value: 'number' }
	],
	marks: {
		decorators: [
			{ title: 'Strong', value: 'strong' },
			{ title: 'Emphasis', value: 'em' }
		],
		annotations: [
			{
				name: 'link',
				type: 'object',
				title: 'Link',
				fields: [
					{
						name: 'href',
						type: 'url',
						title: 'URL'
					}
				]
			}
		]
	}
};

/**
 * Image configuration for rich text
 */
const richTextImageConfig = {
	type: 'image' as const,
	options: {
		hotspot: true
	},
	fields: [
		{
			name: 'alt',
			type: 'string',
			title: 'Alternative text',
			validation: (rule: Rule) => rule.required()
		},
		{
			name: 'caption',
			type: 'string',
			title: 'Caption'
		}
	]
};

/**
 * Rich text body field with images
 */
export const bodyField = defineField({
	name: 'body',
	title: 'Main Content',
	type: 'array',
	of: [richTextBlockConfig, richTextImageConfig]
});

/**
 * Featured image field with alt text
 */
export const featuredImageField = defineField({
	name: 'featuredImage',
	title: 'Featured Image',
	type: 'image',
	description: 'Hero or featured image for the page',
	options: {
		hotspot: true
	},
	fields: [
		{
			name: 'alt',
			type: 'string',
			title: 'Alternative text'
		}
	]
});

/**
 * SEO field reference
 */
export const seoField = defineField({
	name: 'seo',
	title: 'SEO',
	type: 'seo'
});
