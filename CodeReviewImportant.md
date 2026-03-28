# Code Review Report - Important issues

## TL;DR Summary

- No critical security vulnerabilities found after the recent hardening pass.
- The biggest remaining risks are architectural: several note flows still load unbounded datasets and do free-text filtering in application code instead of in PostgreSQL.
- The monthly AI summary can still grow expensive because prompt size scales with the number and size of notes in the selected month.
- The new rate limiting is a good first step for a demo or single instance, but it is only process-local and should not be treated as production-grade protection.

## Detailed Findings

### Security Vulnerabilities

No critical security vulnerabilities found.

### Critical Logical Errors

No critical logical errors found.

### Architecture & Refactoring

#### 1. Dashboard and search still read unbounded note sets

- Files:
  - `src/routes/dashboard/+page.server.ts:12-16`
  - `src/routes/search/+page.server.ts:103-129`
  - `src/routes/month/+page.server.ts:38-53`
- Why it is an issue:
  - The dashboard loads every note for the current user even though it only presents a "newest notes" overview.
  - Search first loads the whole candidate set and then performs free-text matching in Node.js with `.filter(...)`.
  - The month view also loads all notes for a month without a hard cap.
  - This will become the main performance bottleneck as note volume grows and will also increase memory pressure and response time.
- Concrete fix example:

```ts
const DASHBOARD_LIMIT = 20;

const { data: rows, error } = await locals.supabase
	.from('notes')
	.select('id, user_id, title, content, tags, created_at, updated_at')
	.eq('user_id', user.id)
	.order('created_at', { ascending: false })
	.range(0, DASHBOARD_LIMIT - 1);
```

```ts
let query = locals.supabase
	.from('notes')
	.select('id, user_id, title, content, tags, created_at, updated_at')
	.eq('user_id', user.id)
	.order('created_at', { ascending: false })
	.range(0, 99);

if (filters.freeText) {
	query = query.or(
		`title.ilike.%${filters.freeText}%,content.ilike.%${filters.freeText}%`
	);
}
```

#### 2. Monthly AI prompts should cap note count and per-note content more aggressively

- Files:
  - `src/lib/server/ai.ts:543-545`
  - `src/lib/server/ai.ts:523-531`
  - `src/routes/month/+page.server.ts:140-149`
- Why it is an issue:
  - The monthly summary serializes every fetched note into one prompt.
  - Individual note content is truncated, but the total number of notes is not capped before prompt construction.
  - As a result, a large month can create unnecessarily expensive or brittle AI requests.
- Concrete fix example:

```ts
function buildMonthSummaryPrompt(notes: NoteRecord[], month: number, year: number): string {
	const promptNotes = notes.slice(0, 25);

	const serializedNotes = promptNotes
		.map((note, index) => {
			const compactContent = truncateSummary(note.content.replace(/\s+/g, ' ').slice(0, 800));

			return [
				`Note ${index + 1}:`,
				`Title: ${note.title}`,
				`Tags: ${note.tags.join(', ') || 'none'}`,
				`Created at: ${note.createdAt}`,
				`Content: ${compactContent}`
			].join('\n');
		})
		.join('\n\n');

	// ...
}
```

#### 3. Rate limiting is process-local and should be replaced before multi-instance deployment

- File: `src/lib/server/rate-limit.ts:1-53`
- Why it is an issue:
  - The current limiter uses an in-memory `Map`.
  - It works for local development and a single-process demo, but it does not synchronize across multiple Node instances or serverless invocations.
  - In a scaled deployment, different instances would each maintain their own counters, which weakens the protection significantly.
- Concrete fix example:

```ts
// Example direction: back the limiter with Redis or a database table
await redis.multi()
	.incr(key)
	.expire(key, Math.ceil(windowMs / 1000), 'NX')
	.exec();
```

#### 4. Centralize note querying to reduce drift between routes

- Files:
  - `src/routes/dashboard/+page.server.ts:12-16`
  - `src/routes/search/+page.server.ts:103-117`
  - `src/routes/month/+page.server.ts:38-53`
  - `src/routes/notes/[id]/+page.server.ts:17-22`
- Why it is an issue:
  - Projection fields and ownership filters are repeated across multiple routes.
  - As the schema evolves, this duplication increases the chance that one route forgets a field, a limit, or an ownership constraint.
- Concrete fix example:

```ts
// src/lib/server/note-repository.ts
export function baseUserNotesQuery(supabase: ServerSupabaseClient, userId: string) {
	return supabase
		.from('notes')
		.select('id, user_id, title, content, tags, created_at, updated_at')
		.eq('user_id', userId);
}
```
