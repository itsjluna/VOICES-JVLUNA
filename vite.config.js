import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true
      }
    }
  },
  define: {
    'process.env.VERCEL_ENV': JSON.stringify(process.env.VERCEL_ENV || '')
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: (id) => {
          const normalized = id.replace(/\\/g, '/');
          if (!normalized.includes('/node_modules/')) return undefined;
          if (
            normalized.includes('/node_modules/framer-motion/') ||
            normalized.includes('/node_modules/motion-dom/') ||
            normalized.includes('/node_modules/motion-utils/')
          ) {
            return 'framer-motion';
          }
          if (normalized.includes('/node_modules/react-icons/')) {
            return 'icons';
          }
          if (normalized.includes('/node_modules/@tanstack/')) {
            return 'react-query';
          }
          if (
            normalized.includes('/node_modules/react/') ||
            normalized.includes('/node_modules/react-dom/') ||
            normalized.includes('/node_modules/scheduler/') ||
            normalized.includes('/node_modules/react-router/') ||
            normalized.includes('/node_modules/react-router-dom/')
          ) {
            return 'react-vendor';
          }
          if (normalized.includes('/node_modules/axios/')) {
            return 'http';
          }
          return undefined;
        }
      }
    }
  }
})
