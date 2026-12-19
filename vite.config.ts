import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

const BUILD_VERSION =
  process.env.TOUZANI_BUILD_VERSION || new Date().toISOString().replace(/[:.]/g, '-');

export default defineConfig(() => {
  return {
    define: {
      __TOUZANI_APP_VERSION__: JSON.stringify(BUILD_VERSION),
    },
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
      // Stamps Service Worker and version.json on every production build so
      // browsers reliably detect new deployments and prompt users to update.
      {
        name: 'touzani-pwa-version-stamp',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          if (!fs.existsSync(distDir)) {
            return;
          }
          const swPath = path.join(distDir, 'sw.js');
          if (fs.existsSync(swPath)) {
            const rawSw = fs.readFileSync(swPath, 'utf8');
            const stamped = rawSw.replace(/__TOUZANI_BUILD_VERSION__/g, BUILD_VERSION);
            fs.writeFileSync(swPath, stamped, 'utf8');
          }
          const versionJsonPath = path.join(distDir, 'version.json');
          fs.writeFileSync(
            versionJsonPath,
            JSON.stringify(
              {
                version: BUILD_VERSION,
                builtAt: new Date().toISOString(),
              },
              null,
              2,
            ),
            'utf8',
          );
          // Generate real /admin and /control static entry points so direct navigation returns HTTP 200
          const indexHtmlPath = path.join(distDir, 'index.html');
          if (fs.existsSync(indexHtmlPath)) {
            for (const routeName of ['admin', 'control']) {
              const routeDir = path.join(distDir, routeName);
              fs.mkdirSync(routeDir, {recursive: true});
              fs.copyFileSync(indexHtmlPath, path.join(routeDir, 'index.html'));
              fs.copyFileSync(indexHtmlPath, path.join(distDir, `${routeName}.html`));
            }
          }
        },
      },
    ],
    build: {
      chunkSizeWarningLimit: 900,
      rolldownOptions: {
        external: [],
        output: {
          manualChunks(id: string) {
            if (id.includes('node_modules/firebase')) {
              return 'vendor-firebase';
            }
            if (id.includes('node_modules/recharts') || id.includes('node_modules/d3-')) {
              return 'vendor-charts';
            }
            if (id.includes('node_modules/react')) {
              return 'vendor-react';
            }
            return undefined;
          },
        },
      },
    },
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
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
