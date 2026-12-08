'use strict';

/* =========================================================
   CONFIGURACIÓ — edita aquí preguntes, respostes, pistes i missatges.
   La paraula secreta surt sola de les primeres lletres de cada resposta.
   ========================================================= */
const CONFIG = {
  storageKey: 'passatemps-1612-v1',
  words: [
    {
      answer: 'MADRID',
      clue: 'Ciutat on vam veure Bad Bunny i Bruno Mars.',
      hint: 'Hi vam anar dues vegades per veure dos artistes increïbles.',
    },
    {
      answer: 'ANDORRA',
      clue: 'País on hem passat el nostre cap de setmana de desembre.',
      hint: 'Hi vam anar per desconnectar abans dels exàmens.',
    },
    {
      answer: 'ROSA',
      clue: "Flor que et vaig regalar abans del nostre primer petó al castell d'Escornalbou.",
      hint: "També te'n vaig regalar una el dia que et vaig demanar per sortir.",
    },
    {
      answer: 'TIKTOK',
      clue: 'Aplicació que mirem junts mentre estem estirats fent el mandrós.',
      hint: 'Sempre diem que només mirarem un vídeo més.',
    },
    {
      answer: 'ABRAÇADA',
      clue: 'El que sempre et vull fer quan et torno a veure.',
      hint: "Comença per A i te'n faria una ara mateix.",
    },
  ],
  cheers: [
    'Molt bé, cutxi!',
    'Aquesta era fàcil, eh?',
    'Veig que te\'n recordes...',
    'La meva nòvia és una crac.',
    'Una menys, amor!',
    'Segur que no estàs fent trampes? JAJAJA',
  ],
  nearly: [
    'Mmm... aquesta no acaba de quadrar.',
    'Gairebé, amor! Revisa-la una mica.',
    'Ui, alguna lletra s\'ha despistat...',
  ],
  revealed: 'Aquí tens una lletra de regal 😉',
  allDone: 'Totes resoltes! Mira què amaguen les caselles roses...',
  letter: {
    title: 'Enhorabona, cutxi! ❤️',
    paragraphs: [
      'Has aconseguit resoldre tots els mots encreuats.',
      'I quina casualitat que la paraula secreta sigui precisament el nom de la meva persona preferida.',
      'Ja saps que m\'encanta programar coses, però encara m\'agrada més quan les puc programar per a tu.',
      'Espero que t\'hagis divertit una miqueta amb el passatemps d\'avui.',
    ],
    love: 'T\'estimo moltíssim, Marta.',
    signature: ['Amb amor,', 'Bernat.'],
  },
};

/* ========================================================= */

const W = CONFIG.words;
const ANS = W.map(w => [...w.answer]);
const N = W.length;
const KEY = CONFIG.storageKey;

const $ = id => document.getElementById(id);
const wait = ms => new Promise(res => setTimeout(res, ms));
const rand = (a, b) => a + Math.random() * (b - a);
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// "ABRACADA" == "ABRAÇADA", "àndorra" == "ANDORRA"
const fold = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLocaleUpperCase('ca');
const lettersOf = s => [...s.normalize('NFC').toLocaleUpperCase('ca')].filter(ch => /\p{L}/u.test(ch));
const matches = (letters, r) => fold(letters.join('')) === fold(W[r].answer);

const el = {
  welcome: $('welcome'), game: $('game'), start: $('start'), grid: $('grid'),
  clueNum: $('clue-num'), clueLen: $('clue-len'), clueText: $('clue-text'), solvedNote: $('solved-note'),
  hintBtn: $('hint-btn'), hintBox: $('hint-box'), hintText: $('hint-text'), revealBtn: $('reveal-btn'),
  toast: $('toast'), progressText: $('progress-text'), progressHearts: $('progress-hearts'),
  clueList: $('clue-list'), secret: $('secret'), slots: $('slots'), secretWord: $('secret-word'),
  letter: $('letter'), letterTitle: $('letter-title'), letterBody: $('letter-body'), loveHeart: $('love-heart'),
  reset: $('reset'), confirm: $('confirm'), fx: $('fx'),
};

/* ---------- Estat i localStorage ---------- */
function fresh() {
  return {
    started: false,
    letters: ANS.map(a => a.map(() => '')),
    solved: ANS.map(() => false),
    hints: ANS.map(() => false),
    revealed: ANS.map(() => []),
    active: { r: 0, c: 0 },
    completed: false,
  };
}

