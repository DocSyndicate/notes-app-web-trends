<script lang="ts">
	import { primaryNavigation } from '$lib/config/navigation';

	const stack = [
		{ name: 'Frontend', value: 'SvelteKit + TypeScript' },
		{ name: 'Styling', value: 'Tailwind CSS' },
		{ name: 'Backend', value: 'Supabase' },
		{ name: 'Database', value: 'PostgreSQL via Supabase' },
		{ name: 'AI', value: 'OpenRouter API' }
	];

	const setupSteps = [
		'Add project credentials to .env.',
		'Sign in with Supabase auth and keep protected routes behind the session.',
		'Replace placeholder views with real note data.',
		'Integrate OpenRouter for summaries, tagging, or semantic search.'
	];
</script>

<section class="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
	<div class="shell-card space-y-6 rounded-[2rem] p-6 sm:p-8">
		<div class="space-y-3">
			<p class="eyebrow-pill">Project scaffold</p>
			<h1 class="page-title max-w-2xl text-4xl font-semibold text-white sm:text-5xl">
				Smart Notes starter for a fast, clean demo.
			</h1>
			<p class="max-w-2xl text-base leading-7 text-slate-300">
				The core flows are already in place: authentication, note management, monthly review,
				search, and server-side AI support. This starter stays light, responsive, and easy to
				extend during a hackathon.
			</p>
		</div>

		<div class="grid gap-4 md:grid-cols-2">
			{#each primaryNavigation.filter((item) => item.href !== '/') as item}
				<a
					class="shell-card-soft nav-card rounded-[1.75rem] p-5"
					href={item.href}
				>
					<p class="text-sm font-medium text-brand-200">{item.label}</p>
					<p class="mt-2 text-sm leading-6 text-slate-300">{item.description}</p>
				</a>
			{/each}
		</div>
	</div>

	<div class="space-y-6">
		<section class="shell-card-soft rounded-[2rem] p-6">
			<h2 class="text-lg font-semibold text-white">Stack overview</h2>
			<div class="mt-4 space-y-3">
				{#each stack as item}
					<div class="info-card stack-card rounded-[1.5rem] p-4">
						<p class="text-sm text-slate-400">{item.name}</p>
						<p class="mt-1 font-medium text-slate-100">{item.value}</p>
					</div>
				{/each}
			</div>
		</section>

		<section class="shell-card-soft rounded-[2rem] p-6">
			<h2 class="text-lg font-semibold text-white">Suggested next steps</h2>
			<ul class="mt-4 space-y-3 text-sm leading-6 text-slate-300">
				{#each setupSteps as step}
					<li class="info-card stack-card rounded-[1.5rem] px-4 py-3">{step}</li>
				{/each}
			</ul>
		</section>
	</div>
</section>
