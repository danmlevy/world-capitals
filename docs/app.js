import { COUNTRIES, REGIONS, BY_ID, TWINS } from './countries.js';
import { rate, buildSession, buildChoices, requeue, pickForPlayer, isDue, strength, dayStart, LEVELS } from './scheduler.js';

const KEY = 'capitals.v1';
const COLORS = ['#b8442f', '#1f7049', '#2c5f9e', '#8a4a94', '#a3630a', '#2b7a80', '#a83b67', '#5a5fb0'];
const DIRS = { cap: 'Country → Capital', rev: 'Capital → Country', flag: 'Flag → Country' };
const FORMATS = { open: 'Open response', choice: 'Multiple choice' };
const LEVEL_NAMES = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
const MAX_MISSES = 4; // then rest the card until tomorrow

/* ---------- storage ---------- */
const DEFAULTS = { profiles: [], active: null, dir: 'cap', format: 'open', region: 'All', perSession: 10, rounds: 5 };
let db = load();
function load() {
  let data;
  try { data = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY)) }; }
  catch { data = { ...DEFAULTS }; }
  for (const p of data.profiles) { // players from older versions
    p.cards = { cap: {}, rev: {}, flag: {}, ...p.cards };
    p.level ??= 'medium';
  }
  return data;
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(db)); }
  catch { alert('Your progress could not be saved. Turn off Private Browsing or free up some space.'); }
}
const me = () => db.profiles.find(p => p.id === db.active) || db.profiles[0];
const cardsOf = p => p.cards[db.dir];
function addProfile(name) {
  const used = new Set(db.profiles.map(p => p.color));
  const p = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name,
    color: COLORS.find(c => !used.has(c)) || COLORS[db.profiles.length % COLORS.length],
    cards: { cap: {}, rev: {}, flag: {} }, hooks: {}, level: 'medium',
  };
  db.profiles.push(p);
  save();
  return p;
}

/* ---------- tiny DOM helper (text is always inserted as text, never HTML) ---------- */
const app = document.getElementById('app');
function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style') el.style.cssText = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat().filter(k => k != null && k !== false));
  return el;
}
let keys = null;
function show(...kids) {
  keys = null;
  app.replaceChildren(...kids.flat().filter(Boolean));
  scrollTo(0, 0);
}
document.addEventListener('keydown', e => {
  if (!keys || e.repeat || /INPUT|SELECT/.test(e.target.tagName)) return;
  if (e.target.tagName === 'BUTTON' && (e.key === ' ' || e.key === 'Enter')) return;
  if (keys[e.key]) { e.preventDefault(); keys[e.key](); }
});

const btn = (label, onclick, cls = 'btn', props = {}) => h('button', { type: 'button', class: cls, onclick, ...props }, label);
const dot = p => h('span', { class: 'dot', style: `background:${p.color}`, 'aria-hidden': 'true' }, [...p.name][0].toUpperCase());
const segment = (label, options, value, onpick) => h('div', { class: 'seg', role: 'group', 'aria-label': label },
  options.map(([v, text]) => btn(text, () => onpick(v), '', { 'aria-pressed': String(v === value) })));
const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
function capitalMark() { // the star-in-a-circle that marks capitals on maps
  const t = document.createElement('template');
  t.innerHTML = '<svg class="capital-mark" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17.5" fill="none" stroke="currentColor" stroke-width="2.5"/><path fill="var(--star)" d="M20 7.5l3.1 8.2 8.8.4-6.9 5.5 2.4 8.4-7.4-4.8-7.4 4.8 2.4-8.4-6.9-5.5 8.8-.4z"/></svg>';
  return t.content.firstChild;
}

/* ---------- home ---------- */
const credit = () => h('p', { class: 'credit' }, 'Game created by Dan Levy');
const pool = () => db.region === 'All' ? COUNTRIES : COUNTRIES.filter(c => c.region === db.region);

