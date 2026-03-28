<script lang="ts">
	import PagePlaceholder from '$lib/components/PagePlaceholder.svelte';
	import type { PageData } from './$types';

	let { data } = $props<{ data: PageData }>();
</script>

<PagePlaceholder
	eyebrow="Route /dashboard"
	title="Dashboard"
	description="See the newest notes for the current signed-in user and jump directly into creating, reviewing, or editing."
>
	<div class="space-y-6">
		<div class="grid gap-4 2xl:grid-cols-[1.28fr_0.72fr]">
			<section class="shell-card-soft rounded-[1.75rem] p-5 sm:p-6">
				<div class="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
					<div class="space-y-2">
						<p class="eyebrow-pill">Overview</p>
						<h2 class="text-2xl font-semibold text-white">Newest notes</h2>
						<p class="max-w-2xl text-sm leading-6 text-slate-300">
							Only notes belonging to the signed-in user are shown here, sorted by creation date.
						</p>
					</div>

					<div class="toolbar-row sm:flex-nowrap">
						<a
							class="btn btn-primary"
							href="/notes/new"
						>
							Create note
						</a>
						<a
							class="btn btn-secondary"
							href="/search"
						>
							Search notes
						</a>
					</div>
				</div>
			</section>

			<section class="shell-card-soft metric-card rounded-[1.75rem] p-5 sm:p-6">
				<p class="text-sm font-medium text-slate-400">Current notes</p>
				<p class="page-title mt-3 text-3xl font-semibold text-white">{data.notes.length}</p>
				<p class="mt-2 text-sm leading-6 text-slate-300">
					Your dashboard keeps the newest entries visible first, so recent work is always easy to reopen.
				</p>
			</section>
		</div>

		{#if data.loadError}
			<div class="status-danger rounded-[1.75rem] px-4 py-3 text-sm leading-6">
				{data.loadError}
			</div>
		{:else if data.notes.length === 0}
			<section class="empty-state rounded-[1.75rem] p-8 text-center sm:p-10">
				<h2 class="text-xl font-semibold text-white">No notes yet</h2>
				<p class="mx-auto mt-2 max-w-xl text-sm leading-6 text-slate-300">
					Start with your first note and it will show up here immediately with quick access to editing
					and reviewing.
				</p>
				<div class="mt-6">
					<a
						class="btn btn-primary"
						href="/notes/new"
					>
						Create your first note
					</a>
				</div>
			</section>
		{:else}
			<section class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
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
