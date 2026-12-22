import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

const apiLocal = (): Plugin => ({
  name: 'api-local',
  configureServer(server) {
    server.middlewares.use(async (req, res, next) => {
      if (req.url?.split('?')[0] !== '/api/noticias') return next();
      try {
        const { default: handler } = await server.ssrLoadModule('/api/noticias.ts');
        await handler(req, res);
      } catch (err) {
        next(err);
      }
    });
  },
});

export default defineConfig({
  plugins: [react(), tailwindcss(), apiLocal()],
});
