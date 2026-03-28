import { env as privateEnv } from '$env/dynamic/private';
import { dev } from '$app/environment';
import type { NoteRecord } from '$lib/types/note';

const DEFAULT_OPENROUTER_BASE_URL = 'https://openrouter.ai/api/v1';
const DEFAULT_OPENROUTER_MODEL = 'openai/gpt-4o-mini';
const DEFAULT_OPENROUTER_TIMEOUT_MS = 30_000;
const MIN_OPENROUTER_TIMEOUT_MS = 5_000;
const MAX_OPENROUTER_TIMEOUT_MS = 120_000;
const AI_GENERATION_MAX_ATTEMPTS = 2;
const AI_GENERATION_RETRY_DELAY_MS = 1_500;
const MAX_TITLE_LENGTH = 80;
const MAX_MONTH_SUMMARY_LENGTH = 700;
const MIN_TAG_COUNT = 3;
const MAX_TAG_COUNT = 5;
const FALLBACK_TAGS = ['note', 'draft', 'general'];
const TAG_STOP_WORDS = new Set([
	'the',
	'and',
	'for',
	'with',
	'that',
	'this',
	'from',
	'into',
	'about',
	'your',
	'you',
	'are',
	'was',
	'were',
	'have',
	'has',
	'had',
	'not',
	'but',
	'can',
	'will',
	'just',
	'than',
	'then',
	'they',
	'them',
	'their',
	'und',
	'der',
	'die',
	'das',
	'eine',
	'einer',
	'einem',
	'einen',
	'oder',
	'aber',
	'nicht',
	'ist',
	'sind',
	'war',
	'mit',
	'von',
	'den',
	'dem',
	'des',
	'bei',
	'auch',
	'noch'
]);

type OpenRouterResponse = {
	error?: {
		message?: string;
	};
	choices?: Array<{
		message?: {
			content?:
				| string
				| Array<{
						type?: string;
						text?: string;
				  }>;
		};
	}>;
};

type OpenRouterKeyResponse = {
	data?: {
		is_free_tier?: boolean;
		expires_at?: string | null;
		limit_remaining?: number | null;
		usage_daily?: number | null;
		usage_weekly?: number | null;
		usage_monthly?: number | null;
	};
	error?: {
		message?: string;
	};
};

type OpenRouterCreditsResponse = {
	data?: {
		total_credits?: number | null;
		total_usage?: number | null;
	};
	error?: {
		message?: string;
	};
};

type OpenRouterMessageContent =
	| string
	| Array<{
			type?: string;
			text?: string;
	  }>
	| undefined;

export type GeneratedTitleAndTags = {
	title: string;
	tags: string[];
};

export type OpenRouterRuntimeConfig = {
	baseUrl: string;
	model: string;
};

export type OpenRouterAccountStatus = {
	freeTier: boolean;
	expiresAt: string | null;
	limitRemaining: number | null;
	totalCredits: number | null;
	totalUsage: number | null;
	usageDaily: number | null;
	usageWeekly: number | null;
	usageMonthly: number | null;
};

type GenerationRequestMode = 'json_object' | 'prompt_only';

export type AiFailureDetails = {
	code: string;
	explanation: string;
};

export class AiGenerationError extends Error {
	code: 'invalid_input' | 'not_configured' | 'request_failed';
	status?: number;

	constructor(
		code: AiGenerationError['code'],
		message: string,
		options?: {
			cause?: unknown;
			status?: number;
		}
	) {
		super(message, options?.cause ? { cause: options.cause } : undefined);
		this.name = 'AiGenerationError';
		this.code = code;
		this.status = options?.status;
	}
}

function normalize(value: string | undefined): string | null {
	const trimmed = value?.trim();

	return trimmed ? trimmed : null;
}

function parseAllowedEmailList(value: string | undefined): string[] {
	return (value ?? '')
		.split(',')
		.map((entry) => entry.trim().toLowerCase())
		.filter(Boolean);
}

function requireApiKey(): string {
	const apiKey = normalize(privateEnv.OPENROUTER_API_KEY);

	if (!apiKey) {
		throw new AiGenerationError(
			'not_configured',
			'Missing OPENROUTER_API_KEY. Add the server-only API key in your .env file before enabling AI note suggestions.'
		);
	}

	return apiKey;
}

