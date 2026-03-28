<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		eyebrow = 'Route scaffold',
		title,
		description,
		children
	} = $props<{
		eyebrow?: string;
		title: string;
		description: string;
		children?: Snippet;
	}>();
</script>

<section class="space-y-5 sm:space-y-6">
	<div class="shell-card rounded-[2rem] p-6 sm:p-8">
		<p class="eyebrow-pill">{eyebrow}</p>
		<h1 class="page-title mt-4 text-3xl font-semibold text-white sm:text-[2.65rem]">{title}</h1>
		<p class="mt-3 max-w-2xl text-base leading-7 text-slate-300">{description}</p>
	</div>

	{#if children}
		<div class="shell-card-soft rounded-[2rem] p-4 sm:p-6">
			{@render children()}
		</div>
	{/if}
</section>
