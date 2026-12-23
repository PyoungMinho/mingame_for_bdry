import { SEC_PER_BEAT, SECTION_BEATS, chordAt } from './scene';
import type { Analysis, Chord, Melody, MelodyHit, MelodyNote, RawNote, Section } from './types';

/**
 * 뽑아낸 음을 곡에 맞춘다. 원칙: 음만 다듬고, 멜로디의 오르내림과 리듬은 부른 그대로 둔다.
 */

const mod12 = (n: number) => ((Math.round(n) % 12) + 12) % 12;

/**
 * 전체가 늦거나 이른 만큼 옮긴다. 블루투스 이어폰은 0.2초 넘게 늦게 들리는데 브라우저가 알려 주지 않는 일이 있어,
 * 늦은 쪽은 0.36초까지 당긴다. 음은 정박에서 시작하는 일이 많다는 것으로 반 박 밀린 것을 가려낸다.
 */
export function findShift(onsets: readonly { sec: number; weight: number }[]): number {
  if (onsets.length === 0) return 0;
  let best = 0;
  let bestCost = Infinity;
  const total = onsets.reduce((s, o) => s + o.weight, 0);
  for (let i = -36; i <= 12; i++) {
    const shift = i / 100;
    let cost = LATE_COST * (shift / 0.3) ** 2 * total;
    for (const o of onsets) {
      const beat = (o.sec + shift) / SEC_PER_BEAT;
      const slot = Math.round(beat * 2);
      cost += o.weight * ((beat - slot / 2) ** 2 + (slot % 2 ? OFFBEAT_COST : 0));
    }
    if (cost < bestCost - 1e-9) {
      bestCost = cost;
      best = shift;
    }
  }
  return best;
}
const LATE_COST = 0.05;
const OFFBEAT_COST = 0.06;

/** 시작 박을 8분음표(필요하면 16분음표) 칸에 하나씩 앉힌다. 순서와 개수는 바뀌지 않는다 */
export function quantizeOnsets(beats: readonly number[]): number[] {
  const slots = SECTION_BEATS * 4;
  const n = beats.length;
  if (n === 0) return [];
  const INF = 1e9;
  let cost = new Array<number>(slots).fill(INF);
  const back: number[][] = [];
  for (let i = 0; i < n; i++) {
    const next = new Array<number>(slots).fill(INF);
    const from = new Array<number>(slots).fill(-1);
    let min = i === 0 ? 0 : INF;
    let arg = -1;
    for (let k = 0; k < slots; k++) {
      if (i > 0 && k > 0 && cost[k - 1]! < min) {
        min = cost[k - 1]!;
        arg = k - 1;
      }
      if (min >= INF) continue;
      const off = (beats[i]! - k / 4) / 0.25;
      next[k] = min + off * off + (k % 2 ? 0.6 : 0);
      from[k] = arg;
    }
    back.push(from);
    cost = next;
  }
  let k = cost.indexOf(Math.min(...cost));
  const out = new Array<number>(n);
  for (let i = n - 1; i >= 0; i--) {
    out[i] = k / 4;
    k = back[i]![k]!;
  }
  return out;
}

/** 반주의 조에 가장 잘 맞는 조옮김(-6~+5). 비슷하면 덜 옮기는 쪽 */
export function findTranspose(notes: readonly { midi: number; beat: number; weight: number }[], section: Section): number {
  let best = 0;
  let bestScore = -Infinity;
  for (let t = -6; t <= 5; t++) {
    let score = 0;
    let total = 0;
    for (const n of notes) {
      const c = chordAt(section, n.beat);
      const pc = mod12(n.midi + t);
      total += n.weight;
      if (c.scale.includes(pc)) score += n.weight;
      if (c.tones.includes(pc)) score += 0.5 * n.weight;
    }
    score -= 0.015 * Math.abs(t) * total;
    if (score > bestScore + 1e-9) {
      bestScore = score;
      best = t;
    }
  }
  return best;
}

/**
 * 음을 코드에 맞는 가까운 음으로 옮긴다. 앞뒤 음의 관계(올라갔나, 내려갔나, 같은가)를 함께 본다.
 * sung 은 조옮김까지 끝난 소수점 MIDI 번호.
 */
export function snapToChords(
  notes: readonly { sung: number; beat: number; durBeat: number }[],
  section: Section,
): number[] {
  if (notes.length === 0) return [];
  const options = notes.map((n) => {
    const c = chordAt(section, n.beat);
    const list: number[] = [];
    for (let m = Math.floor(n.sung) - 3; m <= Math.ceil(n.sung) + 3; m++) if (c.scale.includes(mod12(m))) list.push(m);
    return list;
  });
  const own = (i: number, midi: number) => {
    const n = notes[i]!;
    const c = chordAt(section, n.beat);
    let cost = Math.abs(midi - n.sung);
    const pc = mod12(midi);
    if (!c.tones.includes(pc)) {
      const long = n.durBeat >= 1;
      const strong = n.beat % 2 === 0;
      cost += long ? 0.9 : strong ? 0.6 : 0.12;
      // 코드음 바로 반음 위에서 길게 끌면 거슬린다
      if (long && c.tones.includes(mod12(midi - 1))) cost += 0.8;
      if (i === notes.length - 1) cost += 0.8;
    }
    return cost;
  };
  const move = (i: number, prev: number, midi: number) => {
    const sung = notes[i]!.sung - notes[i - 1]!.sung;
    const got = midi - prev;
    if (Math.abs(sung) < 0.4) return got === 0 ? 0 : 1.3;
    if (got === 0) return Math.min(1.6, 0.9 * Math.abs(sung));
    return Math.sign(got) === Math.sign(sung) ? 0 : 2.5;
  };
  let cost = options[0]!.map((m) => own(0, m));
  const back: number[][] = [[]];
  for (let i = 1; i < notes.length; i++) {
    const from: number[] = [];
    const next = options[i]!.map((m) => {
      let min = Infinity;
      let arg = 0;
      options[i - 1]!.forEach((p, k) => {
        const v = cost[k]! + move(i, p, m);
        if (v < min) {
          min = v;
          arg = k;
        }
      });
      from.push(arg);
      return min + own(i, m);
    });
    back.push(from);
    cost = next;
  }
  let k = cost.indexOf(Math.min(...cost));
  const out = new Array<number>(notes.length);
  for (let i = notes.length - 1; i >= 0; i--) {
    out[i] = options[i]![k]!;
    k = back[i]![k] ?? 0;
  }
  return out;
}

