import test from 'node:test';
import assert from 'node:assert/strict';
import { COUNTRIES, REGIONS, TWINS, BY_ID } from '../docs/countries.js';
import { rate, buildChoices, buildSession, requeue, pickForPlayer, LEVELS, dayStart, isDue, weakness, strength } from '../docs/scheduler.js';

const DAY = 864e5, now = new Date(2026, 11, 28, 20).getTime(), mid = () => 0.5;

test('193 unique countries with the right regional counts', () => {
  assert.equal(COUNTRIES.length, 193);
  for (const k of ['id', 'country', 'capital']) assert.equal(new Set(COUNTRIES.map(c => c[k])).size, 193, k);
  const n = Object.fromEntries(REGIONS.map(r => [r, COUNTRIES.filter(c => c.region === r).length]));
  assert.deepEqual(n, { Africa: 54, Asia: 46, Europe: 44, 'North America': 23, 'South America': 12, Oceania: 14 });
  assert.ok(COUNTRIES.every(c => [1, 2, 3].includes(c.tier)));
  assert.equal(COUNTRIES.find(c => c.id === 'FR').flag, '🇫🇷');
});
test('new card missed, then recalled twice, returns tomorrow', () => {
  let r = rate(null, 'missed', now, mid); assert.equal(r.gap, 3);
  r = rate(r.card, 'knew', now, mid); assert.equal(r.gap, 8);
  r = rate(r.card, 'knew', now, mid); assert.equal(r.gap, null);
  assert.equal(r.card.due, dayStart(now, 1));
  assert.ok(isDue(r.card, new Date(2026, 11, 29, 7).getTime()));
});
test('gaps grow when known and shrink when missed', () => {
  let c = rate(null, 'knew', now, mid).card, t = now; const ivs = [c.iv];
  for (let i = 0; i < 4; i++) { t = c.due + 1; c = rate(c, 'knew', t, mid).card; ivs.push(c.iv); }
  assert.ok(ivs.every((v, i) => !i || v > ivs[i - 1]), ivs.join());
  assert.equal(strength(c), 'known');
  const m = rate(c, 'missed', c.due, mid).card;
  assert.ok(m.iv < c.iv / 3 && m.lapses === 1 && isDue(m, c.due));
  assert.ok(weakness(m) > weakness(c));
});
test('hard gives a shorter gap than knew', () => {
  const c = rate(null, 'knew', now, mid).card;
  assert.ok(rate(c, 'hard', c.due, mid).card.iv < rate(c, 'knew', c.due, mid).card.iv);
});
test('multiple choice: a first right pick is drilled, and gaps grow more slowly', () => {
  let r = rate(null, 'picked', now, mid); assert.equal(r.gap, 8); assert.equal(r.card.s, 'learning');
  r = rate(r.card, 'picked', now, mid); assert.equal(r.gap, null); assert.equal(r.card.due, dayStart(now, 1));
  const c = { ...rate(null, 'knew', now, mid).card, iv: 10 };
  const p = rate(c, 'picked', c.due, mid).card.iv;
  assert.ok(p > 10 && p < rate(c, 'knew', c.due, mid).card.iv);
});
test('choices: four different answers from one region, never a lookalike flag', () => {
  for (let n = 0; n < 20; n++) for (const c of COUNTRIES) {
    const twin = TWINS[c.id]?.[0], o = buildChoices(c, COUNTRIES, twin);
    assert.equal(new Set(o).size, 4); assert.ok(o.includes(c));
    assert.ok(o.every(x => x.region === c.region)); assert.ok(!o.some(x => x.id === twin));
  }
  for (const [a, [b]] of Object.entries(TWINS)) assert.equal(TWINS[b][0], a), assert.ok(BY_ID[b]);
});
test('answering early does not stretch the schedule', () => {
  const c = rate(null, 'knew', now, mid).card;
  const e = rate(c, 'knew', now, mid).card;
  assert.equal(e.due, c.due); assert.equal(e.iv, c.iv);
});
test('session mixes due and new cards, familiar countries first', () => {
  const cards = {};
  COUNTRIES.slice(0, 5).forEach(c => cards[c.id] = { ...rate(null, 'knew', now - 9 * DAY, mid).card });
  const s = buildSession(COUNTRIES, cards, 10, now);
  assert.equal(s.length, 15); assert.equal(new Set(s).size, 15);
  const by = Object.fromEntries(COUNTRIES.map(c => [c.id, c]));
  assert.ok(s.filter(id => !cards[id]).every(id => by[id].tier === 1));
});
test('nothing due or new gives extra practice', () => {
  const cards = Object.fromEntries(COUNTRIES.map(c => [c.id, rate(null, 'knew', now).card]));
  assert.equal(buildSession(COUNTRIES, cards, 10, now).length, 15);
});
test('requeue spaces repeats, using finished cards near the end', () => {
  assert.deepEqual(requeue(['a', 'b', 'c', 'd'], 'x', 3, []), ['a', 'b', 'c', 'x', 'd']);
  const q = requeue([], 'x', 3, ['p', 'q', 'r']);
  assert.equal(q.length, 3); assert.equal(q[2], 'x');
});
test('weak cards appear much more often over 90 simulated days', () => {
  const cards = {}, shows = {}, weak = new Set(COUNTRIES.filter((_, i) => i % 5 === 0).map(c => c.id));
  for (let d = 0; d < 90; d++) {
    const t = now + d * DAY; let q = buildSession(COUNTRIES, cards, 10, t), done = [], guard = 0;
    while (q.length) {
      assert.ok(++guard < 600, 'session must end');
      const id = q.shift(); shows[id] = (shows[id] || 0) + 1;
      const r = rate(cards[id], weak.has(id) && Math.random() < 0.4 ? 'missed' : 'knew', t);
      cards[id] = r.card;
      if (r.gap == null) done.push(id);
      q = requeue(q, id, r.gap, done);
    }
  }
  const avg = f => { const x = COUNTRIES.filter(f).map(c => shows[c.id] || 0); return x.reduce((a, b) => a + b) / x.length; };
  const w = avg(c => weak.has(c.id)), k = avg(c => !weak.has(c.id));
  console.log(`   average showings: weak ${w.toFixed(1)}, known ${k.toFixed(1)}`);
  assert.ok(w > 2 * k);
});
test('levels overlap sensibly and medium mixes tiers from the first game', () => {
  const pool = l => COUNTRIES.filter(c => LEVELS[l].includes(c.tier));
  assert.deepEqual(['easy', 'medium', 'hard'].map(l => pool(l).length), [70, 137, 123]);
  const used = new Set(), tiers = new Set();
  for (let i = 0; i < 60; i++) { const id = pickForPlayer(pool('medium'), {}, used); used.add(id); tiers.add(BY_ID[id].tier); }
  assert.deepEqual([...tiers].sort(), [1, 2]);
});
test('game picks never repeat until the deck runs out', () => {
  const used = new Set();
  for (let i = 0; i < 193; i++) { const id = pickForPlayer(COUNTRIES, {}, used); assert.ok(!used.has(id)); used.add(id); }
  assert.ok(pickForPlayer(COUNTRIES, {}, used));
});
