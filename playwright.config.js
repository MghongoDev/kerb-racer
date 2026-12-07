const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: 'tests',
  use: { baseURL: 'http://localhost:4173', viewport: { width: 1280, height: 720 } },
  webServer: {
    command: 'python3 -m http.server 4173 --directory public',
    url: 'http://localhost:4173',
    reuseExistingServer: true,
  },
});
