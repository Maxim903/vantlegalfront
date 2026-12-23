/**
 * Enregistre l'image fixe de remplacement (ordinateur et mobile) depuis la vraie scène.
 * Utilisation : npm run build && npm run preview, puis, dans un autre terminal,
 * node scripts/generer-images.mjs (nécessite Playwright : npx playwright install chromium).
 */
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const adresse = process.argv[2] ?? 'http://localhost:4173/';

const nav = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
await Promise.all([
  ['relief-france', { viewport: { width: 1440, height: 810 }, deviceScaleFactor: 4 / 3 }],
  ['relief-france-mobile', { viewport: { width: 420, height: 860 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }],
].map(async ([nom, options]) => {
  const page = await nav.newPage({ ...options, reducedMotion: 'reduce' });
  await page.goto(`${adresse}?3d=force`);
  await page.waitForFunction('window.__scene');
  await page.addStyleTag({ content: 'main, header, .commandes, .etiquette { visibility: hidden !important }' });
  await page.waitForTimeout(3000);
  await page.screenshot({ path: `public/${nom}.jpg`, type: 'jpeg', quality: 78 });
}));
await nav.close();