function getOpenRouterTimeoutMs(): number {
	const rawValue = normalize(privateEnv.OPENROUTER_TIMEOUT_MS);
	const parsed = Number.parseInt(rawValue ?? '', 10);

	if (
		Number.isNaN(parsed) ||
		parsed < MIN_OPENROUTER_TIMEOUT_MS ||
		parsed > MAX_OPENROUTER_TIMEOUT_MS
	) {
		return DEFAULT_OPENROUTER_TIMEOUT_MS;
	}

	return parsed;
}

export function isOpenRouterConfigured(): boolean {
	return Boolean(normalize(privateEnv.OPENROUTER_API_KEY));
}

export function canAccessOpenRouterStatus(email: string | null | undefined): boolean {
	if (dev) {
		return true;
	}

	const normalizedEmail = email?.trim().toLowerCase();

	if (!normalizedEmail) {
		return false;
	}

	const allowedEmails = parseAllowedEmailList(privateEnv.OPENROUTER_STATUS_ALLOWED_EMAILS);

	return allowedEmails.includes(normalizedEmail);
}

export function getOpenRouterRuntimeConfig(): OpenRouterRuntimeConfig {
	return {
		// Configure the API base URL here via OPENROUTER_BASE_URL in .env.
		baseUrl: normalize(privateEnv.OPENROUTER_BASE_URL) ?? DEFAULT_OPENROUTER_BASE_URL,
		// Configure the model identifier here via OPENROUTER_MODEL in .env.
		model: normalize(privateEnv.OPENROUTER_MODEL) ?? DEFAULT_OPENROUTER_MODEL
	};
}

export function describeAiFailure(error: unknown): AiFailureDetails {
	if (error instanceof AiGenerationError) {
		if (error.status === 429) {
			return {
				code: '429',
				explanation: 'OpenRouter or the selected free-model provider rate-limited the request.'
			};
		}

		if (
			error.status === 404 &&
			error.message.includes('No endpoints found that can handle the requested parameters')
		) {
			return {
				code: '404',
				explanation: 'The selected OpenRouter route had no compatible free endpoint for this request.'
			};
		}

		if (
			error.status === 400 &&
			error.message.includes('Reasoning is mandatory for this endpoint and cannot be disabled.')
		) {
			return {
				code: '400',
				explanation: 'The selected free endpoint required reasoning and rejected the stricter request.'
			};
		}

		if (error.code === 'not_configured') {
			return {
				code: 'NOT_CONFIGURED',
				explanation: 'OpenRouter was not configured, so local fallback values were used.'
			};
		}

		return {
			code: error.status ? String(error.status) : error.code.toUpperCase(),
			explanation: error.message
		};
	}

	return {
		code: 'UNKNOWN',
		explanation: 'The AI request failed for an unknown reason, so local fallback values were used.'
	};
}

function buildEndpoint(baseUrl: string): string {
	return new URL('chat/completions', `${baseUrl.replace(/\/+$/, '')}/`).toString();
}

function buildManagementEndpoint(baseUrl: string, path: 'key' | 'credits'): string {
	return new URL(path, `${baseUrl.replace(/\/+$/, '')}/`).toString();
}

function extractTextContent(content: OpenRouterMessageContent): string {
	if (typeof content === 'string') {
		return content;
	}

	if (Array.isArray(content)) {
		return content
			.map((part) => (typeof part?.text === 'string' ? part.text : ''))
			.join('')
			.trim();
	}

	return '';
}

function stripCodeFences(value: string): string {
	return value.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
}

function truncate(value: string, maxLength: number): string {
	if (value.length <= maxLength) {
		return value;
	}

	return `${value.slice(0, maxLength - 3).trimEnd()}...`;
}

function normalizeTags(rawTags: unknown): string[] {
	const rawList =
		typeof rawTags === 'string'
			? rawTags.split(',')
			: Array.isArray(rawTags)
				? rawTags
				: [];

	if (rawList.length === 0) {
		return [];
	}

	const seen = new Set<string>();

	return rawList
		.map((tag) => (typeof tag === 'string' ? tag.trim().toLowerCase() : ''))
		.filter((tag) => {
			if (!tag) {
				return false;
			}

			if (seen.has(tag)) {
				return false;
			}

			seen.add(tag);
			return true;
		})
		.slice(0, MAX_TAG_COUNT);
}

