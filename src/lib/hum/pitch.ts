import type { Analysis, PitchTrack, RawHit, RawNote } from './types';

/**
 * 콧노래 → 음 목록. 브라우저 API 를 쓰지 않는 순수 계산이다.
 *  1) YIN 으로 10ms 마다 음높이를 잰다.
 *  2) 부른 사람의 기준음 어긋남(반음보다 작은 치우침)을 뺀다.
 *  3) Viterbi 로 반음 단위 계단을 만들어, 떨림과 미끄러짐을 음 하나로 묶는다.
 *  4) 같은 음을 "음, 음, 음" 하고 끊어 부른 곳은 소리 크기가 꺼진 자리에서 나눈다.
 */

const HOP_SEC = 0.01;
const WINDOW_SEC = 0.03;
const MIN_HZ = 70;
/** 휘파람까지. 목소리는 보통 1000Hz 아래다 */
const MAX_HZ = 2200;
const VOICED_LIMIT = 0.3;
/** 이보다 작은 소리는 타격으로 치지 않는다(조용한 방의 소음은 0.002 안팎) */
const HIT_MIN = 0.01;

export const hzToMidi = (hz: number) => 69 + 12 * Math.log2(hz / 440);
export const midiToHz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

function median(values: number[]): number {
  if (values.length === 0) return NaN;
  const s = [...values].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid]! : (s[mid - 1]! + s[mid]!) / 2;
}

function quantile(values: ArrayLike<number>, q: number): number {
  const s = Array.from(values).sort((a, b) => a - b);
  return s.length ? s[Math.min(s.length - 1, Math.floor(q * s.length))]! : 0;
}

/** 저역 울림을 빼고 14kHz 안팎으로 줄인다 */
function prepare(input: Float32Array, sampleRate: number): { x: Float32Array; sr: number } {
  const factor = Math.max(1, Math.floor(sampleRate / 14000));
  const sr = sampleRate / factor;
  const x = new Float32Array(Math.floor(input.length / factor));
  for (let i = 0; i < x.length; i++) {
    let sum = 0;
    for (let k = 0; k < factor; k++) sum += input[i * factor + k]!;
    x[i] = sum / factor;
  }
  const a = Math.exp((-2 * Math.PI * 55) / sr);
  let px = 0;
  let py = 0;
  for (let i = 0; i < x.length; i++) {
    const y = a * (py + x[i]! - px);
    px = x[i]!;
    py = y;
    x[i] = y;
  }
  return { x, sr };
}

function yin(
  x: Float32Array,
  at: number,
  win: number,
  minLag: number,
  maxLag: number,
  buf: Float32Array,
): { lag: number; clarity: number } {
  let running = 0;
  buf[0] = 1;
  let best = -1;
  for (let lag = 1; lag <= maxLag; lag++) {
    let d = 0;
    for (let j = 0; j < win; j++) {
      const diff = x[at + j]! - x[at + j + lag]!;
      d += diff * diff;
    }
    running += d;
    buf[lag] = running > 0 ? (d * lag) / running : 1;
    // 첫 골이 충분히 깊으면 그 바닥에서 멈춘다. 더 긴 주기는 볼 필요가 없다
    if (best < 0 && lag >= minLag && lag < maxLag && buf[lag]! < 0.15) best = lag;
    else if (best >= 0) {
      if (lag < maxLag && buf[lag]! < buf[best]!) best = lag;
      else break;
    }
  }
  if (best < 0) {
    best = minLag;
    for (let lag = minLag; lag < maxLag; lag++) if (buf[lag]! < buf[best]!) best = lag;
  }
  const l = buf[best - 1]!;
  const c = buf[best]!;
  const r = buf[best + 1]!;
  const denom = l - 2 * c + r;
  const shift = Math.abs(denom) > 1e-9 ? (0.5 * (l - r)) / denom : 0;
  return { lag: best + Math.max(-0.5, Math.min(0.5, shift)), clarity: c };
}

