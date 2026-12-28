import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    projects: [
      { test: { name: 'shared', include: ['shared/test/**/*.test.ts'] } },
      { test: { name: 'backend-unitarias', include: ['backend/test/unitarias/**/*.test.ts'] } },
      {
        test: {
          name: 'backend-integracion',
          include: ['backend/test/integracion/**/*.test.ts'],
          globalSetup: ['backend/test/integracion/contenedor.ts'],
          testTimeout: 15_000,
          hookTimeout: 60_000,
        },
      },
      {
        plugins: [react()],
        test: {
          name: 'frontend',
          include: ['frontend/test/**/*.test.{ts,tsx}'],
          environment: 'jsdom',
          setupFiles: ['frontend/test/preparar.ts'],
        },
      },
    ],
  },
});