// OpenRouter should return JSON only, but we still recover from wrapper text or code fences.
function extractJsonCandidate(value: string): string {
	const stripped = stripCodeFences(value);
	const firstBrace = stripped.indexOf('{');
	const lastBrace = stripped.lastIndexOf('}');

	if (firstBrace !== -1 && lastBrace > firstBrace) {
		return stripped.slice(firstBrace, lastBrace + 1);
	}

	return stripped;
}

function safeParseJson(value: string): unknown | null {
	try {
		return JSON.parse(extractJsonCandidate(value));
	} catch {
		return null;
	}
}

function buildFallbackTitle(content: string): string {
	const normalized = content.trim().replace(/\s+/g, ' ');

	if (!normalized) {
		return 'Untitled note';
	}

	const firstSentence = normalized.split(/[.!?\n]/).find((part) => part.trim())?.trim() ?? normalized;

	return truncate(firstSentence, MAX_TITLE_LENGTH);
}

function buildFallbackTags(content: string): string[] {
	const counts = new Map<string, number>();
	const matches = content.toLowerCase().match(/\p{L}[\p{L}\p{N}-]*/gu) ?? [];

	for (const word of matches) {
		if (word.length < 3 || TAG_STOP_WORDS.has(word)) {
			continue;
		}

		counts.set(word, (counts.get(word) ?? 0) + 1);
	}

	const extractedTags = [...counts.entries()]
		.sort((left, right) => right[1] - left[1] || right[0].length - left[0].length)
		.map(([word]) => word)
		.slice(0, MAX_TAG_COUNT);

	for (const fallbackTag of FALLBACK_TAGS) {
		if (extractedTags.length >= MIN_TAG_COUNT) {
			break;
		}

		if (!extractedTags.includes(fallbackTag)) {
			extractedTags.push(fallbackTag);
		}
	}

	return extractedTags.slice(0, MAX_TAG_COUNT);
}

// Use a local heuristic fallback when the model returns malformed or incomplete JSON.
export function buildFallbackTitleAndTags(content: string): GeneratedTitleAndTags {
	return {
		title: buildFallbackTitle(content),
		tags: buildFallbackTags(content)
	};
}

function buildMonthLabel(month: number, year: number): string {
	return new Intl.DateTimeFormat('en-US', {
		month: 'long',
		year: 'numeric',
		timeZone: 'UTC'
	}).format(new Date(Date.UTC(year, month - 1, 1)));
}

function truncateSummary(value: string): string {
	const normalized = value.trim().replace(/\s+/g, ' ');

	if (normalized.length <= MAX_MONTH_SUMMARY_LENGTH) {
		return normalized;
	}

	return `${normalized.slice(0, MAX_MONTH_SUMMARY_LENGTH - 3).trimEnd()}...`;
}

function extractTopThemes(notes: NoteRecord[]): string[] {
	const counts = new Map<string, number>();

	for (const note of notes) {
		for (const tag of note.tags) {
			const normalized = tag.trim().toLowerCase();

			if (!normalized || TAG_STOP_WORDS.has(normalized)) {
				continue;
			}

			counts.set(normalized, (counts.get(normalized) ?? 0) + 1);
		}

		const words = note.content.toLowerCase().match(/\p{L}[\p{L}\p{N}-]*/gu) ?? [];

		for (const word of words) {
			if (word.length < 4 || TAG_STOP_WORDS.has(word)) {
				continue;
			}

			counts.set(word, (counts.get(word) ?? 0) + 1);
		}
	}

	return [...counts.entries()]
		.sort((left, right) => right[1] - left[1] || right[0].localeCompare(left[0]))
		.map(([value]) => value)
		.slice(0, 4);
}