/** 녹음 중 화면에 점을 찍기 위한 한 프레임짜리 측정. 음이 없으면 null */
export function detectOnce(frame: Float32Array, sampleRate: number): number | null {
  const { x, sr } = prepare(frame, sampleRate);
  const win = Math.round(sr * WINDOW_SEC);
  const maxLag = Math.ceil(sr / MIN_HZ);
  if (x.length < win + maxLag + 1) return null;
  const at = x.length - win - maxLag - 1;
  let e = 0;
  for (let j = 0; j < win; j++) e += x[at + j]! ** 2;
  if (Math.sqrt(e / win) < 0.0015) return null;
  const r = yin(x, at, win, Math.floor(sr / MAX_HZ), maxLag, new Float32Array(maxLag + 2));
  return r.clarity < 0.2 ? hzToMidi(sr / r.lag) : null;
}

export function trackPitch(input: Float32Array, sampleRate: number): PitchTrack {
  const { x, sr } = prepare(input, sampleRate);
  const hop = sr * HOP_SEC;
  const win = Math.round(sr * WINDOW_SEC);
  const maxLag = Math.ceil(sr / MIN_HZ);
  const minLag = Math.max(2, Math.floor(sr / MAX_HZ));
  const lead = Math.round((win + maxLag) / 2);
  const frames = Math.max(0, Math.floor(input.length / sampleRate / HOP_SEC));
  const midi = new Float32Array(frames).fill(NaN);
  const rms = new Float32Array(frames);
  const buf = new Float32Array(maxLag + 2);
  const clarity = new Float32Array(frames).fill(1);

  for (let i = 0; i < frames; i++) {
    const at = Math.round(i * hop) - lead;
    if (at < 0 || at + win + maxLag >= x.length) continue;
    let e = 0;
    for (let j = 0; j < win + maxLag; j++) e += x[at + j]! ** 2;
    rms[i] = Math.sqrt(e / (win + maxLag));
  }
  const floor = quantile(rms, 0.1);
  const peak = quantile(rms, 0.95);
  const gate = Math.max(0.0015, peak * 0.09, Math.min(floor * 2.5, peak * 0.3));
  for (let i = 0; i < frames; i++) {
    if (rms[i]! < gate) continue;
    const at = Math.round(i * hop) - lead;
    const r = yin(x, at, win, minLag, maxLag, buf);
    clarity[i] = r.clarity;
    if (r.clarity < VOICED_LIMIT) midi[i] = hzToMidi(sr / r.lag);
  }
  // 옥타브를 잘못 짚은 프레임은 주변 음에 맞춰 접는다
  const folded = Float32Array.from(midi);
  for (let i = 0; i < frames; i++) {
    if (Number.isNaN(midi[i]!)) continue;
    const near: number[] = [];
    for (let k = Math.max(0, i - 25); k < Math.min(frames, i + 26); k++) {
      if (!Number.isNaN(midi[k]!)) near.push(midi[k]!);
    }
    const gap = midi[i]! - median(near);
    if (Math.abs(Math.abs(gap) - 12) < 1.5) folded[i] = midi[i]! - Math.sign(gap) * 12;
  }
  return { hopSec: HOP_SEC, midi: folded, rms };
}

/**
 * "라라라"처럼 이어 부르면 ㄹ·ㄴ 자리에서 전체 크기는 별로 줄지 않지만 밝은 소리(고역)는 뚝 떨어진다.
 * 음을 나눌 자리를 찾을 때만 쓰는, 고역을 살린 짧은 창(24ms)의 크기.
 */
function brightness(input: Float32Array, sampleRate: number, frames: number): Float32Array {
  const { x, sr } = prepare(input, sampleRate);
  const half = Math.round(sr * 0.012);
  const sum = new Float64Array(x.length + 1);
  for (let i = 0; i < x.length; i++) {
    const y = x[i]! - 0.95 * (i > 0 ? x[i - 1]! : 0);
    sum[i + 1] = sum[i]! + y * y;
  }
  return Float32Array.from({ length: frames }, (_, f) => {
    const mid = Math.round(f * sr * HOP_SEC);
    const from = Math.max(0, mid - half);
    const to = Math.min(x.length, mid + half);
    return to > from ? Math.sqrt((sum[to]! - sum[from]!) / (to - from)) : 0;
  });
}