function load() {
  const s = fresh();
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(KEY)); } catch { /* partida nova */ }
  // only trust a save that still fits the current words (config may have changed)
  const fits = saved && Array.isArray(saved.letters) && saved.letters.length === N &&
    saved.letters.every((row, r) => Array.isArray(row) && row.length === ANS[r].length);
  if (!fits) return s;
  s.started = !!saved.started;
  s.letters = saved.letters.map(row => row.map(ch => (typeof ch === 'string' ? lettersOf(ch)[0] || '' : '')));
  s.hints = ANS.map((_, r) => !!(saved.hints && saved.hints[r]));
  s.revealed = ANS.map((a, r) => (saved.revealed && Array.isArray(saved.revealed[r]) ? saved.revealed[r] : [])
    .filter(c => Number.isInteger(c) && c >= 0 && c < a.length));
  s.solved = s.letters.map(matches);
  s.completed = s.solved.every(Boolean);
  const r = saved.active && saved.active.r, c = saved.active && saved.active.c;
  if (Number.isInteger(r) && r >= 0 && r < N && Number.isInteger(c) && c >= 0 && c < ANS[r].length) s.active = { r, c };
  return s;
}

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* navegació privada: es juga igualment */ }
}

let state = load();
const locked = (r, c) => state.solved[r] || state.revealed[r].includes(c);

/* ---------- Construcció del DOM ---------- */
const cells = [];   // cells[r][c] -> <input>
const rows = [];    // rows[r] -> .row
const clueBtns = [];

function build() {
  ANS.forEach((a, r) => {
    const row = document.createElement('div');
    row.className = 'row';
    row.setAttribute('role', 'group');
    rows[r] = row;
    cells[r] = a.map((_, c) => {
      const box = document.createElement('div');
      box.className = 'cell' + (c === 0 ? ' first' : '');
      box.style.setProperty('--i', c);
      // petites imperfeccions fixes, com si les línies fossin a mà
      box.style.setProperty('--tilt', (((r * 7 + c * 13) % 9) - 4) * 0.22 + 'deg');
      const inp = document.createElement('input');
      inp.type = 'text';
      inp.dataset.r = r;
      inp.dataset.c = c;
      inp.setAttribute('autocomplete', 'off');
      inp.setAttribute('autocorrect', 'off');
      inp.setAttribute('autocapitalize', 'characters');
      inp.setAttribute('spellcheck', 'false');
      inp.setAttribute('enterkeyhint', 'next');
      inp.setAttribute('aria-label', `Paraula ${r + 1}, lletra ${c + 1} de ${a.length}`);
      box.append(inp);
      if (c === 0) {
        const n = document.createElement('span');
        n.className = 'num';
        n.textContent = r + 1;
        n.setAttribute('aria-hidden', 'true');
        box.append(n);
      }
      row.append(box);
      return inp;
    });
    el.grid.append(row);

    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = `<span class="n">${r + 1}.</span><span class="t"></span>`;
    b.querySelector('.t').textContent = `${W[r].clue} (${a.length})`;
    b.addEventListener('click', () => go(r, firstEmpty(r)));
    li.append(b);
    el.clueList.append(li);
    clueBtns[r] = b;
  });

  el.progressHearts.innerHTML = ANS.map(() => '<svg viewBox="0 0 24 24"><use href="#i-heart"/></svg>').join('');

  const L = CONFIG.letter;
  el.letterTitle.textContent = L.title;
  const ps = [...L.paragraphs.map(t => [t, '']), [L.love, 'love'], [L.signature.join('\n'), 'sign']];
  for (const [text, cls] of ps) {
    const p = document.createElement('p');
    if (cls) p.className = cls;
    text.split('\n').forEach((line, i) => { if (i) p.append(document.createElement('br')); p.append(line); });
    el.letterBody.append(p);
  }
}

