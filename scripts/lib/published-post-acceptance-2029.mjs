import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

const origin = 'https://sod1820.co.il';
const sourceSelector = 'figure.research-source[id]:has(blockquote), .research-transcript[id]';
const anchorPattern = /^[a-zA-Z][a-zA-Z0-9_-]{0,79}$/;
const digestPattern = /^[a-f0-9]{64}$/;
const datePattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{2}:\d{2}$/;
const assetPattern = /^\/storage\/v1\/object\/public\/(?:media|gallery|magar)\/[a-zA-Z0-9/_.-]+$/;
const sha256 = value => createHash('sha256').update(value).digest('hex');
const numberPattern = /^\d+$/;
const uuidPattern = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;

export function parsePublishedPostSources(raw, paths) {
  if (!raw) return new Map();
  const manifest = JSON.parse(raw);
  assert.ok(manifest && typeof manifest === 'object' && !Array.isArray(manifest), 'Post source manifest must be an object');
  const requested = new Set(paths.map(path => new URL(path, origin).pathname));
  for (const [path, entry] of Object.entries(manifest)) {
    assert.ok(requested.has(path) && /^\/post\/[^/]+$/.test(path), 'Source manifest path must be a requested Post');
    assert.ok(Array.isArray(entry?.sources) && Array.isArray(entry.players), 'Source manifest needs sources and players');
    assert.ok(entry.sources.length <= 40 && entry.players.length <= 24, 'Source manifest exceeds acceptance bounds');
    assert.equal(new Set(entry.sources.map(source => source.anchor)).size, entry.sources.length, 'Duplicate source anchor');
    assert.equal(new Set(entry.players.map(player => player.anchor)).size, entry.players.length, 'Duplicate player anchor');
    for (const { anchor, at, hash, cues } of entry.sources) {
      assert.ok(typeof anchor === 'string' && anchorPattern.test(anchor) && datePattern.test(at) && digestPattern.test(hash), 'Invalid reviewed source');
      assert.ok(cues === undefined || Number.isSafeInteger(cues) && cues > 0, 'Invalid transcript cue count');
    }
    for (const { anchor, asset, start, end, full } of entry.players) {
      assert.ok(typeof anchor === 'string' && anchorPattern.test(anchor) && assetPattern.test(asset) && !asset.includes('//'), 'Invalid public player identity');
      assert.ok(Number.isFinite(start) && Number.isFinite(end) && start >= 0 && end > start, 'Invalid playback boundaries');
      assert.ok(full === undefined || full === true && start === 0, 'Invalid full-player boundary');
    }
    if (entry.visual !== undefined) {
      const { reference, cover, units } = entry.visual;
      assert.ok(typeof reference === 'string' && reference.trim() && cover === true && Array.isArray(units), 'Visual acceptance needs an approved reference and a cover');
      assert.equal(new Set(units.map(unit => unit.anchor)).size, units.length, 'Duplicate reference unit');
      for (const unit of units) {
        assert.ok(anchorPattern.test(unit.anchor) && Number.isSafeInteger(unit.letters) && unit.letters >= 0
          && (unit.illustration === undefined || typeof unit.illustration === 'boolean')
          && Array.isArray(unit.coins) && unit.coins.every(value => typeof value === 'string' && numberPattern.test(value)), 'Invalid reference unit');
      }
    }
    if (entry.connections !== undefined) {
      const { findings, numbers } = entry.connections;
      assert.ok(Array.isArray(findings) && findings.every(id => typeof id === 'string' && uuidPattern.test(id))
        && Array.isArray(numbers) && numbers.every(value => typeof value === 'string' && numberPattern.test(value)), 'Invalid public graph projections');
      assert.equal(new Set(findings).size, findings.length, 'Duplicate public finding');
      assert.equal(new Set(numbers).size, numbers.length, 'Duplicate graph number');
    }
  }
  return new Map(Object.entries(manifest));
}

export function watchPostAudio(page) {
  const requests = [];
  const byRequest = new WeakMap();
  page.on('request', request => {
    if (request.resourceType() !== 'media') return;
    const url = new URL(request.url());
    url.hash = '';
    const row = { url: url.href, range: Boolean(request.headers().range) };
    byRequest.set(request, row);
    requests.push(row);
  });
  page.on('response', response => {
    const row = byRequest.get(response.request());
    if (row) row.status = response.status();
  });
  page.on('requestfailed', request => {
    const row = byRequest.get(request);
    if (row) row.failed = true;
  });
  return requests;
}

