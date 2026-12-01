import assert from 'node:assert/strict';

export async function acceptPublishedPost(page, { theme, screenshot = async () => {} }) {
  const article = page.locator('article.sod29-reading-post:has(.sod29-reading-source[data-public-post-id])');
  const title = article.getByRole('heading', { level: 1 });
  const help = article.locator('.sod29-orientation-host .sod29-learn-mark-trigger');
  await title.waitFor({ timeout: 18000 });
  await help.waitFor({ timeout: 18000 });
  assert.equal(await page.locator('html').getAttribute('data-theme-2029'), theme, 'reader theme');
  const geometry = await article.evaluate((element) => {
    const box = selector => element.querySelector(selector).getBoundingClientRect();
    const heading = box('h1');
    const trigger = box('.sod29-orientation-host .sod29-learn-mark-trigger');
    return {
      overlap: Math.min(heading.right, trigger.right) > Math.max(heading.left, trigger.left)
        && Math.min(heading.bottom, trigger.bottom) > Math.max(heading.top, trigger.top),
      overflow: document.documentElement.scrollWidth > innerWidth,
      triggerHeight: trigger.height,
      triggerWidth: trigger.width,
    };
  });
  const stack = article.locator('.research-reading[data-reading-timeline]');
  const research = Boolean(await stack.count());
  const samples = research ? await readResearchContrast(stack)
    : await readContrast(article, ['h1', '.sod29-reading-source p']);
  const problems = [
    geometry.overlap && 'the help trigger overlaps the Post title',
    geometry.overflow && 'horizontal page overflow',
    Math.min(geometry.triggerHeight, geometry.triggerWidth) < 44 && 'help touch target',
    ...samples.filter(sample => sample.ratio < 4.5).map(sample => `${sample.selector} contrast ${sample.ratio.toFixed(2)}`),
  ].filter(Boolean);
  assert.equal(problems.length, 0, problems.join(' · '));
  await help.click();
  const panel = article.locator('.sod29-learn-mark-disclosure');
  await panel.waitFor();
  assert.equal(await panel.evaluate(node => {
    const { left, right } = node.getBoundingClientRect();
    return left >= 0 && right <= document.documentElement.clientWidth;
  }), true, 'help is inside the viewport');
  await page.keyboard.press('Escape');
  await panel.waitFor({ state: 'hidden' });
  assert.equal(await help.evaluate(node => node === document.activeElement), true, 'Escape returns focus to help');

  const details = article.locator('.sod29-post-details');
  await details.locator(':scope > summary').click();
  assert.equal(await details.evaluate(node => node.open), true, 'Post details open');
  if (research) {
    const connections = details.locator('#post-public-connections[aria-busy="false"]');
    await connections.waitFor();
    const more = connections.getByRole('button', { name: /^עוד \d+$/ });
    if (await more.count()) await more.click();
    const visibleValues = await stack.locator('.research-front-number[data-gem]').evaluateAll(links =>
      [...new Set(links.map(link => link.dataset.gem))]);
    const numberLinks = await connections.locator('a[href]').evaluateAll(links => links.map(link => new URL(link.href).pathname));
    for (const value of visibleValues) assert.ok(numberLinks.includes(`/number/${value}`), `Post details number ${value}`);
  }
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'open details stay within the viewport');
  await screenshot('details');
  await details.locator(':scope > summary').click();

  if (research) {
    const depth = stack.locator('[data-sod-unit]').first().locator('details[data-map-depth]');
    await depth.locator(':scope > summary').scrollIntoViewIfNeeded();
    await screenshot('expanded-unit');
  }
  return { ...geometry, samples };
}

async function readResearchContrast(stack) {
  const unit = stack.locator('[data-sod-unit]').first();
  const depth = unit.locator('details[data-map-depth]').first();
  const summary = depth.locator(':scope > summary');
  if (!await depth.evaluate(node => node.open)) await summary.click();
  const samples = await readContrast(unit, ['h2', '[data-map-essence]', '[data-reading-unit-content] > p', '.research-front-number bdi',
    '.research-letter-row b', '.research-calculations a b', '.research-calculations a strong']);
  assert.ok(samples.length >= 4, 'representative Post body elements');
  return samples;
}

function readContrast(root, selectors) {
  return root.evaluate((element, selectors) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const context = canvas.getContext('2d');
    const rgba = value => {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = 'transparent';
      context.fillStyle = value;
      context.fillRect(0, 0, 1, 1);
      return [...context.getImageData(0, 0, 1, 1).data];
    };
    const luminance = color => color.slice(0, 3).map(channel => channel / 255)
      .map(channel => channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4)
      .reduce((sum, channel, index) => sum + channel * [.2126, .7152, .0722][index], 0);
    const ratio = (a, b) => (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
    const background = node => {
      for (let parent = node; parent; parent = parent.parentElement) {
        const style = getComputedStyle(parent);
        const solid = rgba(style.backgroundColor);
        if (solid[3] === 255) return [solid];
        // Authored gradients without a solid base were the Day regression.
        const stops = style.backgroundImage.match(/(?:rgba?|color|oklab|oklch)\([^()]+\)/g) || [];
        const opaque = stops.map(rgba).filter(color => color[3] === 255);
        if (opaque.length) return opaque;
      }
      return [rgba('white')];
    };
    return selectors.flatMap(selector => {
      const node = element.querySelector(selector);
      if (!node || !node.getClientRects().length) return [];
      const style = getComputedStyle(node);
      const ink = rgba(style.webkitTextFillColor || style.color);
      return [{ selector, ratio: ink[3] === 255 ? Math.min(...background(node).map(bg => ratio(luminance(ink), luminance(bg)))) : 0 }];
    });
  }, selectors);
}
