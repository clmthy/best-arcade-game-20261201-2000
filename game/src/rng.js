// Seeded random numbers for LUMEN DRIFT.
// A splitmix-style generator: tiny, fast, and fully deterministic for a seed,
// so the screenshot hooks can replay the exact same sky every time.

export function createRng(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  const next = () => {
    state = (state + 0x9e3779b9) >>> 0;
    let z = state;
    z = Math.imul(z ^ (z >>> 16), 0x21f0aaad);
    z = Math.imul(z ^ (z >>> 15), 0x735a2d97);
    z = z ^ (z >>> 15);
    return (z >>> 0) / 4294967296;
  };
  return {
    next,
    range(a, b) {
      return a + (b - a) * next();
    },
    int(a, b) {
      return a + Math.floor(next() * (b - a + 1));
    },
    pick(list) {
      return list[Math.floor(next() * list.length)];
    },
    chance(p) {
      return next() < p;
    },
    // Pick one entry from a [value, weight] table.
    weighted(table) {
      let total = 0;
      for (const [, w] of table) total += w;
      let roll = next() * total;
      for (const [value, w] of table) {
        roll -= w;
        if (roll <= 0) return value;
      }
      return table[table.length - 1][0];
    },
    shuffle(list) {
      const out = list.slice();
      for (let i = out.length - 1; i > 0; i -= 1) {
        const j = Math.floor(next() * (i + 1));
        const tmp = out[i];
        out[i] = out[j];
        out[j] = tmp;
      }
      return out;
    },
  };
}

// A hash of a string, so named seeds ("start", "play") map to stable numbers.
export function hashSeed(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
