import { createReadStream, copyFileSync, mkdirSync } from 'node:fs';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, type Plugin} from 'vite';

const pyodideFiles = {
  'pyodide.asm.mjs': 'text/javascript',
  'pyodide.asm.wasm': 'application/wasm',
  'python_stdlib.zip': 'application/zip',
  'pyodide-lock.json': 'application/json',
};
const pyodideDirectory = path.resolve(import.meta.dirname, 'node_modules/pyodide');

function pyodideAssetsPlugin(): Plugin {
  return {
    name: 'pyodide-runtime-assets',
    configureServer(server) {
      server.middlewares.use('/pyodide', (request, response, next) => {
        const fileName = path.basename(request.url?.split('?')[0] ?? '');
        const contentType = pyodideFiles[fileName as keyof typeof pyodideFiles];
        if (!contentType) return next();
        response.setHeader('Content-Type', contentType);
        createReadStream(path.join(pyodideDirectory, fileName)).pipe(response);
      });
    },
    writeBundle(options) {
      const outputDirectory = options.dir ?? path.resolve(import.meta.dirname, 'dist');
      const runtimeOutput = path.join(outputDirectory, 'pyodide');
      mkdirSync(runtimeOutput, {recursive: true});
      for (const fileName of Object.keys(pyodideFiles)) {
        copyFileSync(path.join(pyodideDirectory, fileName), path.join(runtimeOutput, fileName));
      }
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss(), pyodideAssetsPlugin()],
    optimizeDeps: {
      exclude: ['pyodide'],
    },
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
