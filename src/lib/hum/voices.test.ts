import { describe, expect, it } from 'vitest';
import { analyzeHum, detectOnce, midiToHz } from './pitch';
import { fitToSection } from './melody';
import { DEMO_TAKES, renderDemo, seeded } from './demo';
import { LEAD_SECTIONS, SECTION_SEC, SEC_PER_BEAT } from './scene';
import type { Melody } from './types';

/** 실제로 나올 법한 소리들을 만들어 넣어 본다 */
const SR = 44100;
const N = Math.floor((SECTION_SEC + 0.3) * SR);
/** 입을 다물었을 때 남는 높은 소리의 비율 */
const MOUTH = 0.3;
const rnd = seeded(3);
const room = (level = 0.002) => Float32Array.from({ length: N }, () => (rnd() * 2 - 1) * level);

function sing(x: Float32Array, beat: number, dur: number, pitch: (t: number) => number, amp = 0.2, overtone = 0.5) {
  let phase = 0;
  const from = Math.floor(beat * SEC_PER_BEAT * SR);
  const n = Math.floor(dur * SEC_PER_BEAT * SR);
  for (let i = 0; i < n && from + i < x.length; i++) {
    const t = i / SR;
    phase += midiToHz(pitch(t)) / SR;
    const env = Math.min(1, t / 0.03) * Math.min(1, (n - i) / (0.04 * SR));
    let v = 0;
    for (let h = 1; h < 6; h++) v += overtone ** (h - 1) * Math.sin(2 * Math.PI * h * phase);
    x[from + i]! += amp * env * v;
  }
  return x;
}
function noiseBurst(x: Float32Array, sec: number, len: number, amp: number) {
  const from = Math.floor(sec * SR);
  for (let i = 0; i < len * SR; i++) if (from + i < x.length) x[from + i]! += (rnd() * 2 - 1) * amp * Math.exp(-i / SR / (len / 3));
  return x;
}
const read = (x: Float32Array, sec = 0) => fitToSection(analyzeHum(x, SR), LEAD_SECTIONS[sec]!);
const steps = (m: Melody) => m.notes.slice(1).map((n, i) => n.midi - m.notes[i]!.midi);

describe('여러 가지로 불러 보기', () => {
  it('한 음을 끝까지 끌면 한 음이다', () => {
    expect(read(sing(room(), 0, 15.5, () => 55)).notes).toHaveLength(1);
  });
  it('딱 한 음만 불러도 부른 박에 앉는다', () => {
    const m = read(sing(room(), 6, 1, () => 55));
    expect(m.notes.map((n) => n.beat)).toEqual([6]);
  });
  it('늦게 시작해도 앞으로 당기지 않는다', () => {
    const x = room();
    for (let k = 0; k < 4; k++) sing(x, 9 + k, 0.9, () => 55 + k * 2);
    expect(read(x).notes.map((n) => n.beat)).toEqual([9, 10, 11, 12]);
  });
  it('높은 휘파람도 옥타브가 꺾이지 않는다', () => {
    const x = room();
    [84, 86, 88, 91, 93, 96].forEach((p, k) => sing(x, k * 2, 1.8, () => p, 0.15, 0));
    const m = read(x);
    expect(m.notes).toHaveLength(6);
    for (const d of steps(m)) expect(d).toBeGreaterThan(0);
  });
  it('반음 가까이 떨려도 음이 쪼개지지 않는다', () => {
    const x = room();
    [55, 59, 57, 60].forEach((p, k) => sing(x, k * 4, 3.6, (t) => p + 0.7 * Math.sin(2 * Math.PI * 5.4 * t)));
    expect(read(x).notes).toHaveLength(4);
  });
  it('서서히 처지는 긴 음도 한 음이다', () => {
    const x = room();
    [57, 60].forEach((p, k) => sing(x, k * 8, 7, (t) => p - 0.12 * t));
    expect(read(x).notes).toHaveLength(2);
  });
  it('"음음음"처럼 크기는 그대로인데 입만 다물었다 열어도 음이 나뉜다', () => {
    const x = room(0.0005);
    let phase = 0;
    for (let i = 0; i < 8 * SEC_PER_BEAT * SR; i++) {
      phase += midiToHz(55) / SR;
      // 박마다 0.12초 동안 높은 소리가 줄었다가 돌아온다
      const near = Math.abs((i / SR / SEC_PER_BEAT + 0.5) % 1 - 0.5) * SEC_PER_BEAT;
      const open = MOUTH + (1 - MOUTH) * Math.min(1, near / 0.06);
      x[i]! += 0.2 * (Math.sin(2 * Math.PI * phase) + 0.3 * open * Math.sin(2 * Math.PI * 9 * phase));
    }
    expect(read(x).notes).toHaveLength(8);
  });
  it('박자 소리만 새어 들어오면 아무 음도 만들지 않는다', () => {
    const x = room(0.0008);
    for (let b = 0; b < 16; b++) {
      const at = Math.floor(b * SEC_PER_BEAT * SR);
      for (let i = 0; i < 0.03 * SR; i++) x[at + i]! += 0.02 * Math.exp(-i / SR / 0.005) * Math.sin((2 * Math.PI * 2500 * i) / SR);
    }
    const m = read(x);
    expect(m.notes).toHaveLength(0);
    expect(m.hits).toHaveLength(0);
  });
});

