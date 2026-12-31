import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      output: {
        // Cache the shared runtime independently of the authenticated workspace.
        manualChunks: {
          runtime: ['react', 'react-dom/client', 'react-router-dom'],
          network: ['axios', '@tanstack/react-query'],
        },
      },
    },
  },
});