/** 부른 사람이 반음 격자에서 얼마나 치우쳐 있는지(-0.5~0.5) */
export function tuningOffset(midi: Float32Array): number {
  let re = 0;
  let im = 0;
  for (let i = 1; i < midi.length; i++) {
    const v = midi[i]!;
    if (Number.isNaN(v) || Number.isNaN(midi[i - 1]!) || Math.abs(v - midi[i - 1]!) > 0.15) continue;
    re += Math.cos(2 * Math.PI * v);
    im += Math.sin(2 * Math.PI * v);
  }
  return re === 0 && im === 0 ? 0 : Math.atan2(im, re) / (2 * Math.PI);
}

/** 이어진 소리 한 덩어리를 반음 계단으로 나눈다. 돌려주는 값은 구간 경계 [시작, 끝) */
function staircase(values: number[], tuning: number): [number, number][] {
  const lo = Math.floor(Math.min(...values)) - 1;
  const n = Math.ceil(Math.max(...values)) + 1 - lo + 1;
  const SWITCH = 9;
  let cost = new Float64Array(n);
  const back: Int16Array[] = [];
  values.forEach((v, t) => {
    let min = Infinity;
    let argmin = 0;
    for (let s = 0; s < n; s++) if (cost[s]! < min) ((min = cost[s]!), (argmin = s));
    const next = new Float64Array(n);
    const from = new Int16Array(n);
    for (let s = 0; s < n; s++) {
      const stay = cost[s]!;
      const jump = min + SWITCH;
      from[s] = t === 0 || stay <= jump ? s : argmin;
      const off = Math.min(1.5, Math.abs(v - (lo + s + tuning)));
      next[s] = (t === 0 ? 0 : Math.min(stay, jump)) + off * off;
    }
    back.push(from);
    cost = next;
  });
  let s = 0;
  for (let k = 1; k < n; k++) if (cost[k]! < cost[s]!) s = k;
  const path = new Array<number>(values.length);
  for (let t = values.length - 1; t >= 0; t--) {
    path[t] = s;
    s = back[t]![s]!;
  }
  const out: [number, number][] = [];
  let start = 0;
  for (let t = 1; t <= path.length; t++) {
    if (t === path.length || path[t] !== path[start]) {
      out.push([start, t]);
      start = t;
    }
  }
  return out;
}

/** 크기가 이만큼 아래로 꺼졌다 살아나면 새 음으로 본다 */
const DIP_ALL = 0.55;
const DIP_BRIGHT = 0.58;
/** 양옆 이만큼(200ms)의 가장 큰 자리와 견준다 */
const DIP_SPAN = 20;

/** m 자리가 양옆보다 얼마나 꺼졌는지. 1보다 작으면 끊어 부른 자리다 */
function dipAt(rms: Float32Array, bright: Float32Array, m: number, from: number, to: number): number {
  const ratio = (v: Float32Array) => {
    let left = 0;
    let right = 0;
    for (let k = Math.max(from, m - DIP_SPAN); k < m; k++) left = Math.max(left, v[k]!);
    for (let k = m + 1; k < Math.min(to, m + DIP_SPAN + 1); k++) right = Math.max(right, v[k]!);
    return v[m]! / Math.max(1e-9, Math.min(left, right));
  };
  return Math.min(ratio(rms) / DIP_ALL, ratio(bright) / DIP_BRIGHT);
}

/** 소리가 꺼졌다 살아난 자리에서 나눈다 */
function splitByDip(rms: Float32Array, bright: Float32Array, from: number, to: number): [number, number][] {
  const EDGE = 10;
  let dip = -1;
  let depth = 1;
  for (let m = from + EDGE; m < to - EDGE; m++) {
    const d = dipAt(rms, bright, m, from, to);
    if (d < depth) {
      depth = d;
      dip = m;
    }
  }
  return dip < 0 ? [[from, to]] : [...splitByDip(rms, bright, from, dip), ...splitByDip(rms, bright, dip, to)];
}

/**
 * 음을 향해 미끄러져 올라가는 짧은 조각(130ms 미만)은 따로 세지 않고 뒤 음의 시작으로 붙인다.
 * 이 빠르기의 16분음표가 약 200ms 라서 진짜 음이 잘려 나가지는 않는다. 음높이는 본음(core)에서만 잰다.
 */
