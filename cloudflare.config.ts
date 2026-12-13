import { defineConfig } from 'cf/config';

export default defineConfig({
	worker: {
		name: 'flenze',
		compatibilityDate: '2026-12-10',
		observability: { enabled: true }
	}
});
