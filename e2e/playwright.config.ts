import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  testMatch: process.env.DESPLIEGUE ? 'despliegue.spec.ts' : '*.spec.ts',
  testIgnore: process.env.DESPLIEGUE ? [] : ['despliegue.spec.ts'],
  outputDir: process.env.DESPLIEGUE ? '../test-results/despliegue' : '../test-results/web',
  globalSetup: './preparar.ts',
  fullyParallel: true,
  // Cada proceso levanta su propio servidor y su propia base de datos.
  workers: 6,
  forbidOnly: true,
  timeout: 45_000,
  expect: { timeout: 7_000 },
  reporter: [['list']],
  use: { ...devices['Desktop Chrome'], locale: 'es-ES', trace: 'retain-on-failure' },
});
