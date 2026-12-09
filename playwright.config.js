import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, devices } from '@playwright/test';

const EDGE_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0';

function findPreinstalledChromium() {
  const roots = ['/opt/ms-playwright'];
  for (const root of roots) {
    if (!fs.existsSync(root)) continue;
    for (const entry of fs.readdirSync(root)) {
      if (!entry.startsWith('chromium_headless_shell-') && !entry.startsWith('chromium-')) continue;
      const candidates = [
        path.join(root, entry, 'chrome-headless-shell-linux64', 'chrome-headless-shell'),
        path.join(root, entry, 'chrome-linux64', 'chrome'),
      ];
      for (const candidate of candidates) {
        if (fs.existsSync(candidate)) return candidate;
      }
    }
  }
  return undefined;
}

const executablePath = process.env.CI ? undefined : findPreinstalledChromium();

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'on-first-retry',
    ...(executablePath ? { launchOptions: { executablePath } } : {}),
  },
  webServer: {
    command: `node -e "import('node:http').then(async ({default:http})=>{const fs=await import('node:fs');const path=await import('node:path');const m={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml'};http.createServer((req,res)=>{const u=(req.url||'/').split('?')[0];const f=path.join(process.cwd(),u==='/'?'index.html':u);if(fs.existsSync(f)&&fs.statSync(f).isFile()){res.writeHead(200,{'Content-Type':m[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res);}else{res.writeHead(404);res.end('Not found');}}).listen(4173,'127.0.0.1');})"`,
    url: 'http://127.0.0.1:4173/index.html',
    reuseExistingServer: !process.env.CI,
    timeout: 15_000,
  },
  projects: [
    {
      name: 'edge-sidebar',
      use: {
        ...devices['Desktop Edge'],
        channel: undefined,
        userAgent: EDGE_USER_AGENT,
        viewport: { width: 380, height: 850 },
      },
    },
    {
      name: 'edge-sidebar-narrow',
      use: {
        ...devices['Desktop Edge'],
        channel: undefined,
        userAgent: EDGE_USER_AGENT,
        viewport: { width: 320, height: 800 },
      },
    },
  ],
});
