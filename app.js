const WALLPAPER_CANDIDATES = [
  'Tapety/tapeta_1.png',
  'Tapety/tapeta_1.jpg',
  'Tapety/obraz_2026-12-15_191942449.png',
  'Tapety/obraz_2026-12-15_191942449 (1).png',
  'Tapety/obraz_2026-12-15_191942449.jpg'
];

// Wbudowane aplikacje systemowe + automatyczne dołączanie paczek z katalogu APK/
const BUILTIN_APPS = [
  {
    id: 'finder',
    name: 'Finder',
    icon: '📁',
    source: 'system',
    render: (ctx) => {
      const listHtml = ctx.apps
        .map(
          (a) => `
          <div class="apk-row">
            <span>${a.icon} <strong>${a.name}</strong> <span class="soft">(${a.source === 'apk' ? 'APK/' : 'sys'})</span></span>
            <button class="glass-btn" type="button" style="margin:0;" data-launch="${a.id}">Otwórz</button>
          </div>`
        )
        .join('');

      return `
        <p><strong>zeniOS · Finder &amp; APK/</strong></p>
        <p class="soft">Wszystkie aplikacje dostępne w systemie (wbudowane oraz załadowane z folderu <code>APK/</code>).</p>
        <div class="apk-list">${listHtml}</div>
        <button class="glass-btn" type="button" id="btn-rescan-apk">Przeskanuj APK/</button>
      `;
    }
  },
  {
    id: 'terminal',
    name: 'zShell',
    icon: '💻',
    source: 'system',
    render: () => `
      <div class="term-box">
        <div class="term-log" id="term-log">zenios@pc:~$ status
zeniOS · tryb clean glass · folder APK/ aktywny
Wpisz: help, apps, eco, arrange, clear</div>
        <form class="term-form" id="term-form">
          <input class="term-input" id="term-input" type="text" placeholder="Wpisz polecenie..." autocomplete="off" />
          <button class="glass-btn" type="submit" style="margin:0;">Wyślij</button>
        </form>
      </div>
    `
  },
  {
    id: 'tuner',
    name: '2GB Tuner',
    icon: '⚡',
    source: 'system',
    render: () => `
      <p><strong>Profil pamięci 2 GB RAM</strong></p>
      <p class="soft">Przełącz między standardowym szkłem a trybem Eco zmniejszającym obciążenie GPU.</p>
      <button class="glass-btn" type="button" id="btn-eco">Przełącz 2GB Eco</button>
      <button class="glass-btn" type="button" id="btn-arrange">Ułóż okna</button>
      <button class="glass-btn" type="button" id="btn-clean">Zamknij dodatkowe okna</button>
    `
  },
  {
    id: 'notes',
    name: 'Notatki',
    icon: '📝',
    source: 'system',
    render: () => `
      <p><strong>Notatki</strong></p>
      <textarea class="glass-textarea" id="note-area" placeholder="Notatki do zeniOS, paczek APK/ i obrazu ISO...">${localStorage.getItem('zenios_note_v6') || ''}</textarea>
    `
  },
  {
    id: 'settings',
    name: 'Ustawienia',
    icon: '⚙️',
    source: 'system',
    render: () => `
      <p><strong>Ustawienia systemu</strong></p>
      <p class="soft">Zarządzanie tapetą z folderu <code>Tapety/</code> oraz tłem zapasowym.</p>
      <button class="glass-btn" type="button" id="btn-reload-wp">Sprawdź Tapety/</button>
      <button class="glass-btn" type="button" id="btn-grad-default">Gradient 3-kolorowy</button>
      <button class="glass-btn" type="button" id="btn-grad-dark">Ciemny gradient</button>
    `
  }
];

let APPS = [...BUILTIN_APPS];

const desktopIconsEl = document.getElementById('desktop-icons');
const windowsLayerEl = document.getElementById('windows-layer');
const snapPreviewEl = document.getElementById('snap-preview');
const dockEl = document.getElementById('dock');
const dropdownEl = document.getElementById('top-dropdown');
const launcherBackdropEl = document.getElementById('launcher-backdrop');
const launcherInputEl = document.getElementById('launcher-input');
const launcherListEl = document.getElementById('launcher-list');
const activeTitleEl = document.getElementById('active-title');
const clockEl = document.getElementById('clock');
const ramTagEl = document.getElementById('ram-tag');

const openWindows = new Map();
let zCounter = 40;
let cascade = 0;

