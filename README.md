# Quiet Tube

A small browser extension that removes the distracting parts of YouTube. An independent, open-source alternative to Unhook, written from scratch with privacy first.

## What it hides

Everything is on by default. Click the toolbar icon to switch parts back on; open YouTube tabs update at once.

| Option | Effect |
| --- | --- |
| Home feed | The home page stays, but blank |
| Left sidebar | Only **Home** and **Subscriptions** remain |
| Recommended videos | No suggestions beside or below a video, or in fullscreen |
| Video sidebar | The whole column beside a video, including playlist, live chat and transcript |
| End screen | No video wall, creator cards or "Up next" suggestion |

If YouTube's own autoplay is on, its **Cancel** button still appears after a video, so the next one never starts unannounced. To stop autoplay completely, turn it off in the YouTube player.

## Privacy

- **No network requests.** No analytics, accounts, remote code or update pings.
- **One permission, `storage`**, which keeps your switches on your device. They are not synced.
- **Runs only on `www.youtube.com`.** It does not read or record what you watch or search for.
- **No dependencies and no build step.** The files in [`extension/`](extension) are exactly what runs. The hiding itself is a single stylesheet, [`rules.css`](extension/rules.css).

YouTube still works as usual underneath: it loads the hidden content and tracks activity as it always does. This extension only changes what you see. YouTube could also detect that parts of the page are hidden.

## Install

Download the code (**Code > Download ZIP**, then unpack it) or clone the repository.

**Chrome, Edge, Brave and other Chromium browsers (123 or later)**

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Click **Load unpacked** and choose the `extension` folder.

**Firefox (140 or later)**

1. Open `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on** and choose `extension/manifest.json`.

Firefox removes temporary add-ons when it closes. A permanent install needs a copy signed by Mozilla, which this project does not provide yet.

Turn off Unhook or similar extensions first, otherwise they keep hiding things that you switch back on here.

## Development

Requires Node.js 22 or later. Tests use a separate Chromium inside `node_modules` with a throwaway profile.

```sh
npm ci
npm run setup      # download the test browser
npm test           # offline tests against fixture pages
npm run test:live  # check the rules against the real YouTube, signed out
npm run lint
npm run package    # build/quiet_tube-<version>.zip
```

When YouTube changes its page and something reappears, `npm run test:live` shows which rule stopped matching.

## License

[MIT](LICENSE). Not affiliated with YouTube, Google or Unhook.
