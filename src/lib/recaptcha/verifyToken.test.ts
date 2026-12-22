import * as Sentry from '@sentry/nextjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { verifyRecaptchaToken } from './verifyToken';

vi.mock('@sentry/nextjs', () => ({ captureException: vi.fn() }));

const actionValue = 'contact_form';
const fetchMock = vi.fn();

function mockAssessment(body: unknown): void {
	fetchMock.mockResolvedValue(Response.json(body));
}

function verify() {
	return verifyRecaptchaToken('token', actionValue, 'test-agent', '203.0.113.1');
}

beforeEach(() => {
	vi.stubGlobal('fetch', fetchMock);
	fetchMock.mockReset();
	process.env.RECAPTCHA_SECRET_KEY = 'secret';
	process.env.GOOGLE_CLOUD_PROJECT_ID = 'project';
	process.env.RECAPTCHA_RISK_SCORE_THRESHOLD = '0.5';
	process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY = 'site-key';
});

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('verifyRecaptchaToken', () => {
	it('returns the score of a valid token', async () => {
		mockAssessment({
			tokenProperties: { valid: true, action: actionValue },
			riskAnalysis: { score: 0.9 }
		});

		await expect(verify()).resolves.toEqual({ ok: true, value: 0.9 });
		expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
			event: {
				token: 'token',
				siteKey: 'site-key',
				expectedAction: actionValue,
				userAgent: 'test-agent',
				userIpAddress: '203.0.113.1'
			}
		});
	});

	it('fails with service-unavailable when Google returns an error status', async () => {
		fetchMock.mockResolvedValue(new Response(null, { status: 503 }));

		await expect(verify()).resolves.toEqual({ ok: false, error: 'service-unavailable' });
	});

	it('fails with service-unavailable when the request cannot be sent', async () => {
		const error = new Error('network down');
		fetchMock.mockRejectedValue(error);

		await expect(verify()).resolves.toEqual({ ok: false, error: 'service-unavailable' });
		expect(Sentry.captureException).toHaveBeenCalledWith(error);
	});

	it.each([
		['assessment-error', { error: { code: 3, message: 'Bad request' } }],
		['invalid-token', { tokenProperties: { valid: false, action: actionValue } }],
		['invalid-token', {}],
		['action-mismatch', { tokenProperties: { valid: true, action: 'login' } }],
		[
			'low-score',
			{ tokenProperties: { valid: true, action: actionValue }, riskAnalysis: { score: 0.4 } }
		],
		['low-score', { tokenProperties: { valid: true, action: actionValue } }]
	])('fails with %s for %j', async (error, body) => {
		mockAssessment(body);

		await expect(verify()).resolves.toEqual({ ok: false, error });
	});

	it('throws when the reCAPTCHA config is missing', async () => {
		process.env.RECAPTCHA_SECRET_KEY = '';

		await expect(verify()).rejects.toThrow(/reCAPTCHA secret key is required/);
		expect(fetchMock).not.toHaveBeenCalled();
	});
});
