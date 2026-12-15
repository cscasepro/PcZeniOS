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
      <p><strong>zeniOS · Clean Glass</strong></p>
      <p class="soft">Cienkie obramowanie, brak ciężkich obręczy i lokalne podbijanie kolorów tła pod oknem.</p>
      <p>📄 <code>index.html</code> — pasek, pulpit i Dock</p>
      <p>💎 <code>style.css</code> — czysta tafla i nasycenie tła</p>
      <p>⚙️ <code>app.js</code> — przesuwanie i reakcja na ruch</p>
      <p>🖼️ <code>Tapety/</code> — katalog tapet</p>
    `
  },
  {
    id: 'terminal',
    name: 'zShell',
    icon: '💻',
    view: () => `
      <div class="glass-term">
        <div>zenios@pc:~$ glass --style=clean --rim=thin --bg-adapt=local</div>
        <div>[OK] Local color bleed &amp; saturation active</div>
        <br>
        <div>zenios@pc:~$ memory --profile=2gb</div>
        <div>[OK] Eco mode toggle ready</div>
      </div>
    `
  },
  {
    id: 'tuner',
    name: '2GB Tuner',
    icon: '⚡',
    view: () => `
      <p><strong>Tryb 2 GB RAM</strong></p>
      <p class="soft">Zmniejsza rozmycie i nasycenie, gdy chcesz jeszcze mniej obciążać słabszy układ graficzny.</p>
      <button class="glass-btn" type="button" id="btn-eco">Przełącz 2GB Eco</button>
      <button class="glass-btn" type="button" id="btn-clean">Zamknij dodatkowe okna</button>
    `
  },
  {
    id: 'notes',
    name: 'Notatki',
    icon: '📝',
    view: () => `
      <p><strong>Notatki</strong></p>
      <textarea class="glass-textarea" id="note-area" placeholder="Zapisz uwagi do zeniOS...">${localStorage.getItem('zenios_note_v5') || ''}</textarea>
    `
  }
];

const stage = document.getElementById('stage');
const dock = document.getElementById('dock');
const activeTitle = document.getElementById('active-title');
const clock = document.getElementById('clock');
const ramTag = document.getElementById('ram-tag');

let zCounter = 40;
let cascade = 0;

function boot() {
  loadWallpaper(WALLPAPER_CANDIDATES);

  APPS.forEach((app) => {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'dock-app';
    item.title = app.name;
    item.setAttribute('aria-label', app.name);
    item.textContent = app.icon;
    item.addEventListener('click', () => openApp(app));
    dock.appendChild(item);
  });

  document.querySelectorAll('[data-open="finder"]').forEach((el) => {
    el.addEventListener('click', () => openApp(APPS[0]));
  });
  document.querySelector('[data-action="clean"]')?.addEventListener('click', closeExtras);
  document.querySelector('[data-action="eco"]')?.addEventListener('click', toggleEco);
  document.querySelector('[data-action="arrange"]')?.addEventListener('click', arrangeWindows);

  updateClock();
  setInterval(updateClock, 1000);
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

function openApp(app) {
  cascade = (cascade + 26) % 140;
  const win = document.createElement('section');
  win.className = 'win lg-surface focused';
  win.style.left = `${110 + cascade}px`;
  win.style.top = `${56 + cascade}px`;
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
  win.querySelector('.dot-red').addEventListener('click', () => win.remove());
  win.querySelector('.dot-yellow').addEventListener('click', () => {
    win.style.display = win.style.display === 'none' ? 'flex' : 'none';
  });
  win.querySelector('.dot-green').addEventListener('click', () => toggleMax(win));

  win.querySelector('#btn-eco')?.addEventListener('click', toggleEco);
  win.querySelector('#btn-clean')?.addEventListener('click', closeExtras);

  const area = win.querySelector('#note-area');
  if (area) {
    area.addEventListener('input', () => localStorage.setItem('zenios_note_v5', area.value));
  }

  makeDraggable(win, win.querySelector('.win-bar'));
  stage.appendChild(win);
}

function focusWindow(win, title) {
  stage.querySelectorAll('.win.focused').forEach((w) => w.classList.remove('focused'));
  win.classList.add('focused');
  win.style.zIndex = ++zCounter;
  activeTitle.textContent = title;
}

function toggleMax(win) {
  if (win.dataset.max === '1') {
    win.style.width = '440px';
    win.style.height = 'auto';
    win.style.left = '120px';
    win.style.top = '70px';
    win.dataset.max = '0';
  } else {
    win.style.width = 'calc(100vw - 32px)';
    win.style.height = 'calc(100vh - 118px)';
    win.style.left = '16px';
    win.style.top = '12px';
    win.dataset.max = '1';
  }
}

function arrangeWindows() {
  [...stage.querySelectorAll('.win')].forEach((win, idx) => {
    win.dataset.max = '0';
    win.style.width = '420px';
    win.style.height = 'auto';
    win.style.left = `${44 + idx * 42}px`;
    win.style.top = `${38 + idx * 36}px`;
    win.style.zIndex = ++zCounter;
  });
}

function closeExtras() {
  [...stage.querySelectorAll('.win')].slice(1).forEach((w) => w.remove());
}

function toggleEco() {
  const isEco = document.body.classList.toggle('ram-eco');
  ramTag.textContent = isEco ? '2GB · Eco' : '2GB · Clean Glass';
}

function makeDraggable(win, handle) {
  let sx = 0, sy = 0, ox = 0, oy = 0, lastX = 0, lastY = 0;

  handle.addEventListener('mousedown', (e) => {
    if (e.target.classList.contains('win-dot') || win.dataset.max === '1') return;
    e.preventDefault();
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

      win.style.left = `${Math.max(0, ox + dx)}px`;
      win.style.top = `${Math.max(0, oy + dy)}px`;
      win.style.setProperty('--shift-x', `${vx}px`);
      win.style.setProperty('--shift-y', `${vy}px`);
    };

    const onUp = () => {
      win.style.setProperty('--shift-x', '0px');
      win.style.setProperty('--shift-y', '0px');
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    };

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  });
}

function updateClock() {
  clock.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

boot();