function home() {
  const p = me();
  if (!p) return welcome();
  const cards = cardsOf(p), deck = pool(), now = Date.now();
  const due = deck.filter(c => isDue(cards[c.id], now)).length;
  const fresh = Math.min(db.perSession, deck.filter(c => !cards[c.id]).length);
  const known = deck.filter(c => strength(cards[c.id]) === 'known').length;
  const plan = due || fresh
    ? [due && `${due} to review`, fresh && `${fresh} new`].filter(Boolean).join(', ')
    : 'All caught up. Extra practice on your weakest cards';
  const set = (k, v) => { db[k] = v; save(); home(); };

  show(
    h('div', { class: 'row' },
      h('button', { type: 'button', class: 'who', onclick: people, 'aria-label': `${p.name}. Change player` }, dot(p), h('span', {}, p.name)),
      btn('Players', people, 'text-btn')),
    h('div', { class: 'stack' },
      h('h1', {}, 'Capitals of the world'),
      h('p', { class: 'soft' }, `${known} of ${deck.length} known well`),
      h('div', { class: 'bar', 'aria-hidden': 'true' }, h('i', { style: `width:${100 * known / deck.length}%` }))),
    h('div', { class: 'stack' },
      segment('Direction', Object.entries(DIRS), db.dir, v => set('dir', v)),
      segment('Answer by', Object.entries(FORMATS), db.format, v => set('format', v))),
    h('div', {},
      h('label', { class: 'field' }, 'Region',
        h('select', { onchange: e => set('region', e.target.value) },
          ['All', ...REGIONS].map(r => h('option', { value: r, selected: r === db.region }, r === 'All' ? 'Whole world' : r)))),
      h('label', { class: 'field' }, 'New cards per session',
        h('select', { onchange: e => set('perSession', +e.target.value) },
          [0, 5, 10, 15, 20].map(n => h('option', { value: n, selected: n === db.perSession }, n))))),
    h('div', { class: 'stack push' },
      h('button', { type: 'button', class: 'btn main', onclick: startSolo }, 'Practice', h('small', {}, plan)),
      btn('Family game', gameSetup),
      btn('My progress', progress),
      credit()),
  );
}

function nameForm(button, done) {
  const input = h('input', { type: 'text', maxlength: 20, placeholder: 'First name', 'aria-label': 'Name', autocomplete: 'off', autocapitalize: 'words' });
  return h('form', { class: 'stack', onsubmit: e => {
    e.preventDefault();
    const name = input.value.trim();
    if (!name) return input.focus();
    done(addProfile(name));
  } }, input, h('button', { class: 'btn main' }, button));
}

function welcome() {
  const inBrowser = /iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone;
  show(
    h('div', { class: 'stack', style: 'margin:auto 0' },
      capitalMark(),
      h('h1', {}, 'Capitals of the world'),
      h('p', {}, '193 countries. Cards you miss come back soon, and cards you know wait longer each time.'),
      inBrowser && h('p', { class: 'hook' }, 'First, add this to your Home Screen: tap Share, then Add to Home Screen. Open it from there, because progress saved in Safari does not carry over.'),
      h('h2', { style: 'margin-top:16px' }, 'Who is playing?'),
      nameForm('Start', p => { db.active = p.id; save(); home(); })),
    credit());
}

function people() {
  show(
    h('div', { class: 'row' }, h('h2', {}, 'Players'), btn('Done', home, 'text-btn')),
    h('p', { class: 'soft' }, 'Each player has their own progress on this phone.'),
    h('div', { class: 'stack' }, db.profiles.map(p =>
      h('div', { class: 'row' },
        h('button', { type: 'button', class: 'pick', 'aria-current': String(p === me()), onclick: () => { db.active = p.id; save(); home(); } }, dot(p), p.name),
        btn('Remove', () => {
          if (!confirm(`Remove ${p.name} and all their progress? This cannot be undone.`)) return;
          db.profiles = db.profiles.filter(x => x !== p);
          if (db.active === p.id) db.active = db.profiles[0]?.id ?? null;
          save();
          db.profiles.length ? people() : home();
        }, 'text-btn danger', { 'aria-label': `Remove ${p.name}` })))),
    h('h2', {}, 'Add a player'),
    nameForm('Add', people));
}

