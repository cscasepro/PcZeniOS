const APPS = [
  {
    id: 'finder',
    name: 'Finder',
    icon: '📁',
    render: () => `
      <p><strong>zeniOS · Struktura pod obraz ISO</strong></p>
      <p class="muted">Podzielone pliki gotowe do wrzucenia w repozytorium oraz pakowania.</p>
      <p>📄 <code>index.html</code> — szkielet pulpitu, górnego paska i Docka</p>
      <p>🎨 <code>style.css</code> — szkło Liquid Glass i tryb Eco pod 2 GB RAM</p>
      <p>⚙️ <code>app.js</code> — menedżer okien, zegar i aplikacje</p>
    `
  },
  {
    id: 'terminal',
    name: 'zShell',
    icon: '💻',
    render: () => `
      <div class="terminal-box">
        <div>zenios@2gb:~$ uname -srm</div>
        <div>zeniOS 0.1-dev (Liquid Glass Web-Shell)</div>
        <br>
        <div>zenios@2gb:~$ mem-profile --target=2048MB</div>
        <div>[OK] GPU compositing enabled (transform + backdrop-filter)</div>
        <div>[OK] Low-overhead DOM active</div>
      </div>
    `
  },
  {
    id: 'memory',
    name: '2GB Tuner',
    icon: '⚡',
    render: () => `
      <p><strong>Optymalizacja pod 2 GB RAM</strong></p>
      <p class="muted">W trybie Eco zmniejszamy siłę rozmycia i cienie, aby odciążyć słabsze GPU/CPU.</p>
      <button class="btn-glass" id="toggle-eco-btn">Przełącz tryb Eco (2 GB)</button>
      <button class="btn-glass" id="purge-cache-btn">Wyczyść bufor okien</button>
    `
  },
  {
    id: 'notes',
    name: 'Notatki',
    icon: '📝',
    render: () => `
      <p><strong>Szybkie notatki</strong></p>
      <textarea class="notes-area" id="zenios-notes" placeholder="Zapisz pomysły na zeniOS i obraz ISO...">${localStorage.getItem('zenios_notes') || ''}</textarea>
    `
  }
];

const desktopEl = document.getElementById('desktop');
const dockEl = document.getElementById('dock');
const activeAppLabel = document.getElementById('active-app-label');
const clockEl = document.getElementById('clock');
const ramStatusEl = document.getElementById('ram-status');

let topZ = 20;
let windowOffset = 0;

function init() {
  buildDock();
  bindTopBar();
  updateClock();
  setInterval(updateClock, 1000);
  openApp(APPS[0]);
}

function buildDock() {
  APPS.forEach((app) => {
    const btn = document.createElement('button');
    btn.className = 'dock-item';
    btn.type = 'button';
    btn.title = app.name;
    btn.setAttribute('aria-label', app.name);
    btn.textContent = app.icon;
    btn.addEventListener('click', () => openApp(app));
    dockEl.appendChild(btn);
  });
}

function bindTopBar() {
  document.querySelector('[data-action="new-window"]')?.addEventListener('click', () => openApp(APPS[0]));
  document.querySelector('[data-action="purge-ram"]')?.addEventListener('click', purgeWindows);
  document.querySelector('[data-action="toggle-eco"]')?.addEventListener('click', toggleEcoMode);
  document.querySelector('[data-action="tile-windows"]')?.addEventListener('click', tileWindows);
}

function openApp(app) {
  windowOffset = (windowOffset + 28) % 160;
  const win = document.createElement('section');
  win.className = 'window glass focused';
  win.style.left = `${90 + windowOffset}px`;
  win.style.top = `${52 + windowOffset}px`;
  win.style.zIndex = ++topZ;

  win.innerHTML = `
    <div class="window-header">
      <div class="traffic-lights">
        <button class="dot dot-close" type="button" title="Zamknij" aria-label="Zamknij"></button>
        <button class="dot dot-min" type="button" title="Minimalizuj" aria-label="Minimalizuj"></button>
        <button class="dot dot-max" type="button" title="Powiększ" aria-label="Powiększ"></button>
      </div>
      <span class="window-title">${app.name}</span>
      <span class="window-spacer"></span>
    </div>
    <div class="window-body">${app.render()}</div>
  `;

  focusWindow(win, app.name);

  win.addEventListener('mousedown', () => focusWindow(win, app.name));
  win.querySelector('.dot-close').addEventListener('click', () => win.remove());
  win.querySelector('.dot-min').addEventListener('click', () => {
    win.style.display = win.style.display === 'none' ? 'flex' : 'none';
  });
  win.querySelector('.dot-max').addEventListener('click', () => toggleMaximize(win));

  win.querySelector('#toggle-eco-btn')?.addEventListener('click', toggleEcoMode);
  win.querySelector('#purge-cache-btn')?.addEventListener('click', purgeWindows);

  const notesInput = win.querySelector('#zenios-notes');
  if (notesInput) {
    notesInput.addEventListener('input', () => {
      localStorage.setItem('zenios_notes', notesInput.value);
    });
  }

  enableDrag(win, win.querySelector('.window-header'));
  desktopEl.appendChild(win);
}

function focusWindow(win, title) {
  document.querySelectorAll('.window.focused').forEach((w) => w.classList.remove('focused'));
  win.classList.add('focused');
  win.style.zIndex = ++topZ;
  activeAppLabel.textContent = title;
}

function toggleMaximize(win) {
  if (win.dataset.maximized === '1') {
    win.style.width = '440px';
    win.style.height = 'auto';
    win.style.left = '110px';
    win.style.top = '70px';
    win.dataset.maximized = '0';
  } else {
    win.style.width = 'calc(100vw - 32px)';
    win.style.height = 'calc(100vh - 116px)';
    win.style.left = '16px';
    win.style.top = '12px';
    win.dataset.maximized = '1';
  }
}

function tileWindows() {
  const wins = [...desktopEl.querySelectorAll('.window')];
  wins.forEach((win, i) => {
    win.dataset.maximized = '0';
    win.style.width = '420px';
    win.style.height = 'auto';
    win.style.left = `${40 + i * 44}px`;
    win.style.top = `${36 + i * 38}px`;
    win.style.zIndex = ++topZ;
  });
}

function purgeWindows() {
  const wins = [...desktopEl.querySelectorAll('.window')];
  wins.slice(1).forEach((w) => w.remove());
  ramStatusEl.textContent = document.body.classList.contains('eco-mode')
    ? '2GB RAM · Eco+'
    : '2GB RAM · Eco';
}

function toggleEcoMode() {
  const isEco = document.body.classList.toggle('eco-mode');
  ramStatusEl.textContent = isEco ? '2GB RAM · Eco+' : '2GB RAM · Eco';
}

function enableDrag(win, handle) {
  let startX = 0;
  let startY = 0;
  let origX = 0;
  let origY = 0;

  handle.addEventListener('mousedown', (e) => {
    if (e.target.classList.contains('dot') || win.dataset.maximized === '1') return;
    e.preventDefault();
    startX = e.clientX;
    startY = e.clientY;
    origX = win.offsetLeft;
    origY = win.offsetTop;

    const onMove = (moveEvent) => {
      const nextX = origX + (moveEvent.clientX - startX);
      const nextY = origY + (moveEvent.clientY - startY);
      win.style.left = `${Math.max(0, nextX)}px`;
      win.style.top = `${Math.max(0, nextY)}px`;
    };

    const onUp = () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    };

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  });
}

function updateClock() {
  const now = new Date();
  clockEl.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

init();