/* ---------- Pintar l'estat ---------- */
function paint() {
  const { r: ar } = state.active;
  ANS.forEach((a, r) => {
    rows[r].classList.toggle('solved', state.solved[r]);
    rows[r].classList.toggle('active', r === ar && !state.completed);
    rows[r].setAttribute('aria-label', `Paraula ${r + 1}${state.solved[r] ? ' (resolta)' : ''}: ${W[r].clue}`);
    a.forEach((_, c) => {
      const inp = cells[r][c];
      if (inp.value !== state.letters[r][c]) inp.value = state.letters[r][c];
      inp.parentElement.classList.toggle('revealed', state.revealed[r].includes(c) && !state.solved[r]);
      inp.setAttribute('aria-readonly', String(locked(r, c)));
    });
    clueBtns[r].classList.toggle('done', state.solved[r]);
    clueBtns[r].classList.toggle('current', r === ar && !state.completed);
  });

  const n = state.solved.filter(Boolean).length;
  el.progressText.textContent = `${n} de ${N} paraules resoltes`;
  [...el.progressHearts.children].forEach((h, i) => h.classList.toggle('on', i < n));

  // pista de la fila activa
  const solved = state.solved[ar];
  el.clueNum.textContent = ar + 1;
  el.clueLen.textContent = `(${ANS[ar].length} lletres)`;
  el.clueText.textContent = state.completed ? CONFIG.allDone : W[ar].clue;
  el.solvedNote.hidden = !solved || state.completed;
  el.hintBtn.hidden = solved || state.hints[ar];
  el.hintBox.hidden = solved || !state.hints[ar];
  el.hintText.textContent = W[ar].hint;
  el.clueNum.parentElement.hidden = state.completed;
}

/* ---------- Moviment i escriptura ---------- */
const posOf = t => (t && t.dataset && t.dataset.r !== undefined ? { r: +t.dataset.r, c: +t.dataset.c } : null);
const firstEmpty = r => Math.max(0, state.letters[r].findIndex((ch, c) => !ch && !locked(r, c)));

function go(r, c) {
  if (r < 0 || r >= N) return;
  c = Math.max(0, Math.min(c, ANS[r].length - 1));
  cells[r][c].focus();
}

function setLetter(r, c, ch) {
  if (locked(r, c)) return;
  state.letters[r][c] = ch;
  rows[r].classList.remove('wrong');
  paint();
  save();
}

function type(r, c, chars) {
  if (state.solved[r]) return;
  const len = ANS[r].length;
  let i = c;
  for (const ch of chars) {
    while (i < len && locked(r, i)) i++;
    if (i >= len) break;
    state.letters[r][i++] = ch;
  }
  while (i < len && locked(r, i)) i++;
  rows[r].classList.remove('wrong');
  paint();
  save();
  if (!check(r)) go(r, Math.min(i, len - 1));
}

function back(r, c) {
  if (state.letters[r][c] && !locked(r, c)) return setLetter(r, c, '');
  if (c > 0) {
    setLetter(r, c - 1, '');
    go(r, c - 1);
  }
}

function check(r) {
  if (state.solved[r] || state.letters[r].some(ch => !ch)) return false;
  if (!matches(state.letters[r], r)) {
    rows[r].classList.remove('wrong');
    void rows[r].offsetWidth; // restart the shake
    rows[r].classList.add('wrong');
    toast(pick(CONFIG.nearly));
    return false;
  }
  solve(r);
  return true;
}

function solve(r) {
  state.letters[r] = [...ANS[r]]; // mostra la paraula ben escrita (Ç, accents)
  state.solved[r] = true;
  state.completed = state.solved.every(Boolean);
  save();
  paint();
  rows[r].classList.add('just-solved');
  setTimeout(() => rows[r].classList.remove('just-solved'), 1200);
  toast(pick(CONFIG.cheers));
  burst(cells[r][ANS[r].length - 1].parentElement, 8);
  if (state.completed) setTimeout(() => finale(false), 1000);
  else setTimeout(() => nextUnsolved(r), 750);
}

function nextUnsolved(from) {
  for (let k = 1; k <= N; k++) {
    const r = (from + k) % N;
    if (state.solved[r]) continue;
    const c = firstEmpty(r);
    // no obrim el teclat del mòbil si ella no estava escrivint
    if (el.grid.contains(document.activeElement)) go(r, c);
    else { state.active = { r, c }; paint(); save(); }
    return;
  }
}

// en mòbil, que el teclat no tapi la fila activa
function keepInView() {
  const vv = window.visualViewport;
  const active = document.activeElement;
  if (!vv || !el.grid.contains(active)) return;
  const rect = active.getBoundingClientRect();
  const top = vv.offsetTop, bottom = vv.offsetTop + vv.height;
  if (rect.bottom > bottom - 12) window.scrollBy({ top: rect.bottom - bottom + 24, behavior: 'smooth' });
  else if (rect.top < top + 8) window.scrollBy({ top: rect.top - top - 70, behavior: 'smooth' });
}