async function boot() {
  loadWallpaper(WALLPAPER_CANDIDATES);
  bindTopbarMenus();
  bindLauncher();
  bindGlobalShortcuts();
  updateClock();
  setInterval(updateClock, 1000);

  await loadApkFolderApps();
  renderDesktopIcons();
  renderDock();
  openAppById('finder');
}

/**
 * Ładuje aplikacje z katalogu APK/:
 * 1) Próbuje pobrać APK/manifest.json (lista wpisów { id, name, icon, entry })
 * 2) Jeśli jest entry (np. "APK/kalkulator/app.js"), ładuje skrypt, który może zarejestrować
 *    aplikację przez window.registerZeniosApk({ id, name, icon, render })
 */
async function loadApkFolderApps() {
  APPS = [...BUILTIN_APPS];
  try {
    const res = await fetch('APK/manifest.json', { cache: 'no-store' });
    if (!res.ok) return;
    const data = await res.json();
    const entries = Array.isArray(data?.apps) ? data.apps : [];

    for (const item of entries) {
      if (!item || !item.id || !item.name) continue;
      if (APPS.some((a) => a.id === item.id)) continue;

      if (item.entry) {
        await injectScript(item.entry);
      }

      if (!APPS.some((a) => a.id === item.id)) {
        APPS.push({
          id: item.id,
          name: item.name,
          icon: item.icon || '📦',
          source: 'apk',
          render: () => `
            <p><strong>${item.icon || '📦'} ${item.name}</strong></p>
            <p class="soft">Załadowano z <code>${item.entry || `APK/${item.id}`}</code>.</p>
          `
        });
      }
    }
  } catch (_) {
    // Brak APK/manifest.json lub otwarcie bez serwera HTTP — działają aplikacje wbudowane
  }
}

window.registerZeniosApk = function registerZeniosApk(apkDef) {
  if (!apkDef || !apkDef.id || !apkDef.name || typeof apkDef.render !== 'function') return;
  const idx = APPS.findIndex((a) => a.id === apkDef.id);
  const normalized = {
    id: apkDef.id,
    name: apkDef.name,
    icon: apkDef.icon || '📦',
    source: 'apk',
    render: apkDef.render
  };
  if (idx >= 0) APPS[idx] = normalized;
  else APPS.push(normalized);
};

function injectScript(src) {
  return new Promise((resolve) => {
    if ([...document.scripts].some((s) => s.src && s.src.endsWith(src))) {
      resolve();
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.onload = () => resolve();
    script.onerror = () => resolve();
    document.head.appendChild(script);
  });
}

function renderDesktopIcons() {
  desktopIconsEl.innerHTML = '';
  APPS.forEach((app) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'desk-icon';
    btn.innerHTML = `
      <span class="desk-icon-glyph">${app.icon}</span>
      <span class="desk-icon-label">${app.name}</span>
    `;
    btn.addEventListener('click', () => openApp(app));
    desktopIconsEl.appendChild(btn);
  });
}

function renderDock() {
  dockEl.innerHTML = '';
  APPS.forEach((app) => {
    const wrap = document.createElement('div');
    wrap.className = 'dock-item';
    wrap.dataset.appId = app.id;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'dock-app';
    btn.title = app.name;
    btn.setAttribute('aria-label', app.name);
    btn.textContent = app.icon;
    btn.addEventListener('click', () => {
      const existing = openWindows.get(app.id);
      if (existing) {
        if (existing.style.display === 'none') {
          existing.style.display = 'flex';
          focusWindow(existing, app.name);
        } else if (existing.classList.contains('focused')) {
          existing.style.display = 'none';
        } else {
          focusWindow(existing, app.name);
        }
      } else {
        openApp(app);
      }
    });

    const dot = document.createElement('span');
    dot.className = 'dock-dot';

    wrap.appendChild(btn);
    wrap.appendChild(dot);
    dockEl.appendChild(wrap);
  });
  syncDockIndicators();
}

function syncDockIndicators() {
  dockEl.querySelectorAll('.dock-item').forEach((item) => {
    item.classList.toggle('running', openWindows.has(item.dataset.appId));
  });
}

function openAppById(id) {
  const found = APPS.find((a) => a.id === id);
  if (found) openApp(found);
}

