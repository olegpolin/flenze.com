import { defineConfig } from 'cf/config';

export default defineConfig({
	worker: {
		name: 'flenze',
		compatibilityDate: '2026-11-19',
		observability: { enabled: true }
	}
});
