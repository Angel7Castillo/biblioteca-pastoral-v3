import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  server: {
    watch: {
      ignored: ['**/src-tauri/**', '**/portal/**', '**/dist-msix-staging/**', '**/packaging/**'],
    },
  },
  resolve: {
    preserveSymlinks: true,
    alias: {
      '@domain': path.resolve(__dirname, 'src/domain'),
      '@application': path.resolve(__dirname, 'src/application'),
      '@infrastructure': path.resolve(__dirname, 'src/infrastructure'),
      '@main': path.resolve(__dirname, 'src/main'),
    },
  },
  build: {
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-tiptap': ['@tiptap/react', '@tiptap/starter-kit', '@tiptap/extension-placeholder'],
          'vendor-docx': ['docx'],
          'vendor-pdf': ['jspdf'],
          'vendor-sqljs': ['sql.js'],
        },
      },
    },
  },
});
