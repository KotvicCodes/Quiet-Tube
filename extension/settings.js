// Shared by the content script and the popup. Every option is on by default.
// Each key has a matching `qt-show-<key>` attribute in rules.css.
globalThis.QUIET_TUBE_DEFAULTS = Object.freeze({
  home: true,
  guide: true,
  recommended: true,
  sidebar: true,
  endscreen: true,
});
