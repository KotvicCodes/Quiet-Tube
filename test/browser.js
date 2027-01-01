import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const extension = fileURLToPath(new URL('../extension', import.meta.url));

// A throwaway profile with only this extension loaded. Never touches a real browser profile.
export async function launch(options = {}) {
  const context = await chromium.launchPersistentContext('', {
    channel: 'chromium',
    viewport: { width: 1500, height: 900 },
    args: [
      `--disable-extensions-except=${extension}`,
      `--load-extension=${extension}`,
      '--mute-audio',
      '--autoplay-policy=no-user-gesture-required',
    ],
    ...options,
  });
  return context;
}

// The extension has no background page, so its id is read from the extensions page.
export async function openPopup(context) {
  const page = await context.newPage();
  await page.goto('chrome://extensions');
  const id = await page.evaluate(async () => (await chrome.developerPrivate.getExtensionsInfo())
    .find((item) => item.name === 'Quiet Tube').id);
  await page.goto(`chrome-extension://${id}/popup.html`);
  return page;
}
