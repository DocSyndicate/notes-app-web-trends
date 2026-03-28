<script lang="ts">
	import type { ActionData, PageData } from './$types';

	let { data, form } = $props<{
		data: PageData;
		form?: ActionData;
	}>();
</script>

<section class="grid gap-6 xl:grid-cols-[1.12fr_0.88fr]">
	<div class="shell-card space-y-6 rounded-[2rem] p-6 sm:p-8">
		<div class="space-y-3">
			<span class="eyebrow-pill">
				Protected access
			</span>
			<h1 class="page-title text-4xl font-semibold text-white sm:text-5xl">Sign in to Smart Notes</h1>
			<p class="max-w-2xl text-base leading-7 text-slate-300">
				Use a simple email and password flow for the demo. Registration stays on the same page so
				you can get from setup to working notes with minimal friction.
			</p>
		</div>

		{#if form?.message}
			<div
				class={`rounded-3xl px-4 py-3 text-sm leading-6 ${
					form.success
						? 'status-success'
						: 'status-danger'
				}`}
			>
				{form.message}
			</div>
		{/if}

		{#if !data.supabaseConfigured}
			<div class="status-warning rounded-3xl px-4 py-3 text-sm leading-6">
				Supabase auth is not configured yet. Add `PUBLIC_SUPABASE_URL` and
				`PUBLIC_SUPABASE_PUBLISHABLE_KEY` to your `.env` file before using this form.
			</div>
		{/if}

		<form method="POST" class="grid gap-5">
			<input type="hidden" name="redirectTo" value={form?.redirectTo ?? data.redirectTo} />

			<label class="grid gap-2">
				<span class="text-sm font-medium text-slate-200">Email</span>
				<input
					class="field-input rounded-2xl px-4 py-3 text-slate-100 ring-0 placeholder:text-slate-500"
					type="email"
					name="email"
					autocomplete="email"
					placeholder="alex@example.com"
					value={form?.email ?? ''}
					required
				/>
			</label>

			<label class="grid gap-2">
				<span class="text-sm font-medium text-slate-200">Password</span>
				<input
					class="field-input rounded-2xl px-4 py-3 text-slate-100 ring-0 placeholder:text-slate-500"
					type="password"
					name="password"
					autocomplete="current-password"
					placeholder="Enter your password"
					required
				/>
			</label>

			<div class="flex flex-col gap-3 pt-2 sm:flex-row">
				<button
					class="btn btn-primary w-full disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
					type="submit"
					formaction="?/login"
					disabled={!data.supabaseConfigured}
				>
					Sign in
				</button>
				<button
					class="btn btn-secondary w-full disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
					type="submit"
					formaction="?/register"
					disabled={!data.supabaseConfigured}
				>
					Create account
				</button>
			</div>
		</form>
	</div>

	<aside class="space-y-6">
		<section class="shell-card-soft rounded-[2rem] p-6">
			<h2 class="text-lg font-semibold text-white">Auth flow</h2>
			<ul class="mt-4 space-y-3 text-sm leading-6 text-slate-300">
				<li class="info-card rounded-[1.5rem] px-4 py-3">
					Protected routes redirect unauthenticated users to `/login`.
				</li>
				<li class="info-card rounded-[1.5rem] px-4 py-3">
					Successful sign-in redirects to the originally requested route or `/dashboard`.
				</li>
				<li class="info-card rounded-[1.5rem] px-4 py-3">
					Registration uses the same form and keeps the implementation intentionally minimal.
				</li>
			</ul>
		</section>

		<section class="shell-card-soft rounded-[2rem] p-6">
			<p class="text-sm font-medium text-slate-100">Redirect target</p>
			<p class="mt-2 text-sm leading-6 text-slate-300">
				{form?.redirectTo ?? data.redirectTo}
			</p>
		</section>

		<section class="shell-card-soft rounded-[2rem] p-6">
			<p class="text-sm font-medium text-slate-100">Registration note</p>
			<p class="mt-2 text-sm leading-6 text-slate-300">
				If email confirmation is enabled in Supabase, a newly created account may need to be
				confirmed before the first login succeeds.
			</p>
		</section>
	</aside>
</section>
