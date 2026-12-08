import fs from 'node:fs';
import path from 'node:path';
import {defineConfig, type Plugin} from 'vite';
import {fileURLToPath, URL} from 'node:url';
import {copyPhaserPublic} from './scripts/public-runtime.mjs';

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.tmj': 'application/json; charset=utf-8',
  '.tmx': 'application/xml; charset=utf-8',
  '.tsx': 'application/xml; charset=utf-8',
  '.tsj': 'application/json; charset=utf-8',
  '.zip': 'application/zip',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.txt': 'text/plain; charset=utf-8',
};

/**
 * Sirve `public/` completo en desarrollo y copia a `dist/` excluyendo `public/lab/`
 * (fuentes pesadas de GDevelop/Godot). En CI, los exportables compilados se añaden luego en `dist/lab/`.
 */
function sofiaPublicPlugin(includeLabSources = false): Plugin {
  const root = fileURLToPath(new URL('.', import.meta.url));
  const publicRoot = path.join(root, 'public');
  const distRoot = path.join(root, 'dist');
  return {
    name: 'sofia-selective-public',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const cleanUrl = (req.url || '/').split('?')[0];
        if (!cleanUrl || cleanUrl === '/' || cleanUrl.endsWith('/')) return next();
        let rel: string;
        try {rel = decodeURIComponent(cleanUrl).replace(/^\/+/, '')} catch {return next()}

        const candidate = path.resolve(publicRoot, rel);
        if (!candidate.startsWith(publicRoot + path.sep)) return next();
        if (!fs.existsSync(candidate) || !fs.statSync(candidate).isFile()) return next();
        const ext = path.extname(candidate).toLowerCase();
        res.setHeader('Content-Type', MIME_TYPES[ext] || 'application/octet-stream');
        fs.createReadStream(candidate).pipe(res);
      });
    },
    closeBundle() {
      copyPhaserPublic(publicRoot, distRoot, includeLabSources);
    },
  };
}

// La aventura conserva index.html; los talleres son páginas independientes.
// Recursos relativos compatibles con localhost y GitHub Pages.
export default defineConfig(({mode}) => ({
  base: './',
  publicDir: false,
  plugins: [sofiaPublicPlugin(mode === 'laboratorios')],
  build: {
    rollupOptions: {
      input: {
        game: fileURLToPath(new URL('./index.html', import.meta.url)),
        maps: fileURLToPath(new URL('./mapas.html', import.meta.url)),
        mechanics: fileURLToPath(new URL('./playground.html', import.meta.url)),
        parallax: fileURLToPath(new URL('./parallax.html', import.meta.url)),
      },
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/phaser')) return 'phaser';
        },
      },
    },
  },
}));
