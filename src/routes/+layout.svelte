<script lang="ts">
	import type { Snippet } from 'svelte';
	import { invalidate } from '$app/navigation';
	import { page } from '$app/state';
	import favicon from '$lib/assets/favicon.svg';
	import { primaryNavigation } from '$lib/config/navigation';
	import type { AuthChangeEvent, Session } from '@supabase/supabase-js';
	import { onMount } from 'svelte';
	import type { LayoutData } from './$types';
	import '../app.css';

	let { data, children } = $props<{
		data: LayoutData;
		children: Snippet;
	}>();

	let supabase = $derived(data.supabase);
	let user = $derived(data.user);
	let sessionExpiresAt = $derived(data.sessionExpiresAt);
	let supabaseConfigured = $derived(data.supabaseConfigured);
	let navigationItems = $derived(
		user ? primaryNavigation.filter((item) => item.href !== '/login') : primaryNavigation
	);

	onMount(() => {
		if (!supabase) {
			return;
		}

		const { data: listener } = supabase.auth.onAuthStateChange(
			(event: AuthChangeEvent, nextSession: Session | null) => {
				if (event === 'INITIAL_SESSION') {
					return;
				}

				if (nextSession?.expires_at !== sessionExpiresAt) {
					invalidate('supabase:auth');
				}
			}
		);

		return () => listener.subscription.unsubscribe();
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>Smart Notes</title>
	<meta
		name="description"
		content="Minimal SvelteKit scaffold for a Smart Notes app powered by Supabase and OpenRouter."
	/>
</svelte:head>

<div class="min-h-screen">
	<div class="mx-auto flex min-h-screen max-w-[92rem] flex-col px-4 py-4 sm:px-6 sm:py-6 lg:px-8">
		<header class="shell-card rounded-[2rem] p-4 sm:p-5">
			<div class="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
				<div class="space-y-3">
					<span class="eyebrow-pill">
						Hackathon-ready starter
					</span>

					<div class="space-y-2">
						<a class="page-title text-[1.35rem] font-semibold text-white sm:text-[1.7rem]" href="/">Smart Notes</a>
						<p class="max-w-3xl text-sm leading-6 text-slate-300 sm:text-[15px]">
							Clean notes app shell with auth, CRUD, search, month view, and server-side AI support.
						</p>
					</div>

					<div class="flex flex-wrap items-center gap-2 pt-1 text-xs">
						{#if supabaseConfigured}
							<span class="tag-chip status-success">
								Supabase configured
							</span>
							{#if user?.email}
								<span class="tag-chip">
									{user.email}
								</span>
							{:else if sessionExpiresAt}
								<span class="tag-chip">
									Session detected
								</span>
							{:else}
								<span class="tag-chip muted-chip">
									Auth ready, no active session
								</span>
							{/if}
						{:else}
							<span class="tag-chip status-warning">
								Supabase placeholders active until `.env` is filled
							</span>
						{/if}
					</div>
				</div>

				<div class="w-full xl:flex xl:justify-end">
					<div class="toolbar-row md:flex-nowrap xl:justify-end">
						<nav class="contents" aria-label="Primary navigation">
							{#each navigationItems as item}
								{@const isActive =
									page.url.pathname === item.href ||
									(item.href !== '/' && page.url.pathname.startsWith(`${item.href}/`))}

								<a
									class={`btn ${
										isActive
											? 'btn-primary'
											: 'btn-secondary'
									}`}
									href={item.href}
								>
									{item.label}
								</a>
							{/each}
						</nav>

						{#if user}
							<form method="POST" action="/auth/signout">
								<button
									class="btn btn-secondary"
									type="submit"
								>
									Sign out
								</button>
							</form>
						{:else}
							<a
								class="btn btn-primary"
								href="/login"
							>
								Sign in
							</a>
						{/if}
					</div>
				</div>
			</div>
		</header>

		<main class="flex-1 py-6 sm:py-8">
			{@render children()}
		</main>

		<footer class="mt-2 border-t border-white/10 pt-4 text-sm text-slate-400">
			Built with SvelteKit, Tailwind CSS, Supabase, PostgreSQL, and OpenRouter.
		</footer>
	</div>
</div>
