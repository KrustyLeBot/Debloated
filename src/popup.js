const container = document.getElementById('options');

for (const { name, options, DEFAULTS } of Object.values(DEBLOAT_SITES)) {
  const section = document.createElement('section');
  const title = document.createElement('h2');
  title.textContent = name;
  section.append(title);
  container.append(section);

  browser.storage.local.get(DEFAULTS).then((stored) => {
    for (const { key, label } of options) {
      const row = document.createElement('label');
      const box = document.createElement('input');
      box.type = 'checkbox';
      box.checked = stored[key];
      box.addEventListener('change', () => browser.storage.local.set({ [key]: box.checked }));
      row.append(box, label);
      section.append(row);
    }
  });
}

document.getElementById('version').textContent = `Version ${browser.runtime.getManifest().version}`;
