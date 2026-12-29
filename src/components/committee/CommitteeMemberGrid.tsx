import type { CommitteeMember } from '@/lib/stadly/stadlyCommitteeSchema';
import { splitPersonName } from '@/lib/transformers/personTransformer';
import { CommitteeMemberCard } from './CommitteeMemberCard';

type CommitteeMemberGridProps = {
	members: CommitteeMember[];
};

const placeholderPhotoUrl = '/img/player-alt.webp';

export function CommitteeMemberGrid({ members }: CommitteeMemberGridProps) {
	return (
		<div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
			{members.map(({ id, name, title, photoUrl }) => {
				const { firstName, lastName } = splitPersonName(name);
				return (
					<CommitteeMemberCard
						key={id}
						firstName={firstName}
						lastName={lastName}
						title={title}
						photoUrl={photoUrl ?? placeholderPhotoUrl}
						photoAlt={name}
					/>
				);
			})}
		</div>
	);
}
