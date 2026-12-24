// The palace frame (the only build since package 1). ZURIEL 22.12.2026: every gematria opens the one calculator window; the Number window is one press inside it.
const { expect } = require('@playwright/test');

const calculatorWindow = (page) => page.getByRole('dialog', { name: 'מחשבון גימטריה', exact: true });

/** The calculator window is open and its current method shows `value` (and holds `expression`, when one is given). */
async function expectCalculatorWindow(page, { value = null, expression = null } = {}) {
  const calculator = calculatorWindow(page);
  await expect(calculator).toBeVisible({ timeout: 30_000 });
  if (value != null) await expect(calculator.locator('button.chip[aria-current="true"]')).toContainText(Number(value).toLocaleString('en-US'), { timeout: 30_000 });
  if (expression != null) await expect(calculator.getByRole('textbox', { name: 'שם, מילה או ביטוי, או מספר' })).toHaveValue(expression);
  return calculator;
}

/** From the open calculator window to the existing Number window, in the same panel. */
async function openNumberWindow(page) {
  await calculatorWindow(page).getByRole('button', { name: /^חלונית המספר/ }).click();
  const drawer = page.locator('.sod29-number-drawer2029');
  await expect(drawer).toBeVisible({ timeout: 30_000 });
  return drawer;
}

/** A number or a phrase from any page: גימטריה in the bottom bar, then the empty Number window inside it, which asks for the value. */
async function openNumberFromBar(page, value) {
  await (await frameAction(page, 'gematria.open')).click();
  await calculatorWindow(page).getByRole('button', { name: /^חלונית המספר/ }).click();
  const entry = page.getByRole('dialog', { name: 'מספר / ביטוי', exact: true });
  await expect(entry.getByRole('textbox')).toHaveValue('', { timeout: 30_000 });
  await expect(page.locator('[data-number-core-root]')).toHaveCount(0);
  await entry.getByRole('textbox').fill(String(value));
  await entry.getByRole('button', { name: 'פתח', exact: true }).click();
  const drawer = page.locator('.sod29-number-drawer2029');
  await expect(drawer).toBeVisible({ timeout: 30_000 });
  return drawer;
}

/** An action of the frame by its fixed identity (scripts/lib/frameActions2029.mjs), not by its wording. */
async function frameAction(page, id) {
  return (await import('../../scripts/lib/frameActions2029.mjs')).frameAction(page, id);
}

/** The same for an action of a page or a window (scripts/lib/pageActions2029.mjs). */
async function siteAction(page, id) {
  return (await import('../../scripts/lib/pageActions2029.mjs')).siteAction(page, id);
}

module.exports = { calculatorWindow, expectCalculatorWindow, openNumberWindow, openNumberFromBar, frameAction, siteAction };
