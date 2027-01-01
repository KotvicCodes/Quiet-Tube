// rules.css hides everything as soon as the page starts loading. This script only
// marks the options that were turned off, so nothing flashes up before settings load.
const root = document.documentElement;

function apply(settings) {
  for (const key of Object.keys(QUIET_TUBE_DEFAULTS)) {
    root.toggleAttribute(`qt-show-${key}`, settings[key] === false);
  }
}

async function refresh() {
  apply(await chrome.storage.local.get(QUIET_TUBE_DEFAULTS));
}

chrome.storage.local.onChanged.addListener(refresh);
refresh();