function openApp(app) {
  closeDropdown();
  const existing = openWindows.get(app.id);
  if (existing) {
    existing.style.display = 'flex';
    focusWindow(existing, app.name);
    return;
  }

  cascade = (cascade + 26) % 140;
  const win = document.createElement('section');
  win.className = 'win lg-glass focused';
  win.style.left = `${124 + cascade}px`;
  win.style.top = `${48 + cascade}px`;
  win.style.zIndex = ++zCounter;

  win.innerHTML = `
    <div class="win-bar">
      <div class="win-dots">
        <button class="win-dot dot-red" type="button" aria-label="Zamknij"></button>
        <button class="win-dot dot-yellow" type="button" aria-label="Minimalizuj"></button>
        <button class="win-dot dot-green" type="button" aria-label="Powiększ"></button>
      </div>
      <span class="win-title">${app.name}</span>
      <span class="win-spacer"></span>
    </div>
    <div class="win-body">${app.render({ apps: APPS, openAppById })}</div>
  `;

  focusWindow(win, app.name);
  win.addEventListener('mousedown', () => focusWindow(win, app.name));

  win.querySelector('.dot-red').addEventListener('click', () => {
    win.remove();
    openWindows.delete(app.id);
    syncDockIndicators();
  });

  win.querySelector('.dot-yellow').addEventListener('click', () => {
    win.style.display = 'none';
  });

  win.querySelector('.dot-green').addEventListener('click', () => toggleMax(win));

  win.querySelectorAll('[data-launch]').forEach((b) => {
    b.addEventListener('click', () => openAppById(b.dataset.launch));
  });

  win.querySelector('#btn-rescan-apk')?.addEventListener('click', async () => {
    await loadApkFolderApps();
    renderDesktopIcons();
    renderDock();
    win.querySelector('.win-body').innerHTML = app.render({ apps: APPS, openAppById });
  });

  win.querySelector('#btn-eco')?.addEventListener('click', toggleEco);
  win.querySelector('#btn-arrange')?.addEventListener('click', arrangeWindows);
  win.querySelector('#btn-clean')?.addEventListener('click', closeExtras);

  win.querySelector('#btn-reload-wp')?.addEventListener('click', () => loadWallpaper(WALLPAPER_CANDIDATES));
  win.querySelector('#btn-grad-default')?.addEventListener('click', () => {
    document.body.style.background =
      'var(--wallpaper-url, none) center center / cover no-repeat fixed, linear-gradient(115deg, #d93829 0%, #e5b828 50%, #2563eb 100%)';
  });
  win.querySelector('#btn-grad-dark')?.addEventListener('click', () => {
    document.body.style.background =
      'var(--wallpaper-url, none) center center / cover no-repeat fixed, linear-gradient(135deg, #161b26 0%, #263046 55%, #11151d 100%)';
  });

  const area = win.querySelector('#note-area');
  if (area) {
    area.addEventListener('input', () => localStorage.setItem('zenios_note_v6', area.value));
  }

  const termForm = win.querySelector('#term-form');
  if (termForm) {
    termForm.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const input = win.querySelector('#term-input');
      const log = win.querySelector('#term-log');
      const cmd = input.value.trim();
      if (!cmd) return;
      runShellCommand(cmd, log);
      input.value = '';
    });
  }

  makeDraggable(win, win.querySelector('.win-bar'));
  windowsLayerEl.appendChild(win);
  openWindows.set(app.id, win);
  syncDockIndicators();
}

function runShellCommand(cmd, logEl) {
  const lower = cmd.toLowerCase();
  let out = '';
  if (lower === 'help') {
    out = 'Polecenia: help, apps, eco, arrange, clear';
  } else if (lower === 'apps') {
    out = APPS.map((a) => `${a.id} (${a.source})`).join(', ');
  } else if (lower === 'eco') {
    toggleEco();
    out = `Tryb: ${document.body.classList.contains('ram-eco') ? '2GB Eco' : 'Clean Glass'}`;
  } else if (lower === 'arrange') {
    arrangeWindows();
    out = 'Ułożono okna.';
  } else if (lower === 'clear') {
    logEl.textContent = '';
    return;
  } else {
    out = `Nieznane polecenie: ${cmd}`;
  }
  logEl.textContent += `\nzenios@pc:~$ ${cmd}\n${out}`;
  logEl.scrollTop = logEl.scrollHeight;
}

function focusWindow(win, title) {
  windowsLayerEl.querySelectorAll('.win.focused').forEach((w) => w.classList.remove('focused'));
  win.classList.add('focused');
  win.style.zIndex = ++zCounter;
  activeTitleEl.textContent = title;
}