/* ---------- the card, shared by practice and game ---------- */
// options: { player, top, buttons: [[label, className, value]], onrate, showHook }
// Open response: flip, then rate with `buttons`. Multiple choice: pick, see the answer, then Next.
function cardScreen(id, { player, top, buttons, onrate, showHook }) {
  const c = BY_ID[id], dir = db.dir, choice = db.format === 'choice';
  let flipped = false, rated = false;
  const name = text => h('p', { class: 'name' + (text.length > 16 ? ' long' : '') }, text);
  const flag = label => h('div', { class: 'flag', role: 'img', 'aria-label': label }, c.flag);

  const hookKey = dir === 'flag' ? `${id}:flag` : id;
  const hookArea = h('div');
  const drawHook = () => {
    const hook = player.hooks[hookKey];
    hookArea.replaceChildren(...[
      hook && h('p', { class: 'hook' }, `“${hook}”`),
      btn(hook ? 'Edit memory hook' : 'Add a memory hook', () => {
        const link = dir === 'flag' ? `this flag and ${c.country}` : `${c.country} and ${c.capital}`;
        const text = prompt(`A picture, rhyme or silly story linking ${link}:`, hook || '');
        if (text === null) return;
        if (text.trim()) player.hooks[hookKey] = text.trim().slice(0, 140); else delete player.hooks[hookKey];
        save(); drawHook();
      }, 'text-btn')].filter(Boolean));
  };
  if (showHook) drawHook();

  const question = { cap: 'What is the capital?', rev: 'Which country has this capital?', flag: 'Whose flag is this?' }[dir];
  const note = dir === 'flag' ? TWINS[id]?.[1] : c.note;
  const front = h('div', { class: 'face front' },
    h('p', { class: 'soft' }, question),
    h('div', { class: 'mid' }, {
      cap: () => [flag(`Flag of ${c.country}`), name(c.country)],
      rev: () => [capitalMark(), name(c.capital)],
      flag: () => { const f = flag('Flag'); f.classList.add('only'); return f; },
    }[dir]()),
    !choice && h('p', { class: 'soft' }, 'Say your answer, then tap to flip'));
  const back = h('div', { class: 'face back', tabindex: '-1', 'aria-hidden': 'true', inert: true },
    h('div', { class: 'mid' },
      dir === 'cap' ? [capitalMark(), name(c.capital)] : [flag(`Flag of ${c.country}`), name(c.country)],
      h('p', { class: 'sub' }, dir === 'cap' ? `${c.flag} ${c.country}` : `Capital: ${c.capital}`),
      note && h('p', { class: 'note' }, note),
      showHook && hookArea));
  const card = h('div', { class: 'card' }, front, back);
  const turnOver = () => {
    flipped = true;
    card.classList.add('flipped');
    front.setAttribute('aria-hidden', 'true'); front.inert = true;
    back.removeAttribute('aria-hidden'); back.inert = false;
  };
  const give = v => { if (flipped && !rated) { rated = true; onrate(v); } };

  if (choice) {
    const label = x => dir === 'cap' ? x.capital : x.country;
    const options = buildChoices(c, COUNTRIES, dir === 'flag' ? TWINS[id]?.[0] : null);
    const next = h('div', { class: 'next' }, h('p', { class: 'soft' }, 'Think of the answer first, then pick'));
    const pick = x => {
      if (flipped) return;
      const right = x === c;
      turnOver();
      options.forEach((o, i) => {
        const b = choices[i];
        b.disabled = true;
        if (o === c) { b.classList.add('right'); b.prepend('✓ '); }
        else if (o === x) { b.classList.add('wrong'); b.prepend('✗ '); }
      });
      const go = () => give(right ? 'picked' : 'missed');
      const nextBtn = btn(right ? 'Correct! Next' : 'Not quite. Next', go, 'btn main');
      next.replaceChildren(nextBtn);
      nextBtn.focus({ preventScroll: true });
      keys = { ' ': go, Enter: go };
    };
    const choices = options.map(o => btn(label(o), () => pick(o), 'opt'));
    show(top, h('div', { class: 'scene short' }, card), h('div', { class: 'opts' }, choices), next);
    keys = {};
    options.forEach((o, i) => { keys[i + 1] = () => pick(o); });
    return;
  }

  const rates = h('div', { class: 'rates' }, buttons.map(([label, cls, v]) => btn(label, () => give(v), `rate ${cls}`)));
  const foot = h('div', { style: 'min-height:64px' }, btn('Show answer', () => flip(), 'btn main'));
  const flip = () => {
    if (flipped) return;
    turnOver();
    foot.replaceChildren(rates);
    back.focus({ preventScroll: true });
  };
  show(top, h('div', { class: 'scene', onclick: flip }, card), foot);
  keys = { ' ': flip, Enter: flip };
  buttons.forEach(([, , v], i) => { keys[i + 1] = () => give(v); });
}

