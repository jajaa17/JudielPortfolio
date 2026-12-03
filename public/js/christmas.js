// Christmas theme: snow, string lights, trees, a Santa greeting, elves and reindeer.
// Loaded only when the admin toggle is on AND it's December 1–25 (Philippine time).
// All illustrations are original inline SVGs: no extra downloads.

const STYLE_ID = 'xmas-style';
let snow = null;

/** December 1–25 in Asia/Manila, whatever the visitor's own time zone. */
export function inSeason(now = new Date()) {
  const [month, day] = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Manila', month: 'numeric', day: 'numeric' })
    .formatToParts(now).filter((p) => p.type !== 'literal').map((p) => Number(p.value));
  return month === 12 && day <= 25;
}

// ---------- Illustrations ----------
const TREE = `<svg viewBox="0 0 120 160" aria-hidden="true">
  <rect x="52" y="128" width="16" height="24" rx="3" fill="#7c4a24"/>
  <polygon points="60,18 100,78 20,78" fill="#1f7a3f"/>
  <polygon points="60,42 108,108 12,108" fill="#1a6b37"/>
  <polygon points="60,66 116,134 4,134" fill="#155c2f"/>
  <path d="M34 70 Q60 82 86 66" stroke="#fcd34d" stroke-width="3" fill="none" opacity=".9"/>
  <path d="M24 100 Q62 116 98 96" stroke="#fcd34d" stroke-width="3" fill="none" opacity=".9"/>
  <g class="xmas-bulbs">
    <circle cx="44" cy="62" r="5" fill="#ef4444"/><circle cx="74" cy="56" r="5" fill="#3b82f6"/>
    <circle cx="36" cy="94" r="5.5" fill="#f5b301"/><circle cx="70" cy="90" r="5.5" fill="#ef4444"/>
    <circle cx="90" cy="102" r="5" fill="#3b82f6"/><circle cx="26" cy="122" r="5.5" fill="#ef4444"/>
    <circle cx="58" cy="118" r="5.5" fill="#3b82f6"/><circle cx="94" cy="124" r="5.5" fill="#f5b301"/>
  </g>
  <polygon class="xmas-star" points="60,2 64.5,13 76,13 66.8,20 70.3,31 60,24.2 49.7,31 53.2,20 44,13 55.5,13" fill="#fcd34d"/>
</svg>`;

const SANTA = `<svg viewBox="0 0 140 150" aria-hidden="true">
  <ellipse cx="70" cy="122" rx="44" ry="28" fill="#dc2626"/>
  <rect x="26" y="114" width="88" height="11" fill="#1f2937"/>
  <rect x="61" y="111" width="18" height="17" rx="2" fill="none" stroke="#fcd34d" stroke-width="4"/>
  <g class="xmas-wave"><path d="M108 108 Q130 92 126 66" stroke="#dc2626" stroke-width="14" stroke-linecap="round" fill="none"/>
    <circle cx="126" cy="62" r="9" fill="#f8fafc"/></g>
  <path d="M32 108 Q18 116 22 132" stroke="#dc2626" stroke-width="14" stroke-linecap="round" fill="none"/>
  <circle cx="70" cy="64" r="27" fill="#fcd5b5"/>
  <path d="M40 66 Q40 112 70 114 Q100 112 100 66 Q92 84 70 84 Q48 84 40 66Z" fill="#f8fafc"/>
  <ellipse cx="70" cy="80" rx="15" ry="6" fill="#f8fafc"/>
  <circle cx="70" cy="70" r="5.5" fill="#f4a3a3"/>
  <circle cx="60" cy="60" r="3.2" fill="#1f2937"/><circle cx="80" cy="60" r="3.2" fill="#1f2937"/>
  <path d="M54 52 Q60 48 65 51 M75 51 Q80 48 86 52" stroke="#f8fafc" stroke-width="3" fill="none" stroke-linecap="round"/>
  <path d="M42 46 Q50 8 92 14 Q112 18 118 36 L100 44 Q90 30 76 30 Q58 30 50 46Z" fill="#dc2626"/>
  <rect x="38" y="40" width="64" height="12" rx="6" fill="#f8fafc"/>
  <circle cx="120" cy="40" r="8" fill="#f8fafc"/>
</svg>`;

