import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: './', // relative asset paths, so the build works in any folder (the site serves it at /insights/demurrage-detention-calculator/)
  plugins: [react()],
  server: { port: 3001, open: false },
});