/* ---------- solo practice ---------- */
let solo;
function startSolo() {
  const player = me();
  const queue = buildSession(pool(), cardsOf(player), db.perSession, Date.now());
  solo = { player, queue, total: queue.length, finished: [], misses: {}, reviews: 0, last: null };
  nextSolo();
}

function nextSolo() {
  const s = solo;
  if (!s.queue.length) return soloDone();
  const id = s.queue[0], done = new Set(s.finished).size;
  cardScreen(id, {
    player: s.player, showHook: true,
    top: h('div', { class: 'stack' },
      h('div', { class: 'row' },
        btn('Stop', s.reviews ? soloDone : home, 'text-btn'),
        h('span', { class: 'soft' }, `${done} of ${s.total} done`),
        btn('Undo', undoSolo, 'text-btn', { disabled: !s.last })),
      h('div', { class: 'bar', 'aria-hidden': 'true' }, h('i', { style: `width:${100 * done / s.total}%` }))),
    buttons: [['Missed it', 'r-missed', 'missed'], ['Hard', 'r-hard', 'hard'], ['Knew it', 'r-knew', 'knew']],
    onrate: v => {
      const cards = cardsOf(s.player), now = Date.now();
      s.last = { id, card: cards[id], queue: s.queue, finished: s.finished, misses: s.misses, reviews: s.reviews };
      let { card, gap } = rate(cards[id], v, now);
      if (v === 'missed') s.misses = { ...s.misses, [id]: (s.misses[id] || 0) + 1 };
      if (gap != null && s.misses[id] >= MAX_MISSES) { gap = null; card.due = dayStart(now, 1); }
      cards[id] = card;
      s.finished = gap == null ? [...s.finished, id] : s.finished.filter(x => x !== id);
      s.queue = requeue(s.queue.slice(1), id, gap, s.finished);
      s.reviews++;
      save(); nextSolo();
    },
  });
}

function undoSolo() {
  const { last } = solo;
  if (!last) return;
  const cards = cardsOf(solo.player);
  if (last.card) cards[last.id] = last.card; else delete cards[last.id];
  const { queue, finished, misses, reviews } = last;
  Object.assign(solo, { queue, finished, misses, reviews, last: null });
  save(); nextSolo();
}

const missList = ids => h('ul', { class: 'list' }, ids.map(id => {
  const c = BY_ID[id];
  return h('li', {}, h('span', { class: 'f' }, c.flag), h('span', {}, h('b', {}, db.dir === 'flag' ? c.country : c.capital), h('br'), db.dir === 'flag' ? c.capital : c.country));
}));

