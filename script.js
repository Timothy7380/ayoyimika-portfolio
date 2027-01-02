const $ = (q) => document.querySelector(q);
const $$ = (q) => [...document.querySelectorAll(q)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
if (!still) document.documentElement.classList.add('move');

/* ===== Stencil letters: a thin cut per letter, v = vertical, h = horizontal, in % ===== */
const SLIT = { A: 'h62', B: 'v29', C: 'v52', D: 'v29', E: 'v29', F: 'v29', G: 'v52', H: 'v29', J: 'h48', K: 'v27', L: 'v40', M: 'v50', N: 'v29', O: 'v50', P: 'v29', R: 'v29', S: 'v50', T: 'h21', U: 'v50', V: 'v50', W: 'v50', X: 'h50', Y: 'h50', 3: 'v50', 5: 'v50' };
function slit(el, c) {
  const s = SLIT[c.toUpperCase()];
  if (!s) return;
  const at = s.slice(1) + '%', w = '.022em', dir = s[0] === 'v' ? '90deg' : '180deg';
  const mask = `linear-gradient(${dir}, #000 calc(${at} - ${w}), transparent calc(${at} - ${w}) calc(${at} + ${w}), #000 calc(${at} + ${w}))`;
  el.style.webkitMaskImage = mask;
  el.style.maskImage = mask;
}
$$('h1, h2').forEach((h) => {
  if (!h.ariaLabel && h.querySelector('[data-split]')) h.ariaLabel = [...h.querySelectorAll('[data-split]')].map((e) => e.textContent.trim()).join(' ');
  let i = 0;
  h.querySelectorAll('[data-split]').forEach((el) => {
    const text = el.textContent;
    el.textContent = '';
    el.ariaHidden = 'true';
    [...text].forEach((c) => {
      const s = document.createElement('span');
      s.className = 'ch';
      s.textContent = c;
      s.style.setProperty('--i', i++);
      if (el.closest('.stencil')) slit(s, c);
      el.append(s);
    });
  });
});

/* ===== Reveals ===== */
/* horizontal bands that each grow downwards until the picture is whole */
function strips(el, ms, pitch) {
  return new Promise((done) => {
    const t0 = performance.now();
    const step = (now) => {
      const t = Math.min(1, Math.max(0, (now - t0) / ms)), a = Math.max(0.6, (1 - (1 - t) ** 3) * pitch);
      el.style.webkitMaskImage = el.style.maskImage = t < 1 ? `repeating-linear-gradient(180deg, #000 0 ${a}px, transparent ${a}px ${pitch}px)` : 'none';
      t < 1 ? requestAnimationFrame(step) : done();
    };
    step(t0);
  });
}
const wipe = (h) => { h.classList.add('wiping'); setTimeout(() => h.classList.remove('wiping'), h.querySelectorAll('.ch').length * 32 + 400); };
function reveal(el) {
  el.classList.add('in');
  if (el.dataset.in === 'strips') strips(el, 650, 40);
  else if (el.dataset.in === 'wipe') wipe(el);
  else el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, easing: 'ease-out' });
}
if (!still) {
  const seen = new IntersectionObserver((list) => list.forEach((e) => { if (e.isIntersecting) { seen.unobserve(e.target); reveal(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
  $$('[data-in]').forEach((el) => seen.observe(el));

  /* hero: strips draw the laptop, letters wipe in, then DEVELOPER is deleted back to DEV and retyped */
  const hero = $('.hero');
  hero.classList.add('in');
  strips($('#art'), 900, 70);
  wipe($('h1'));
  ['.copy', '.mini', '.top .ctas', '.hero nav', '.rays'].forEach((q, i) => $(q).animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: 250 + i * 90, fill: 'backwards' }));
  (async () => {
    const ch = [...$('#typed').querySelectorAll('.ch')];
    await wait(1900);
    for (let k = ch.length - 1; k >= 3; k--) { ch[k].classList.add('off'); await wait(55); }
    await wait(500);
    for (let k = 3; k < ch.length; k++) { ch[k].classList.remove('off'); await wait(75); }
  })();

  /* laptop, phone and brackets drift by different amounts with the pointer */
  hero.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const x = e.clientX / innerWidth - 0.5, y = e.clientY / innerHeight - 0.5;
    $$('#art [data-depth]').forEach((g) => { g.style.transition = 'transform .5s ease-out'; g.style.transform = `translate(${x * g.dataset.depth * 2}px, ${y * g.dataset.depth}px)`; });
  });
}

/* ===== Menu ===== */
const nav = $('#nav'), menu = $('#menu');
const setMenu = (open) => { nav.classList.toggle('open', open); menu.setAttribute('aria-expanded', open); menu.textContent = open ? 'Close' : 'Menu'; };
menu.onclick = () => setMenu(!nav.classList.contains('open'));
nav.onclick = (e) => e.target.closest('a') && setMenu(false);
addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menu.focus(); } });

