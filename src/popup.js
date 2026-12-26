const container = document.getElementById('options');

browser.storage.local.get(DEBLOAT_DEFAULTS).then((stored) => {
  for (const { key, label } of DEBLOAT_OPTIONS) {
    const row = document.createElement('label');
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.checked = stored[key];
    box.addEventListener('change', () => browser.storage.local.set({ [key]: box.checked }));
    row.append(box, label);
    container.append(row);
  }
});

document.getElementById('version').textContent = `Version ${browser.runtime.getManifest().version}`;
