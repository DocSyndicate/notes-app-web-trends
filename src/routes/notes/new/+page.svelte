<script lang="ts">
	import { enhance } from '$app/forms';
	import PagePlaceholder from '$lib/components/PagePlaceholder.svelte';
	import type { ActionData, PageData } from './$types';

	type OpenRouterStatus = {
		freeTier: boolean;
		expiresAt: string | null;
		limitRemaining: number | null;
		totalCredits: number | null;
		totalUsage: number | null;
		usageDaily: number | null;
		usageWeekly: number | null;
		usageMonthly: number | null;
	};

	let { data, form } = $props<{
		data: PageData;
		form?: ActionData;
	}>();

	let isSubmitting = $state(false);
	let isCheckingAiStatus = $state(false);
	let aiStatusError = $state('');
	let aiStatus = $state<OpenRouterStatus | null>(null);
	let values = $derived(form?.values ?? data.values);
	let fieldErrors = $derived(form?.fieldErrors ?? {});

	function formatMetric(value: number | null): string {
		return value === null ? 'Not provided' : value.toLocaleString();
	}

	function formatDateTime(value: string | null): string {
		return value ? new Date(value).toLocaleString() : 'Not provided';
	}

	async function loadAiStatus() {
		isCheckingAiStatus = true;
		aiStatusError = '';

		try {
			const response = await fetch('/api/openrouter/status');
			const payload = await response.json();

			if (!response.ok) {
				throw new Error(
					typeof payload?.message === 'string'
						? payload.message
						: 'The OpenRouter status could not be loaded.'
				);
			}

			aiStatus = payload as OpenRouterStatus;
		} catch (error) {
			aiStatus = null;
			aiStatusError =
				error instanceof Error ? error.message : 'The OpenRouter status could not be loaded.';
		} finally {
			isCheckingAiStatus = false;
		}
	}
</script>

<PagePlaceholder
	eyebrow="Route /notes/new"
	title="Create a new note"
	description="Write the note content first, then let the server save manual input and AI-supported metadata in one clean step."
