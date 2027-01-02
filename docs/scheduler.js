// Memory model. Pure functions: no DOM, no storage.
//
// A card record: { s: 'learning'|'review', step, iv, ease, due, seen, ok, lapses }
//   iv  = current gap in days     due = timestamp from which it should be reviewed
// A card with no record has never been seen.

// 'picked' = right in multiple choice. Recognizing an answer (or guessing it, 1 in 4)
// is weaker evidence than recalling it, so it lengthens gaps more slowly.
export const RATINGS = ['missed', 'hard', 'knew', 'picked'];
const START_EASE = 2.3, MIN_EASE = 1.4, MAX_EASE = 2.8, MAX_DAYS = 365;
export const KNOWN_DAYS = 21; // a gap this long counts as "known well"

// Due at the start of a local day, so an evening session is ready the next morning.
export function dayStart(now, plusDays = 0) {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + plusDays);
  return d.getTime();
}

export const isDue = (card, now) => !!card && card.due <= now;

export function strength(card) {
  if (!card) return 'new';
  if (card.s === 'learning') return 'learning';
  return card.iv >= KNOWN_DAYS ? 'known' : 'review';
}

// Returns { card, gap }. gap = how many cards later to repeat it in this
// session, or null when it is finished for today.
export function rate(prev, rating, now, rng = Math.random) {
  const c = prev ? { ...prev }
    : { s: 'learning', step: 0, iv: 0, ease: START_EASE, due: now, seen: 0, ok: 0, lapses: 0 };
  const early = prev && !isDue(prev, now);
  c.seen++;
  if (rating !== 'missed') c.ok++;

  const schedule = days => {
    // Spread longer gaps a little so cards learned together don't all return together.
    const fuzz = days >= 4 ? 1 + (rng() - 0.5) * 0.2 : 1;
    c.s = 'review'; c.step = 0;
    c.iv = Math.min(MAX_DAYS, Math.max(1, Math.round(days * fuzz)));
    c.due = dayStart(now, c.iv);
    return { card: c, gap: null };
  };
  const repeat = gap => { c.s = 'learning'; c.due = now; return { card: c, gap }; };

  if (rating === 'missed') {
    if (c.s === 'review') {
      c.lapses++;
      c.ease = Math.max(MIN_EASE, c.ease - 0.2);
      c.iv = Math.max(1, Math.round(c.iv * 0.25));
    }
    c.step = 0;
    return repeat(3);
  }

  // Right before it was due: little evidence of long-term memory, so keep the schedule.
  if (early) return { card: c, gap: null };

  if (!prev && rating === 'knew') return schedule(4); // already knew it: skip the drilling

  if (c.s === 'learning') {
    if (rating === 'hard') return repeat(5);
    if (c.step === 0) { c.step = 1; return repeat(8); }
    return schedule(Math.max(1, c.iv));
  }

  if (rating === 'picked') return schedule(Math.max(c.iv + 1, c.iv * 1.5));
  if (rating === 'hard') {
    c.ease = Math.max(MIN_EASE, c.ease - 0.15);
    return schedule(Math.max(c.iv + 1, c.iv * 1.2));
  }
  c.ease = Math.min(MAX_EASE, c.ease + 0.05);
  return schedule(Math.max(c.iv + 1, c.iv * c.ease));
}

// Four answers for multiple choice: the right one plus three from the same region,
// leaning towards countries about as well known, so none is an obvious giveaway.
export function buildChoices(country, all, twinId, rng = Math.random) {
  const others = all.filter(c => c.region === country.region && c.id !== country.id && c.id !== twinId)
    .map(c => [Math.abs(c.tier - country.tier) + rng() * 2, c])
    .sort((a, b) => a[0] - b[0]).slice(0, 3).map(x => x[1]);
  return shuffle([country, ...others], rng);
}

export function shuffle(list, rng = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Higher = known less well.
export function weakness(card) {
  if (!card) return 1;
  if (card.s === 'learning') return 6;
  const missRate = 1 - card.ok / card.seen;
  return 0.2 + 3 / card.iv + 2 * missRate + 0.3 * Math.min(card.lapses, 5);
}

function pickWeighted(items, weight, rng) {
  let r = rng() * items.reduce((t, i) => t + weight(i), 0);
  for (const i of items) if ((r -= weight(i)) <= 0) return i;
  return items[items.length - 1];
}

// Unseen countries, best-known first, regions mixed within each tier.
const newInOrder = (pool, cards, rng) =>
  shuffle(pool.filter(c => !cards[c.id]), rng).sort((a, b) => a.tier - b.tier);

const MAX_REVIEWS = 40;

// Build a solo session: due cards (weakest kept if there are too many) with new
// cards spread among them. If nothing is due or new, practise the weakest.
export function buildSession(pool, cards, newLimit, now, rng = Math.random) {
  const due = pool.filter(c => isDue(cards[c.id], now))
    .sort((a, b) => weakness(cards[b.id]) - weakness(cards[a.id])).slice(0, MAX_REVIEWS);
  const fresh = newInOrder(pool, cards, rng).slice(0, newLimit);
  if (!due.length && !fresh.length) {
    return shuffle([...pool].sort((a, b) => weakness(cards[b.id]) - weakness(cards[a.id])).slice(0, 15), rng)
      .map(c => c.id);
  }
  const reviews = shuffle(due, rng), out = [];
  const total = reviews.length + fresh.length;
  let r = 0, f = 0;
  while (out.length < total) {
    const wantFresh = f < fresh.length && (r >= reviews.length || f / fresh.length <= r / reviews.length);
    out.push((wantFresh ? fresh[f++] : reviews[r++]).id);
  }
  return out;
}

// Put a card back in the queue after a rating. If too few cards remain to
// separate the repeats, borrow finished ones as spacers.
export function requeue(queue, id, gap, finished, rng = Math.random) {
  if (gap == null) return queue;
  const q = [...queue];
  const spare = shuffle(finished.filter(x => x !== id && !q.includes(x)), rng);
  while (q.length < 2 && spare.length) q.push(spare.pop());
  q.splice(Math.min(gap, q.length), 0, id);
  return q;
}

// Family game levels: which country tiers each one draws from.
export const LEVELS = { easy: [1], medium: [1, 2], hard: [2, 3] };

// Family game: a card for this player from `pool` (their level's countries).
// Half their shaky cards, half new ones in any order, so a level feels the same from the start.
export function pickForPlayer(pool, cards, used, rng = Math.random) {
  let open = pool.filter(c => !used.has(c.id));
  if (!open.length) open = pool;
  const seen = open.filter(c => cards[c.id]);
  const fresh = shuffle(open.filter(c => !cards[c.id]), rng);
  if (seen.length && (!fresh.length || rng() < 0.5)) {
    return pickWeighted(seen, c => weakness(cards[c.id]), rng).id;
  }
  return fresh[0].id;
}
