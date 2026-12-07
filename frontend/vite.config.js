import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // Load environment variables from the backend directory.
  // Passing 'VITE_' as the third argument loads only variables starting with VITE_ to protect backend secrets.
  const env = loadEnv(mode, path.resolve(process.cwd(), '../backend'), 'VITE_');

  const PORT = parseInt(env.VITE_PORT || '5173', 10);
  const HOST = env.VITE_HOST || '0.0.0.0';
  const API_TARGET = env.VITE_API_URL || 'http://localhost:5005';

  return {
    plugins: [react()],
    server: {
      host: HOST,
      port: PORT,
      proxy: {
        '/api': {
          target: API_TARGET,
          changeOrigin: true,
        },
        '/reports': {
          target: API_TARGET,
          changeOrigin: true,
        },
      },
    },
  };
});
