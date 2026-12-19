import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
	publicDir: false,
	build: {
		outDir: 'dist-lib',
		emptyOutDir: true,
		lib: {
			entry: {
				index: resolve(import.meta.dirname, 'src/index.ts'),
				dom: resolve(import.meta.dirname, 'src/dom.ts')
			},
			formats: ['es'],
			fileName: (_format, entryName) => `${entryName}.js`
		}
	}
});