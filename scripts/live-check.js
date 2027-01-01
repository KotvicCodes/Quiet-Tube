// Loads real YouTube pages, signed out, in a throwaway profile. Fails if something that should
// be hidden is visible, or is missing from the page (which means YouTube changed its markup).
// Usage: npm run test:live [-- <screenshot folder>]
import { launch } from '../test/browser.js';

const shots = process.argv[2];
const context = await launch({ colorScheme: 'dark', locale: 'en-US' });
await context.addCookies([{ name: 'SOCS', value: 'CAI', domain: '.youtube.com', path: '/' }]);

const count = (page, selector) => page.locator(selector).evaluateAll((items) => ({
  found: items.length,
  visible: items.filter((item) => item.checkVisibility() && item.getBoundingClientRect().width > 0).length,
}));

async function check(name, url, { act, width = 1500, hidden, shown }) {
  const page = await context.newPage();
  await page.setViewportSize({ width, height: 900 });
  const lines = [];
  try {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 20000 });
    await act?.(page);
    await Promise.all(hidden.concat(shown).map((selector) =>
      page.waitForSelector(selector, { state: 'attached', timeout: 15000 }).catch(() => {})));
    for (const selector of hidden) {
      const { found, visible } = await count(page, selector);
      lines.push([found > 0 && visible === 0, `hidden  ${selector} (${found} found, ${visible} visible)`]);
    }
    for (const selector of shown) {
      const { visible } = await count(page, selector);
      lines.push([visible > 0, `shown   ${selector}`]);
    }
  } catch (error) {
    lines.push([false, error.message.split('\n')[0]]);
  }
  if (shots) await page.screenshot({ path: `${shots}/${name}.png` });
  await page.close();
  return { name, lines };
}

// Keeps moving the video near its end until `ready` appears. One jump is not enough: the player
// starts over if it is moved before playback begins, and an ad may be playing first.
const seek = (fromEnd, ready) => async (page) => {
  await page.waitForFunction(({ offset, selector }) => {
    const video = document.querySelector('#movie_player video');
    if (document.querySelector(selector)) {
      video.pause(); // end cards disappear again when the video finishes
      return true;
    }
    if (!video?.duration || document.querySelector('#movie_player.ad-showing')) return false;
    video.muted = true;
    if (video.paused && !video.ended) video.play().catch(() => {});
    if (video.currentTime > 0.5 && video.currentTime < video.duration - offset - 1) {
      video.currentTime = video.duration - offset;
    }
    return false;
  }, { offset: fromEnd, selector: ready }, { polling: 500, timeout: 40000 });
};

const allowed = ':is([href="/"], [href="/feed/subscriptions"])';
const guideHidden = [`ytd-guide-entry-renderer:not(:has(> a${allowed}))`, 'ytd-guide-renderer > #footer'];
const guideShown = ['ytd-guide-entry-renderer > a[href="/"]', 'ytd-guide-entry-renderer > a[href="/feed/subscriptions"]'];

// In two rounds: loading every page at once is too slow on small machines.
const results = await Promise.all([
  check('home', 'https://www.youtube.com/', {
    hidden: ['ytd-browse[page-subtype="home"] ytd-rich-grid-renderer', ...guideHidden],
    shown: guideShown,
  }),
  check('mini-sidebar', 'https://www.youtube.com/results?search_query=cat', {
    act: async (page) => {
      // YouTube opens with either sidebar. The menu button switches from the full one to the mini one.
      await page.waitForSelector('ytd-guide-entry-renderer, ytd-mini-guide-entry-renderer', { state: 'attached', timeout: 20000 });
      const mini = page.locator('ytd-mini-guide-entry-renderer').first();
      if (!await mini.isVisible()) await page.click('#guide-button');
      await mini.waitFor({ state: 'visible', timeout: 10000 });
    },
    hidden: [`ytd-mini-guide-entry-renderer:not(:has(> a${allowed}))`],
    shown: ['ytd-mini-guide-entry-renderer > a[href="/"]', 'ytd-mini-guide-entry-renderer > a[href="/feed/subscriptions"]', 'ytd-video-renderer'],
  }),
]);
results.push(...await Promise.all([
  check('narrow-playlist', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=PLlaN88a7y2_plecYoJxvRFTLHVbIVAOoc', {
    width: 800,
    hidden: ['#below ytd-playlist-panel-video-renderer', '#below #related', '#below #panels', '#below #chat-container'],
    shown: ['#movie_player video', 'ytd-watch-metadata'],
  }),
  check('end-cards', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', {
    act: seek(9, '.ytp-ce-element-show'),
    hidden: ['.ytp-ce-element-show', 'ytd-watch-flexy #secondary', 'ytd-watch-flexy #related ytd-item-section-renderer'],
    shown: ['#movie_player video', 'ytd-watch-metadata'],
  }),
  check('video-ended', 'https://www.youtube.com/watch?v=jNQXAC9IVRw', {
    act: seek(2, '.ytp-autonav-endscreen-countdown-overlay:not([style*="display: none"])'),
    hidden: ['.ytp-autonav-endscreen-upnext-container', '.ytp-autonav-endscreen-upnext-play-button', '.html5-endscreen', '.ytp-fullscreen-grid'],
    shown: ['.ytp-autonav-endscreen-upnext-cancel-button'],
  }),
]));
await context.close();

let failed = 0;
for (const { name, lines } of results) {
  console.log(`\n${name}`);
  for (const [ok, text] of lines) {
    if (!ok) failed++;
    console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${text}`);
  }
}
console.log(failed ? `\n${failed} failed` : '\nAll live checks passed');
process.exitCode = failed ? 1 : 0;