// A generic reindeer (brown nose).
const REINDEER = `<svg viewBox="0 0 160 120" aria-hidden="true">
  <g stroke="#6b4423" stroke-width="4" stroke-linecap="round" fill="none">
    <path d="M118 28 L110 6 M112 14 L100 10 M114 20 L124 8"/>
    <path d="M132 28 L138 4 M136 14 L148 8 M134 20 L126 8"/>
  </g>
  <ellipse cx="72" cy="62" rx="44" ry="22" fill="#a16b3c"/>
  <ellipse cx="66" cy="68" rx="30" ry="11" fill="#c89466"/>
  <path d="M104 56 Q114 40 122 34" stroke="#a16b3c" stroke-width="16" stroke-linecap="round" fill="none"/>
  <ellipse cx="128" cy="34" rx="15" ry="11" fill="#a16b3c"/>
  <ellipse cx="141" cy="38" rx="6" ry="5" fill="#4a2c16"/>
  <circle cx="128" cy="30" r="2.6" fill="#1f2937"/>
  <ellipse cx="116" cy="24" rx="6" ry="3" fill="#a16b3c" transform="rotate(-30 116 24)"/>
  <path d="M104 50 Q100 60 106 66" stroke="#dc2626" stroke-width="5" fill="none"/>
  <circle cx="106" cy="68" r="4" fill="#fcd34d"/>
  <g class="xmas-legs" stroke="#7c4a24" stroke-width="7" stroke-linecap="round">
    <path d="M46 78 L40 108"/><path d="M60 80 L62 110"/><path d="M90 78 L84 108"/><path d="M102 76 L108 106"/>
  </g>
  <path d="M28 54 Q20 48 22 42" stroke="#a16b3c" stroke-width="7" stroke-linecap="round" fill="none"/>
</svg>`;

const ELF = `<svg viewBox="0 0 110 100" aria-hidden="true">
  <path d="M28 44 Q50 -6 96 18 L82 46Z" fill="#16a34a"/>
  <circle class="xmas-bell" cx="98" cy="18" r="6" fill="#fcd34d"/>
  <rect x="24" y="40" width="62" height="10" rx="5" fill="#dc2626"/>
  <path d="M22 62 L4 52 L22 74Z" fill="#fcd5b5"/><path d="M88 62 L106 52 L88 74Z" fill="#fcd5b5"/>
  <ellipse cx="55" cy="70" rx="33" ry="27" fill="#fcd5b5"/>
  <circle cx="44" cy="66" r="3.5" fill="#1f2937"/><circle cx="66" cy="66" r="3.5" fill="#1f2937"/>
  <circle cx="36" cy="78" r="5" fill="#f9a8a8" opacity=".7"/><circle cx="74" cy="78" r="5" fill="#f9a8a8" opacity=".7"/>
  <path d="M46 82 Q55 90 64 82" stroke="#7c2d12" stroke-width="3" fill="none" stroke-linecap="round"/>
  <ellipse cx="26" cy="98" rx="10" ry="8" fill="#fcd5b5"/><ellipse cx="84" cy="98" rx="10" ry="8" fill="#fcd5b5"/>
</svg>`;

