<script lang="ts">
	import PagePlaceholder from '$lib/components/PagePlaceholder.svelte';
	import type { ActionData, PageData } from './$types';

	let { data, form } = $props<{
		data: PageData;
		form?: ActionData;
	}>();

	const monthOptions = [
		{ value: 1, label: 'January' },
		{ value: 2, label: 'February' },
		{ value: 3, label: 'March' },
		{ value: 4, label: 'April' },
		{ value: 5, label: 'May' },
		{ value: 6, label: 'June' },
		{ value: 7, label: 'July' },
		{ value: 8, label: 'August' },
		{ value: 9, label: 'September' },
		{ value: 10, label: 'October' },
		{ value: 11, label: 'November' },
		{ value: 12, label: 'December' }
	];

	let selectedMonthLabel = $derived(
		monthOptions.find((month) => month.value === data.selectedMonth)?.label ?? 'Month'
	);
	let yearOptions = $derived(Array.from({ length: 7 }, (_, index) => data.selectedYear - 3 + index));
	let summaryText = $derived(form?.summary ?? null);
	let summaryMode = $derived(form?.summaryMode ?? null);
	let summaryError = $derived(form?.summaryError ?? null);
	let summaryErrorCode = $derived(form?.summaryErrorCode ?? null);
	let summaryErrorHint = $derived(form?.summaryErrorHint ?? null);
</script>

<PagePlaceholder
	eyebrow="Route /month"
	title="Month overview"
	description="Filter your notes by month and year, then review that period in a focused list with an optional AI-generated summary."
>
	<div class="space-y-6">
		<div class="grid gap-4 xl:grid-cols-[1.15fr_0.85fr]">
			<form
				method="GET"
				class="shell-card-soft rounded-[1.75rem] p-5 sm:p-6"
			>
				<div class="space-y-2">
					<p class="eyebrow-pill">Filters</p>
					<h2 class="text-2xl font-semibold text-white">Choose a month</h2>
					<p class="text-sm leading-6 text-slate-300">
						Results are scoped to the current user and filtered by the creation date of each note.
					</p>
				</div>

				<div class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_auto]">
					<label class="grid gap-2">
						<span class="text-sm font-medium text-slate-200">Month</span>
						<select
							class="field-input rounded-2xl px-4 py-3 text-slate-100"
							name="month"
						>
							{#each monthOptions as month}
								<option value={month.value} selected={month.value === data.selectedMonth}>
									{month.label}
								</option>
							{/each}
						</select>
					</label>

					<label class="grid gap-2">
						<span class="text-sm font-medium text-slate-200">Year</span>
						<select
							class="field-input rounded-2xl px-4 py-3 text-slate-100"
							name="year"
						>
							{#each yearOptions as year}
								<option value={year} selected={year === data.selectedYear}>
									{year}
								</option>
							{/each}
						</select>
					</label>

					<div class="flex items-end">
						<button
							class="btn btn-primary w-full lg:w-auto"
							type="submit"
						>
							Apply
						</button>
					</div>
				</div>
			</form>

			<section class="shell-card-soft metric-card rounded-[1.75rem] p-5 sm:p-6">
				<p class="text-sm font-medium text-slate-400">Selected period</p>
				<h2 class="page-title mt-3 text-2xl font-semibold text-white">
					{selectedMonthLabel} {data.selectedYear}
				</h2>
				<p class="mt-2 text-sm leading-6 text-slate-300">
					{data.notes.length} {data.notes.length === 1 ? 'note' : 'notes'} created in this month.
				</p>
				<div class="mt-5 flex flex-wrap gap-3">
					<a
						class="btn btn-primary"
						href="/notes/new"
					>
						New note
					</a>

					<form method="POST">
						<input type="hidden" name="month" value={data.selectedMonth} />
						<input type="hidden" name="year" value={data.selectedYear} />
						<button
							class="btn btn-secondary"
							type="submit"
							formaction="?/summarize"
							disabled={data.notes.length === 0}
						>
							Generate summary
						</button>
					</form>
				</div>
				<p class="mt-4 text-sm leading-6 text-slate-400">
					{#if data.aiConfigured}
						The summary is generated server-side and falls back gracefully if OpenRouter does not return a usable result.
					{:else}
						OpenRouter is not configured, so summary generation falls back to a local summary.
					{/if}
				</p>
			</section>
		</div>

		{#if data.loadError}
			<div class="status-danger rounded-[1.75rem] px-4 py-3 text-sm leading-6">
				{data.loadError}
			</div>
		{/if}

		{#if summaryError}
			<div class="status-danger rounded-[1.75rem] px-4 py-3 text-sm leading-6">
				{summaryError}
			</div>
		{/if}

		{#if summaryText}
			<section class={`rounded-[1.75rem] p-5 sm:p-6 ${summaryMode === 'generated' ? 'shell-card-soft' : 'status-warning'}`}>
				<div class="flex flex-wrap items-start justify-between gap-4">
					<div class="space-y-2">
						<p class="eyebrow-pill">Month summary</p>
						<h2 class="text-2xl font-semibold text-white">
							{selectedMonthLabel} {data.selectedYear}
						</h2>
					</div>

					<span class={`tag-chip ${summaryMode === 'generated' ? 'status-success' : 'status-warning'}`}>
						{summaryMode === 'generated' ? 'AI summary' : 'Fallback summary'}
					</span>
				</div>

				<p class="mt-5 text-sm leading-7 text-slate-100">{summaryText}</p>

				{#if summaryMode !== 'generated' && (summaryErrorCode || summaryErrorHint)}
					<p class="mt-4 text-sm leading-6 text-slate-200">
						<strong>Error {summaryErrorCode ?? 'UNKNOWN'}:</strong>
						{' '}
						{summaryErrorHint ?? 'A local summary was used because the AI response was not usable.'}
					</p>
				{/if}
			</section>
		{/if}

		{#if !data.loadError && data.notes.length === 0}
			<section class="empty-state rounded-[1.75rem] p-8 text-center sm:p-10">
				<h2 class="text-xl font-semibold text-white">No notes in this month</h2>
				<p class="mx-auto mt-2 max-w-xl text-sm leading-6 text-slate-300">
					Try a different month or create a new note to start filling this overview.
				</p>
			</section>
		{:else if !data.loadError}
			<section class="grid gap-4 lg:grid-cols-2">
				{#each data.notes as note}
					<article class="shell-card-soft note-card rounded-[1.75rem] p-5">
						<div class="space-y-2">
							<h3 class="text-lg font-semibold text-white">{note.title}</h3>
							<p class="text-sm text-slate-400">
								{new Date(note.createdAt).toLocaleDateString(undefined, {
									day: '2-digit',
									month: 'short',
									year: 'numeric'
								})}
							</p>
						</div>

						<div class="mt-5 flex flex-wrap gap-2">
							{#if note.tags.length > 0}
								{#each note.tags as tag}
									<span class="tag-chip">
										{tag}
									</span>
								{/each}
							{:else}
								<span class="tag-chip muted-chip">
									No tags
								</span>
							{/if}
						</div>

						<div class="note-card-footer">
							<a
								class="btn btn-secondary"
								href={`/notes/${note.id}`}
							>
								Open / Edit
							</a>
						</div>
					</article>
				{/each}
			</section>
		{/if}
	</div>
</PagePlaceholder>