function soloDone() {
  const s = solo, missed = Object.keys(s.misses).sort((a, b) => s.misses[b] - s.misses[a]);
  const cards = cardsOf(s.player), now = Date.now(), tomorrow = dayStart(now, 1);
  const due = COUNTRIES.filter(c => cards[c.id]?.due <= tomorrow).length;
  show(
    h('div', { class: 'stack' },
      h('h1', {}, s.queue.length ? 'Stopped early' : 'Session done'),
      h('p', {}, `You answered ${plural(s.reviews, 'card')}. ${due ? `${plural(due, 'card')} will be ready for review tomorrow.` : 'Nothing is due tomorrow.'}`),
      h('p', { class: 'soft' }, 'A short session each day beats one long one: sleep and spacing help the memory stick.')),
    missed.length > 0 && h('div', {}, h('h2', {}, 'Worth another look'), missList(missed)),
    h('div', { class: 'stack push' }, btn('Keep going', startSolo, 'btn main'), btn('Home', home)));
}

/* ---------- family game ---------- */
let picked = null, game;
function gameSetup() {
  picked ??= new Set(db.profiles.map(p => p.id));
  const players = db.profiles.filter(p => picked.has(p.id)), scroll = scrollY;
  show(
    h('div', { class: 'row' }, h('h2', {}, 'Family game'), btn('Cancel', home, 'text-btn')),
    h('p', { class: 'soft' }, 'Take turns on one phone. Give each player a level. Easy: well-known countries. Medium: adds trickier ones. Hard: no well-known ones.'),
    h('div', { class: 'stack' }, db.profiles.map(p => [h('button', {
      type: 'button', class: 'pick', 'aria-pressed': String(picked.has(p.id)),
      onclick: () => { picked.has(p.id) ? picked.delete(p.id) : picked.add(p.id); gameSetup(); },
    }, dot(p), p.name, h('span', { class: 'end' }, picked.has(p.id) ? 'Playing' : 'Sitting out')),
      picked.has(p.id) && segment(`Level for ${p.name}`, Object.entries(LEVEL_NAMES), p.level, v => { p.level = v; save(); gameSetup(); })]).flat()),
    btn('Add a player', () => {
      const name = prompt('Name of the new player:')?.trim().slice(0, 20);
      if (name) { picked.add(addProfile(name).id); gameSetup(); }
    }, 'text-btn'),
    segment('Direction', Object.entries(DIRS), db.dir, v => { db.dir = v; save(); gameSetup(); }),
    segment('Answer by', Object.entries(FORMATS), db.format, v => { db.format = v; save(); gameSetup(); }),
    segment('Cards each', [5, 10, 15].map(n => [n, `${n} cards each`]), db.rounds, v => { db.rounds = v; save(); gameSetup(); }),
    h('div', { class: 'push' }, btn(players.length < 2 ? 'Choose at least 2 players' : 'Start game', () => {
      game = { players, turn: 0, scores: players.map(() => 0), used: new Set(), missed: [] };
      nextTurn();
    }, 'btn main', { disabled: players.length < 2 })));
  scrollTo(0, scroll);
}

