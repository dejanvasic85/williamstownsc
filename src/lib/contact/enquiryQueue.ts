import * as Sentry from '@sentry/nextjs';
import { type MessageMetadata, send } from '@vercel/queue';
import 'server-only';
import { z } from 'zod';
import logger from '@/lib/logger';
import { type Result, fail, ok } from '@/lib/result';
import { getTenantBySlug } from '@/tenants';
import type { Tenant } from '@/tenants/schema/tenantSchema';
import type { ContactFormData } from './contactFormSchema';
import {
	deliverEnquiryToStadly,
	hasStadlyIntake,
	stadlyEnquirySchema,
	toStadlyEnquiry
} from './stadlyEnquiry';

const log = logger.child({ module: 'enquiry-queue' });

// vercel.json connects this topic to src/app/api/queues/contact-enquiries/route.ts.
const enquiryTopic = 'contact-enquiries';
const hourInSeconds = 60 * 60;
const dayInSeconds = 24 * hourInSeconds;
// The longest Vercel Queues allows.
const retentionSeconds = 7 * dayInSeconds;
const firstRetrySeconds = 60;
const repeatedFailureCount = 5;

const queuedEnquirySchema = z.object({
	idempotencyKey: z.string().min(1),
	tenantSlug: z.string().min(1),
	enquiry: stadlyEnquirySchema
});

type QueuedEnquiry = z.infer<typeof queuedEnquirySchema>;

export type QueueOutcome = 'queued' | 'skipped';
export type DeliveryAttempt = Pick<MessageMetadata, 'messageId' | 'deliveryCount' | 'expiresAt'>;

/** Queue an enquiry for Stadly. A club with no intake endpoint is skipped and reported. */
export async function queueEnquiry(
	data: ContactFormData,
	tenant: Tenant
): Promise<Result<QueueOutcome, 'queue-failed'>> {
	if (!hasStadlyIntake(tenant)) {
		log.error({ tenant: tenant.slug }, 'club has no stadly intake, so the enquiry is email only');
		return ok('skipped');
	}

	const message: QueuedEnquiry = {
		idempotencyKey: crypto.randomUUID(),
		tenantSlug: tenant.slug,
		enquiry: toStadlyEnquiry(data)
	};

	try {
		await send(enquiryTopic, message, {
			idempotencyKey: message.idempotencyKey,
			retentionSeconds
		});
		return ok('queued');
	} catch (error) {
		Sentry.captureException(error);
		log.error({ err: error, tenant: tenant.slug }, 'failed to queue the enquiry');
		return fail('queue-failed');
	}
}

/** Wait 1 minute after the first failure, then double it each time, up to an hour. */
export function getRetryDelaySeconds(deliveryCount: number): number {
	return Math.min(hourInSeconds, firstRetrySeconds * 2 ** (deliveryCount - 1));
}

function needsAttention({ deliveryCount, expiresAt }: DeliveryAttempt): boolean {
	const secondsLeft = (expiresAt.getTime() - Date.now()) / 1000;
	return deliveryCount === repeatedFailureCount || secondsLeft < dayInSeconds;
}

function reportUndelivered(reason: string, attempt: DeliveryAttempt, tenantSlug?: string): void {
	const { messageId, deliveryCount, expiresAt } = attempt;
	const context = { reason, messageId, deliveryCount, expiresAt, tenant: tenantSlug };
	log.error(context, 'enquiry not delivered to stadly');
	Sentry.captureMessage(`Contact enquiry not delivered to Stadly: ${reason}`, {
		level: 'error',
		extra: context
	});
}

/**
 * Deliver one queued enquiry. Returning removes it from the queue and throwing sends it again
 * later, so this throws only when another try could work.
 */
export async function deliverQueuedEnquiry(
	message: unknown,
	attempt: DeliveryAttempt
): Promise<void> {
	const parsed = queuedEnquirySchema.safeParse(message);
	if (!parsed.success) {
		reportUndelivered('invalid-message', attempt);
		return;
	}

	const { enquiry, idempotencyKey, tenantSlug } = parsed.data;
	const tenant = getTenantBySlug(tenantSlug);
	if (!tenant) {
		reportUndelivered('unknown-club', attempt, tenantSlug);
		return;
	}

	const delivery = await deliverEnquiryToStadly({ enquiry, idempotencyKey, tenant });
	if (delivery.ok) {
		return;
	}

	switch (delivery.error) {
		case 'intake-not-set':
		case 'rejected':
			reportUndelivered(delivery.error, attempt, tenantSlug);
			return;
		case 'unavailable':
			if (needsAttention(attempt)) {
				reportUndelivered(delivery.error, attempt, tenantSlug);
			}
			throw new Error('Stadly is unavailable, so the enquiry stays in the queue');
	}
}
