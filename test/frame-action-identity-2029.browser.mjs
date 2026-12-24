// Fixed identity for the frame's actions (package 15, first scope), on the built palace.
// 1. Every action is found by its id on the phone and on the computer, and the open ones open what they say. No wording is used here.
// 2. Separately: every control of the frame has a name, and no two controls of one area share a name.
import './live-locks-337.browser.mjs'; // the same built frame when the owner closes an area (package 7)
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { startFixture } from './helpers/authBrowserFixture.mjs';
import { FRAME_ACTIONS, frameAction } from '../scripts/lib/frameActions2029.mjs';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
let fixture, browser;
before(async () => {
  // The hall is open to the public by its live switch (ZURIEL 22.12.2026). Without the row the frame fails closed and rightly draws no entry to it.
  fixture = await startFixture({ supabase: ({ url }) => url.pathname.endsWith('/site_flags') ? { body: [{ key: 'lock_heichal', enabled: false, mode: null, message: null }] } : null });
  browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined, args: fixture.chromiumArgs, env: fixture.browserEnv });
});
after(async () => { await browser?.close(); await fixture?.close(); });

const SIZES = [['phone', 390, 844], ['desktop', 1440, 900]];
const PAGE = '/number/533';
const open = async (width, height) => {
  const context = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width, height }, locale: 'he-IL', reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto(fixture.origin + PAGE, { waitUntil: 'domcontentloaded' });
  await frameAction(page, 'research.save').waitFor({ timeout: 15000 });
  await frameAction(page, 'more.open').waitFor();
  return { context, page };
};
const dialog = (page) => page.locator('[role=dialog]').filter({ visible: true });
const close = async (page) => { await page.keyboard.press('Escape'); await dialog(page).first().waitFor({ state: 'hidden', timeout: 5000 }); };

for (const [device, width, height] of SIZES) {
  const here = FRAME_ACTIONS.filter((entry) => entry.on === 'both' || entry.on === device);

  test(`${device}: every action is found once by its identity, open or closed as declared`, async () => {
    const { context, page } = await open(width, height);
    const problems = [];
    const check = async (entry) => {
      const control = frameAction(page, entry.id);
      await control.first().waitFor({ timeout: 6000 }).catch(() => {});
      const count = await control.count();
      if (count !== 1) return problems.push(`${entry.id}: found ${count}`);
      const disabled = await control.isDisabled();
      if (entry.closed !== 'release' && disabled !== Boolean(entry.closed)) problems.push(`${entry.id}: ${disabled ? 'closed' : 'open'}, declared ${entry.closed ? 'closed' : 'open'}`);
    };
    for (const entry of here.filter((item) => !item.inside)) await check(entry);
    for (const parent of ['more.open', 'now.open']) {
      await frameAction(page, parent).click();
      await dialog(page).first().waitFor();
      for (const entry of here.filter((item) => item.inside === parent)) await check(entry);
      await close(page);
    }
    assert.deepEqual(problems, []);
    await context.close();
  });

  test(`${device}: the open actions of the frame open their panel`, async () => {
    const { context, page } = await open(width, height);
    const failed = [];
    for (const entry of here.filter((item) => item.opens === 'panel' && !item.closed && !item.inside && !item.page)) {
      await frameAction(page, entry.id).click();
      const shown = await dialog(page).first().waitFor({ timeout: 8000 }).then(() => true, () => false);
      if (!shown) failed.push(entry.id); else await close(page);
    }
    assert.deepEqual(failed, []);
    await context.close();
  });

  test(`${device}: every frame control has a name, and none is repeated inside its area`, async () => {
    const { context, page } = await open(width, height);
    const names = (scope) => page.locator(scope).filter({ visible: true }).first().evaluate((area) => [...area.querySelectorAll('button,a[href],summary,[role=button],[role=tab]')]
      .filter((el) => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden')
      .map((el) => (el.getAttribute('aria-label') || (el.getAttribute('aria-labelledby') || '').split(' ').map((id) => document.getElementById(id)?.textContent || '').join(' ').trim() || el.textContent || '').replace(/\s+/g, ' ').trim()));
    const verify = (area, list) => {
      assert.ok(list.length > 0, `${area}: no controls`);
      assert.deepEqual(list.filter((name) => !/[\p{L}\p{N}]/u.test(name)), [], `${area}: a control without a name`);
      assert.deepEqual(list.filter((name, index) => list.indexOf(name) !== index), [], `${area}: a repeated name`);
    };
    for (const [area, scope] of [['top bar', '.sod29-header'], ['bottom bar', '.sod29-command-island'], ['research row', '.research337'], ...(device === 'desktop' ? [['side menu', '.sod29-sidebar']] : [])]) verify(area, await names(scope));
    for (const id of ['more.open', 'now.open']) {
      await frameAction(page, id).click();
      await dialog(page).first().waitFor();
      await page.waitForTimeout(500);
      verify(id, await names('[role=dialog]'));
      await close(page);
    }
    await context.close();
  });
}
