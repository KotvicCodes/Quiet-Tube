// Trimmed copies of YouTube's structure with made-up content. The signed-out parts follow
// the live site; `signedInGuide` is an approximation, because tests never use an account.
const entry = (label, href) =>
  `<ytd-guide-entry-renderer data-t="${label}"><a id="endpoint" ${href ? `href="${href}"` : ''}>${label}</a></ytd-guide-entry-renderer>`;
const mini = (label, href) =>
  `<ytd-mini-guide-entry-renderer data-t="mini ${label}"><a id="endpoint" href="${href}">${label}</a></ytd-mini-guide-entry-renderer>`;
const collapsible = (header, items) =>
  `<ytd-guide-collapsible-section-entry-renderer><div id="header">${header.replace('data-t', 'id="header-entry" data-t')}</div><div id="section-items">${items}</div></ytd-guide-collapsible-section-entry-renderer>`;
const guide = (sections) =>
  `<ytd-guide-renderer><div id="sections">${sections}</div><div id="footer" data-t="guide footer">Terms</div></ytd-guide-renderer>`;
const section = (title, items) =>
  `<ytd-guide-section-renderer><h3 data-t="heading ${title}">${title}</h3><div id="items">${items}</div></ytd-guide-section-renderer>`;
const page = (body) =>
  `<!doctype html><style>ytd-browse,ytd-watch-flexy,ytd-guide-entry-renderer,ytd-mini-guide-entry-renderer{display:block}</style>${body}`;

const signedOutGuide = guide(section('Main',
  entry('Home', '/') + entry('Shorts') + entry('Subscriptions', '/feed/subscriptions')
  + collapsible(entry('More'), entry('Gaming', '/gaming'))));

const signedInGuide = guide(
  section('Main', entry('Home', '/') + entry('Shorts'))
  + section('Subs', collapsible(entry('Subscriptions', '/feed/subscriptions'), entry('Some channel', '/@channel')))
  + section('You', collapsible(entry('You', '/feed/you'), entry('History', '/feed/history')))
  + section('Explore', entry('Music', '/channel/music')));

const miniGuide = `<ytd-mini-guide-renderer>${mini('Home', '/')}${mini('Shorts', '/shorts/')}${mini('Subscriptions', '/feed/subscriptions')}${mini('More', '#')}</ytd-mini-guide-renderer>`;

export const pages = {
  '/': page(`${signedOutGuide}${miniGuide}
    <ytd-browse page-subtype="home"><div data-t="home feed">Video</div></ytd-browse>`),
  '/feed/subscriptions': page(`${signedInGuide}
    <ytd-browse page-subtype="subscriptions"><div data-t="subscription feed">Video</div></ytd-browse>`),
  '/watch': page(`<ytd-watch-flexy>
    <div id="primary"><div id="movie_player">
      <video data-t="player" width="100" height="50"></video>
      <div class="html5-endscreen" data-t="video wall">Wall</div>
      <div class="ytp-ce-element" data-t="creator card">Card</div>
      <div class="ytp-autonav-endscreen-countdown-overlay">
        <div class="ytp-autonav-endscreen-upnext-container" data-t="up next">Next</div>
        <button class="ytp-autonav-endscreen-upnext-cancel-button" data-t="cancel autoplay">Cancel</button>
        <a class="ytp-autonav-endscreen-upnext-play-button" data-t="play next">Play</a>
      </div>
      <div class="ytp-fullscreen-grid" data-t="fullscreen grid">Grid</div>
    </div><div id="below" data-t="description and comments">Text</div></div>
    <div id="secondary">
      <ytd-playlist-panel-renderer data-t="playlist">List</ytd-playlist-panel-renderer>
      <div id="related" data-t="related">Related</div>
    </div>
  </ytd-watch-flexy>`),
  // In a narrow window YouTube moves the sidebar's contents below the video.
  '/watch-narrow': page(`<ytd-watch-flexy>
    <div id="primary"><video data-t="player" width="100" height="50"></video><div id="below">
      <div data-t="description and comments">Text</div>
      <div id="panels"><div data-t="transcript">Transcript</div></div>
      <div id="chat-container"><div data-t="live chat">Chat</div></div>
      <ytd-playlist-panel-renderer id="playlist" data-t="playlist">List</ytd-playlist-panel-renderer>
      <div id="related" data-t="related">Related</div>
    </div></div>
    <div id="secondary"></div>
  </ytd-watch-flexy>`),
};
