# Code Review Report - Minor Observations

## TL;DR Summary

- The codebase is in solid MVP shape after the recent hardening work.
- The main remaining minor issues are around UX correctness, some duplicated logic, and a small amount of dead code that can be removed.

## Detailed Findings

### Correctness & UX

#### 1. The note detail success/error banner still trusts query-string state

- Files:
  - `src/routes/notes/[id]/+page.server.ts:34-40`
  - `src/routes/notes/[id]/+page.svelte:21-57`
- Why it is an issue:
  - A user can manually edit the URL and make the page display a fake "generated", "fallback", or arbitrary AI error state.
  - This does not break authorization, but it makes flash messaging less trustworthy than it should be.
- Concrete fix example:

```ts
cookies.set(
	'note_flash',
	JSON.stringify({ aiMode, aiErrorCode, aiErrorHint }),
	{ path: '/', httpOnly: true, sameSite: 'lax', maxAge: 10 }
);

redirect(303, `/notes/${createdNote.id}`);
```

### Date & Time Handling

#### 2. Search date filtering still uses UTC boundaries instead of local calendar days

- File: `src/routes/search/+page.server.ts:27-34`
- Why it is an issue:
  - The HTML date input is perceived as a local date selection.
  - The backend interprets it as UTC midnight.
  - Users close to timezone boundaries can see off-by-one-day results.
- Concrete fix example:

```ts
function buildLocalDateRange(dateValue: string, offsetMinutes: number) {
	const localStart = new Date(`${dateValue}T00:00:00`);
	const start = new Date(localStart.getTime() - offsetMinutes * 60_000);
	const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);

	return { start: start.toISOString(), end: end.toISOString() };
}
```

### Maintainability

#### 3. AI failure mapping is duplicated

- Files:
  - `src/lib/server/ai.ts:223-264`
  - `src/routes/notes/new/+page.server.ts:26-72`
- Why it is an issue:
  - The same AI error-to-message mapping now exists in both the shared AI module and the note-create action.
  - That duplication makes message drift likely over time.
- Concrete fix example:

```ts
import { describeAiFailure } from '$lib/server/ai';

// ...
} catch (generationError) {
	console.error('AI title and tag generation failed:', generationError);
	aiFailure = describeAiFailure(generationError);
}
```

#### 4. `createLoadSupabaseClient` is now dead code

- File: `src/lib/supabase/server.ts:31-45`
- Why it is an issue:
  - After the layout hardening, the app no longer reconstructs a Supabase client from serialized cookie snapshots.
  - Leaving the helper in place is not harmful, but it adds mental overhead and suggests a code path that no longer exists.
- Concrete fix example:

```ts
// Remove createLoadSupabaseClient entirely if it is no longer used anywhere.
```
