import Image from 'next/image';
import { sanityImageLoader } from '@/lib/sanityImageLoader';
import { type SanityImageProject, urlFor } from '@/sanity/lib/image';

interface TextChild {
	_key?: string;
	text?: string;
	marks?: string[];
}

interface SanityImageBlock {
	_type: 'image';
	_key?: string;
	alt?: string;
	caption?: string;
	asset?: {
		_ref: string;
	};
}

interface SanityBlock {
	_type: 'block';
	_key?: string;
	style?: string;
	listItem?: 'bullet' | 'number';
	children?: TextChild[];
}

interface ListGroup {
	type: 'bullet' | 'number';
	items: SanityBlock[];
}

type SupportedBlock = SanityBlock | SanityImageBlock;

type BlockOrList = SupportedBlock | ListGroup;

interface PortableTextContentProps {
	blocks: unknown[];
	sanity: SanityImageProject;
	className?: string;
	headingLevel?: 'page' | 'section';
}

function isSupportedBlock(block: unknown): block is SupportedBlock {
	return (
		typeof block === 'object' &&
		block !== null &&
		'_type' in block &&
		(block._type === 'block' || block._type === 'image')
	);
}

export function PortableTextContent({
	blocks,
	sanity,
	className = 'prose max-w-none',
	headingLevel = 'page'
}: PortableTextContentProps) {
	if (blocks.length === 0) {
		return null;
	}

	const headingClasses = {
		page: {
			h2: 'mb-4 mt-8 text-2xl font-bold',
			h3: 'mb-3 mt-6 text-xl font-bold'
		},
		section: {
			h2: 'mb-3 mt-6 text-xl font-bold',
			h3: 'mb-2 mt-4 text-lg font-bold'
		}
	};

	const classes = headingClasses[headingLevel];

	const renderChildren = (children: TextChild[]) => {
		return children.map((child, idx) => {
			if (!child.text) return null;

			let content: React.ReactNode = child.text;

			// Apply marks (bold, italic)
			if (child.marks && child.marks.length > 0) {
				child.marks.forEach((mark: string) => {
					if (mark === 'strong') {
						content = <strong key={`strong-${child._key || idx}`}>{content}</strong>;
					} else if (mark === 'em') {
						content = <em key={`em-${child._key || idx}`}>{content}</em>;
					}
				});
			}

			return <span key={child._key || idx}>{content}</span>;
		});
	};

	const renderBlock = (block: SupportedBlock, index: number) => {
		// Handle images
		if (block._type === 'image') {
			const imageUrl = urlFor(sanity, block).width(900).url();
			return (
				<figure key={block._key || index} className="my-8">
					<Image
						loader={sanityImageLoader}
						src={imageUrl}
						alt={block.alt || ''}
						width={900}
						height={600}
						className="h-auto w-full rounded-lg"
						sizes="(max-width: 768px) 100vw, (max-width: 1024px) 100vw, 800px"
					/>
					{block.caption && (
						<figcaption className="text-base-content/70 mt-2 text-center text-sm">
							{block.caption}
						</figcaption>
					)}
				</figure>
			);
		}

		// Handle text blocks
		const children = block.children || [];

		// Handle headings
		if (block.style === 'h2') {
			return headingLevel === 'page' ? (
				<h2 key={block._key || index} className={classes.h2}>
					{renderChildren(children)}
				</h2>
			) : (
				<h4 key={block._key || index} className={classes.h2}>
					{renderChildren(children)}
				</h4>
			);
		}

		if (block.style === 'h3') {
			return headingLevel === 'page' ? (
				<h3 key={block._key || index} className={classes.h3}>
					{renderChildren(children)}
				</h3>
			) : (
				<h5 key={block._key || index} className={classes.h3}>
					{renderChildren(children)}
				</h5>
			);
		}

		// Handle lists
		if (block.listItem === 'bullet') {
			return (
				<li key={block._key || index} className="mb-2 leading-relaxed">
					{renderChildren(children)}
				</li>
			);
		}

		if (block.listItem === 'number') {
			return (
				<li key={block._key || index} className="mb-2 leading-relaxed">
					{renderChildren(children)}
				</li>
			);
		}

		// Regular paragraphs
		return (
			<p key={block._key || index} className="mb-4 leading-relaxed">
				{renderChildren(children)}
			</p>
		);
	};

	// Group list items
	const groupedBlocks: BlockOrList[] = [];
	let currentList: ListGroup | null = null;

	for (const block of blocks.filter(isSupportedBlock)) {
		if (block._type === 'block' && (block.listItem === 'bullet' || block.listItem === 'number')) {
			if (!currentList || currentList.type !== block.listItem) {
				if (currentList) {
					groupedBlocks.push(currentList);
				}
				currentList = { type: block.listItem, items: [block] };
			} else {
				currentList.items.push(block);
			}
		} else {
			if (currentList) {
				groupedBlocks.push(currentList);
				currentList = null;
			}
			groupedBlocks.push(block);
		}
	}

	if (currentList) {
		groupedBlocks.push(currentList);
	}

	return (
		<div className={className}>
			{groupedBlocks.map((item, index) => {
				if ('type' in item && item.type === 'bullet') {
					return (
						<ul key={`list-${index}`} className="mb-4 ml-6 list-disc">
							{item.items.map((block, idx) => renderBlock(block, idx))}
						</ul>
					);
				}
				if ('type' in item && item.type === 'number') {
					return (
						<ol key={`list-${index}`} className="mb-4 ml-6 list-decimal">
							{item.items.map((block, idx) => renderBlock(block, idx))}
						</ol>
					);
				}
				return renderBlock(item as SanityBlock | SanityImageBlock, index);
			})}
		</div>
	);
}