function joinSlides(parts: readonly [number, number][]): { from: number; to: number; core: [number, number] }[] {
  const SHORT = 13;
  const out: { from: number; to: number; core: [number, number] }[] = [];
  let pending = -1;
  parts.forEach(([a, b], i) => {
    const from = pending >= 0 ? pending : a;
    pending = -1;
    if (b - a >= SHORT || parts.length === 1) {
      out.push({ from, to: b, core: [a, b] });
    } else if (i < parts.length - 1) {
      pending = from;
    } else if (out.length > 0) {
      out[out.length - 1]!.to = b;
    } else {
      out.push({ from, to: b, core: [from, b] });
    }
  });
  return out;
}

/** 휘파람은 너무 높아서 한 옥타브 아래로 재질 때가 있다. 앞 음에서 갑자기 옥타브가 튀면 가까운 쪽으로 되돌린다 */
function keepWhistleOctave(notes: readonly RawNote[]): RawNote[] {
  if (!notes.some((n) => n.pitch > 82)) return [...notes];
  let prev: number | null = null;
  return notes.map((n) => {
    let pitch = n.pitch;
    if (prev !== null) while (Math.abs(pitch - prev) > 7 && Math.abs(Math.abs(pitch - prev) - 12) <= 6) pitch += pitch < prev ? 12 : -12;
    prev = pitch;
    return { ...n, pitch };
  });
}

/**
 * 떨림이나 서서히 처지는 음이 반음 경계를 넘나들면 한 음이 둘로 갈라진다. 끊김 없이 이어졌고
 * 높이 차이가 반음에 못 미치면 다시 붙인다. 시작 간격이 170ms 보다 짧은 두 음(16분음표는 197ms)도 하나다.
 */
function mergeFragments(notes: readonly RawNote[], isDip: (sec: number) => boolean): RawNote[] {
  const out: RawNote[] = [];
  for (const n of notes) {
    const prev = out[out.length - 1];
    if (prev) {
      const gap = n.startSec - prev.endSec;
      const same = gap < 0.015 && Math.abs(n.pitch - prev.pitch) < 0.75 && !isDip(n.startSec);
      const crowded = n.startSec - prev.startSec < 0.17 && gap < 0.09;
      if (same || crowded) {
        const a = prev.endSec - prev.startSec;
        const b = n.endSec - n.startSec;
        const pitch = same ? (prev.pitch * a + n.pitch * b) / (a + b) : a > b ? prev.pitch : n.pitch;
        out[out.length - 1] = { startSec: prev.startSec, endSec: n.endSec, pitch, level: Math.max(prev.level, n.level) };
        continue;
      }
    }
    out.push(n);
  }
  return out;
}

