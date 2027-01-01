import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { launch, openPopup } from './browser.js';
import { pages } from './fixtures.js';

const source = new URL('../extension/', import.meta.url);
const read = (name) => readFile(new URL(name, source), 'utf8');

let context;
const outside = [];

before(async () => {
  context = await launch({ offline: true });
  await context.route(/^https?:/, (route) => {
    const url = new URL(route.request().url());
    const body = url.origin === 'https://www.youtube.com' && pages[url.pathname];
    if (body) return route.fulfill({ contentType: 'text/html', body });
    if (url.pathname !== '/favicon.ico') outside.push(url.href);
    return route.abort();
  });
});
after(() => context?.close());

async function open(path) {
  const page = await context.newPage();
  await page.goto(`https://www.youtube.com${path}`);
  return page;
}

const visible = (page) => page.locator('[data-t]').evaluateAll((items) =>
  items.filter((item) => item.checkVisibility()).map((item) => item.dataset.t).sort());

const expectVisible = async (page, expected) => {
  const wanted = [...expected].sort();
  let found;
  for (let i = 0; i < 40; i++) {
    found = await visible(page);
    if (JSON.stringify(found) === JSON.stringify(wanted)) return;
    await page.waitForTimeout(50);
  }
  assert.deepEqual(found, wanted);
};

test('home keeps only the Home and Subscriptions links', async () => {
  await expectVisible(await open('/'), ['Home', 'Subscriptions', 'mini Home', 'mini Subscriptions']);
});

test('subscriptions feed stays, other sidebar sections and channels go', async () => {
  await expectVisible(await open('/feed/subscriptions'), ['Home', 'Subscriptions', 'subscription feed']);
});

test('watch page keeps the player, the text below it and the autoplay cancel button', async () => {
  await expectVisible(await open('/watch'), ['player', 'description and comments', 'cancel autoplay']);
});

test('narrow watch page also hides sidebar contents that moved below the video', async () => {
  await expectVisible(await open('/watch-narrow'), ['player', 'description and comments']);
});

test('each popup switch restores its own part in open tabs, and is remembered', async () => {
  const [home, watch, popup] = [await open('/'), await open('/watch'), await openPopup(context)];
  const base = { home: await visible(home), watch: await visible(watch) };
  const flip = (name) => popup.locator(`input[name="${name}"]`).click();

  await flip('home');
  await expectVisible(home, [...base.home, 'home feed']);
  await flip('home');

  await flip('guide');
  await expectVisible(home, [...base.home, 'Shorts', 'More', 'Gaming', 'heading Main', 'guide footer', 'mini Shorts', 'mini More']);
  await flip('guide');
  await expectVisible(home, base.home);

  await flip('endscreen');
  await expectVisible(watch, [...base.watch, 'video wall', 'creator card', 'up next', 'play next']);
  await flip('endscreen');

  await flip('sidebar');
  await expectVisible(watch, [...base.watch, 'playlist']);
  await flip('recommended');
  await expectVisible(watch, [...base.watch, 'playlist', 'related', 'fullscreen grid']);

  await popup.reload();
  await popup.waitForFunction(() => document.querySelector('input[name="home"]').checked);
  assert.equal(await popup.locator('input[name="sidebar"]').isChecked(), false);
  assert.equal(await popup.locator('input[name="recommended"]').isChecked(), false);
  await flip('sidebar');
  await flip('recommended');
  await expectVisible(watch, base.watch);
});

test('popup shows the packaged version, which matches package.json', async () => {
  const { version } = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
  const popup = await openPopup(context);
  assert.equal(await popup.locator('#version').textContent(), `Version ${version}`);
});

test('privacy: only local storage and www.youtube.com, and no way to send data', async () => {
  const manifest = JSON.parse(await read('manifest.json'));
  assert.deepEqual(manifest.permissions, ['storage']);
  assert.deepEqual(manifest.content_scripts.flatMap((script) => script.matches), ['https://www.youtube.com/*']);
  for (const key of ['host_permissions', 'optional_permissions', 'optional_host_permissions', 'background', 'externally_connectable', 'web_accessible_resources']) {
    assert.equal(manifest[key], undefined, key);
  }
  assert.match(manifest.content_security_policy.extension_pages, /^default-src 'none'/);

  const files = (await readdir(source)).filter((name) => /\.(js|css|html)$/.test(name));
  for (const name of files) {
    assert.doesNotMatch(await read(name), /https?:|\/\/\w|fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|(?<!!)\bimport|url\(|cookie|storage\.sync|\beval\b|innerHTML/, name);
  }
  assert.deepEqual(outside, []);
});
