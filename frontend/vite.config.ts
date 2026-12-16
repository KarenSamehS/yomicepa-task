import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // The backend's CORS_ORIGIN allows exactly this origin; fail instead of moving to another port.
    port: 5173,
    strictPort: true,
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    // Tests never talk to a real API; this only satisfies src/config.ts.
    env: { VITE_API_URL: 'http://api.test/api' },
  },
});