async function openEvidence(locator) {
  for (const disclosure of await locator.locator('xpath=ancestor-or-self::details').all()) {
    if (!await disclosure.evaluate(element => element.open)) await disclosure.locator(':scope > summary').click();
  }
  await locator.scrollIntoViewIfNeeded();
}

async function verifyPlayback(page, player, { start, end, full }) {
  const state = () => player.evaluate(audio => ({
    time: audio.currentTime, duration: Number.isFinite(audio.duration) ? audio.duration : null,
    paused: audio.paused, mediaError: audio.error?.code ?? null, readyState: audio.readyState,
  }));
  try {
    await player.press('Space');
    const handle = await player.elementHandle();
    const advanced = Math.min(.15, end ? (end - start) / 3 : .15);
    try {
      await page.waitForFunction(({ audio, start, advanced }) => !audio.paused && !audio.seeking && audio.currentTime >= start + advanced
        || Boolean(audio.error), { audio: handle, start, advanced }, { timeout: 8000 });
      const playing = await state();
      assert.ok(!playing.mediaError && !playing.paused && playing.time < start + 2.5, 'Playback did not start inside the expected range');
      if (full) {
        assert.ok(Math.abs(playing.duration - end) <= .05, 'Full recording duration differs');
      } else if (end && end - start > 1) {
        await player.evaluate((audio, end) => { audio.currentTime = end - .35; }, end);
        await page.waitForFunction(audio => audio.paused || Boolean(audio.error), handle, { timeout: 5000 });
        const stopped = await state();
        assert.ok(!stopped.mediaError && Math.abs(stopped.time - end) <= .5, 'Playback did not stop at the expected end');
      }
      return { played: true, duration: playing.duration };
    } finally { await handle.dispose(); }
  } catch (error) {
    return { played: false, reason: error.name, ...await state() };
  } finally {
    await player.evaluate(audio => audio.pause()).catch(() => {});
  }
}

export async function acceptPublishedPostSources(page, { expected, audioRequests }) {
  const article = page.locator('article.sod29-reading-post:has(.sod29-reading-source[data-public-post-id])');
  await article.waitFor({ timeout: 18000 });
  const issues = [];
  const observed = await article.locator(sourceSelector).evaluateAll(items => items.map(item => item.id));
  const reviewedSources = [];
  const players = article.locator('.sod29-reading-source audio');
  const playerCount = await players.count();
  if (!expected && (observed.length || await article.locator('[data-source-audio]').count())) {
    issues.push('Reviewed Post source manifest is missing');
  }
  if (expected) {
    const expectedAnchors = new Set(expected.sources.map(source => source.anchor));
    if (observed.some(anchor => !expectedAnchors.has(anchor))) issues.push('Unreviewed source in Post');
    if (playerCount !== expected.players.length) issues.push(`Expected ${expected.players.length} audio players, found ${playerCount}`);
    for (const source of expected.sources) {
      const item = article.locator(`#${source.anchor}`);
      if (await item.count() !== 1 || observed.filter(anchor => anchor === source.anchor).length !== 1) {
        issues.push(`${source.anchor}: source missing or duplicated`);
        continue;
      }
      await openEvidence(item);
      const projected = await item.evaluate((node, transcript) => {
        const time = node.querySelector('time[datetime]');
        const cues = [...node.querySelectorAll(':scope > ol > li')].map(line =>
          [line.querySelector('bdi')?.textContent.trim(), line.querySelector('span')?.textContent]);
        return { at: time?.getAttribute('datetime'), shownTime: time?.getClientRects().length ? time.textContent : null,
          quote: transcript ? JSON.stringify(cues) : node.querySelector('blockquote')?.textContent, cues: cues.length };
      }, source.cues !== undefined);
      const time = projected.at === source.at && projected.shownTime?.includes(source.at.slice(11, 16)) === true;
      const content = typeof projected.quote === 'string' && sha256(projected.quote) === source.hash
        && (source.cues === undefined || projected.cues === source.cues);
      reviewedSources.push({ anchor: source.anchor, time, content, cues: projected.cues });
      if (!time) issues.push(`${source.anchor}: source timestamp missing or differs`);
      if (!content) issues.push(`${source.anchor}: reviewed quote or transcript differs`);
    }
  }

  const playback = [];
  const playedAssets = new Set();
  const targets = expected?.players ?? Array.from({ length: playerCount }, (_, index) => ({ index, start: 0 }));
  for (const { anchor, index, asset, ...bounds } of targets) {
    const player = anchor ? article.locator(`#${anchor} > audio`) : players.nth(index);
    const label = anchor ?? `audio ${index + 1}`;
    if (await player.count() !== 1) { issues.push(`${label}: player missing or duplicated`); continue; }
    await openEvidence(player);
    const audio = await player.evaluate(node => ({
      url: node.src || node.querySelector('source[src]')?.src || '', controls: node.controls, preload: node.preload,
      autoplay: node.autoplay,
    }));
    const url = audio.url && new URL(audio.url);
    const fragment = url && /^#t=(\d+(?:\.\d+)?)(?:,(\d+(?:\.\d+)?))?$/.exec(url.hash);
    if (!audio.controls || audio.preload !== 'none' || audio.autoplay) issues.push(`${label}: player is not on demand`);
    if (asset && (!url || url.origin !== 'https://linswmnnkjxvweumprav.supabase.co' || url.pathname !== asset)) {
      issues.push(`${label}: player is attached to another source`);
    }
    if (asset && (bounds.full && !fragment ? Boolean(url?.hash)
      : !fragment || Number(fragment[1]) !== bounds.start || Number(fragment[2]) !== bounds.end)) {
      issues.push(`${label}: player boundaries differ from the reviewed source`);
    }
    const playbackBounds = asset ? bounds : { start: Number(fragment?.[1] || 0), end: Number(fragment?.[2] || 0) };
    if (url) url.hash = '';
    const matching = () => url ? audioRequests.filter(row => row.url === url.href) : [];
    if (url && !playedAssets.has(url.href) && matching().length) issues.push(`${label}: audio was requested before playback`);
    if (url) playedAssets.add(url.href);
    const result = await verifyPlayback(page, player, playbackBounds);
    playback.push({ anchor: label, ...result, network: matching().map(({ status, failed, range }) => ({ status, failed, range })) });
    if (!result.played) issues.push(`${label}: playback failed`);
  }
  return { observed, reviewedSources, playback, issues };
}

