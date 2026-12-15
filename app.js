const WALLPAPER_CANDIDATES = [
  'Tapety/tapeta_1.png',
  'Tapety/tapeta_1.jpg',
  'Tapety/obraz_2026-12-15_191942449.png',
  'Tapety/obraz_2026-12-15_191942449 (1).png',
  'Tapety/obraz_2026-12-15_191942449.jpg'
];

const APPS = [
  {
    id: 'finder',
    name: 'Finder',
    icon: '📁',
    view: () => `
      <p><strong>zeniOS · System Pulpitu</strong></p>
      <p class="soft">Zarządzanie oknami, Dockiem, szybkim launcherem i trybem 2 GB RAM.</p>
      <p>📄 <code>index.html</code> — pasek, menu, launcher, pulpit i Dock</p>
      <p>💎 <code>style.css</code> — czysta tafla dopasowująca się do kolorów tła</p>
      <p>⚙️ <code>app.js</code> — okna, snap, minimalizacja, zShell i skróty</p>
      <p>🖼️ <code>Tapety/</code> — katalog tapet</p>
    `
  },
  {
    id: 'terminal',
    name: 'zShell',
    icon: '💻',
    view: () => `
      <div class="term-box">
        <div class="term-log" id="term-log">zenios@pc:~$ status
zeniOS 0.2 · profil 2GB RAM · lokalna adaptacja kolorów aktywna
Wpisz: help, eco, arrange, clear</div>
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
    view: () => `
      <p><strong>Optymalizacja 2 GB RAM</strong></p>
      <p class="soft">Dostosuj intensywność efektów GPU i porządek na pulpicie.</p>
      <button class="glass-btn" type="button" id="btn-eco">Przełącz 2GB Eco</button>
      <button class="glass-btn" type="button" id="btn-arrange">Ułóż okna</button>
      <button class="glass-btn" type="button" id="btn-clean">Zamknij dodatkowe okna</button>
    `
  },
  {
    id: 'notes',
    name: 'Notatki',
    icon: '📝',
    view: () => `
      <p><strong>Notatki systemowe</strong></p>
      <p class="soft">Zapisywane lokalnie w przeglądarce.</p>
      <textarea class="glass-textarea" id="note-area" placeholder="Notatki do budowy zeniOS i obrazu ISO...">${localStorage.getItem('zenios_note_os') || ''}</textarea>
    `
  },
  {
    id: 'settings',
    name: 'Ustawienia',
    icon: '⚙️',
    view: () => `
      <p><strong>Ustawienia zeniOS</strong></p>
      <p class="soft">Wybierz tło zapasowe lub wymuś ponowne sprawdzenie folderu <code>Tapety/</code>.</p>
      <button class="glass-btn" type="button" id="btn-reload-wp">Sprawdź folder Tapety/</button>
      <button class="glass-btn" type="button" id="btn-grad-default">Gradient 3-kolorowy</button>
      <button class="glass-btn" type="button" id="btn-grad-dark">Ciemny gradient OS</button>
    `
  }
];

const MENUS = {
  apple: [
    { label: 'O zeniOS', action: () => openAppById('finder') },
    { label: 'Szybkie polecenia (⌘K)', action: openLauncher },
    { sep: true },
    { label: 'Przełącz tryb 2GB Eco', action: toggleEco },
    { label: 'Ustawienia', action: () => openAppById('settings') }
  ],
  file: [
    { label: 'Nowe okno Finder', action: () => openAppById('finder') },
    { label: 'Nowe Notatki', action: () => openAppById('notes') },
    { label: 'Otwórz zShell', action: () => openAppById('terminal') }
  ],
  edit: [
    { label: 'Ułóż okna kaskadowo', action: arrangeWindows },
    { label: 'Zamknij dodatkowe okna', action: closeExtras }
  ],
  view: [
    { label: 'Przełącz 2GB Eco', action: toggleEco },
    { label: 'Sprawdź tapetę w Tapety/', action: () => loadWallpaper(WALLPAPER_CANDIDATES) }
  ],
  window: [
    { label: 'Ułóż wszystkie okna', action: arrangeWindows },
    { label: 'Otwórz 2GB Tuner', action: () => openAppById('tuner') }
  ]
};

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

const openWindows = new Map(); // appId -> winElement
let zCounter = 40;
let cascade = 0;

function boot() {
  loadWallpaper(WALLPAPER_CANDIDATES);
  renderDesktopIcons();
  renderDock();
  bindTopbarMenus();
  bindLauncher();
  bindGlobalShortcuts();

  updateClock();
  setInterval(updateClock, 1000);

  // Startowy Finder jak w systemie po zalogowaniu
  openAppById('finder');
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
    btn.addEventListener('dblclick', () => openApp(app));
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
    const id = item.dataset.appId;
    item.classList.toggle('running', openWindows.has(id));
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
  win.className = 'win lg-surface focused';
  win.style.left = `${120 + cascade}px`;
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
    <div class="win-body">${app.view()}</div>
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

  win.querySelector('#btn-eco')?.addEventListener('click', toggleEco);
  win.querySelector('#btn-arrange')?.addEventListener('click', arrangeWindows);
  win.querySelector('#btn-clean')?.addEventListener('click', closeExtras);

  win.querySelector('#btn-reload-wp')?.addEventListener('click', () => loadWallpaper(WALLPAPER_CANDIDATES));
  win.querySelector('#btn-grad-default')?.addEventListener('click', () => {
    document.body.style.backgroundImage = '';
  });
  win.querySelector('#btn-grad-dark')?.addEventListener('click', () => {
    document.body.style.background =
      'var(--wallpaper-url, none) center center / cover no-repeat fixed, linear-gradient(135deg, #161b26 0%, #263046 55%, #11151d 100%)';
  });

  const area = win.querySelector('#note-area');
  if (area) {
    area.addEventListener('input', () => localStorage.setItem('zenios_note_os', area.value));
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
    out = 'Dostępne polecenia: help, status, eco, arrange, clear';
  } else if (lower === 'status') {
    const eco = document.body.classList.contains('ram-eco');
    out = `zeniOS · Okna otwarte: ${openWindows.size} · Tryb: ${eco ? '2GB Eco' : 'Clean Glass'}`;
  } else if (lower === 'eco') {
    toggleEco();
    out = `Przełączono tryb pamięci: ${document.body.classList.contains('ram-eco') ? '2GB Eco' : 'Clean Glass'}`;
  } else if (lower === 'arrange') {
    arrangeWindows();
    out = 'Ułożono otwarte okna.';
  } else if (lower === 'clear') {
    logEl.textContent = '';
    return;
  } else {
    out = `Nieznane polecenie: ${cmd}. Wpisz "help".`;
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
    win.style.width = '450px';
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
    win.style.width = '430px';
    win.style.height = 'auto';
    win.style.left = `${96 + idx * 38}px`;
    win.style.top = `${36 + idx * 34}px`;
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
      win.style.width = '450px';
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

      const nextLeft = Math.max(0, Math.min(window.innerWidth - 160, ox + dx));
      const nextTop = Math.max(0, Math.min(window.innerHeight - 110, oy + dy));

      win.style.left = `${nextLeft}px`;
      win.style.top = `${nextTop}px`;
      win.style.setProperty('--shift-x', `${vx}px`);
      win.style.setProperty('--shift-y', `${vy}px`);

      // Podgląd przyciągania do lewej/prawej krawędzi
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

      (MENUS[key] || []).forEach((item) => {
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
    ...APPS.map((a) => ({ label: `${a.icon} Otwórz: ${a.name}`, run: () => openApp(a) })),
    { label: '⚡ Przełącz tryb 2GB Eco', run: toggleEco },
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
