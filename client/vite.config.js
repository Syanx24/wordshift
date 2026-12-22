import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const backend = env.VITE_SOCKET_URL || 'http://localhost:5000';
  return {
    plugins: [react()],
    server: {
      port: 5173,
      host: true,
      // A phone on the LAN cannot use the development machine's localhost.
      proxy: {
        '/api': { target: new URL(env.VITE_API_URL || backend, backend).origin, changeOrigin: true },
        '/socket.io': { target: backend, ws: true, changeOrigin: true }
      }
    }
  };
});