export function buildFallbackMonthSummary(
	notes: NoteRecord[],
	month: number,
	year: number
): string {
	const monthLabel = buildMonthLabel(month, year);

	if (notes.length === 0) {
		return `No notes were created in ${monthLabel}, so there is nothing to summarize yet.`;
	}

	const topThemes = extractTopThemes(notes);
	const recentTitles = notes.slice(0, 3).map((note) => note.title).filter(Boolean);
	const firstSentence = `${monthLabel} includes ${notes.length} ${notes.length === 1 ? 'note' : 'notes'} in total.`;
	const secondSentence =
		topThemes.length > 0
			? `Recurring themes were ${topThemes.join(', ')}.`
			: 'The notes cover a mixed set of topics without one dominant theme.';
	const thirdSentence =
		recentTitles.length > 0
			? `Representative entries include ${recentTitles.map((title) => `"${title}"`).join(', ')}.`
			: 'The month contains short working notes rather than clearly named entries.';

	return truncateSummary([firstSentence, secondSentence, thirdSentence].join(' '));
}

function parseGeneratedPayload(
	rawContent: string,
	fallback: GeneratedTitleAndTags
): GeneratedTitleAndTags {
	const parsed = safeParseJson(rawContent);

	if (!parsed || typeof parsed !== 'object') {
		return fallback;
	}

	const title = 'title' in parsed ? parsed.title : null;
	const tags = 'tags' in parsed ? parsed.tags : null;
	const normalizedTitle = typeof title === 'string' ? title.trim() : '';
	const normalizedTags = normalizeTags(tags);

	return {
		title: normalizedTitle ? truncate(normalizedTitle, MAX_TITLE_LENGTH) : fallback.title,
		tags: normalizedTags.length >= MIN_TAG_COUNT ? normalizedTags : fallback.tags
	};
}

function parseMonthSummaryPayload(rawContent: string, fallback: string): string {
	const parsed = safeParseJson(rawContent);

	if (parsed && typeof parsed === 'object' && 'summary' in parsed) {
		const summary = typeof parsed.summary === 'string' ? truncateSummary(parsed.summary) : '';

		if (summary) {
			return summary;
		}
	}

	const stripped = truncateSummary(stripCodeFences(rawContent));

	return stripped || fallback;
}

function buildPrompt(content: string): string {
	return [
		'Generate metadata for a single personal note.',
		'Return only the structured output requested by the schema.',
		'Create one concise and descriptive title.',
		`Create between ${MIN_TAG_COUNT} and ${MAX_TAG_COUNT} short lowercase tags.`,
		'Avoid duplicate tags and do not include explanations.',
		'Note content:',
		content
	].join('\n');
}

function buildMonthSummaryPrompt(notes: NoteRecord[], month: number, year: number): string {
	const monthLabel = buildMonthLabel(month, year);
	const serializedNotes = notes
		.map((note, index) => {
			const compactContent = truncateSummary(note.content.replace(/\s+/g, ' '));
			const serializedTags = note.tags.length > 0 ? note.tags.join(', ') : 'none';

			return [
				`Note ${index + 1}:`,
				`Title: ${note.title}`,
				`Tags: ${serializedTags}`,
				`Created at: ${note.createdAt}`,
				`Content: ${compactContent}`
			].join('\n');
		})
		.join('\n\n');

	return [
		`Write a concise monthly summary for personal notes from ${monthLabel}.`,
		'Return valid JSON in the shape {"summary":"string"}.',
		'The summary should be 3 to 5 sentences in clear prose.',
		'Focus on recurring themes, projects, priorities, and what the month was mainly about.',
		'Avoid bullet points and avoid mentioning that the text was AI-generated.',
		'Notes:',
		serializedNotes
	].join('\n');
}

function delay(ms: number): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, ms));
}

function isCompatibilityConstraintError(error: unknown): boolean {
	return (
		error instanceof AiGenerationError &&
		((error.status === 404 &&
			error.message.includes('No endpoints found that can handle the requested parameters')) ||
			(error.status === 400 &&
				error.message.includes('Reasoning is mandatory for this endpoint and cannot be disabled.')))
	);
}

function shouldRetryGeneration(error: unknown, attempt: number): boolean {
	if (attempt >= AI_GENERATION_MAX_ATTEMPTS) {
		return false;
	}

	if (!(error instanceof AiGenerationError)) {
		return false;
	}

	return error.status === 429 || Boolean(error.status && error.status >= 500);
}