const CSS = `
.xmas-snow { position: fixed; inset: 0; pointer-events: none; z-index: 1020; }
.xmas-lights { position: fixed; top: 56px; left: 0; right: 0; height: 22px; z-index: 1029; pointer-events: none; display: flex; justify-content: space-around;
  background: radial-gradient(ellipse at 50% -40%, transparent 60%, transparent 61%) ; }
.xmas-lights::before { content: ""; position: absolute; left: 0; right: 0; top: 2px; height: 10px; border-bottom: 2px solid #14532d; border-radius: 0 0 50% 50% / 0 0 100% 100%; }
.xmas-lights span { width: 9px; height: 14px; margin-top: 8px; border-radius: 50% 50% 50% 50% / 40% 40% 60% 60%; animation: xmas-twinkle 1.6s ease-in-out infinite; }
.xmas-lights span:nth-child(4n+1) { background: #ef4444; box-shadow: 0 0 10px #ef4444; }
.xmas-lights span:nth-child(4n+2) { background: #f5b301; box-shadow: 0 0 10px #f5b301; animation-delay: .4s; }
.xmas-lights span:nth-child(4n+3) { background: #22c55e; box-shadow: 0 0 10px #22c55e; animation-delay: .8s; }
.xmas-lights span:nth-child(4n)   { background: #3b82f6; box-shadow: 0 0 10px #3b82f6; animation-delay: 1.2s; }
@keyframes xmas-twinkle { 50% { opacity: .35; box-shadow: none; } }
.xmas-deco { position: absolute; pointer-events: none; z-index: 0; }
.xmas-deco svg { width: 100%; height: auto; display: block; }
.xmas-host { position: relative; overflow: hidden; }
.xmas-host > .container { position: relative; z-index: 1; }
.xmas-tree-l { left: 1%; bottom: 0; width: clamp(70px, 9vw, 140px); }
.xmas-tree-r { right: 1%; bottom: 0; width: clamp(60px, 7vw, 110px); }
.xmas-bulbs circle { animation: xmas-twinkle 2s ease-in-out infinite; }
.xmas-bulbs circle:nth-child(2n) { animation-delay: 1s; }
.xmas-star { transform-origin: 60px 17px; animation: xmas-glow 2.4s ease-in-out infinite; }
@keyframes xmas-glow { 50% { filter: drop-shadow(0 0 6px #fcd34d); transform: scale(1.08); } }
.xmas-reindeer { width: clamp(110px, 13vw, 180px); opacity: .9; }
.xmas-run { bottom: 8px; left: -200px; animation: xmas-run 26s linear infinite; }
@keyframes xmas-run { to { transform: translateX(calc(100vw + 400px)); } }
.xmas-legs path { transform-box: fill-box; transform-origin: top; animation: xmas-trot .5s ease-in-out infinite alternate; }
.xmas-legs path:nth-child(2n) { animation-delay: .25s; }
@keyframes xmas-trot { from { transform: rotate(-10deg); } to { transform: rotate(10deg); } }
.xmas-pair { right: 2%; top: 18px; opacity: .55; display: flex; gap: 6px; }
.xmas-pair .xmas-reindeer:last-child { transform: scale(.85) translateY(10px); }
.xmas-elf { width: clamp(64px, 7vw, 96px); }
.xmas-peek-r { right: 0; bottom: -18px; transform: rotate(-12deg); animation: xmas-peek 6s ease-in-out infinite; }
.xmas-peek-l { left: 0; bottom: -18px; transform: rotate(12deg) scaleX(-1); animation: xmas-peek 7s ease-in-out infinite 1.5s; }
@keyframes xmas-peek { 0%, 60%, 100% { translate: 0 60%; } 70%, 90% { translate: 0 0; } }
.xmas-bell { animation: xmas-ring 1.2s ease-in-out infinite; transform-box: fill-box; transform-origin: top; }
@keyframes xmas-ring { 50% { transform: rotate(18deg); } }
.xmas-santa { position: fixed; left: 18px; bottom: 18px; z-index: 1046; width: min(340px, calc(100vw - 36px)); display: flex; align-items: flex-end; gap: 10px;
  transform: translateY(140%); transition: transform .6s cubic-bezier(.2, 1.3, .4, 1); }
.xmas-santa.show { transform: none; }
.xmas-santa .xmas-santa-art { width: 96px; flex: none; }
.xmas-santa .xmas-bubble { position: relative; background: #fff; color: #0b1220; border-radius: 14px; padding: .75rem .9rem; font-size: .9rem; box-shadow: 0 10px 30px rgba(0,0,0,.45); margin-bottom: 30px; }
.xmas-santa .xmas-bubble::after { content: ""; position: absolute; left: -8px; bottom: 16px; border: 8px solid transparent; border-right-color: #fff; border-left: 0; }
.xmas-santa .xmas-close { position: absolute; top: 2px; right: 6px; border: 0; background: none; font-size: 1.1rem; color: #64748b; line-height: 1; }
.xmas-santa a { color: #b91c1c; font-weight: 600; }
.xmas-wave { transform-origin: 108px 108px; animation: xmas-wave 1.2s ease-in-out infinite alternate; }
@keyframes xmas-wave { from { transform: rotate(-8deg); } to { transform: rotate(10deg); } }
.xmas-snowbtn { position: fixed; left: 18px; bottom: 18px; z-index: 1044; border: 1px solid #334155; background: rgba(15,23,42,.9); color: #e2e8f0;
  border-radius: 999px; padding: .3rem .7rem; font-size: .8rem; }
@media (max-width: 767.98px) { .xmas-pair, .xmas-tree-r { display: none; } }
@media (prefers-reduced-motion: reduce) {
  .xmas-run, .xmas-legs path, .xmas-peek-r, .xmas-peek-l, .xmas-bulbs circle, .xmas-star, .xmas-wave, .xmas-bell, .xmas-lights span { animation: none !important; }
  .xmas-run { left: auto; right: 4%; }
  .xmas-peek-r, .xmas-peek-l { translate: 0 0; }
}`;

// ---------- Build / remove ----------
function deco(host, cls, html) {
  if (!host) return;
  host.classList.add('xmas-host');
  host.insertAdjacentHTML('beforeend', `<div class="xmas-deco ${cls}" data-xmas>${html}</div>`);
}