function toggleMax(win) {
  if (win.dataset.max === '1') {
    win.style.width = '460px';
    win.style.height = 'auto';
    win.style.left = '130px';
    win.style.top = '58px';
    win.dataset.max = '0';
  } else {
    win.style.width = 'calc(100vw - 28px)';
    win.style.height = 'calc(100vh - 116px)';
    win.style.left = '14px';
    win.style.top = '10px';
    win.dataset.max = '1';
  }
}

function arrangeWindows() {
  [...openWindows.values()].forEach((win, idx) => {
    win.style.display = 'flex';
    win.dataset.max = '0';
    win.style.width = '440px';
    win.style.height = 'auto';
    win.style.left = `${104 + idx * 38}px`;
    win.style.top = `${38 + idx * 34}px`;
    win.style.zIndex = ++zCounter;
  });
}

function closeExtras() {
  const entries = [...openWindows.entries()];
  entries.slice(1).forEach(([id, win]) => {
    win.remove();
    openWindows.delete(id);
  });
  syncDockIndicators();
}

function toggleEco() {
  const isEco = document.body.classList.toggle('ram-eco');
  ramTagEl.textContent = isEco ? '2GB · Eco' : '2GB · Clean Glass';
}

function loadWallpaper(candidates) {
  const tryNext = (index) => {
    if (index >= candidates.length) return;
    const src = candidates[index];
    const img = new Image();
    img.onload = () => {
      document.body.style.setProperty('--wallpaper-url', `url("${encodeURI(src)}")`);
    };
    img.onerror = () => tryNext(index + 1);
    img.src = src;
  };
  tryNext(0);
}

function makeDraggable(win, handle) {
  let sx = 0, sy = 0, ox = 0, oy = 0, lastX = 0, lastY = 0;

  handle.addEventListener('mousedown', (e) => {
    if (e.target.classList.contains('win-dot')) return;
    e.preventDefault();

    if (win.dataset.max === '1') {
      win.dataset.max = '0';
      win.style.width = '460px';
      win.style.height = 'auto';
    }

    sx = e.clientX; sy = e.clientY;
    lastX = sx; lastY = sy;
    ox = win.offsetLeft; oy = win.offsetTop;

    const onMove = (ev) => {
      const dx = ev.clientX - sx;
      const dy = ev.clientY - sy;
      const vx = Math.max(-45, Math.min(45, (ev.clientX - lastX) * 2.2));
      const vy = Math.max(-45, Math.min(45, (ev.clientY - lastY) * 2.2));
      lastX = ev.clientX;
      lastY = ev.clientY;

      win.style.left = `${Math.max(0, Math.min(window.innerWidth - 160, ox + dx))}px`;
      win.style.top = `${Math.max(0, Math.min(window.innerHeight - 110, oy + dy))}px`;
      win.style.setProperty('--shift-x', `${vx}px`);
      win.style.setProperty('--shift-y', `${vy}px`);

      if (ev.clientX <= 18) {
        showSnapPreview(12, 38, window.innerWidth / 2 - 18, window.innerHeight - 122);
      } else if (ev.clientX >= window.innerWidth - 18) {
        showSnapPreview(window.innerWidth / 2 + 6, 38, window.innerWidth / 2 - 18, window.innerHeight - 122);
      } else {
        hideSnapPreview();
      }
    };

    const onUp = (ev) => {
      hideSnapPreview();
      if (ev.clientX <= 18) {
        win.style.left = '12px';
        win.style.top = '10px';
        win.style.width = 'calc(50vw - 18px)';
        win.style.height = 'calc(100vh - 116px)';
      } else if (ev.clientX >= window.innerWidth - 18) {
        win.style.left = 'calc(50vw + 6px)';
        win.style.top = '10px';
        win.style.width = 'calc(50vw - 18px)';
        win.style.height = 'calc(100vh - 116px)';
      }

      win.style.setProperty('--shift-x', '0px');
      win.style.setProperty('--shift-y', '0px');
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    };

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  });
}

function showSnapPreview(left, top, width, height) {
  snapPreviewEl.style.left = `${left}px`;
  snapPreviewEl.style.top = `${top}px`;
  snapPreviewEl.style.width = `${Math.max(120, width)}px`;
  snapPreviewEl.style.height = `${Math.max(120, height)}px`;
  snapPreviewEl.classList.remove('hidden');
}

