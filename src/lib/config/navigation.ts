export type NavigationItem = {
	href: string;
	label: string;
	description: string;
};

export const primaryNavigation: NavigationItem[] = [
	{
		href: '/login',
		label: 'Login',
		description: 'Email and password authentication page.'
	},
	{
		href: '/dashboard',
		label: 'Dashboard',
		description: 'Protected overview page for note activity and shortcuts.'
	},
	{
		href: '/notes/new',
		label: 'New Note',
		description: 'Protected drafting flow for creating a fresh note.'
	},
	{
		href: '/month',
		label: 'Month',
		description: 'Protected monthly overview for note planning and review.'
	},
	{
		href: '/search',
		label: 'Search',
		description: 'Protected search entry point for notes, tags, and summaries.'
	}
];
