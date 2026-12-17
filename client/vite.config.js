import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// A interface é servida em /app (pelo Express em produção ou pelo Vite em desenvolvimento).
// Em desenvolvimento, as chamadas /api são encaminhadas ao servidor Express (porta 3000),
// mantendo o mesmo domínio para que o cookie de sessão funcione.
export default defineConfig({
  base: '/app/',
  plugins: [react()],
  server: { port: 5173, proxy: { '/api': 'http://localhost:3000' } },
  build: { outDir: 'dist', emptyOutDir: true },
});
