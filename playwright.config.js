import { defineConfig } from '@playwright/test';

const testPort=Number(process.env.CAKE_QA_TEST_PORT||4187);
if(!Number.isInteger(testPort)||testPort<1024||testPort>65535)throw Error('Invalid Cake QA test port');

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  use: { baseURL: `http://127.0.0.1:${testPort}`, browserName: 'chromium',
    viewport: { width: 390, height: 844 },
    launchOptions: process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH, args: ['--no-sandbox'] } : {} },
  webServer: {
    command: `npm run dev -- --host 127.0.0.1 --port ${testPort} --strictPort`,
    url: `http://127.0.0.1:${testPort}`,
    reuseExistingServer: false,
    timeout: 60000
  },
  reporter: 'list'
});
