import { handleCallback } from '@vercel/queue';
import { deliverQueuedEnquiry, getRetryDelaySeconds } from '@/lib/contact/enquiryQueue';

/** Vercel Queues calls this for each contact enquiry. The trigger is in vercel.json. */
export const POST = handleCallback(deliverQueuedEnquiry, {
	retry: (_error, { deliveryCount }) => ({ afterSeconds: getRetryDelaySeconds(deliveryCount) })
});
