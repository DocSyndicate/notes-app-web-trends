<script lang="ts">
	import PagePlaceholder from '$lib/components/PagePlaceholder.svelte';
	import type { PageData } from './$types';

	let { data } = $props<{ data: PageData }>();

	let hasActiveFilters = $derived(
		Boolean(data.filters.freeText || data.filters.tag || data.filters.dateFrom || data.filters.dateTo)
	);
	let activeFilterCount = $derived(
		[data.filters.freeText, data.filters.tag, data.filters.dateFrom, data.filters.dateTo].filter(Boolean)
			.length
	);
</script>

<PagePlaceholder
	eyebrow="Route /search"
	title="Search"
	description="Search your own notes by text, tags, and creation date with a simple, robust server-side filter flow."
>
	<div class="space-y-6">
		<div class="grid gap-4 xl:grid-cols-[1.18fr_0.82fr]">
			<form
				method="GET"
				class="shell-card-soft rounded-[1.75rem] p-5 sm:p-6"
			>
				<div class="space-y-2">
					<p class="eyebrow-pill">Search filters</p>
					<h2 class="text-2xl font-semibold text-white">Find matching notes</h2>
					<p class="text-sm leading-6 text-slate-300">
						Use a free-text query, tag, and optional date range. Results only include notes from the
						current signed-in user.
					</p>
				</div>

				<div class="mt-6 grid gap-4 md:grid-cols-2">
					<label class="grid gap-2 md:col-span-2">
						<span class="text-sm font-medium text-slate-200">Free text</span>
						<input
							class="field-input rounded-2xl px-4 py-3 text-slate-100"
							name="q"
							type="search"
							value={data.filters.freeText}
							placeholder="Search in title, content, or tags"
						/>
					</label>

					<label class="grid gap-2">
						<span class="text-sm font-medium text-slate-200">Tag</span>
						<input
							class="field-input rounded-2xl px-4 py-3 text-slate-100"
							name="tag"
							type="text"
							value={data.filters.tag}
							placeholder="e.g. ideas"
						/>
					</label>

					<div class="grid gap-4 sm:grid-cols-2">
						<label class="grid gap-2">
							<span class="text-sm font-medium text-slate-200">Date from</span>
							<input
								class="field-input rounded-2xl px-4 py-3 text-slate-100"
								name="from"
								type="date"
								value={data.filters.dateFrom}
							/>
						</label>

						<label class="grid gap-2">
							<span class="text-sm font-medium text-slate-200">Date to</span>
							<input
								class="field-input rounded-2xl px-4 py-3 text-slate-100"
								name="to"
								type="date"
								value={data.filters.dateTo}
							/>
						</label>
					</div>
				</div>

				<div class="mt-6 flex flex-col gap-3 sm:flex-row">
					<button
						class="btn btn-primary w-full sm:w-auto"
						type="submit"
					>
						Search
					</button>

					<a
						class="btn btn-secondary w-full sm:w-auto"
						href="/search"
					>
						Reset
					</a>
				</div>
			</form>

			<section class="shell-card-soft metric-card rounded-[1.75rem] p-5 sm:p-6">
				<p class="text-sm font-medium text-slate-400">Results summary</p>
				<h2 class="page-title mt-3 text-2xl font-semibold text-white">
					{data.notes.length} {data.notes.length === 1 ? 'match' : 'matches'}
				</h2>
				<p class="mt-2 text-sm leading-6 text-slate-300">
					{activeFilterCount} {activeFilterCount === 1 ? 'active filter' : 'active filters'} applied.
				</p>
				<div class="mt-5 flex flex-wrap gap-3">
					<a
						class="btn btn-primary"
						href="/notes/new"
					>
						New note
					</a>
					<a
						class="btn btn-secondary"
						href="/month"
					>
						Open month view
					</a>
				</div>
			</section>
		</div>

		{#if data.filterError}
			<div class="status-warning rounded-[1.75rem] px-4 py-3 text-sm leading-6">
				{data.filterError}
			</div>
		{:else if data.loadError}
			<div class="status-danger rounded-[1.75rem] px-4 py-3 text-sm leading-6">
				{data.loadError}
			</div>
		{:else if data.notes.length === 0}
			<section class="empty-state rounded-[1.75rem] p-8 text-center sm:p-10">
				<h2 class="text-xl font-semibold text-white">No matching notes</h2>
				<p class="mx-auto mt-2 max-w-xl text-sm leading-6 text-slate-300">
					{#if hasActiveFilters}
						Try a broader free-text query, a different tag, or a wider date range.
					{:else}
						Start searching with a keyword, tag, or date range to find your notes.
					{/if}
				</p>
			</section>
		{:else}
			<section class="grid gap-4 lg:grid-cols-2">
				{#each data.notes as note}
					<article class="shell-card-soft note-card rounded-[1.75rem] p-5">
						<div class="flex items-start justify-between gap-4">
							<div class="space-y-2">
								<h3 class="text-lg font-semibold text-white">{note.title}</h3>
								<p class="text-sm leading-6 text-slate-300">{note.excerpt}</p>
							</div>

							<span class="tag-chip shrink-0">
								{new Date(note.createdAt).toLocaleDateString(undefined, {
									day: '2-digit',
									month: 'short',
									year: 'numeric'
								})}
							</span>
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
