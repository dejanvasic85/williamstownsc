import * as Sentry from '@sentry/nextjs';
import { getClientConfig, getRecaptchaConfig } from '@/lib/config';
import logger from '@/lib/logger';
import { type Result, fail, ok } from '@/lib/result';

const log = logger.child({ module: 'recaptcha' });

type RecaptchaAssessmentResponse = {
	tokenProperties?: {
		valid: boolean;
		action: string;
	};
	riskAnalysis?: {
		score: number;
	};
	error?: {
		code: number;
		message: string;
	};
};

type RecaptchaAssessmentEvent = {
	token: string;
	expectedAction: string;
	userAgent?: string;
	userIpAddress?: string;
};

export type RecaptchaError =
	'service-unavailable' | 'assessment-error' | 'invalid-token' | 'action-mismatch' | 'low-score';

async function requestAssessment(
	assessmentUrl: string,
	event: RecaptchaAssessmentEvent
): Promise<Result<RecaptchaAssessmentResponse, 'service-unavailable'>> {
	const { recaptchaSiteKey } = getClientConfig();

	try {
		const response = await fetch(assessmentUrl, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json'
			},
			body: JSON.stringify({ event: { ...event, siteKey: recaptchaSiteKey } })
		});

		if (!response.ok) {
			log.error(
				{ status: response.status, statusText: response.statusText },
				'reCAPTCHA API error'
			);
			return fail('service-unavailable');
		}

		return ok(await response.json());
	} catch (error) {
		Sentry.captureException(error);
		log.error({ err: error }, 'reCAPTCHA request failed');
		return fail('service-unavailable');
	}
}

/**
 * Verifies a reCAPTCHA Enterprise token with Google, and returns its risk score
 * (0.0 = likely bot, 1.0 = likely human). A score below the configured threshold fails.
 *
 * Throws only when the reCAPTCHA environment variables are missing or invalid.
 */
export async function verifyRecaptchaToken(
	token: string,
	expectedAction: string,
	userAgent?: string,
	ipAddress?: string
): Promise<Result<number, RecaptchaError>> {
	const { recaptchaSecretKey, googleCloudProjectId, riskScoreThreshold } = getRecaptchaConfig();
	const assessmentUrl = `https://recaptchaenterprise.googleapis.com/v1/projects/${googleCloudProjectId}/assessments?key=${recaptchaSecretKey}`;

	const assessment = await requestAssessment(assessmentUrl, {
		token,
		expectedAction,
		userAgent,
		userIpAddress: ipAddress
	});

	if (!assessment.ok) {
		return assessment;
	}

	const { error, tokenProperties, riskAnalysis } = assessment.value;

	if (error) {
		log.error({ code: error.code }, 'reCAPTCHA assessment error: %s', error.message);
		return fail('assessment-error');
	}

	if (!tokenProperties?.valid) {
		log.warn('invalid reCAPTCHA token');
		return fail('invalid-token');
	}

	if (tokenProperties.action !== expectedAction) {
		log.warn({ expectedAction, actualAction: tokenProperties.action }, 'reCAPTCHA action mismatch');
		return fail('action-mismatch');
	}

	const score = riskAnalysis?.score ?? 0;

	if (score < riskScoreThreshold) {
		log.warn({ score, threshold: riskScoreThreshold }, 'reCAPTCHA score too low');
		return fail('low-score');
	}

	return ok(score);
}