>
	<div class="grid gap-6 xl:grid-cols-[1.18fr_0.82fr]">
		<div class="space-y-6">
			{#if form?.message}
				<div class="status-danger rounded-[1.75rem] px-4 py-3 text-sm leading-6">
					{form.message}
				</div>
			{/if}

			<section class="shell-card-soft rounded-[1.75rem] p-5 sm:p-6">
				<div class="flex flex-wrap items-start justify-between gap-4">
					<div class="space-y-2">
						<p class="eyebrow-pill">Note form</p>
						<h2 class="text-2xl font-semibold text-white">Draft the note</h2>
						<p class="max-w-2xl text-sm leading-6 text-slate-300">
							Keep the content meaningful and the app can help with a title and tags when you save.
						</p>
					</div>

					<span
						class={`tag-chip text-xs font-semibold ${
							data.aiConfigured
								? 'status-success'
								: 'status-warning'
						}`}
					>
						{data.aiConfigured ? 'AI available' : 'AI fallback mode'}
					</span>
				</div>

				<form
					method="POST"
					class="mt-6 grid gap-5"
					use:enhance={() => {
						isSubmitting = true;

						return async ({ update }) => {
							await update();
							isSubmitting = false;
						};
					}}
				>
					<label class="grid gap-2">
						<span class="text-sm font-medium text-slate-200">Title</span>
						<input
							class={`field-input rounded-2xl px-4 py-3 text-slate-100 ${
								fieldErrors.title ? 'border-rose-400/40' : 'border-white/10'
							}`}
							type="text"
							name="title"
							placeholder="Leave empty to generate a title from the content"
							value={values.title}
						/>
						{#if fieldErrors.title}
							<p class="text-sm text-rose-200">{fieldErrors.title}</p>
						{:else}
							<p class="text-sm text-slate-400">
								Your own title is always kept. Empty titles can be generated automatically.
							</p>
						{/if}
					</label>

					<label class="grid gap-2">
						<span class="text-sm font-medium text-slate-200">Tags</span>
						<input
							class="field-input rounded-2xl px-4 py-3 text-slate-100"
							type="text"
							name="tags"
							placeholder="productivity, ideas, study"
							value={values.tagsInput}
						/>
						<p class="text-sm text-slate-400">
							Manual tags stay in place and are combined with generated tags during save.
						</p>
					</label>

					<label class="grid gap-2">
						<span class="text-sm font-medium text-slate-200">Content</span>
						<textarea
							class={`field-input min-h-64 rounded-[1.5rem] px-4 py-3 text-slate-100 ${
								fieldErrors.content ? 'border-rose-400/40' : 'border-white/10'
							}`}
							name="content"
							placeholder="Start writing your note..."
							required
						>{values.content}</textarea>
						{#if fieldErrors.content}
							<p class="text-sm text-rose-200">{fieldErrors.content}</p>
						{/if}
					</label>

					<div class="flex flex-col gap-3 pt-2 sm:flex-row">
						<button
							class="btn btn-primary w-full disabled:cursor-not-allowed disabled:opacity-70 sm:w-auto"
							type="submit"
							formaction="?/create"
							disabled={isSubmitting}
						>
							{isSubmitting ? 'Saving with AI support...' : 'Save note'}
						</button>
						<a
							class={`btn btn-secondary w-full sm:w-auto ${
								isSubmitting ? 'pointer-events-none opacity-60' : ''
							}`}
							href="/dashboard"
						>
							Cancel
						</a>
					</div>

					{#if isSubmitting}
						<p class="text-sm leading-6 text-slate-300">
							The note is being saved on the server. Title and tags are prepared before the note is
							created.
						</p>
					{/if}
				</form>
			</section>
		</div>

		<aside class="space-y-6">
			<section class="shell-card-soft rounded-[1.75rem] p-5 sm:p-6">
				<h2 class="text-lg font-semibold text-white">AI-assisted saving</h2>
				<p class="mt-3 text-sm leading-6 text-slate-300">
					When you save, the server can generate a fitting title and 3 to 5 tags from the note content.
					This keeps the demo flow visible without exposing API keys to the client.
				</p>

				{#if !data.aiConfigured}
					<p class="status-warning mt-4 rounded-[1.5rem] px-4 py-3 text-sm leading-6">
						OpenRouter is not configured right now. Saving still works, but the app falls back to
						local title and tag generation.
					</p>
				{:else}
					<div class="mt-5 space-y-4">
						{#if data.canViewAiStatus}
							<div class="flex flex-wrap items-center justify-between gap-3">
								<div>
									<p class="text-sm font-medium text-slate-200">OpenRouter status</p>
									<p class="mt-1 text-sm leading-6 text-slate-400">
										Load the current free-tier, credits, and usage values without exposing the API
										key in the browser.
									</p>
								</div>

								<button
									class="btn btn-secondary"
									type="button"
									onclick={loadAiStatus}
									disabled={isCheckingAiStatus}
								>
									{isCheckingAiStatus ? 'Checking...' : 'Check AI quota'}
								</button>
							</div>
						{:else}
							<div class="info-card rounded-[1.5rem] px-4 py-3 text-sm leading-6 text-slate-300">
								The detailed OpenRouter status is restricted in this environment. AI-assisted saving
								still works, but quota and billing data are hidden from regular users.
							</div>
						{/if}

						{#if aiStatusError}
							<div class="status-warning rounded-[1.5rem] px-4 py-3 text-sm leading-6">
								{aiStatusError}
							</div>
						{/if}

						{#if aiStatus}
							<div class="grid gap-3 sm:grid-cols-2">
								<div class="info-card rounded-[1.5rem] px-4 py-3">
									<p class="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Plan</p>
									<p class="mt-2 text-sm font-medium text-white">
										{aiStatus.freeTier ? 'Free tier' : 'Paid / custom tier'}
									</p>
								</div>
								<div class="info-card rounded-[1.5rem] px-4 py-3">
									<p class="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Expires</p>
									<p class="mt-2 text-sm font-medium text-white">{formatDateTime(aiStatus.expiresAt)}</p>
								</div>
								<div class="info-card rounded-[1.5rem] px-4 py-3">
									<p class="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Credits</p>
									<p class="mt-2 text-sm font-medium text-white">{formatMetric(aiStatus.totalCredits)}</p>
								</div>
								<div class="info-card rounded-[1.5rem] px-4 py-3">
									<p class="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Total usage</p>
									<p class="mt-2 text-sm font-medium text-white">{formatMetric(aiStatus.totalUsage)}</p>
								</div>
								<div class="info-card rounded-[1.5rem] px-4 py-3">
									<p class="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Daily usage</p>
									<p class="mt-2 text-sm font-medium text-white">{formatMetric(aiStatus.usageDaily)}</p>
								</div>
								<div class="info-card rounded-[1.5rem] px-4 py-3">
									<p class="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Weekly usage</p>
									<p class="mt-2 text-sm font-medium text-white">{formatMetric(aiStatus.usageWeekly)}</p>
								</div>
								<div class="info-card rounded-[1.5rem] px-4 py-3">
									<p class="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Monthly usage</p>
									<p class="mt-2 text-sm font-medium text-white">{formatMetric(aiStatus.usageMonthly)}</p>
								</div>
							</div>

							<p class="text-sm leading-6 text-slate-400">
								OpenRouter does not expose a simple "remaining tokens" value for this key here. The
								most useful values are credits, usage, and any remaining key limit:
								<strong class="font-semibold text-slate-200">
									{formatMetric(aiStatus.limitRemaining)}
								</strong>.
							</p>
						{/if}
					</div>
				{/if}
			</section>

			<section class="shell-card-soft rounded-[1.75rem] p-5 sm:p-6">
				<h2 class="text-lg font-semibold text-white">Saving behavior</h2>
				<ul class="mt-4 space-y-3 text-sm leading-6 text-slate-300">
					<li class="info-card rounded-[1.5rem] px-4 py-3">
						The note is created server-side using the current authenticated Supabase session only.
					</li>
					<li class="info-card rounded-[1.5rem] px-4 py-3">
						If the title is empty, a title is generated from the content before the note is stored.
					</li>
					<li class="info-card rounded-[1.5rem] px-4 py-3">
						After saving, you are taken to the new note so the final generated result is visible immediately.
					</li>
				</ul>
			</section>
		</aside>
	</div>
</PagePlaceholder>