function hideSnapPreview() {
  snapPreviewEl.classList.add('hidden');
}

function bindTopbarMenus() {
  const menus = {
    apple: [
      { label: 'O zeniOS', action: () => openAppById('finder') },
      { label: 'Szybkie polecenia (⌘K)', action: openLauncher },
      { sep: true },
      { label: 'Przełącz tryb 2GB Eco', action: toggleEco },
      { label: 'Ustawienia', action: () => openAppById('settings') }
    ],
    file: [
      { label: 'Nowy Finder', action: () => openAppById('finder') },
      { label: 'Notatki', action: () => openAppById('notes') },
      { label: 'zShell', action: () => openAppById('terminal') }
    ],
    edit: [
      { label: 'Ułóż okna', action: arrangeWindows },
      { label: 'Zamknij dodatkowe okna', action: closeExtras }
    ],
    view: [
      { label: 'Przełącz 2GB Eco', action: toggleEco },
      { label: 'Odśwież tapetę (Tapety/)', action: () => loadWallpaper(WALLPAPER_CANDIDATES) }
    ],
    window: [
      { label: 'Ułóż wszystkie okna', action: arrangeWindows },
      { label: '2GB Tuner', action: () => openAppById('tuner') }
    ]
  };

  document.querySelectorAll('[data-menu]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const key = btn.dataset.menu;
      const isOpen = !dropdownEl.classList.contains('hidden') && dropdownEl.dataset.current === key;
      closeDropdown();
      if (isOpen) return;

      btn.setAttribute('aria-expanded', 'true');
      dropdownEl.dataset.current = key;
      dropdownEl.innerHTML = '';

      (menus[key] || []).forEach((item) => {
        if (item.sep) {
          const sep = document.createElement('div');
          sep.className = 'menu-sep';
          dropdownEl.appendChild(sep);
          return;
        }
        const mBtn = document.createElement('button');
        mBtn.type = 'button';
        mBtn.className = 'menu-item';
        mBtn.textContent = item.label;
        mBtn.addEventListener('click', () => {
          closeDropdown();
          item.action();
        });
        dropdownEl.appendChild(mBtn);
      });

      const rect = btn.getBoundingClientRect();
      dropdownEl.style.left = `${Math.max(10, rect.left)}px`;
      dropdownEl.style.top = `${rect.bottom + 4}px`;
      dropdownEl.classList.remove('hidden');
    });
  });

  document.addEventListener('click', (e) => {
    if (!dropdownEl.contains(e.target)) closeDropdown();
  });
}

function closeDropdown() {
  dropdownEl.classList.add('hidden');
  dropdownEl.dataset.current = '';
  document.querySelectorAll('[data-menu]').forEach((b) => b.setAttribute('aria-expanded', 'false'));
}

function bindLauncher() {
  document.getElementById('btn-launcher')?.addEventListener('click', openLauncher);
  launcherBackdropEl.addEventListener('click', (e) => {
    if (e.target === launcherBackdropEl) closeLauncher();
  });
  launcherInputEl.addEventListener('input', () => renderLauncherResults(launcherInputEl.value));
}

function openLauncher() {
  closeDropdown();
  launcherBackdropEl.classList.remove('hidden');
  launcherInputEl.value = '';
  renderLauncherResults('');
  setTimeout(() => launcherInputEl.focus(), 10);
}

function closeLauncher() {
  launcherBackdropEl.classList.add('hidden');
}

function renderLauncherResults(query) {
  const q = query.trim().toLowerCase();
  launcherListEl.innerHTML = '';

  const actions = [
    ...APPS.map((a) => ({ label: `${a.icon} ${a.name}`, run: () => openApp(a) })),
    { label: '⚡ Przełącz 2GB Eco', run: toggleEco },
    { label: '🪟 Ułóż okna', run: arrangeWindows },
    { label: '🧹 Zamknij dodatkowe okna', run: closeExtras }
  ].filter((item) => !q || item.label.toLowerCase().includes(q));

  actions.forEach((act) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'menu-item';
    b.textContent = act.label;
    b.addEventListener('click', () => {
      closeLauncher();
      act.run();
    });
    launcherListEl.appendChild(b);
  });
}

function bindGlobalShortcuts() {
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeDropdown();
      closeLauncher();
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (launcherBackdropEl.classList.contains('hidden')) openLauncher();
      else closeLauncher();
    }
  });
}

function updateClock() {
  clockEl.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

boot();
