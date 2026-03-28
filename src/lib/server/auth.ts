const PROTECTED_PATHS = new Set(['/dashboard', '/month', '/search']);
const PROTECTED_PREFIXES = ['/notes/'];

export function isProtectedPath(pathname: string): boolean {
	return PROTECTED_PATHS.has(pathname) || PROTECTED_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

export function sanitizeAuthRedirectTarget(value: string | null | undefined): string {
	const normalized = value?.trim();

	if (!normalized || !normalized.startsWith('/') || normalized.startsWith('//')) {
		return '/dashboard';
	}

	if (
		normalized === '/' ||
		normalized === '/login' ||
		normalized.startsWith('/login?') ||
		normalized.startsWith('/auth/signout')
	) {
		return '/dashboard';
	}

	return normalized;
}

export function buildLoginRedirect(pathname: string, search: string): string {
	const redirectTo = sanitizeAuthRedirectTarget(`${pathname}${search}`);
	const params = new URLSearchParams({ redirectTo });

	return `/login?${params.toString()}`;
}