export function enable(settings = {}) {
  if (document.getElementById(STYLE_ID)) return; // already on
  document.head.insertAdjacentHTML('beforeend', `<style id="${STYLE_ID}">${CSS}</style>`);

  // String lights under the navbar
  document.body.insertAdjacentHTML('beforeend', `<div class="xmas-lights" data-xmas aria-hidden="true">${'<span></span>'.repeat(24)}</div>`);

  // Trees in the hero, reindeer in About and Services, elves peeking from Projects and Contact
  deco(document.querySelector('header.hero'), 'xmas-tree-l', TREE);
  deco(document.querySelector('header.hero'), 'xmas-tree-r', TREE);
  deco(document.getElementById('about'), 'xmas-run', `<div class="xmas-reindeer">${REINDEER}</div>`);
  deco(document.getElementById('services'), 'xmas-pair', `<div class="xmas-reindeer">${REINDEER}</div><div class="xmas-reindeer">${REINDEER}</div>`);
  deco(document.getElementById('projects'), 'xmas-peek-r', `<div class="xmas-elf">${ELF}</div>`);
  deco(document.getElementById('contact'), 'xmas-peek-l', `<div class="xmas-elf">${ELF}</div>`);

  startSnow();
  greet(settings);
}

export function disable() {
  document.getElementById(STYLE_ID)?.remove();
  document.querySelectorAll('[data-xmas]').forEach((el) => el.remove());
  document.querySelectorAll('.xmas-host').forEach((el) => el.classList.remove('xmas-host'));
  stopSnow();
}

// ---------- Santa greeting (once per visit) ----------
function greet(settings) {
  let seen = false;
  try { seen = sessionStorage.getItem('xmas-greeted') === '1'; } catch { /* ignore */ }
  if (seen) return;
  const msg = settings.christmas_message || 'Ho ho ho! Merry Christmas! Need a website before the new year?';
  const cta = settings.open_to_freelance !== false ? ' <a href="#services">See services</a>' : '';
  document.body.insertAdjacentHTML('beforeend', `
    <div class="xmas-santa" data-xmas role="dialog" aria-label="Christmas greeting">
      <div class="xmas-santa-art">${SANTA}</div>
      <div class="xmas-bubble">
        <button type="button" class="xmas-close" aria-label="Close">×</button>
        <span class="xmas-msg"></span>${cta}
      </div>
    </div>`);
  const box = document.querySelector('.xmas-santa');
  box.querySelector('.xmas-msg').textContent = msg;
  const close = () => {
    box.classList.remove('show');
    try { sessionStorage.setItem('xmas-greeted', '1'); } catch { /* ignore */ }
    setTimeout(() => box.remove(), 700);
  };
  box.querySelector('.xmas-close').addEventListener('click', close);
  box.querySelector('a')?.addEventListener('click', close);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); }, { once: true });
  setTimeout(() => box.classList.add('show'), 1200);
  setTimeout(() => { if (document.body.contains(box)) close(); }, 14000);
}

// ---------- Snow (canvas, pauses in background tabs, off for reduced motion) ----------
function startSnow() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let off = false;
  try { off = localStorage.getItem('xmas-snow') === 'off'; } catch { /* ignore */ }

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'xmas-snowbtn';
  btn.dataset.xmas = '';
  document.body.appendChild(btn);

  const canvas = document.createElement('canvas');
  canvas.className = 'xmas-snow';
  canvas.dataset.xmas = '';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  const flakes = [];
  const resize = () => {
    canvas.width = innerWidth;
    canvas.height = innerHeight;
    const target = Math.round(Math.min(90, innerWidth / 16));
    while (flakes.length < target) flakes.push(newFlake(true));
    flakes.length = target;
  };
  const newFlake = (anywhere) => ({
    x: Math.random() * innerWidth, y: anywhere ? Math.random() * innerHeight : -10,
    r: 1 + Math.random() * 2.6, s: .4 + Math.random() * 1.1, d: Math.random() * Math.PI * 2,
  });
  const tick = () => {
    if (!snow) return;
    if (!off && !document.hidden) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = 'rgba(255,255,255,.85)';
      for (const f of flakes) {
        f.y += f.s; f.d += .01; f.x += Math.sin(f.d) * .4;
        if (f.y > canvas.height + 5) Object.assign(f, newFlake(false));
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill();
      }
    }
    snow.raf = requestAnimationFrame(tick);
  };
  const label = () => { btn.textContent = off ? '❄ Snow: off' : '❄ Snow: on'; };
  btn.addEventListener('click', () => {
    off = !off;
    try { localStorage.setItem('xmas-snow', off ? 'off' : 'on'); } catch { /* ignore */ }
    if (off) ctx.clearRect(0, 0, canvas.width, canvas.height);
    label();
  });
  label();
  snow = { raf: 0, resize };
  addEventListener('resize', resize);
  resize();
  tick();
}

function stopSnow() {
  if (!snow) return;
  cancelAnimationFrame(snow.raf);
  removeEventListener('resize', snow.resize);
  snow = null;
}
