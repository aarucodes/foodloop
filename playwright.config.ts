import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e',
  use: {
    baseURL: 'http://localhost:4179',
    // Uses the installed Chrome, so no browser download is needed.
    channel: 'chrome',
  },
  webServer: {
    command: 'npm run build && npx vite preview --port 4179 --strictPort',
    url: 'http://localhost:4179',
    timeout: 120_000,
  },
})
