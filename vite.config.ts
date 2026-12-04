import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { handleBackendRequest } from './server/backendHandler.js'

function ibnBadisBackendPlugin(): Plugin {
  return {
    name: 'ibn-badis-backend-plugin',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (req.url?.startsWith('/api/') || req.url?.startsWith('/uploads/')) {
          return handleBackendRequest(req, res);
        }
        next();
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (req.url?.startsWith('/api/') || req.url?.startsWith('/uploads/')) {
          return handleBackendRequest(req, res);
        }
        next();
      });
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), ibnBadisBackendPlugin()],
  server: {
    host: true,
    headers: {
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'SAMEORIGIN',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
    },
  },
  preview: {
    headers: {
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'SAMEORIGIN',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
    },
  },
})
