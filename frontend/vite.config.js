import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  plugins: [vue()],
  server: {
    port: 5173,
    // Proxy simple para evitar CORS en modo dev.
    // Asi el frontend llama a /api/... como si fuera el mismo servidor.
    proxy: {
      '/api': {
        // Usamos IPv4 directo para evitar problemas con "localhost" (IPv6) en Windows.
        target: 'http://127.0.0.1:3000',
        changeOrigin: true,
      },
      '/uploads': {
        target: 'http://127.0.0.1:3000',
        changeOrigin: true,
      },
    },
  },
});