/* ===== Skills: moving rows and the swapping card ===== */
const rows = [$('#row1'), $('#row2')], REPEAT = 4;
rows.forEach((r) => {
  for (let k = 0; k < REPEAT; k++) for (const c of r.dataset.text + ' ') {
    const s = document.createElement('span');
    s.className = c === ' ' ? 'sp' : 'ch';
    if (c !== ' ') { s.textContent = c; slit(s, c); }
    r.append(s);
  }
});
const skills = $('#skills');
let widths = [1, 1], drift = 0, last = 0, rowsOn = false;
const place = () => {
  const d = drift - skills.getBoundingClientRect().top * 0.4, mod = (a, b) => ((a % b) + b) % b;
  rows[0].style.transform = `translate3d(${mod(d, widths[0]) - widths[0]}px, 0, 0)`;
  rows[1].style.transform = `translate3d(${-mod(d, widths[1])}px, 0, 0)`;
};
const run = (now) => { if (!rowsOn) return; drift += Math.min(50, now - last) * 0.05; last = now; place(); requestAnimationFrame(run); };

const tabs = $$('.tabs button'), slides = $$('.slide');
let on = 0, chosen = false;
const pick = (i, animate) => {
  on = i;
  tabs.forEach((t, k) => { t.setAttribute('aria-selected', k === i); t.tabIndex = k === i ? 0 : -1; });
  slides.forEach((s, k) => s.classList.toggle('on', k === i));
  if (animate && !still) strips(slides[i], 320, 26);
};
pick(0);
tabs.forEach((t, i) => {
  t.onclick = () => { chosen = true; pick(i, true); };
  t.onkeydown = (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { chosen = true; pick((i + d + 3) % 3, true); tabs[on].focus(); } };
});
if (!still) {
  new IntersectionObserver(([e]) => { const was = rowsOn; rowsOn = e.isIntersecting; if (rowsOn && !was) { last = performance.now(); requestAnimationFrame(run); } }).observe(skills);
  setInterval(() => { if (rowsOn && !chosen && !$('#card').matches(':hover')) pick((on + 1) % 3, true); }, 3500);
}

/* ===== Services: icons redraw on hover ===== */
$$('.arch svg *').forEach((e) => e.setAttribute('pathLength', 1));

/* ===== Approach: commit graph through the middle of each line ===== */
function graph() {
  const g = $('#graph'), w = g.clientWidth, R = Math.max(7, w * 0.085), m = R + 3, n = w - R - 3;
  const y = $$('.log li').map((l) => l.offsetTop + l.offsetHeight / 2), a = (y[0] + y[1]) / 2, b = (y[4] + y[5]) / 2;
  const main = `M${m} ${y[0]}V${y[5]}`, side = `M${m} ${y[0]}C${m} ${a} ${n} ${a} ${n} ${y[1]}V${y[4]}C${n} ${b} ${m} ${b} ${m} ${y[5]}`;
  g.innerHTML = ['b', 'f'].map((c) => `<path class="${c}" pathLength="1" d="${main}"/><path class="${c}" pathLength="1" d="${side}"/>`).join('') +
    y.map((v, i) => `<circle class="${i === 5 ? 'hot' : ''}" cx="${[1, 2, 4].includes(i) ? n : m}" cy="${v}" r="${R}"/>`).join('');
}