function dropCrowded(notes: readonly RawNote[]): RawNote[] {
  // 한 장면에 담을 수 있는 칸보다 많으면 여린 음부터 뺀다
  const max = SECTION_BEATS * 3;
  if (notes.length <= max) return [...notes];
  const keep = new Set([...notes].sort((a, b) => b.level * (b.endSec - b.startSec) - a.level * (a.endSec - a.startSec)).slice(0, max));
  return notes.filter((n) => keep.has(n));
}

export function fitToSection(analysis: Analysis, section: Section): Melody {
  const lastSec = SECTION_BEATS * SEC_PER_BEAT;
  const inRange = analysis.notes.filter((n) => n.startSec < lastSec - 0.12 && n.endSec > 0.05);
  const raw = dropCrowded(inRange);
  const shiftSec = findShift(raw.map((n) => ({ sec: n.startSec, weight: Math.min(1, n.endSec - n.startSec) * n.level })));
  const toBeat = (sec: number) => (sec + shiftSec) / SEC_PER_BEAT;
  const starts = quantizeOnsets(raw.map((n) => Math.max(0, toBeat(n.startSec))));
  const timed = raw.map((n, i) => {
    const beat = starts[i]!;
    const next = starts[i + 1] ?? SECTION_BEATS;
    const end = toBeat(n.endSec);
    const joined = next - end < 0.35;
    const durBeat = Math.max(0.25, Math.min(next - beat, joined ? next - beat : Math.max(0.4, end - beat)));
    const prev = raw[i - 1];
    return { beat, durBeat, midi: n.pitch, level: n.level, slur: !!prev && n.startSec - prev.endSec < 0.05 };
  });
  const transpose = findTranspose(timed.map((n) => ({ midi: n.midi, beat: n.beat, weight: n.durBeat * n.level })), section);
  const moved = timed.map((n) => ({ ...n, sung: n.midi + transpose }));
  const snapped = snapToChords(moved, section);
  const notes: MelodyNote[] = moved.map((n, i) => ({
    beat: n.beat,
    durBeat: n.durBeat,
    midi: snapped[i]!,
    level: n.level,
    slur: n.slur,
    sungMidi: n.sung,
  }));
  const hits: MelodyHit[] = [];
  for (const h of analysis.hits) {
    const beat = Math.round(Math.max(0, toBeat(h.timeSec)) * 4) / 4;
    if (beat < SECTION_BEATS && hits[hits.length - 1]?.beat !== beat) hits.push({ beat, level: h.level });
  }
  return { notes, hits, shiftSec, transpose };
}

/** 멜로디 전체를 옥타브 단위로 옮겨 악기 음역 가운데에 놓는다 */
export function octaveShift(midis: readonly number[], range: { low: number; high: number; center: number }): number {
  if (midis.length === 0) return 0;
  const s = [...midis].sort((a, b) => a - b);
  const mid = s[s.length >> 1]!;
  let best = 0;
  let bestCost = Infinity;
  for (let o = -4; o <= 5; o++) {
    const shift = o * 12;
    const outside = midis.filter((m) => m + shift < range.low || m + shift > range.high).length;
    const cost = Math.abs(mid + shift - range.center) + outside * 3;
    if (cost < bestCost) {
      bestCost = cost;
      best = shift;
    }
  }
  return best;
}

/** 반음(또는 한 옥타브+반음)으로 부딪히는 두 음 */
export const rubs = (a: number, b: number) => {
  const d = mod12(a - b);
  return d === 1 || d === 11;
};

/**
 * 코드 구성음을 center 둘레에 촘촘히 쌓는다. 중심이 같으면 저절로 가까운 음끼리 이어진다.
 * 네 음짜리 코드는 근음을 뺀다(베이스가 이미 낸다. 메이저7에서 근음과 7음이 반음으로 붙는 것도 막는다).
 * heard 는 그때 울리고 있는 멜로디 음. 거기에 반음으로 부딪히는 구성음은 내지 않는다.
 */
export function voicing(chord: Chord, center: number, heard: readonly number[] = []): number[] {
  const root = chord.tones[0]!;
  const all = chord.tones.length > 3 ? chord.tones.filter((t) => t !== root) : chord.tones;
  const safe = all.filter((t) => !heard.some((h) => rubs(t, h)));
  return (safe.length >= 2 ? safe : all).map((pc) => nearestPc(pc, center)).sort((a, b) => a - b);
}

export function nearestPc(pc: number, center: number): number {
  const base = center - 6;
  return base + mod12(pc - base);
}
