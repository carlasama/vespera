import { defineConfig, devices } from '@playwright/test';

// Fora do CI, usa o Chromium que já existir na máquina, se indicado.
const executablePath = process.env.PW_CHROMIUM || undefined;

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: 'http://localhost:4173',
    trace: 'off',
    launchOptions: { executablePath },
  },
  projects: [{ name: 'celular', use: { ...devices['Pixel 7'] } }],
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    // A conta nos testes usa uma nuvem falsa (e2e/nuvem-falsa.ts), nunca o Supabase de verdade.
    env: { VITE_SUPABASE_URL: 'https://nuvem-de-teste.supabase.co', VITE_SUPABASE_ANON_KEY: 'chave-de-teste' },
  },
});