describe('부르지 않은 녹음', () => {
  it.each([0.0001, 0.0005, 0.002, 0.01])('방 소음(%f)만 있으면 음도 타격도 없다', (level) => {
    const m = read(room(level));
    expect([m.notes.length, m.hits.length]).toEqual([0, 0]);
  });
  it('노래 사이의 큰 숨소리는 타격이 아니다', () => {
    const x = room();
    for (let k = 0; k < 4; k++) {
      sing(x, k * 4, 2.4, () => 57 + k);
      const at = Math.floor((k * 4 + 2.8) * SEC_PER_BEAT * SR);
      const n = Math.floor(0.25 * SR);
      for (let i = 0; i < n; i++) if (at + i < x.length) x[at + i]! += (rnd() * 2 - 1) * 0.18 * Math.sin((Math.PI * i) / n);
    }
    const m = read(x);
    expect(m.hits).toHaveLength(0);
    expect(m.notes).toHaveLength(4);
  });
});

describe('이어 부르기와 떨림', () => {
  /** 자음 자리처럼 전체 크기는 조금, 밝은 소리는 많이 줄어드는 골을 16박에 하나씩 낸다 */
  const lala = (soft: number) => {
    const x = room();
    let phase = 0;
    for (let i = 0; i < 15.6 * SEC_PER_BEAT * SR; i++) {
      const t = i / SR;
      phase += midiToHz(57) / SR;
      const beat = t / SEC_PER_BEAT;
      const away = Math.abs(beat - Math.round(beat)) * SEC_PER_BEAT;
      const dip = beat > 0.5 && away < 0.03 ? 1 : 0;
      let v = Math.sin(2 * Math.PI * phase);
      for (let h = 2; h < 12; h++) v += (dip ? 0.06 : 0.55) ** (h - 1) * 1.6 * Math.sin(2 * Math.PI * h * phase);
      x[i]! += 0.15 * v * Math.min(1, t / 0.03) * (dip ? soft : 1);
    }
    return x;
  };
  it.each([0.5, 0.8])('같은 음을 "라라라"로 이어 불러도 음절마다 나뉜다(자음 크기 %f)', (soft) => {
    const m = read(lala(soft));
    expect(m.notes.map((n) => n.beat)).toEqual(Array.from({ length: 16 }, (_, k) => k));
    expect(new Set(m.notes.map((n) => n.midi)).size).toBe(1);
  });
  it.each([0.3, 0.5, 0.6, 0.8, 1])('떨림 ±%f반음으로 부른 두 박짜리 여덟 음은 여덟 음이다', (depth) => {
    const x = room();
    [55, 57, 59, 57, 60, 59, 57, 55].forEach((p, k) => sing(x, k * 2, 1.85, (t) => p + depth * Math.sin(2 * Math.PI * 5.4 * t)));
    expect(read(x).notes).toHaveLength(8);
  });
});

