import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
// @ts-expect-error módulo JS del escáner (sin tipos)
import { scan } from './scripts/scan-code.mjs';

/**
 * Plugin "código vivo": expone GET /__code-index, que vuelve a escanear ../KODA-main
 * en cada llamada. La página lo usa para resincronizar sin reiniciar el servidor.
 */
function liveCodeIndex(): Plugin {
  return {
    name: 'koda-live-code-index',
    configureServer(server) {
      server.middlewares.use('/__code-index', (_req, res) => {
        try {
          const index = scan();
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.setHeader('Cache-Control', 'no-store');
          res.end(JSON.stringify(index));
        } catch (err) {
          res.statusCode = 500;
          res.end(JSON.stringify({ ok: false, error: String(err) }));
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), liveCodeIndex()],
  server: { port: Number(process.env.PORT) || 5180, host: 'localhost', open: false },
  preview: { port: 5181 },
});