function buildGenerationRequestBody(
	model: string,
	content: string,
	mode: GenerationRequestMode
) {
	const baseBody = {
		model,
		stream: false,
		temperature: 0,
		max_tokens: 220,
		messages: [
			{
				role: 'system',
				content:
					mode === 'json_object'
						? 'You generate titles and tags for note-taking applications. Return valid JSON only.'
						: 'You generate titles and tags for note-taking applications. Return valid JSON only and do not include extra explanation.'
			},
			{
				role: 'user',
				content: buildPrompt(content)
			}
		]
	};

	if (mode === 'json_object') {
		return {
			...baseBody,
			reasoning: {
				exclude: true
			},
			response_format: {
				type: 'json_object' as const
			}
		};
	}

	return baseBody;
}

function buildMonthSummaryRequestBody(
	model: string,
	notes: NoteRecord[],
	month: number,
	year: number,
	mode: GenerationRequestMode
) {
	const baseBody = {
		model,
		stream: false,
		temperature: 0.2,
		max_tokens: 320,
		messages: [
			{
				role: 'system',
				content:
					mode === 'json_object'
						? 'You generate concise monthly summaries for note-taking applications. Return valid JSON only.'
						: 'You generate concise monthly summaries for note-taking applications. Return valid JSON only and do not include extra explanation.'
			},
			{
				role: 'user',
				content: buildMonthSummaryPrompt(notes, month, year)
			}
		]
	};

	if (mode === 'json_object') {
		return {
			...baseBody,
			reasoning: {
				exclude: true
			},
			response_format: {
				type: 'json_object' as const
			}
		};
	}

	return baseBody;
}

async function fetchOpenRouterJson<T extends { error?: { message?: string } }>(
	endpoint: string,
	apiKey: string,
	timeoutMs: number
): Promise<T> {
	const controller = new AbortController();
	const timeout = setTimeout(() => controller.abort(), timeoutMs);

	try {
		const response = await fetch(endpoint, {
			method: 'GET',
			headers: {
				Authorization: `Bearer ${apiKey}`
			},
			signal: controller.signal
		});

		const rawResponse = await response.text();
		const payload = safeParseJson(rawResponse) as T | null;

		if (!response.ok) {
			throw new AiGenerationError(
				'request_failed',
				payload?.error?.message ??
					`OpenRouter request failed with status ${response.status}.`,
				{ status: response.status }
			);
		}

		if (!payload) {
			throw new AiGenerationError(
				'request_failed',
				'OpenRouter returned an empty or invalid JSON response.'
			);
		}

		return payload;
	} catch (error) {
		if (error instanceof AiGenerationError) {
			throw error;
		}

		if (error instanceof Error && error.name === 'AbortError') {
			throw new AiGenerationError(
				'request_failed',
				`The OpenRouter status request timed out after ${Math.round(timeoutMs / 1000)} seconds.`,
				{ cause: error }
			);
		}

		throw new AiGenerationError('request_failed', 'The OpenRouter status request failed.', {
			cause: error
		});
	} finally {
		clearTimeout(timeout);
	}
}

export async function getOpenRouterAccountStatus(): Promise<OpenRouterAccountStatus> {
	const apiKey = requireApiKey();
	const { baseUrl } = getOpenRouterRuntimeConfig();
	const timeoutMs = getOpenRouterTimeoutMs();
	const keyEndpoint = buildManagementEndpoint(baseUrl, 'key');
	const creditsEndpoint = buildManagementEndpoint(baseUrl, 'credits');

	const [keyPayload, creditsPayload] = await Promise.all([
		fetchOpenRouterJson<OpenRouterKeyResponse>(keyEndpoint, apiKey, timeoutMs),
		fetchOpenRouterJson<OpenRouterCreditsResponse>(creditsEndpoint, apiKey, timeoutMs)
	]);

	return {
		freeTier: Boolean(keyPayload.data?.is_free_tier),
		expiresAt: keyPayload.data?.expires_at ?? null,
		limitRemaining: keyPayload.data?.limit_remaining ?? null,
		totalCredits: creditsPayload.data?.total_credits ?? null,
		totalUsage: creditsPayload.data?.total_usage ?? null,
		usageDaily: keyPayload.data?.usage_daily ?? null,
		usageWeekly: keyPayload.data?.usage_weekly ?? null,
		usageMonthly: keyPayload.data?.usage_monthly ?? null
	};
}

