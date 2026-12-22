import { defineQuery } from 'next-sanity';
import { type NullToUndefined, nullToUndefined } from '@/lib/transformers/nullToUndefined';
import { getPageClient } from '@/sanity/lib/pageClient';
import type { PolicyDocumentsQueryResult } from '@/sanity/sanity.types';
import { buildTenantCacheTag } from '@/tenants/cacheTagService';
import type { Tenant } from '@/tenants/schema/tenantSchema';

export type PolicyDocument = {
	_id: string;
	title: string;
	category: string;
	file: {
		url: string;
		size?: number;
		extension?: string;
	};
	description?: string;
	effectiveDate?: string;
	order: number;
};

export type PolicyDocumentsByCategory = {
	category: string;
	documents: PolicyDocument[];
};

type RawPolicyDocument = NullToUndefined<PolicyDocumentsQueryResult[number]>;

function transformPolicyDocument(doc: RawPolicyDocument): PolicyDocument | null {
	if (!doc.title || !doc.category || !doc.file?.asset?.url) {
		return null;
	}

	return {
		_id: doc._id,
		title: doc.title,
		category: doc.category,
		file: {
			url: doc.file.asset.url,
			size: doc.file.asset.size,
			extension: doc.file.asset.extension
		},
		description: doc.description,
		effectiveDate: doc.effectiveDate,
		order: doc.order ?? 0
	};
}

function groupByCategory(documents: PolicyDocument[]): PolicyDocumentsByCategory[] {
	const groups = documents.reduce(
		(acc, doc) => {
			if (!acc[doc.category]) {
				acc[doc.category] = [];
			}
			acc[doc.category].push(doc);
			return acc;
		},
		{} as Record<string, PolicyDocument[]>
	);

	return Object.entries(groups).map(([category, docs]) => ({
		category,
		documents: docs.sort((a, b) => a.order - b.order)
	}));
}

const policyDocumentsQuery =
	defineQuery(`*[_type == "policyDocument" && published == true] | order(category asc, order asc) {
	_id,
	title,
	category,
	file {
		asset-> {
			url,
			size,
			extension
		}
	},
	description,
	effectiveDate,
	order
}`);

export async function getPolicyDocuments(tenant: Tenant): Promise<PolicyDocumentsByCategory[]> {
	const client = await getPageClient(tenant);
	const rawDocuments = nullToUndefined(
		await client.fetch(
			policyDocumentsQuery,
			{},
			{ next: { tags: [buildTenantCacheTag(tenant, 'policyDocument')] } }
		)
	);

	const documents = rawDocuments
		.map(transformPolicyDocument)
		.filter((doc): doc is PolicyDocument => doc !== null);
	return groupByCategory(documents);
}
