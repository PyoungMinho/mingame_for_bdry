/**
 * /onair — 씨앗 기반 결정론 난수.
 *
 * src/lib/gung/rng.ts 의 **복제본**이다(다른 게임 모듈 import 금지 규칙). 알고리즘을 바꾸지 않는다:
 * 같은 씨앗이 어느 기기에서나 같은 후보를 내야 2단계 친구 링크(방향서 §5-7)가 성립한다.
 *
 * 규칙: 이 파일의 randomSeed 를 빼면 Math.random · Date · 로케일 의존 금지. 같은 입력 → 같은 결과.
 * 소유: 프론트팀장(완성본, 수정 금지).
 */

/** 문자열 → uint32 해시 (xmur3 계열 + murmur3 finalizer). */
export function hash32(str: string): number {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  h ^= h >>> 16;
  return h >>> 0;
}

/** mulberry32 — [0,1) 난수열. 같은 seed 는 항상 같은 수열. */
export function makeRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 두 seed 합성(하위 seed 트리). 3개 이상은 mix(mix(a,b),c). */
export function mix(a: number, b: number): number {
  return Math.imul(a ^ b, 0x9e3779b9) >>> 0;
}

/** Fisher–Yates — 원본은 건드리지 않고 섞은 사본을 돌려준다. */
export function shuffle<T>(items: readonly T[], rng: () => number): T[] {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const t = out[i];
    out[i] = out[j];
    out[j] = t;
  }
  return out;
}

/**
 * 새 시즌 씨앗(uint32). **사원증 발급 이벤트 핸들러에서만** 부른다(reducer·엔진 안에서 부르지 않는다 — 결정론 유지).
 * crypto 가 없으면 Math.random 으로 대신한다.
 */
export function randomSeed(): number {
  const c = (globalThis as { crypto?: { getRandomValues?: (a: Uint32Array) => Uint32Array } }).crypto;
  if (c && typeof c.getRandomValues === 'function') {
    const a = new Uint32Array(1);
    c.getRandomValues(a);
    return a[0] >>> 0;
  }
  return Math.floor(Math.random() * 4294967296) >>> 0;
}
