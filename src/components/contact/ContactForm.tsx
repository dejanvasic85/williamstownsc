'use client';

import { useActionState, useEffect, useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { ReCaptcha, executeReCaptcha } from '@/components/ReCaptcha';
import type { MessageType } from '@/lib/contact/messageType';
import { useConfig } from '@/lib/hooks/useConfig';
import { recaptchaAction } from '@/lib/recaptcha/constants';
import { MessageTypeTabs } from './MessageTypeTabs';
import { FormState, submitContactForm } from './actions';

const submitLabel = 'Send message';

type ContactFormProps = {
	initialType?: MessageType;
	initialProgramName?: string;
	programs?: { _id: string; name: string }[];
};

type ContactFormData = {
	name: string;
	email: string;
	phone?: string;
	message: string;
	organization?: string;
	sponsorshipTier?: string;
	programId?: string;
	programName?: string;
	subject?: string;
};

export function ContactForm({
	initialType = 'general',
	initialProgramName,
	programs = []
}: ContactFormProps) {
	const { recaptchaSiteKey } = useConfig();
	const [contactType, setContactType] = useState<MessageType>(initialType);
	const [isPending, startTransition] = useTransition();
	const [state, formAction] = useActionState<FormState | null, FormData>(submitContactForm, null);

	const defaultProgramId = initialProgramName
		? programs.find((p) => p.name === initialProgramName)?._id
		: undefined;

	const {
		register,
		handleSubmit,
		reset,
		watch,
		setValue,
		formState: { errors }
	} = useForm<ContactFormData>({
		defaultValues: {
			programId: defaultProgramId,
			programName: programs.find((p) => p._id === defaultProgramId)?.name
		}
	});

	// eslint-disable-next-line react-hooks/incompatible-library
	const selectedProgramId = watch('programId');

	useEffect(() => {
		const selected = programs.find((p) => p._id === selectedProgramId);
		setValue('programName', selected?.name ?? '');
	}, [selectedProgramId, programs, setValue]);

	useEffect(() => {
		if (state?.success) {
			reset();
		}
	}, [state?.success, reset]);

	const handleTypeChange = (newType: MessageType) => {
		setContactType(newType);
	};

	const onSubmit = handleSubmit(async (data) => {
		const formData = new FormData();
		formData.append('contactType', contactType);
		Object.entries(data).forEach(([key, value]) => {
			if (value) {
				formData.append(key, value.toString());
			}
		});

		if (recaptchaSiteKey) {
			const recaptchaToken = await executeReCaptcha(recaptchaAction, recaptchaSiteKey);
			if (!recaptchaToken) {
				alert('reCAPTCHA verification failed. Please try again.');
				return;
			}
			formData.append('recaptchaToken', recaptchaToken);
		}

		startTransition(() => {
			formAction(formData);
		});
	});

	return (
		<div className="flex flex-col items-center">
			<ReCaptcha />
			<div className="w-full">
				<MessageTypeTabs activeType={contactType} onChange={handleTypeChange} />

				<div
					id={`tabpanel-${contactType}`}
					role="tabpanel"
					aria-labelledby={`tab-${contactType}`}
					tabIndex={0}
				>
					{/* Success Message */}
					{state?.success ? (
						<div className="alert alert-success">
							<svg
								xmlns="http://www.w3.org/2000/svg"
								className="h-6 w-6 shrink-0 stroke-current"
								fill="none"
								viewBox="0 0 24 24"
							>
								<path
									strokeLinecap="round"
									strokeLinejoin="round"
									strokeWidth="2"
									d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
								/>
							</svg>
							<div>
								<h3 className="font-bold">Thank you!</h3>
								<div className="text-sm">{state.message}</div>
							</div>
						</div>
					) : (
						<form onSubmit={onSubmit} className="bg-base-200 space-y-4 rounded-2xl p-5 lg:p-8">
							{/* Hidden contact type field */}
							<input type="hidden" name="contactType" value={contactType} />

							{/* Common Fields */}
							<div className="form-control w-full">
								<label className="label">
									<span className="label-text">
										Name <span className="text-error">*</span>
									</span>
								</label>
								<input
									type="text"
									{...register('name', {
										required: 'Name is required',
										maxLength: {
											value: 100,
											message: 'Name must be 100 characters or less'
										}
									})}
									className={`input input-bordered w-full ${errors.name ? 'input-error' : ''}`}
									disabled={isPending}
								/>
								{errors.name && (
									<label className="label">
										<span className="label-text-alt text-error">{errors.name.message}</span>
									</label>
								)}
							</div>

							<div className="form-control w-full">
								<label className="label">
									<span className="label-text">
										Email <span className="text-error">*</span>
									</span>
								</label>
								<input
									type="email"
									{...register('email', {
										required: 'Email is required',
										pattern: {
											value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
											message: 'Please enter a valid email address'
										}
									})}
									className={`input input-bordered w-full ${errors.email ? 'input-error' : ''}`}
									disabled={isPending}
								/>
								{errors.email && (
									<label className="label">
										<span className="label-text-alt text-error">{errors.email.message}</span>
									</label>
								)}
							</div>

							<div className="form-control w-full">
								<label className="label">
									<span className="label-text">Phone</span>
								</label>
								<input
									type="tel"
									{...register('phone', {
										maxLength: {
											value: 20,
											message: 'Phone must be 20 characters or less'
										}
									})}
									className={`input input-bordered w-full ${errors.phone ? 'input-error' : ''}`}
									disabled={isPending}
								/>
								{errors.phone && (
									<label className="label">
										<span className="label-text-alt text-error">{errors.phone.message}</span>
									</label>
								)}
							</div>

							{/* Sponsor-specific fields */}
							{contactType === 'sponsor' && (
								<>
									<div className="grid grid-cols-1 gap-4 md:grid-cols-2">
										<div className="form-control w-full">
											<label className="label">
												<span className="label-text">Organization Name</span>
											</label>
											<input
												type="text"
												{...register('organization')}
												className="input input-bordered w-full"
												disabled={isPending}
											/>
										</div>

										<div className="form-control w-full">
											<label className="label">
												<span className="label-text">Sponsorship Tier of Interest</span>
											</label>
											<select
												{...register('sponsorshipTier')}
												className="select select-bordered w-full"
												disabled={isPending}
											>
												<option value="">Select...</option>
												<option value="bronze">Bronze</option>
												<option value="silver">Silver</option>
												<option value="gold">Gold</option>
												<option value="platinum">Platinum</option>
												<option value="custom">Custom Package</option>
											</select>
										</div>
									</div>
								</>
							)}

							{/* Program-specific fields */}
							{contactType === 'program' && (
								<div className="form-control w-full">
									<label className="label">
										<span className="label-text">Program of Interest</span>
									</label>
									<select
										{...register('programId')}
										className="select select-bordered w-full"
										disabled={isPending}
									>
										<option value="">Select a program...</option>
										{programs.map((program) => (
											<option key={program._id} value={program._id}>
												{program.name}
											</option>
										))}
									</select>
								</div>
							)}

							{/* General-specific fields */}
							{contactType === 'general' && (
								<div className="form-control w-full">
									<label className="label">
										<span className="label-text">Subject</span>
									</label>
									<select
										{...register('subject')}
										className="select select-bordered w-full"
										disabled={isPending}
									>
										<option value="">Select...</option>
										<option value="facilities">Facilities</option>
										<option value="events">Events</option>
										<option value="membership">Membership</option>
										<option value="volunteering">Volunteering</option>
										<option value="other">Other</option>
									</select>
								</div>
							)}

							{/* Message field */}
							<div className="form-control w-full">
								<label className="label">
									<span className="label-text">
										Message <span className="text-error">*</span>
									</span>
								</label>
								<textarea
									{...register('message', {
										required: 'Message is required',
										minLength: {
											value: 10,
											message: 'Message must be at least 10 characters'
										},
										maxLength: {
											value: 2000,
											message: 'Message must be 2000 characters or less'
										}
									})}
									className={`textarea textarea-bordered h-32 w-full ${errors.message ? 'textarea-error' : ''}`}
									disabled={isPending}
								></textarea>
								{errors.message && (
									<label className="label">
										<span className="label-text-alt text-error">{errors.message.message}</span>
									</label>
								)}
							</div>

							{/* Error message */}
							{state && !state.success && (
								<div className="alert alert-error">
									<svg
										xmlns="http://www.w3.org/2000/svg"
										className="h-6 w-6 shrink-0 stroke-current"
										fill="none"
										viewBox="0 0 24 24"
									>
										<path
											strokeLinecap="round"
											strokeLinejoin="round"
											strokeWidth="2"
											d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"
										/>
									</svg>
									<div>
										<span className="font-bold">Error:</span> {state.message}
									</div>
								</div>
							)}

							{/* Submit button */}
							<div className="form-control mt-6">
								<button
									type="submit"
									className="btn btn-primary rounded-full px-6"
									disabled={isPending}
								>
									{isPending ? (
										<>
											<span className="loading loading-spinner"></span>
											Sending...
										</>
									) : (
										submitLabel
									)}
								</button>
							</div>
						</form>
					)}
				</div>
			</div>
		</div>
	);
}