export function comparePublishedPostFloor({ cover, inventory }, reference) {
  if (!reference) return [];
  const problems = [];
  if (reference.cover && !cover) problems.push('the verified reading cover is missing');
  for (const prior of reference.units) {
    const current = inventory.find(unit => unit.anchor === prior.anchor);
    if (!current) { problems.push(`${prior.anchor}: reference unit is missing`); continue; }
    if (!current.titleCentered || !current.hasOrnament || !current.ornamentClear || !current.disclosure) {
      problems.push(`${prior.anchor}: reference title, ornament or expansion regressed`);
    }
    if ((prior.illustration || prior.letters > 0) && (!current.art?.beforeText || current.art.letters < prior.letters)) {
      problems.push(`${prior.anchor}: reference letter illustration regressed`);
    }
    const currentCoins = new Set(current.coins.filter(coin => coin.royal && coin.url === `/number/${coin.value}`).map(coin => coin.value));
    if (prior.coins.some(value => !currentCoins.has(value))) problems.push(`${prior.anchor}: reference gold number links regressed`);
  }
  return problems;
}

export async function acceptPublishedPost(page, { theme, screenshot = async () => {}, expected }) {
  const article = page.locator('article.sod29-reading-post:has(.sod29-reading-source[data-public-post-id])');
  const title = article.getByRole('heading', { level: 1 });
  const help = article.locator('.sod29-orientation-host .sod29-learn-mark-trigger');
  await title.waitFor({ timeout: 18000 });
  await help.waitFor({ timeout: 18000 });
  assert.equal(await page.locator('html').getAttribute('data-theme-2029'), theme, 'reader theme');
  const cover = article.locator('.sod29-reading-hero .sod29-reading-cover img');
  const coverCount = await cover.count();
  assert.ok(coverCount <= 1, 'the opening has at most one reading cover');
  if (coverCount) {
    await cover.scrollIntoViewIfNeeded();
    await cover.evaluate(image => image.decode());
  }
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  const geometry = await article.evaluate((element) => {
    const box = selector => element.querySelector(selector).getBoundingClientRect();
    const heading = box('h1');
    const trigger = box('.sod29-orientation-host .sod29-learn-mark-trigger');
    const details = box('.sod29-post-details > summary');
    const hero = box('.sod29-reading-hero');
    const overlap = (a, b) => Math.min(a.right, b.right) > Math.max(a.left, b.left)
      && Math.min(a.bottom, b.bottom) > Math.max(a.top, b.top);
    const cover = element.querySelector('.sod29-reading-hero .sod29-reading-cover img');
    const bars = [...document.querySelectorAll('.sod29-header, .sod29-command-island.is-single-command-bar')];
    return {
      overlap: overlap(heading, trigger),
      detailsOverlap: overlap(heading, details) || overlap(details, trigger),
      barsOverlap: bars.some(bar => [heading, trigger, details].some(control => overlap(bar.getBoundingClientRect(), control))),
      frameOverlapPairs: bars.flatMap(bar => [['title', heading], ['help', trigger], ['details', details]]
        .filter(([, control]) => overlap(bar.getBoundingClientRect(), control))
        .map(([name, control]) => ({ name, bar: bar.className,
          controlRect: control.toJSON(), barRect: bar.getBoundingClientRect().toJSON() }))),
      overflow: document.documentElement.scrollWidth > innerWidth,
      triggerHeight: trigger.height,
      triggerWidth: trigger.width,
      detailsHeight: details.height,
      openingHeight: Math.round(hero.height),
      cover: cover ? { width: cover.naturalWidth, height: cover.naturalHeight,
        displayedWidth: Math.round(cover.getBoundingClientRect().width),
        inOpening: cover.getBoundingClientRect().left >= hero.left && cover.getBoundingClientRect().right <= hero.right } : null,
    };
  });
  await screenshot('opening');
  // Run 57 diagnosis only: keep the existing barsOverlap failure below unchanged.
  // A normal scroll and unforced trial click distinguish transient overlay from a blocked control.
  if (geometry.barsOverlap) {
    const diagnostics = [];
    try {
      for (const [name, target] of [['help', help], ['details', article.locator('.sod29-post-details > summary')]]) {
        await target.evaluate(node => node.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' }));
        const beforeTrial = await target.evaluate(node => {
          const rect = node.getBoundingClientRect();
          const x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
          const hit = document.elementFromPoint(x, y);
          return { rect: rect.toJSON(), scrollY, viewport: { width: innerWidth, height: innerHeight },
            centerHitsControl: hit === node || node.contains(hit), hitClass: hit?.className || null,
            frame: [...document.querySelectorAll('.sod29-header, .sod29-command-island.is-single-command-bar')]
              .map(bar => ({ className: bar.className, rect: bar.getBoundingClientRect().toJSON() })) };
        });
        let trialClick = true, reason = null;
        try { await target.click({ trial: true, timeout: 5000 }); }
        catch (error) { trialClick = false; reason = String(error.message || error).split('\n')[0]; }
        diagnostics.push({ name, beforeTrial, trialClick, reason });
        await screenshot(`scroll-${name}`).catch(() => {});
      }
    } finally {
      await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    }
    console.log(`RUN57_FRAME_DIAGNOSTICS ${JSON.stringify({ pairs: geometry.frameOverlapPairs, controls: diagnostics })}`);
  }
  const stack = article.locator('.research-reading[data-reading-timeline]');
  const research = Boolean(await stack.count());
  const inventory = research ? await stack.locator('[data-sod-unit]').evaluateAll(units => units.map(unit => {
    const front = unit.querySelector('.research-unit-front');
    const heading = front?.querySelector('h2[data-sod-role="title"]');
    const ornament = heading && getComputedStyle(heading, '::before');
    const art = unit.querySelector('.research-front-hint');
    const essence = unit.querySelector('[data-map-essence]');
    const depth = unit.querySelector('details[data-map-depth]');
    return { anchor: unit.id, titleCentered: heading && getComputedStyle(heading).textAlign === 'center',
      hasOrnament: Boolean(ornament && !['none', 'normal'].includes(ornament.content)),
      ornamentClear: ornament && parseFloat(getComputedStyle(heading).paddingBlockStart) >= parseFloat(ornament.lineHeight),
      coins: [...unit.querySelectorAll('.research-front-number')].map(link =>
        ({ value: link.dataset.gem, royal: link.classList.contains('r29-coin'), url: new URL(link.href).pathname })),
      art: art ? { letters: art.querySelectorAll('.research-letter-row b').length,
        beforeText: Boolean(essence && art.compareDocumentPosition(essence) & Node.DOCUMENT_POSITION_FOLLOWING) } : null,
      disclosure: Boolean(depth?.querySelector(':scope > summary')),
    };
  })) : [];
  const adopted = research && await stack.evaluate(node => node.classList.contains('r29-hall'));
  const bodySamples = research ? await readResearchContrast(stack)
    : await readContrast(article, ['h1', '.sod29-reading-source p']);
  const samples = [...bodySamples, ...await readContrast(article, ['.sod29-learn-mark-label', '.sod29-post-details-label'])];
  const problems = [
    geometry.overlap && 'the help trigger overlaps the Post title',
    geometry.detailsOverlap && 'Post details overlaps a title or a control',
    geometry.barsOverlap && 'a frame bar overlaps the Post opening controls',
    geometry.overflow && 'horizontal page overflow',
    Math.min(geometry.triggerHeight, geometry.triggerWidth) < 44 && 'help touch target',
    geometry.detailsHeight < 44 && 'Post details touch target',
    geometry.cover && (!geometry.cover.inOpening || !geometry.cover.displayedWidth || !geometry.cover.width) && 'reading cover is clipped or unavailable',
    ...comparePublishedPostFloor({ cover: geometry.cover, inventory }, expected?.visual),
    ...(adopted ? inventory.flatMap(unit => [
      (!unit.titleCentered || !unit.hasOrnament || !unit.ornamentClear) && `${unit.anchor}: title or ornament`,
      unit.coins.some(coin => !coin.royal || coin.url !== `/number/${coin.value}`) && `${unit.anchor}: canonical gold number link`,
      unit.art && !unit.art.beforeText && `${unit.anchor}: illustration follows the explanation`,
      !unit.disclosure && `${unit.anchor}: unit expansion missing`,
    ]) : []),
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
  const visibleValues = research ? await stack.locator('.research-front-number[data-gem]').evaluateAll(links =>
    [...new Set(links.map(link => link.dataset.gem))]) : [];
  const expectedConnections = expected?.connections;
  const expectedFindings = (expectedConnections?.findings || []).map(id => `finding-${id}`);
  const graphNumbers = expectedConnections?.numbers || [];
  if (visibleValues.length || expectedFindings.length || graphNumbers.length) {
    const connections = details.locator('#post-public-connections[aria-busy="false"]');
    await connections.waitFor();
    const more = connections.getByRole('button', { name: /^עוד \d+$/ });
    if (await more.count()) await more.click();
    const links = await connections.locator('a[href]').evaluateAll(items => items.map(link => ({
      path: new URL(link.href).pathname, id: link.dataset.postConnection, fromGraph: link.title.startsWith('קשר בגרף המציאות ·'),
    })));
    for (const value of visibleValues) assert.ok(links.some(link => link.path === `/number/${value}`), `Post details number ${value}`);
    for (const id of expectedFindings) assert.ok(links.some(link => link.id === id), `Post details public finding ${id}`);
    for (const value of graphNumbers) assert.ok(links.some(link => link.path === `/number/${value}` && link.fromGraph), `Post details graph number ${value}`);
  }
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'open details stay within the viewport');
  await screenshot('details');
  await details.locator(':scope > summary').click();

  if (research) {
    const depth = stack.locator('[data-sod-unit]').first().locator('details[data-map-depth]');
    await depth.locator(':scope > summary').scrollIntoViewIfNeeded();
    await screenshot('expanded-unit');
  }
  return { ...geometry, samples, inventory };
}

async function readResearchContrast(stack) {
  const selectors = ['h2', '[data-map-essence]', '[data-reading-unit-content] > p', '.research-front-number bdi',
    ...Array.from({ length: 6 }, (_, index) => `.research-letter-row .letter-shade-${index}`),
    '.research-calculations a b', '.research-calculations a strong'];
  const units = await stack.locator('[data-sod-unit]').all();
  const samples = [];
  for (const [index, unit] of units.entries()) {
    const depth = unit.locator('details[data-map-depth]').first();
    const summary = depth.locator(':scope > summary');
    const wasOpen = await depth.evaluate(node => node.open);
    if (!wasOpen) await summary.click();
    const anchor = await unit.getAttribute('id');
    const ownSamples = await readContrast(unit, selectors);
    assert.ok(ownSamples.length >= 2 && (index > 0 || ownSamples.length >= 4), `${anchor}: representative Post body elements`);
    samples.push(...ownSamples.map(sample => ({ ...sample, anchor })));
    if (!wasOpen && index > 0) await summary.click();
  }
  return samples;
}

export function readContrast(root, selectors) {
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
    const gradientStops = style => (style.backgroundImage.match(/(?:rgba?|color|oklab|oklch)\([^()]+\)/g) || []).map(rgba).filter(color => color[3] === 255);
    const background = node => {
      for (let parent = node; parent; parent = parent.parentElement) {
        const style = getComputedStyle(parent);
        const solid = rgba(style.backgroundColor);
        if (solid[3] === 255) return [solid];
        // Authored gradients without a solid base were the Day regression.
        const opaque = gradientStops(style);
        if (opaque.length) return opaque;
      }
      return [rgba('white')];
    };
    return selectors.flatMap(selector => {
      const node = element.querySelector(selector);
      if (!node || !node.getClientRects().length) return [];
      const style = getComputedStyle(node);
      const fill = rgba(style.webkitTextFillColor || style.color);
      // Letters filled by their own gradient (background-clip: text, the title of the royal gate): every stop is an ink, and the ground is behind the
      // letters, not in them. A transparent fill with no opaque stop of its own stays a failure.
      const clipped = fill[3] === 0 && [style.webkitBackgroundClip, style.backgroundClip].includes('text');
      const inks = fill[3] === 255 ? [fill] : clipped ? gradientStops(style) : [];
      const grounds = background(clipped ? node.parentElement : node);
      return [{ selector, ratio: inks.length ? Math.min(...inks.flatMap(ink => grounds.map(bg => ratio(luminance(ink), luminance(bg))))) : 0 }];
    });
  }, selectors);
}