async function requestGeneratedTitleAndTags(
	endpoint: string,
	apiKey: string,
	model: string,
	content: string,
	fallback: GeneratedTitleAndTags,
	timeoutMs: number,
	mode: GenerationRequestMode
): Promise<GeneratedTitleAndTags | null> {
	const controller = new AbortController();
	const timeout = setTimeout(() => controller.abort(), timeoutMs);

	try {
		const response = await fetch(endpoint, {
			method: 'POST',
			headers: {
				Authorization: `Bearer ${apiKey}`,
				'Content-Type': 'application/json'
			},
			body: JSON.stringify(buildGenerationRequestBody(model, content, mode)),
			signal: controller.signal
		});

		const rawResponse = await response.text();
		const payload = safeParseJson(rawResponse) as OpenRouterResponse | null;

		if (!response.ok) {
			throw new AiGenerationError(
				'request_failed',
				payload?.error?.message ??
					`OpenRouter request failed with status ${response.status}. Check the API key, endpoint, and model configuration.`,
				{ status: response.status }
			);
		}

		const rawContent = extractTextContent(payload?.choices?.[0]?.message?.content);

		if (!rawContent) {
			return null;
		}

		return parseGeneratedPayload(rawContent, fallback);
	} catch (error) {
		if (error instanceof AiGenerationError) {
			throw error;
		}

		if (error instanceof Error && error.name === 'AbortError') {
			throw new AiGenerationError(
				'request_failed',
				`The AI request timed out after ${Math.round(timeoutMs / 1000)} seconds. Try again or check the OpenRouter endpoint configuration.`,
				{ cause: error }
			);
		}

		throw new AiGenerationError(
			'request_failed',
			'The AI request failed before a usable response was returned.',
			{ cause: error }
		);
	} finally {
		clearTimeout(timeout);
	}
}

async function requestMonthSummary(
	endpoint: string,
	apiKey: string,
	model: string,
	notes: NoteRecord[],
	month: number,
	year: number,
	fallback: string,
	timeoutMs: number,
	mode: GenerationRequestMode
): Promise<string | null> {
	const controller = new AbortController();
	const timeout = setTimeout(() => controller.abort(), timeoutMs);

	try {
		const response = await fetch(endpoint, {
			method: 'POST',
			headers: {
				Authorization: `Bearer ${apiKey}`,
				'Content-Type': 'application/json'
			},
			body: JSON.stringify(buildMonthSummaryRequestBody(model, notes, month, year, mode)),
			signal: controller.signal
		});

		const rawResponse = await response.text();
		const payload = safeParseJson(rawResponse) as OpenRouterResponse | null;

		if (!response.ok) {
			throw new AiGenerationError(
				'request_failed',
				payload?.error?.message ??
					`OpenRouter request failed with status ${response.status}. Check the API key, endpoint, and model configuration.`,
				{ status: response.status }
			);
		}

		const rawContent = extractTextContent(payload?.choices?.[0]?.message?.content);

		if (!rawContent) {
			return null;
		}

		return parseMonthSummaryPayload(rawContent, fallback);
	} catch (error) {
		if (error instanceof AiGenerationError) {
			throw error;
		}

		if (error instanceof Error && error.name === 'AbortError') {
			throw new AiGenerationError(
				'request_failed',
				`The monthly summary request timed out after ${Math.round(timeoutMs / 1000)} seconds. Try again or check the OpenRouter endpoint configuration.`,
				{ cause: error }
			);
		}

		throw new AiGenerationError(
			'request_failed',
			'The monthly summary request failed before a usable response was returned.',
			{ cause: error }
		);
	} finally {
		clearTimeout(timeout);
	}
}