/* ===== Contact: copy email, Lagos time and terminal ===== */
const EMAIL = 'olatunjiayoyimika0@gmail.com', LINKEDIN = 'https://ng.linkedin.com/in/ayoyimika-olatunji-942b4b3b9';
$('#copy').onclick = async (e) => {
  const b = e.currentTarget;
  try { await navigator.clipboard.writeText(EMAIL); b.textContent = 'Email copied'; }
  catch { getSelection().selectAllChildren($('.mail')); b.textContent = 'Selected, now copy it'; }
  setTimeout(() => (b.textContent = 'Copy email'), 2200);
};
const clock = () => ($('#time').textContent = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Lagos' }).format(new Date()));
clock();
setInterval(clock, 15000);

const out = $('#out'), cmd = $('#cmd'), past = [];
let at = 0;
function say(text, cls, href) {
  const p = document.createElement('p');
  if (cls) p.className = cls;
  if (href) { const a = document.createElement('a'); a.href = href; a.textContent = text; p.append(a); } else p.textContent = text;
  out.append(p);
  out.scrollTop = out.scrollHeight;
}
const COMMANDS = {
  help: () => say('Commands: ' + Object.keys(COMMANDS).join(', ')),
  about: () => say('Ayoyimika, full-stack web developer in Lagos, Nigeria. Building modern, responsive and functional digital experiences.'),
  skills: () => slides.forEach((s) => say(s.querySelector('h3').textContent + ':\n  ' + [...s.querySelectorAll('li')].map((l) => l.textContent).join(', '))),
  services: () => say($$('.four h3').map((h) => h.textContent).join('\n')),
  email: () => say(EMAIL, '', 'mailto:' + EMAIL),
  linkedin: () => say('Open Ayoyimika’s LinkedIn profile', '', LINKEDIN),
  clear: () => out.replaceChildren(),
};
function exec(text) {
  text = text.trim();
  if (!text) return;
  past.push(text);
  at = past.length;
  say(text, 'c');
  const key = text.toLowerCase();
  Object.hasOwn(COMMANDS, key) ? COMMANDS[key]() : say(`Command not found: ${text}. Try help.`);
}
$('#cli').onsubmit = (e) => { e.preventDefault(); exec(cmd.value); cmd.value = ''; };
cmd.onkeydown = (e) => {
  const d = { ArrowUp: -1, ArrowDown: 1 }[e.key];
  if (d) { e.preventDefault(); at = Math.max(0, Math.min(past.length, at + d)); cmd.value = past[at] || ''; }
};
Object.keys(COMMANDS).slice(1).forEach((k) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = k; b.onclick = () => exec(k); $('#chips').append(b); });
exec('about');
exec('help');

/* ===== Sizes that depend on the screen ===== */
function layout() {
  const word = $('#word'), fit = $('.fit'), room = (el) => { const s = getComputedStyle(el); return el.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight); };
  word.style.fontSize = '100px';
  if (word.offsetWidth) word.style.fontSize = (100 * $('#about').clientWidth * 0.98) / word.offsetWidth + 'px';
  fit.style.fontSize = '100px';
  fit.style.fontSize = (100 * room($('#contact')) * 0.98) / fit.offsetWidth + 'px';
  widths = rows.map((r) => r.scrollWidth / REPEAT);
  place();
  graph();
}
layout();
document.fonts?.ready.then(layout);
let width = innerWidth;
addEventListener('resize', () => { if (innerWidth !== width) { width = innerWidth; layout(); } });
