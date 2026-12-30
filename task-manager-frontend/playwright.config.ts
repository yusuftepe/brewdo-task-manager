import { defineConfig } from '@playwright/test';

const baseURL = process.env.TEST_URL || 'http://127.0.0.1:4188';

export default defineConfig({
    testDir: './tests',
    use: { baseURL, channel: 'chrome' },
    webServer: process.env.TEST_URL ? undefined : {
        command: 'npm run dev -- --mode demo --host 127.0.0.1 --port 4188 --strictPort',
        url: baseURL,
    },
});
