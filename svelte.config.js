import adapter from '@sveltejs/adapter-node';

/** @type {import('@sveltejs/kit').Config} */
const config = {
	// Formuláře záměrně přebírají počáteční hodnoty z props.
	compilerOptions: { warningFilter: (w) => w.code !== 'state_referenced_locally' },
	kit: {
		adapter: adapter({ out: 'build' }),
		// Session cookie je SameSite=Lax, takže formuláře z cizích webů ho nepošlou.
		// Povolit libovolný origin, aby šlo appku otevřít přes LAN IP i přes Tailscale adresu.
		csrf: { trustedOrigins: ['*'] }
	}
};

export default config;
