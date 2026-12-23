import { SEC_PER_BEAT, SECTION_SEC } from './scene';
import { midiToHz } from './pitch';

/**
 * 마이크 없이 들어 보기 위한 가짜 콧노래. 일부러 못 부른다:
 * 조가 다르고, 음이 조금씩 틀리고, 떨리고, 박자가 밀린다. 테스트의 정답지로도 쓴다.
 */

export interface DemoTake {
  /** [시작 박, 길이(박), MIDI] — 부르려던 음 */
  readonly melody: readonly (readonly [number, number, number])[];
  /** 부르려던 조에서 벗어난 반음 수 */
  readonly offKey: number;
  readonly brightness: number;
  readonly lateSec: number;
  readonly shouts?: readonly number[];
  readonly seed: number;
}

export const DEMO_TAKES: readonly DemoTake[] = [
  {
    melody: [
      [0, 1.5, 64], [1.5, 0.5, 65], [2, 2, 67], [4, 1.5, 62], [5.5, 0.5, 64], [6, 2, 67],
      [8, 1.5, 60], [9.5, 0.5, 62], [10, 1, 64], [11, 1, 60], [12, 3.5, 59],
    ],
    offKey: -3.3, brightness: 0.5, lateSec: 0.06, seed: 11,
  },
  {
    melody: [
      [0, 2, 57], [2, 1, 60], [3, 1, 65], [4, 3, 64], [7, 1, 62], [8, 2, 62], [10, 1, 60], [11, 1, 57],
      [12, 2, 60], [14, 1.8, 59],
    ],
    offKey: -7.6, brightness: 0.35, lateSec: 0.09, seed: 23,
  },
  {
    melody: [
      [1, 1, 65], [2, 2, 69], [4, 1, 67], [5, 1, 69], [6, 2, 71], [8, 1.5, 71], [9.5, 0.5, 69], [10, 2, 67],
      [12, 1, 64], [13, 1, 67], [14, 1.8, 69],
    ],
    offKey: 1.4, brightness: 0.75, lateSec: 0.04, shouts: [0], seed: 37,
  },
  {
    melody: [
      [0, 0.5, 67], [0.5, 0.5, 64], [1, 1, 67], [2, 0.5, 69], [2.5, 0.5, 67], [3, 1, 64], [4, 0.5, 69],
      [4.5, 0.5, 67], [5, 1, 64], [6, 0.5, 60], [6.5, 0.5, 62], [7, 1, 64], [8, 0.5, 65], [8.5, 0.5, 69],
      [9, 1, 65], [10, 0.5, 62], [10.5, 0.5, 65], [11, 1, 62], [12, 1, 67], [13, 1, 65], [14, 1.5, 62],
    ],
    offKey: -5.2, brightness: 0.6, lateSec: 0.05, seed: 53,
  },
];

export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Voice {
  /** 바탕 잡음 크기 */
  readonly noise: number;
  /** 떨림 폭(반음) */
  readonly vibrato: number;
  /** 음마다 틀리는 폭(반음) */
  readonly wrong: number;
}
const ROUGH: Voice = { noise: 0.0025, vibrato: 0.28, wrong: 0.35 };

/** 가짜 콧노래 녹음본(모노) */
export function renderDemo(take: DemoTake, sampleRate = 44100, voice: Voice = ROUGH): Float32Array {
  const rnd = seeded(take.seed);
  const out = new Float32Array(Math.floor((SECTION_SEC + 0.3) * sampleRate));
  let phase = 0;
  let gliding = 0;
  take.melody.forEach(([beat, dur, midi], idx) => {
    const wrong = (rnd() * 2 - 1) * voice.wrong;
    const target = midi + take.offKey + wrong;
    const from = Math.floor((beat * SEC_PER_BEAT + take.lateSec + (rnd() - 0.5) * 0.07) * sampleRate);
    const len = Math.floor(dur * SEC_PER_BEAT * 0.93 * sampleRate);
    const start = idx === 0 ? target - 0.8 : gliding;
    const loud = 0.16 + rnd() * 0.07;
    for (let i = 0; i < len; i++) {
      const at = from + i;
      if (at < 0 || at >= out.length) continue;
      const t = i / sampleRate;
      const pitch =
        target + (start - target) * Math.exp(-t / 0.03) +
        Math.min(1, t / 0.35) * voice.vibrato * Math.sin(2 * Math.PI * 5.3 * t) - 0.12 * t;
      phase += midiToHz(pitch) / sampleRate;
      const env = Math.min(1, t / 0.035) * Math.min(1, (len - i) / (0.05 * sampleRate));
      let v = 0;
      for (let h = 1; h <= 7; h++) v += Math.sin(2 * Math.PI * h * phase) * take.brightness ** (h - 1);
      out[at]! += loud * env * v * 0.6;
    }
    gliding = target;
  });
  for (const beat of take.shouts ?? []) {
    const from = Math.floor((beat * SEC_PER_BEAT + take.lateSec) * sampleRate);
    for (let i = 0; i < 0.34 * sampleRate; i++) {
      const t = i / sampleRate;
      out[from + i]! += (rnd() * 2 - 1) * 0.5 * Math.min(1, t / 0.01) * Math.exp(-t / 0.16);
    }
  }
  for (let i = 0; i < out.length; i++) out[i]! += (rnd() * 2 - 1) * voice.noise;
  return out;
}
