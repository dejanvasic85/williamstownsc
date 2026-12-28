type KeyDatesIntroProps = {
	clubName?: string;
};

export function KeyDatesIntro({ clubName = 'the club' }: KeyDatesIntroProps) {
	return (
		<div className="space-y-4 text-lg">
			<p>
				<strong>Never miss a moment at {clubName}!</strong>
			</p>
			<p>
				Our Key Dates page brings together all of the club&apos;s upcoming events, important season
				dates, social functions, fundraising events and special occasions in one convenient place.
				Whether you&apos;re a player, parent, volunteer or supporter, check in regularly to stay
				connected with everything happening at the club.
			</p>
		</div>
	);
}
