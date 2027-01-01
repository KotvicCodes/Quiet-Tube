const inputs = document.querySelectorAll('input[type="checkbox"]');

async function load() {
  const settings = await chrome.storage.local.get(QUIET_TUBE_DEFAULTS);
  for (const input of inputs) input.checked = settings[input.name];
}

for (const input of inputs) {
  input.addEventListener('change', () => chrome.storage.local.set({ [input.name]: input.checked }));
}

document.getElementById('version').textContent = `Version ${chrome.runtime.getManifest().version}`;
load();
