import { env as publicEnv } from '$env/dynamic/public';

export type SupabaseKeySource = 'publishable' | 'anon' | null;

export type SupabasePublicConfig = {
	url: string | null;
	key: string | null;
	keySource: SupabaseKeySource;
	isConfigured: boolean;
};

function normalize(value: string | undefined): string | null {
	const trimmed = value?.trim();

	return trimmed ? trimmed : null;
}

export function getSupabasePublicConfig(): SupabasePublicConfig {
	const url = normalize(publicEnv.PUBLIC_SUPABASE_URL);
	const publishableKey = normalize(publicEnv.PUBLIC_SUPABASE_PUBLISHABLE_KEY);
	const legacyAnonKey = normalize(publicEnv.PUBLIC_SUPABASE_ANON_KEY);
	const key = publishableKey ?? legacyAnonKey;
	const keySource = publishableKey ? 'publishable' : legacyAnonKey ? 'anon' : null;

	return {
		url,
		key,
		keySource,
		isConfigured: Boolean(url && key)
	};
}

export function requireSupabasePublicConfig(): {
	url: string;
	key: string;
	keySource: Exclude<SupabaseKeySource, null>;
} {
	const config = getSupabasePublicConfig();

	if (!config.url || !config.key || !config.keySource) {
		throw new Error(
			'Missing Supabase public environment variables. Set PUBLIC_SUPABASE_URL and PUBLIC_SUPABASE_PUBLISHABLE_KEY in your .env file.'
		);
	}

	return {
		url: config.url,
		key: config.key,
		keySource: config.keySource
	};
}