export async function generateTitleAndTags(content: string): Promise<GeneratedTitleAndTags> {
	const normalizedContent = content.trim();

	if (!normalizedContent) {
		throw new AiGenerationError(
			'invalid_input',
			'Content is required before AI metadata can be generated.'
		);
	}

	const apiKey = requireApiKey();
	const { baseUrl, model } = getOpenRouterRuntimeConfig();
	const endpoint = buildEndpoint(baseUrl);
	const fallback = buildFallbackTitleAndTags(normalizedContent);
	const timeoutMs = getOpenRouterTimeoutMs();
	let lastError: unknown = null;
	const requestModes: GenerationRequestMode[] = ['json_object', 'prompt_only'];

	for (const mode of requestModes) {
		for (let attempt = 1; attempt <= AI_GENERATION_MAX_ATTEMPTS; attempt += 1) {
			try {
				const parsedPayload = await requestGeneratedTitleAndTags(
					endpoint,
					apiKey,
					model,
					normalizedContent,
					fallback,
					timeoutMs,
					mode
				);

				if (!parsedPayload) {
					console.error(
						`AI title and tag generation returned no usable message content in ${mode} mode on attempt ${attempt}.`
					);

					if (attempt < AI_GENERATION_MAX_ATTEMPTS) {
						await delay(AI_GENERATION_RETRY_DELAY_MS);
						continue;
					}

					break;
				}

				if (
					parsedPayload.title === fallback.title &&
					JSON.stringify(parsedPayload.tags) === JSON.stringify(fallback.tags)
				) {
					console.error(
						`AI title and tag generation matched the local fallback result in ${mode} mode on attempt ${attempt}.`
					);

					if (attempt < AI_GENERATION_MAX_ATTEMPTS) {
						await delay(AI_GENERATION_RETRY_DELAY_MS);
						continue;
					}
				}

				return parsedPayload;
			} catch (error) {
				lastError = error;

				if (isCompatibilityConstraintError(error)) {
					console.warn(`AI title and tag generation found no compatible endpoint in ${mode} mode. Falling back to a simpler request mode.`);
					break;
				}

				if (shouldRetryGeneration(error, attempt)) {
					console.warn(`AI title and tag generation failed in ${mode} mode on attempt ${attempt}. Retrying once.`, error);
					await delay(AI_GENERATION_RETRY_DELAY_MS);
					continue;
				}

				throw error;
			}
		}
	}

	if (lastError instanceof AiGenerationError) {
		throw lastError;
	}

	return fallback;
}

export async function generateMonthSummary(
	notes: NoteRecord[],
	month: number,
	year: number
): Promise<string> {
	if (notes.length === 0) {
		throw new AiGenerationError(
			'invalid_input',
			'At least one note is required before a month summary can be generated.'
		);
	}

	const apiKey = requireApiKey();
	const { baseUrl, model } = getOpenRouterRuntimeConfig();
	const endpoint = buildEndpoint(baseUrl);
	const fallback = buildFallbackMonthSummary(notes, month, year);
	const timeoutMs = getOpenRouterTimeoutMs();
	let lastError: unknown = null;
	const requestModes: GenerationRequestMode[] = ['json_object', 'prompt_only'];

	for (const mode of requestModes) {
		for (let attempt = 1; attempt <= AI_GENERATION_MAX_ATTEMPTS; attempt += 1) {
			try {
				const summary = await requestMonthSummary(
					endpoint,
					apiKey,
					model,
					notes,
					month,
					year,
					fallback,
					timeoutMs,
					mode
				);

				if (!summary) {
					console.error(
						`AI month summary generation returned no usable message content in ${mode} mode on attempt ${attempt}.`
					);

					if (attempt < AI_GENERATION_MAX_ATTEMPTS) {
						await delay(AI_GENERATION_RETRY_DELAY_MS);
						continue;
					}

					break;
				}

				if (summary === fallback) {
					console.error(
						`AI month summary generation matched the local fallback result in ${mode} mode on attempt ${attempt}.`
					);

					if (attempt < AI_GENERATION_MAX_ATTEMPTS) {
						await delay(AI_GENERATION_RETRY_DELAY_MS);
						continue;
					}
				}

				return summary;
			} catch (error) {
				lastError = error;

				if (isCompatibilityConstraintError(error)) {
					console.warn(
						`AI month summary generation found no compatible endpoint in ${mode} mode. Falling back to a simpler request mode.`
					);
					break;
				}

				if (shouldRetryGeneration(error, attempt)) {
					console.warn(
						`AI month summary generation failed in ${mode} mode on attempt ${attempt}. Retrying once.`,
						error
					);
					await delay(AI_GENERATION_RETRY_DELAY_MS);
					continue;
				}

				throw error;
			}
		}
	}

	if (lastError instanceof AiGenerationError) {
		throw lastError;
	}

	return fallback;
}
