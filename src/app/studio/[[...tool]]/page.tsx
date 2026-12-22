'use client';

import { visionTool } from '@sanity/vision';
import { NextStudio } from 'next-sanity/studio';
import { presentationTool } from 'sanity/presentation';
import { structureTool } from 'sanity/structure';
import { StudioLayout } from '@/sanity/components/StudioLayout';
import { csvExportPlugin } from '@/sanity/plugins/csvExport';
import { presentationOptionsValue } from '@/sanity/presentation';
import { schemaTypes } from '@/sanity/schema/index';
import { structure } from '@/sanity/structure';

export default function StudioPage() {
	return (
		<NextStudio
			config={{
				title: 'Content Studio',
				projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID ?? '',
				dataset: process.env.NEXT_PUBLIC_SANITY_DATASET ?? '',
				basePath: '/studio',
				plugins: [
					structureTool({ structure }),
					presentationTool(presentationOptionsValue),
					visionTool(),
					csvExportPlugin()
				],
				schema: {
					types: schemaTypes
				},
				studio: {
					components: {
						layout: StudioLayout
					}
				}
			}}
		/>
	);
}