function nextTurn() {
  const g = game, n = g.players.length;
  if (g.turn >= n * db.rounds) return gameDone();
  const i = g.turn % n, player = g.players[i];
  const id = pickForPlayer(COUNTRIES.filter(c => LEVELS[player.level].includes(c.tier)), cardsOf(player), g.used);
  cardScreen(id, {
    player, showHook: false,
    top: h('div', { class: 'stack' },
      h('div', { class: 'row' },
        h('div', { class: 'who' }, dot(player), h('h2', {}, `${player.name}’s turn`), h('span', { class: 'soft' }, LEVEL_NAMES[player.level])),
        btn('End', () => { if (!g.turn) home(); else if (confirm('End the game now?')) gameDone(); }, 'text-btn')),
      h('div', { class: 'scores' }, g.players.map((p, j) =>
        h('span', { class: j === i ? 'now' : '' }, h('i', { style: `background:${p.color}` }), `${p.name} ${g.scores[j]}`)),
        h('span', { class: 'soft' }, `Round ${Math.floor(g.turn / n) + 1} of ${db.rounds}`))),
    buttons: [['Missed it', 'r-missed', 'missed'], ['Got it', 'r-knew', 'knew']],
    onrate: v => {
      const cards = cardsOf(player);
      cards[id] = rate(cards[id], v, Date.now()).card;
      if (v !== 'missed') g.scores[i]++; else if (!g.missed.includes(id)) g.missed.push(id);
      g.used.add(id); g.turn++;
      save(); nextTurn();
    },
  });
}

function gameDone() {
  const g = game, best = Math.max(...g.scores);
  const winners = g.players.filter((_, i) => g.scores[i] === best).map(p => p.name);
  const list = new Intl.ListFormat('en').format(winners);
  const order = g.players.map((p, i) => [p, g.scores[i]]).sort((a, b) => b[1] - a[1]);
  show(
    h('h1', {}, best === 0 ? 'No points this time' : winners.length > 1 ? `Tie: ${list}` : `${list} wins`),
    h('div', { class: 'stack' }, order.map(([p, s]) => h('div', { class: 'pick' }, dot(p), h('span', {}, p.name, ' ', h('span', { class: 'soft' }, LEVEL_NAMES[p.level])), h('span', { class: 'end' }, plural(s, 'point'))))),
    g.missed.length > 0 && h('div', {}, h('h2', {}, 'The ones that got away'),
      h('p', { class: 'soft' }, 'Whoever missed a card will see it again in their own practice.'), missList(g.missed)),
    h('div', { class: 'stack push' }, btn('Play again', gameSetup, 'btn main'), btn('Home', home)));
}

/* ---------- progress ---------- */
const LABELS = { new: 'Not seen', learning: 'Learning', review: 'Getting there', known: 'Known well' };
function progress() {
  const p = me(), cards = cardsOf(p);
  const count = s => COUNTRIES.filter(c => strength(cards[c.id]) === s).length;
  const peek = h('div', { class: 'peek', role: 'status', hidden: true });
  show(
    h('div', { class: 'row' }, h('h2', {}, `${p.name}’s progress`), btn('Done', home, 'text-btn')),
    segment('Direction', Object.entries(DIRS), db.dir, v => { db.dir = v; save(); progress(); }),
    h('div', { class: 'stats' }, Object.entries(LABELS).map(([s, l]) => h('div', { class: `s-${s}` }, h('b', {}, count(s)), l))),
    h('p', { class: 'soft' }, '“Known well” means you remember it after gaps of three weeks or more. Tap a flag to see its capital.'),
    REGIONS.map(r => {
      const list = COUNTRIES.filter(c => c.region === r);
      return h('section', { class: 'stack' },
        h('div', { class: 'row' }, h('h2', {}, r), h('span', { class: 'soft' }, `${list.filter(c => strength(cards[c.id]) === 'known').length} of ${list.length}`)),
        h('div', { class: 'grid' }, list.map(c => {
          const s = strength(cards[c.id]);
          return btn(c.flag, () => {
            peek.hidden = false;
            peek.replaceChildren(h('b', {}, `${c.flag} ${c.country}: ${c.capital}`), h('br'), LABELS[s]);
          }, `s-${s}`, { 'aria-label': `${c.country}, ${LABELS[s]}` });
        })));
    }),
    peek);
}

home();
navigator.storage?.persist?.().catch(() => {});
// Not on "localhost", so edits show up at once while developing. Use 127.0.0.1 to test offline.
if ('serviceWorker' in navigator && location.hostname !== 'localhost') navigator.serviceWorker.register('sw.js');
