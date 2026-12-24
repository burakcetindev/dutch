import { defineConfig, devices } from '@playwright/test';

const database = process.env.TEST_DATABASE_URL;
if (!database || !new URL(database).pathname.endsWith('/dutch_test')) {
  throw new Error(
    'Browser tests require TEST_DATABASE_URL pointing to the isolated dutch_test database. Run ./scripts/test.sh.',
  );
}
export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  timeout: 45000,
  expect: { timeout: 10000 },
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://127.0.0.1:3001',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', testMatch: /audit-.*\.spec\.ts/, use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', testMatch: /audit-.*\.spec\.ts/, use: { ...devices['Desktop Safari'] } },
  ],
  webServer: {
    command: 'npm run dev -- --hostname 127.0.0.1 --port 3001 --webpack',
    url: 'http://127.0.0.1:3001/api/health',
    timeout: 120000,
    reuseExistingServer: false,
    env: {
      DATABASE_URL: database,
      NEXT_DIST_DIR: '.next-e2e',
      BACKUP_DIR: '/tmp/dutch-e2e-backups',
      BACKUP_MIRROR_DIR: '/tmp/dutch-e2e-backups-mirror',
      NEXT_TELEMETRY_DISABLED: '1',
    },
  },
});
