import { expect, it } from 'vitest';
import { toHomepageNextMatchTeam } from '@/lib/transformers/teamTransformer';

it('returns null when the display name is missing', () => {
	expect(toHomepageNextMatchTeam({ slug: 'seniors', displayName: undefined })).toBeNull();
});
