type RateLimitBucket = {
	count: number;
	resetAt: number;
};

type RateLimitOptions = {
	key: string;
	limit: number;
	windowMs: number;
};

export class RateLimitError extends Error {
	retryAfterSeconds: number;

	constructor(message: string, retryAfterSeconds: number) {
		super(message);
		this.name = 'RateLimitError';
		this.retryAfterSeconds = retryAfterSeconds;
	}
}

const buckets = new Map<string, RateLimitBucket>();

function cleanupExpiredBuckets(now: number) {
	for (const [key, bucket] of buckets.entries()) {
		if (bucket.resetAt <= now) {
			buckets.delete(key);
		}
	}
}

export function assertRateLimit({ key, limit, windowMs }: RateLimitOptions): void {
	const now = Date.now();

	cleanupExpiredBuckets(now);

	const existing = buckets.get(key);

	if (!existing || existing.resetAt <= now) {
		buckets.set(key, {
			count: 1,
			resetAt: now + windowMs
		});
		return;
	}

	if (existing.count >= limit) {
		const retryAfterSeconds = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
		throw new RateLimitError('Too many requests.', retryAfterSeconds);
	}

	existing.count += 1;
}