// Rendered-line alignment (Design V2 §14.14 item 4, ZURIEL 9.12.2026), read from what the browser actually shows and not from the page's own marks:
// a block of up to two rendered lines is centred; continuous text (prose or source) above two lines is not centred, unless its unit's editor chose
// centring. Verses and quotations are editorial and are only counted. Read-only; the measured blocks are the ones the page's own function reads.
export async function measurePostLineAlignment(page) {
  return page.evaluate(() => {
    const root = document.querySelector('article.sod29-reading-post .sod29-reading-source');
    if (!root) return { blocks: 0, issues: ['no reading source'] };
    const SKIP = "li,table,pre,svg,summary,[data-sod-skip],[data-post-voice='original'] *";
    const OWN = 'img,video,iframe,figure,table,ul,ol,pre';
    const issues = []; let short = 0, long = 0, verses = 0, marked = 0, titles = 0;
    for (const el of root.querySelectorAll('[data-sod-role="short"],[data-sod-role="prose"],[data-sod-role="source"],[data-sod-role="verse"]')) {
      if (!/^(P|DIV)$/.test(el.tagName) || el.closest(SKIP) || el.querySelector(OWN)) continue;
      const cs = getComputedStyle(el);
      const lh = parseFloat(cs.lineHeight) || (parseFloat(cs.fontSize) || 16) * 1.5;
      const h = el.getBoundingClientRect().height - ['paddingTop', 'paddingBottom', 'borderTopWidth', 'borderBottomWidth'].reduce((sum, key) => sum + (parseFloat(cs[key]) || 0), 0);
      const lines = h > 0 && lh > 0 ? Math.max(1, Math.round(h / lh - 0.001)) : 0;
      if (!lines) continue;
      const role = el.dataset.sodRole, centred = cs.textAlign === 'center';
      if (el.hasAttribute('data-sod-lines')) marked++;
      if (role === 'verse') { verses++; continue; }
      if (lines <= 2) { short++; if (!centred) issues.push(`${lines} line(s) not centred: ${(el.textContent || '').trim().slice(0, 40)}`); }
      else if (role !== 'short') { long++; if (centred && !el.closest('[data-sod-unit-align="center"]')) issues.push(`${lines} lines centred: ${(el.textContent || '').trim().slice(0, 40)}`); }
    }
    for (const el of root.querySelectorAll('[data-sod-role="title"]')) { if (el.closest(SKIP)) continue; titles++; if (getComputedStyle(el).textAlign !== 'center') issues.push(`title not centred: ${(el.textContent || '').trim().slice(0, 40)}`); }
    return { blocks: short + long + verses, short, long, verses, marked, titles, issues: issues.slice(0, 6), issueCount: issues.length };
  });
}
