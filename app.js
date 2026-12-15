const APPS = [
  {
    id: 'finder',
    name: 'Finder',
    icon: '📁',
    body: () => `
      <p><strong>zeniOS · Liquid Glass</strong></p>
      <p class="dim">Przezroczyste szkło z połyskiem na krawędziach i szybki tryb pod 2 GB RAM.</p>
      <p>📄 <code>index.html</code> — pasek górny, pulpit i Dock</p>
      <p>💎 <code>style.css</code> — soczewkowe krawędzie i rozmycie</p>
      <p>⚙️ <code>app.js</code> — okna, przeciąganie i optymalizacja</p>
    `
  },
  {
    id: 'terminal',
    name: 'zShell',
    icon: '💻',
    body: () => `
      <div class="term-box">
        <div>zenios@pc:~$ glass-shader --rim=specular --blur=28px</div>
        <div>[OK] Liquid Glass active on GPU</div>
        <br>
        <div>zenios@pc:~$ ram-guard --limit=2048MB</div>
        <div>[OK] Eco toggle ready in View / 2GB Tuner</div>
      </div>
    `
  },
  {
    id: 'tuner',
    name: '2GB Tuner',
    icon: '⚡',
    body: () => `
      <p><strong>Balans: Liquid Glass vs 2 GB RAM</strong></p>
      <p class="dim">Pełne szkło wygląda najmocniej, a tryb 2GB Eco zmniejsza koszt rozmycia na słabszym GPU.</p>
      <button class="lg-btn" type="button" id="eco-btn">Przełącz 2GB Eco</button>
      <button class="lg-btn" type="button" id="clean-btn">Zamknij zbędne okna</button>
    `
  },
  {
    id: 'notes',
    name: 'Notatki',
    icon: '📝',
    body: () => `
      <p><strong>Notatki</strong></p>
      <textarea class="note-box" id="notes-input" placeholder="Notatki do projektu zeniOS...">${localStorage.getItem('zenios_note') || ''}</textarea>
    `
  }
];

const desktop = document.getElementById('desktop');
const dock = document.getElementById('dock');
const activeApp = document.getElementById('active-app');
const clock = document.getElementById('clock');
const ramPill = document.getElementById('ram-pill');

let zTop = 30;
let offset = 0;

function init() {
  APPS.forEach((app) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'dock-btn';
    btn.title = app.name;
    btn.setAttribute('aria-label', app.name);
    btn.textContent = app.icon;
    btn.addEventListener('click', () => openWindow(app));
    dock.appendChild(btn);
  });

  document.querySelector('[data-action="about"]')?.addEventListener('click', () => openWindow(APPS[0]));
  document.querySelector('[data-action="new-finder"]')?.addEventListener('click', () => openWindow(APPS[0]));
  document.querySelector('[data-action="purge-ram"]')?.addEventListener('click', purgeExtraWindows);
  document.querySelector('[data-action="toggle-eco"]')?.addEventListener('click', toggleEco);
  document.querySelector('[data-action="tile"]')?.addEventListener('click', tileWindows);

  tickClock();
  setInterval(tickClock, 1000);
}

function openWindow(app) {
  offset = (offset + 28) % 150;
  const win = document.createElement('section');
  win.className = 'window lg-surface lg-rim active';
  win.style.left = `${110 + offset}px`;
  win.style.top = `${56 + offset}px`;
  win.style.zIndex = ++zTop;

  win.innerHTML = `
    <div class="win-bar">
      <div class="lights">
        <button class="light l-close" type="button" aria-label="Zamknij"></button>
        <button class="light l-min" type="button" aria-label="Minimalizuj"></button>
        <button class="light l-max" type="button" aria-label="Powiększ"></button>
      </div>
      <span class="win-title">${app.name}</span>
      <span class="win-pad"></span>
    </div>
    <div class="win-content">${app.body()}</div>
  `;

  focusWin(win, app.name);
  win.addEventListener('mousedown', () => focusWin(win, app.name));
  win.querySelector('.l-close').addEventListener('click', () => win.remove());
  win.querySelector('.l-min').addEventListener('click', () => {
    win.style.display = win.style.display === 'none' ? 'flex' : 'none';
  });
  win.querySelector('.l-max').addEventListener('click', () => toggleMax(win));

  win.querySelector('#eco-btn')?.addEventListener('click', toggleEco);
  win.querySelector('#clean-btn')?.addEventListener('click', purgeExtraWindows);

  const notes = win.querySelector('#notes-input');
  if (notes) {
    notes.addEventListener('input', () => localStorage.setItem('zenios_note', notes.value));
  }

  dragWin(win, win.querySelector('.win-bar'));
  desktop.appendChild(win);
}

function focusWin(win, name) {
  desktop.querySelectorAll('.window.active').forEach((w) => w.classList.remove('active'));
  win.classList.add('active');
  win.style.zIndex = ++zTop;
  activeApp.textContent = name;
}

function toggleMax(win) {
  if (win.dataset.max === '1') {
    win.style.width = '450px';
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

function tileWindows() {
  [...desktop.querySelectorAll('.window')].forEach((win, i) => {
    win.dataset.max = '0';
    win.style.width = '430px';
    win.style.height = 'auto';
    win.style.left = `${40 + i * 42}px`;
    win.style.top = `${36 + i * 36}px`;
    win.style.zIndex = ++zTop;
  });
}

function purgeExtraWindows() {
  [...desktop.querySelectorAll('.window')].slice(1).forEach((w) => w.remove());
}

function toggleEco() {
  const eco = document.body.classList.toggle('eco-2gb');
  ramPill.textContent = eco ? '2GB RAM · Eco' : '2GB RAM · Glass';
}

function dragWin(win, handle) {
  let sx = 0, sy = 0, ox = 0, oy = 0;
  handle.addEventListener('mousedown', (e) => {
    if (e.target.classList.contains('light') || win.dataset.max === '1') return;
    e.preventDefault();
    sx = e.clientX; sy = e.clientY;
    ox = win.offsetLeft; oy = win.offsetTop;

    const move = (ev) => {
      win.style.left = `${Math.max(0, ox + ev.clientX - sx)}px`;
      win.style.top = `${Math.max(0, oy + ev.clientY - sy)}px`;
    };
    const up = () => {
      document.removeEventListener('mousemove', move);
      document.removeEventListener('mouseup', up);
    };

    document.addEventListener('mousemove', move);
    document.addEventListener('mouseup', up);
  });
}

function tickClock() {
  clock.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

init();
