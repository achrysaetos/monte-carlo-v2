export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createGaussian(seed: number): () => number {
  const u = mulberry32(seed);
  let spare: number | null = null;
  return function next() {
    if (spare !== null) {
      const out = spare;
      spare = null;
      return out;
    }
    let a: number;
    let b: number;
    let r2: number;
    do {
      a = u() * 2 - 1;
      b = u() * 2 - 1;
      r2 = a * a + b * b;
    } while (r2 >= 1 || r2 === 0);
    const f = Math.sqrt((-2 * Math.log(r2)) / r2);
    spare = a * f;
    return b * f;
  };
}