export function analyzeHum(input: Float32Array, sampleRate: number): Analysis {
  const track = trackPitch(input, sampleRate);
  const { midi, rms } = track;
  const frames = midi.length;
  const tuning = tuningOffset(midi);
  const bright = brightness(input, sampleRate, frames);
  const peak = Math.max(1e-9, quantile(rms, 0.97));

  // 짧은 끊김(40ms 이하)은 이어진 소리로 본다
  const filled = Float32Array.from(midi);
  for (let i = 1; i < frames; i++) {
    if (!Number.isNaN(filled[i]!) || Number.isNaN(filled[i - 1]!)) continue;
    let end = i;
    while (end < frames && Number.isNaN(filled[end]!)) end++;
    if (end < frames && end - i <= 4) for (let k = i; k < end; k++) filled[k] = filled[i - 1]!;
    else i = end;
  }

  let notes: RawNote[] = [];
  const breaths: { from: number; to: number; loud: number; sweep: number }[] = [];
  for (let i = 0; i < frames; ) {
    if (Number.isNaN(filled[i]!)) {
      i++;
      continue;
    }
    let end = i;
    while (end < frames && !Number.isNaN(filled[end]!)) end++;
    if (end - i >= 6) {
      const values = Array.from(filled.subarray(i, end));
      let top = 0;
      for (let k = i; k < end; k++) top = Math.max(top, rms[k]!);
      breaths.push({ from: i, to: end, loud: top, sweep: quantile(values, 0.95) - quantile(values, 0.05) });
      const parts = staircase(values, tuning).flatMap(([a, b]) => splitByDip(rms, bright, i + a, i + b));
      for (const { from, to, core } of joinSlides(parts)) {
        const inner = Array.from(filled.subarray(core[0], core[1]));
        const cut = Math.min(4, Math.floor(inner.length / 4));
        let loud = 0;
        for (let k = from; k < to; k++) loud = Math.max(loud, rms[k]!);
        notes.push({
          startSec: from * HOP_SEC,
          endSec: to * HOP_SEC,
          pitch: median(inner.slice(cut, inner.length - cut || undefined)) - tuning,
          level: Math.min(1, loud / peak),
        });
      }
    }
    i = end;
  }

  const isDip = (sec: number) => {
    const m = Math.round(sec / HOP_SEC);
    for (let k = Math.max(0, m - 3); k <= Math.min(frames - 1, m + 3); k++) if (dipAt(rms, bright, k, 0, frames) < 1) return true;
    return false;
  };
  notes = mergeFragments(notes, isDip);

  const hits: RawHit[] = [];
  // 방 소음이나 숨이 타격이 되지 않게: 웬만큼 크고, 갑자기 커지고, 길지 않아야 한다
  const hitFloor = Math.max(HIT_MIN, peak * 0.6);
  const sudden = (i: number) => {
    let before = Infinity;
    for (let k = Math.max(0, i - 10); k < i; k++) before = Math.min(before, rms[k]!);
    let after = 0;
    for (let k = i; k < Math.min(frames, i + 6); k++) after = Math.max(after, rms[k]!);
    return i < 10 || after > before * 3;
  };
  for (let i = 0; i < frames; ) {
    if (rms[i]! < hitFloor || !Number.isNaN(filled[i]!)) {
      i++;
      continue;
    }
    let end = i;
    let loud = 0;
    while (end < frames && rms[end]! >= peak * 0.3 && Number.isNaN(filled[end]!)) {
      loud = Math.max(loud, rms[end]!);
      end++;
    }
    const near = (from: number, to: number) => {
      for (let k = Math.max(0, from); k < Math.min(frames, to); k++) if (!Number.isNaN(filled[k]!)) return true;
      return false;
    };
    // 음 바로 옆에 붙은 짧은 소리는 "따"의 ㄸ 같은 자음이다. 음보다 확실히 클 때만 타격으로 본다
    const consonant = (near(i - 5, i) || near(end, end + 5)) && loud < peak * 1.3;
    if (end - i >= 5 && end - i <= 60 && !consonant && sudden(i)) hits.push({ timeSec: i * HOP_SEC, level: Math.min(1, loud / peak) });
    i = end + 1;
  }

  // 비명("으악!")은 음이 아니라 타격이다: 짧은 한 덩어리가 크게 휘면서 다른 음보다 훨씬 크거나, 한 옥타브 넘게 튀어 오른다
  const usual = median(notes.map((n) => n.level));
  const mid = median(notes.map((n) => n.pitch));
  for (const b of breaths) {
    const from = b.from * HOP_SEC;
    const to = b.to * HOP_SEC;
    const inside = notes.filter((n) => n.startSec >= from - 0.02 && n.startSec < to);
    if (inside.length === 0 || to - from > 0.9) continue;
    const others = notes.length > inside.length;
    const level = b.loud / peak;
    const shout =
      (others && b.sweep > 2.5 && level > usual * 1.6) ||
      (!others && b.sweep > 7) ||
      (others && level > usual * 1.3 && inside.every((n) => n.pitch > mid + 14));
    if (!shout) continue;
    notes = notes.filter((n) => !inside.includes(n));
    hits.push({ timeSec: from, level: Math.min(1, level) });
  }
  notes = keepWhistleOctave(notes);
  hits.sort((a, b) => a.timeSec - b.timeSec);
  // 한 번 친 소리가 울림 때문에 두 번으로 잡히지 않게 한다
  const single = hits.filter((h, i) => i === 0 || h.timeSec - hits[i - 1]!.timeSec > 0.18);
  return { track, notes, hits: single };
}
