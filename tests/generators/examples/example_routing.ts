export const routes = {

	_external: {
		discordInvitation: 'https://discord.gg/VCBDfCkAAA'
	},

	home: '/',
	project: '/project',

	auth: {
		signIn: '/auth/sign-in',
		signUp: '/auth/sign-up',
		signOut: '/auth/sign-out',
		verify: (email: string) => `/auth/verify/${email}`,
		forgotPassword: '/auth/forgot-password',
	},

	portal: {
		home: '/portal',
		project: '/portal/modules/advanced/project',
		faq: '/portal/faq',

	}
}