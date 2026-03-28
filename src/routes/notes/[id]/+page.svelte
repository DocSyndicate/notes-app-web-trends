<script lang="ts">
	import PagePlaceholder from '$lib/components/PagePlaceholder.svelte';
	import type { ActionData, PageData } from './$types';

	let { data, form } = $props<{
		data: PageData;
		form?: ActionData;
	}>();

	let values = $derived(form?.values ?? data.values);
	let fieldErrors = $derived(form?.fieldErrors ?? {});
</script>

<PagePlaceholder
	eyebrow="Route /notes/[id]"
	title="Edit note"
	description="Update the note content, tags, and title in a focused editing view scoped to the current signed-in user."
>
	<div class="grid gap-6 xl:grid-cols-[1.18fr_0.82fr]">
		<div class="space-y-6">
			{#if data.justCreated}
				<div
					class={`rounded-[1.75rem] px-4 py-3 text-sm leading-6 ${
						data.aiMode === 'generated'
							? 'status-success'
							: 'status-warning'
					}`}
				>
					{#if data.aiMode === 'generated'}
						The note was saved with AI support. Review the generated title and tags below.
					{:else if data.aiMode === 'fallback'}
						<p>
							The note was saved, but AI generation fell back to local values.
						</p>
						{#if data.aiErrorCode || data.aiErrorHint}
							<p class="mt-2">
								<strong>Error {data.aiErrorCode ?? 'UNKNOWN'}:</strong>
								{' '}
								{data.aiErrorHint ?? 'The AI result was not usable, so fallback values were kept.'}
							</p>
						{/if}
					{:else if data.aiMode === 'unavailable'}
						<p>
							The note was saved while AI support was unavailable. Local fallback values were used for
							generated fields.
						</p>
						{#if data.aiErrorCode || data.aiErrorHint}
							<p class="mt-2">
								<strong>Error {data.aiErrorCode ?? 'UNKNOWN'}:</strong>
								{' '}
								{data.aiErrorHint}
							</p>
						{/if}
					{:else}
						The note was saved. Review the current title and tags below.
					{/if}
				</div>
			{/if}

			{#if form?.message}
				<div class="status-danger rounded-[1.75rem] px-4 py-3 text-sm leading-6">
					{form.message}
				</div>
			{/if}

			<section class="shell-card-soft rounded-[1.75rem] p-5 sm:p-6">
				<div class="space-y-2">
					<p class="eyebrow-pill">Editor</p>
					<h2 class="text-2xl font-semibold text-white">Adjust the note details</h2>
					<p class="max-w-2xl text-sm leading-6 text-slate-300">
						Edit the stored title, tags, and content. Changes are saved server-side for the current
						user only.
					</p>
				</div>

				<form method="POST" class="mt-6 grid gap-5">
					<label class="grid gap-2">
						<span class="text-sm font-medium text-slate-200">Title</span>
						<input
							class={`field-input rounded-2xl px-4 py-3 text-slate-100 ${
								fieldErrors.title ? 'border-rose-400/40' : 'border-white/10'
							}`}
							type="text"
							name="title"
							placeholder="Add a short title"
							value={values.title}
							required
						/>
						{#if fieldErrors.title}
							<p class="text-sm text-rose-200">{fieldErrors.title}</p>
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
						<p class="text-sm text-slate-400">Tags are saved as a text array after comma splitting.</p>
					</label>

					<label class="grid gap-2">
						<span class="text-sm font-medium text-slate-200">Content</span>
						<textarea
							class={`field-input min-h-72 rounded-[1.5rem] px-4 py-3 text-slate-100 ${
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

					<div class="flex flex-col gap-3 pt-2 sm:flex-row sm:flex-wrap">
						<button
							class="btn btn-primary w-full sm:w-auto"
							type="submit"
							formaction="?/update"
						>
							Save changes
						</button>
						<a
							class="btn btn-secondary w-full sm:w-auto"
							href="/dashboard"
						>
							Back to dashboard
						</a>
						<button
							class="btn btn-danger w-full sm:w-auto"
							type="submit"
							formaction="?/delete"
						>
							Delete note
						</button>
					</div>
				</form>
			</section>
		</div>

		<aside class="space-y-6">
			<section class="shell-card-soft rounded-[1.75rem] p-5 sm:p-6">
				<h2 class="text-lg font-semibold text-white">Metadata</h2>
				<div class="mt-4 space-y-3">
					<div class="info-card rounded-[1.5rem] p-4">
						<p class="text-sm text-slate-400">Created</p>
						<p class="mt-2 font-medium text-white">{new Date(data.note.createdAt).toLocaleString()}</p>
					</div>

					<div class="info-card rounded-[1.5rem] p-4">
						<p class="text-sm text-slate-400">Last update</p>
						<p class="mt-2 font-medium text-white">{new Date(data.note.updatedAt).toLocaleString()}</p>
					</div>

					<div class="info-card rounded-[1.5rem] p-4">
						<p class="text-sm text-slate-400">Note ID</p>
						<p class="mt-2 break-all font-medium text-white">{data.note.id}</p>
					</div>
				</div>
			</section>

			<section class="shell-card-soft rounded-[1.75rem] p-5 sm:p-6">
				<h2 class="text-lg font-semibold text-white">Ownership and safety</h2>
				<ul class="mt-4 space-y-3 text-sm leading-6 text-slate-300">
					<li class="info-card rounded-[1.5rem] px-4 py-3">
						Server-side load and actions always scope the note to the current signed-in user.
					</li>
					<li class="info-card rounded-[1.5rem] px-4 py-3">
						Supabase RLS also blocks cross-user access at the database layer.
					</li>
				</ul>
			</section>
		</aside>
	</div>
</PagePlaceholder>