el.grid.addEventListener('focusin', e => {
  const p = posOf(e.target);
  if (!p) return;
  state.active = p;
  paint();
  save();
  setTimeout(keepInView, 350);
});

el.grid.addEventListener('keydown', e => {
  const p = posOf(e.target);
  if (!p || e.isComposing) return;
  const { r, c } = p;
  const keys = {
    ArrowLeft: () => go(r, c - 1),
    ArrowRight: () => go(r, c + 1),
    ArrowUp: () => go(r - 1, c),
    ArrowDown: () => go(r + 1, c),
    Backspace: () => back(r, c),
    Delete: () => setLetter(r, c, ''),
    Enter: () => nextUnsolved(r),
  };
  if (keys[e.key] && !e.altKey && !e.ctrlKey && !e.metaKey) {
    e.preventDefault();
    keys[e.key]();
  }
});

el.grid.addEventListener('input', e => {
  const p = posOf(e.target);
  if (!p) return;
  const { r, c } = p;
  const old = state.letters[r][c];
  let v = e.target.value.toLocaleUpperCase('ca');
  if (old && v.length > 1) v = v.replace(old, ''); // keep only what was just typed
  e.target.value = old; // the state decides what the box shows
  const chars = lettersOf(v);
  if (chars.length) type(r, c, chars);
  else if (!v) setLetter(r, c, ''); // esborrat des de teclats que no envien "Backspace"
});

el.grid.addEventListener('paste', e => {
  const p = posOf(e.target);
  if (!p) return;
  e.preventDefault();
  const chars = lettersOf((e.clipboardData || window.clipboardData).getData('text') || '');
  // una paraula sencera s'enganxa des de la primera casella
  if (chars.length) type(p.r, chars.length >= ANS[p.r].length ? 0 : p.c, chars);
});

if (window.visualViewport) window.visualViewport.addEventListener('resize', () => setTimeout(keepInView, 60));

/* ---------- Pistes ---------- */
el.hintBtn.addEventListener('click', () => {
  state.hints[state.active.r] = true;
  save();
  paint();
});

el.revealBtn.addEventListener('click', () => {
  const r = state.active.r;
  if (state.solved[r]) return;
  const c = ANS[r].findIndex((ch, i) => fold(state.letters[r][i] || ' ') !== fold(ch));
  if (c < 0) return;
  state.letters[r][c] = ANS[r][c];
  if (!state.revealed[r].includes(c)) state.revealed[r].push(c);
  rows[r].classList.remove('wrong');
  save();
  paint();
  const box = cells[r][c].parentElement;
  box.classList.remove('pop');
  void box.offsetWidth;
  box.classList.add('pop');
  if (!check(r)) toast(CONFIG.revealed);
});

/* ---------- Detalls: missatges, cors, confeti ---------- */
let lastPick, toastTimer;
function pick(list) {
  let m;
  do m = list[Math.floor(Math.random() * list.length)]; while (list.length > 1 && m === lastPick);
  return (lastPick = m);
}

function toast(msg) {
  el.toast.textContent = msg;
  el.toast.classList.remove('show');
  void el.toast.offsetWidth;
  el.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.toast.classList.remove('show'), 2900);
}

function spawn(cls, x, y, vars, heart = true) {
  const s = document.createElement('span');
  s.className = cls;
  s.style.left = x + 'px';
  s.style.top = y + 'px';
  for (const k in vars) s.style.setProperty(k, vars[k]);
  if (heart) s.innerHTML = '<svg viewBox="0 0 24 24"><use href="#i-heart"/></svg>';
  s.addEventListener('animationend', () => s.remove());
  setTimeout(() => s.remove(), 7000);
  el.fx.append(s);
}

function burst(target, count, calm = false) {
  if (reduced() && !calm) return;
  const b = target.getBoundingClientRect();
  for (let i = 0; i < count; i++) {
    spawn('float-heart' + (i % 2 ? ' soft' : '') + (calm ? ' calm' : ''), b.left + b.width / 2, b.top + b.height / 2, {
      '--dx': rand(-70, 70) + 'px', '--dy': rand(-130, -60) + 'px',
      '--s': rand(0.7, 1.4).toFixed(2), '--rot': rand(-30, 30) + 'deg', '--d': rand(0.9, 1.6) + 's',
    });
  }
}

