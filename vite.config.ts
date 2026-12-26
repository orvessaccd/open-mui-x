import { defineConfig } from 'vite';

export default defineConfig({
  build: { license: { fileName: 'third-party-licenses.md' } },
  resolve: {
    dedupe: ['react', 'react-dom', '@mui/material', '@mui/system', '@mui/x-data-grid'],
  },
  optimizeDeps: {
    include: ['@mui/x-data-grid', '@mui/x-data-grid/internals', '@mui/x-data-grid/material', '@mui/x-data-grid/locales'],
  },
});
