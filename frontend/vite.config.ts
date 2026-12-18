import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const webPort = Number(process.env.ACCOUNTABLE_WEB_PORT ?? 5173);
const apiPort = Number(process.env.ACCOUNTABLE_API_PORT ?? 8000);

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // One for each port, because Vite won't start twice with the same one. The end-to-end tests start
  // the app on their own ports, and it may already be running on the usual one.
  cacheDir: `node_modules/.vite/${webPort}`,
  server: {
    host: 'localhost',
    port: webPort,
    strictPort: true,
    // There's no sign-in, and by default Vite lets a page on any other port of this computer use the API.
    cors: false,
    proxy: { '/api': `http://127.0.0.1:${apiPort}` },
  },
});