function confetti() {
  if (reduced()) return;
  const colors = ['#863340', '#E8B4BA', '#D8E9D1', '#64483D', '#C9707C', '#F0D9A8'];
  for (let i = 0; i < 70; i++) {
    spawn('confetti' + (i % 4 === 0 ? ' heart' : ''), rand(0, innerWidth), -24, {
      '--c': colors[i % colors.length], '--dx': rand(-90, 90) + 'px', '--r': rand(-720, 720) + 'deg',
      '--s': rand(0.7, 1.3).toFixed(2), '--d': rand(2.6, 4.6) + 's', '--delay': rand(0, 0.9) + 's',
    }, i % 4 === 0);
  }
}

// amb "menys moviment" els cors només apareixen i s'esvaeixen
el.loveHeart.addEventListener('click', () => burst(el.loveHeart, 12, true));

/* ---------- Final ---------- */
async function finale(instant) {
  if (el.grid.contains(document.activeElement)) document.activeElement.blur();
  paint();
  el.grid.classList.add('complete');
  const firsts = cells.map(row => row[0].parentElement);
  const word = ANS.map(a => a[0]).join('');
  el.secretWord.textContent = `La paraula secreta és ${word}.`;
  el.slots.innerHTML = '';
  const slots = ANS.map(a => {
    const s = document.createElement('span');
    s.className = 'slot';
    s.textContent = a[0];
    el.slots.append(s);
    return s;
  });

  if (instant || reduced()) {
    firsts.forEach(f => f.classList.add('glow'));
    slots.forEach(s => s.classList.add('landed'));
    el.secret.hidden = false;
    el.secret.classList.add('done');
    showLetter(instant);
    return;
  }

  el.grid.scrollIntoView({ behavior: 'smooth', block: 'start' });
  await wait(650);
  for (const f of firsts) {
    f.classList.add('glow');
    await wait(260);
  }
  await wait(350);
  el.secret.hidden = false;
  await wait(60);

  // les lletres de la primera columna volen fins a formar la paraula
  const flights = slots.map((slot, i) => {
    const from = firsts[i].getBoundingClientRect();
    const to = slot.getBoundingClientRect();
    const fly = document.createElement('span');
    fly.className = 'fly';
    fly.textContent = slot.textContent;
    Object.assign(fly.style, {
      left: from.left + 'px', top: from.top + 'px', width: from.width + 'px', height: from.height + 'px',
      fontSize: from.height * 0.68 + 'px',
    });
    el.fx.append(fly);
    const dx = to.left - from.left, dy = to.top - from.top, k = to.width / from.width;
    const anim = fly.animate([
      { transform: 'translate(0, 0) rotate(0) scale(1)' },
      { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 50}px) rotate(${i % 2 ? 12 : -12}deg) scale(1.25)`, offset: 0.5 },
      { transform: `translate(${dx}px, ${dy}px) rotate(0) scale(${k})` },
    ], { duration: 950, delay: i * 170, easing: 'cubic-bezier(.45, 0, .3, 1)', fill: 'forwards' });
    return anim.finished.then(() => { slot.classList.add('landed'); fly.remove(); });
  });
  await Promise.all(flights);
  el.secret.classList.add('done');
  confetti();
  burst(el.slots, 10);
  await wait(1500);
  showLetter(false);
}

function showLetter(instant) {
  el.letter.hidden = false;
  if (instant) return;
  if (!reduced()) el.letter.classList.add('unfold');
  el.letter.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
}

/* ---------- Inici i reinici ---------- */
function showGame() {
  el.welcome.hidden = true;
  el.game.hidden = false;
  window.scrollTo(0, 0);
}

el.start.addEventListener('click', () => {
  state.started = true;
  save();
  const enter = () => {
    showGame();
    el.game.classList.add('entering');
    // a l'ordinador, directament a escriure; al mòbil, millor que triï ella la casella
    if (matchMedia('(pointer: fine)').matches && !state.completed) go(state.active.r, state.active.c);
  };
  if (reduced()) return enter();
  el.welcome.classList.add('leaving');
  setTimeout(enter, 450);
});

el.reset.addEventListener('click', () => {
  if (typeof el.confirm.showModal === 'function') el.confirm.showModal();
  else if (window.confirm('Segur que vols tornar a començar? S\'esborrarà tot el progrés.')) restart();
});
$('confirm-yes').addEventListener('click', restart);

function restart() {
  try { localStorage.removeItem(KEY); } catch { /* res */ }
  location.reload();
}

build();
paint();
if (state.started) showGame();
if (state.completed) finale(true);
