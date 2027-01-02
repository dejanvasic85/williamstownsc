'use client';

import { useMemo } from 'react';
import { visionTool } from '@sanity/vision';
import { NextStudio } from 'next-sanity/studio';
import { presentationTool } from 'sanity/presentation';
import { structureTool } from 'sanity/structure';
import { presentationOptionsValue } from '@/sanity/presentation';
import { schemaTypes } from '@/sanity/schema/index';
import { structure } from '@/sanity/structure';

type ContentStudioProps = {
	projectId: string;
	dataset: string;
	title: string;
};

export function ContentStudio({ projectId, dataset, title }: ContentStudioProps) {
	const config = useMemo(
		() => ({
			title,
			projectId,
			dataset,
			basePath: '/studio',
			plugins: [
				structureTool({ structure }),
				presentationTool(presentationOptionsValue),
				visionTool()
			],
			schema: { types: schemaTypes }
		}),
		[projectId, dataset, title]
	);

	return <NextStudio config={config} />;
}
