import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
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
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }

          // Mirror compiled production output into hostinger/ for zero-build Hostinger Shared Git deployment
          const hostingerDir = path.resolve(__dirname, 'hostinger');
          if (fs.existsSync(distDir)) {
            if (fs.existsSync(hostingerDir)) {
              for (const entry of fs.readdirSync(hostingerDir)) {
                if (entry === 'api') continue;
                fs.rmSync(path.join(hostingerDir, entry), {recursive: true, force: true});
              }
              const hostingerApi = path.join(hostingerDir, 'api');
              if (fs.existsSync(hostingerApi)) {
                for (const entry of fs.readdirSync(hostingerApi)) {
                  if (entry === 'data' || entry === 'config.local.php') continue;
                  fs.rmSync(path.join(hostingerApi, entry), {recursive: true, force: true});
                }
              }
            }
            fs.cpSync(distDir, hostingerDir, {
              recursive: true,
              force: true,
              filter: (src) => {
                const rel = path.relative(distDir, src).replace(/\\/g, '/');
                if (rel.startsWith('api/data/.ht_') || rel === 'api/config.local.php') {
                  return false;
                }
                return true;
              },
            });
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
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
