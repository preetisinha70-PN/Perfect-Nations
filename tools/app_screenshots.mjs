// Perfect Nations - store screenshots of the app, taken from app.perfectnations.com as a visitor sees it (18 Dec 2026).
// Run by .github/workflows/app-screenshots.yml on GitHub's machines (they reach the app and its database).
// Writes raw screens to out/<device>/NN-<screen>.png at the exact sizes the stores ask for:
//   android  1080 x 1920  (Google Play phone, 9:16)
//   iphone   1320 x 2868  (App Store, iPhone 6.9 inch)
//   ipad     2064 x 2752  (App Store, iPad 13 inch)
// tools/app_store_frames.py then frames them with a headline for the listings.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const BASE = process.env.APP_URL || 'https://app.perfectnations.com';
const SB = 'https://jaehxbsqmodbbanaulbl.supabase.co/rest/v1';
const KEY = 'sb_publishable_mWTJ89WE7UVVx3f-xswk_Q_FvdYnLNQ'; // the app's public, publishable key
const OUT = process.env.OUT_DIR || 'out';
const NATION = process.env.NATION || 'ghana';

const DEVICES = {
  android: { width: 360, height: 640, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
  iphone: { width: 440, height: 956, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
  ipad: { width: 1032, height: 1376, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
};

async function latestDealId() {
  // New Supabase publishable keys go in the apikey header only (they are not JWTs).
  const r = await fetch(`${SB}/capital_wire?select=id&order=published_on.desc,position.asc&limit=3`, { headers: { apikey: KEY } });
  const rows = await r.json().catch(() => null);
  if (!Array.isArray(rows)) { console.log('deal lookup failed', r.status, JSON.stringify(rows).slice(0, 300)); return null; }
  console.log('latest deals', rows.map((x) => x.id));
  return rows[0]?.id;
}

async function settle(page, ms = 3500) {
  try { await page.waitForLoadState('networkidle', { timeout: 20000 }); } catch { /* the app keeps a live connection */ }
  await page.evaluate(() => document.fonts && document.fonts.ready);
  await page.waitForTimeout(ms);
}

async function main() {
  const deal = await latestDealId();
  const browser = await chromium.launch();
  for (const [name, dev] of Object.entries(DEVICES)) {
    const dir = path.join(OUT, name);
    fs.mkdirSync(dir, { recursive: true });
    const { width, height, ...rest } = dev;
    const ctx = await browser.newContext({ viewport: { width, height }, ...rest, locale: 'en-US', colorScheme: 'light' });
    const page = await ctx.newPage();
    const shot = async (n, label) => {
      const file = path.join(dir, `${String(n).padStart(2, '0')}-${label}.png`);
      await page.screenshot({ path: file });
      console.log('wrote', file);
    };
    // 1 Deals, Latest news
    await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
    await settle(page, 5000);
    await shot(1, 'deals');
    // 2 A deal and its term sheet
    if (deal) {
      await page.goto(`${BASE}/deal/${deal}`, { waitUntil: 'domcontentloaded' });
      await settle(page);
      await shot(2, 'deal');
    }
    // 3 Every deal
    await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
    await settle(page);
    const every = page.getByText(/^Every deal/).first();
    if (await every.count()) {
      await every.click();
      await settle(page);
      // Scroll the list so the deals of the registers show, not only the heading.
      await page.mouse.move(dev.width / 2, dev.height * 0.7);
      await page.mouse.wheel(0, Math.round(dev.height * 0.62));
      await page.waitForTimeout(2500);
      await shot(3, 'every-deal');
    }
    // 4 Nations
    await page.goto(`${BASE}/nations`, { waitUntil: 'domcontentloaded' });
    await settle(page);
    await shot(4, 'nations');
    // 5 A nation
    await page.goto(`${BASE}/nation/${NATION}`, { waitUntil: 'domcontentloaded' });
    await settle(page);
    await shot(5, 'nation');
    // 6 Join the Community
    await page.goto(`${BASE}/sign-in`, { waitUntil: 'domcontentloaded' });
    await settle(page, 2500);
    await shot(6, 'join');
    await ctx.close();
  }
  await browser.close();
}

main().catch((e) => { console.error(e); process.exit(1); });