describe('늦게 들어온 녹음', () => {
  const late = (x: Float32Array, sec: number) => {
    const out = new Float32Array(x.length);
    const n = Math.round(sec * SR);
    for (let i = 0; i < x.length; i++) out[i] = x[i - n] ?? 0;
    return out;
  };
  it.each([-0.05, 0, 0.1, 0.2])('%f초 밀려도 네 예시가 제 박에 앉는다', (sec) => {
    DEMO_TAKES.forEach((d, i) => {
      const m = read(late(renderDemo(d, SR), sec), i);
      const right = d.melody.filter(([beat]) => m.notes.some((n) => Math.abs(n.beat - beat) < 0.01)).length;
      expect(right / d.melody.length).toBeGreaterThanOrEqual(0.9);
    });
  });
  it('일부러 엇박으로만 부른 건 정박으로 당기지 않는다', () => {
    const x = room();
    for (let k = 0; k < 8; k++) sing(x, k * 2 + 0.5, 0.8, () => 55 + (k % 4) * 2);
    expect(read(x).notes.map((n) => n.beat)).toEqual([0.5, 2.5, 4.5, 6.5, 8.5, 10.5, 12.5, 14.5]);
  });
});

describe('녹음 중 표시', () => {
  it.each([44100, 48000, 96000, 192000])('%i Hz 마이크에서 화면과 같은 길이의 조각으로 음을 읽는다', (sr) => {
    const x = Float32Array.from({ length: Math.ceil(sr * 0.085) }, (_, i) => 0.2 * Math.sin((2 * Math.PI * 220 * i) / sr));
    expect(detectOnce(x, sr)).toBeCloseTo(57, 0);
  });
  it('작은 목소리(0.006)도 점이 찍힌다', () => {
    const x = Float32Array.from({ length: 4096 }, (_, i) => 0.006 * Math.sin((2 * Math.PI * 220 * i) / SR));
    expect(detectOnce(x, SR)).toBeCloseTo(57, 0);
  });
});

describe('타격과 자음', () => {
  it('책상을 두드리면 두드린 박에 타격이 된다', () => {
    const x = room();
    for (const b of [0, 1, 1.5, 2, 3]) noiseBurst(x, b * SEC_PER_BEAT, 0.12, 0.5);
    const m = read(x);
    expect(m.notes).toHaveLength(0);
    expect(m.hits.map((h) => h.beat)).toEqual([0, 1, 1.5, 2, 3]);
  });
  it('"따"의 ㄸ은 타격이 아니다', () => {
    const x = room();
    for (let k = 0; k < 6; k++) {
      noiseBurst(x, k * 2 * SEC_PER_BEAT - (k ? 0.05 : 0), 0.05, 0.2);
      sing(x, k * 2, 1.7, () => 55 + (k % 3) * 2);
    }
    const m = read(x);
    expect(m.hits).toHaveLength(0);
    expect(m.notes).toHaveLength(6);
  });
  it('크게 휘는 비명은 음 대신 타격 하나가 된다', () => {
    const x = room();
    sing(x, 0, 0.8, (t) => 72 - 14 * t, 0.5, 0.8);
    [2, 3, 4, 6].forEach((b, k) => sing(x, b, 0.9, () => 50 + k * 2, 0.1));
    const m = read(x, 2);
    expect(m.hits).toHaveLength(1);
    expect(m.notes.map((n) => n.beat)).toEqual([2, 3, 4, 6]);
  });
});
