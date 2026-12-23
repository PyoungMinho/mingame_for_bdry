import { describe, expect, it } from 'vitest';
import { DEMO_TAKES, renderDemo } from './demo';
import { analyzeHum, detectOnce, hzToMidi, trackPitch } from './pitch';
import { fitToSection, quantizeOnsets, snapToChords } from './melody';
import { buildScore, refit } from './arrange';
import { FINALE, LEAD_RANGE, LEAD_SECTIONS, SECTION_BEATS, TOTAL_BEATS, beatToSec, chordAt } from './scene';

const SR = 44100;
const pc = (m: number) => ((Math.round(m) % 12) + 12) % 12;
const takes = DEMO_TAKES.map((d, i) => {
  const analysis = analyzeHum(renderDemo(d, SR), SR);
  return { demo: d, analysis, melody: fitToSection(analysis, LEAD_SECTIONS[i]!) };
});

describe('음높이 재기', () => {
  it.each([82, 110, 220, 440, 700])('%i Hz 를 반음의 10%% 안으로 잰다', (hz) => {
    const x = Float32Array.from({ length: SR }, (_, i) => 0.2 * (Math.sin((2 * Math.PI * hz * i) / SR) + 0.4 * Math.sin((4 * Math.PI * hz * i) / SR)));
    const got = Array.from(trackPitch(x, SR).midi).filter((v) => !Number.isNaN(v));
    expect(got.length).toBeGreaterThan(80);
    for (const v of got) expect(Math.abs(v - hzToMidi(hz))).toBeLessThan(0.1);
  });
  it('48kHz 녹음도 같은 음으로 잰다', () => {
    const a = analyzeHum(renderDemo(DEMO_TAKES[0]!, 48000), 48000);
    expect(a.notes.length).toBe(takes[0]!.analysis.notes.length);
  });
  it.each([44100, 48000])('녹음 중 표시용 측정이 %i Hz 마이크에서 된다', (sr) => {
    const x = Float32Array.from({ length: 4096 }, (_, i) => 0.2 * Math.sin((2 * Math.PI * 220 * i) / sr));
    expect(detectOnce(x, sr)).toBeCloseTo(57, 0);
  });
  it('조용한 방 소리에서는 음을 만들어 내지 않는다', () => {
    const x = Float32Array.from({ length: SR * 3 }, (_, i) => 0.001 * Math.sin(i * i * 0.37));
    expect(analyzeHum(x, SR).notes).toHaveLength(0);
  });
  it('같은 음을 끊어 부르면 나눈다', () => {
    const x = Float32Array.from({ length: SR * 2 }, (_, i) => {
      const t = i / SR;
      return 0.2 * Math.sin(2 * Math.PI * 200 * t) * (0.12 + 0.88 * Math.min(1, Math.abs(Math.sin(2 * Math.PI * t)) * 3));
    });
    expect(analyzeHum(x, SR).notes.length).toBe(4);
  });
});

describe.each(takes.map((t, i) => [i + 1, t] as const))('예시 콧노래 %i', (n, { demo, analysis, melody }) => {
  const section = LEAD_SECTIONS[n - 1]!;
  it('부른 음의 개수를 그대로 살린다', () => {
    expect(melody.notes.length).toBe(demo.melody.length);
  });
  it('리듬이 부르려던 박에 앉는다', () => {
    const right = melody.notes.filter((m, i) => Math.abs(m.beat - (demo.melody[i]?.[0] ?? -9)) < 0.01).length;
    expect(right / demo.melody.length).toBeGreaterThanOrEqual(0.9);
  });
  it('모든 음이 그 순간 코드의 음계 안에 있다', () => {
    for (const m of melody.notes) expect(chordAt(section, m.beat).scale).toContain(pc(m.midi));
  });
  it('오르내림이 뒤집히지 않는다', () => {
    for (let i = 1; i < melody.notes.length; i++) {
      const sung = analysis.notes[i]!.pitch - analysis.notes[i - 1]!.pitch;
      const got = melody.notes[i]!.midi - melody.notes[i - 1]!.midi;
      if (Math.abs(sung) > 0.8) expect(got * sung).toBeGreaterThanOrEqual(0);
    }
  });
  it('겹치는 음이 없다', () => {
    melody.notes.forEach((m, i) => {
      const next = melody.notes[i + 1];
      expect(m.beat + m.durBeat).toBeLessThanOrEqual((next?.beat ?? SECTION_BEATS) + 1e-6);
    });
  });
});

describe.each([
  ['시끄러운 방', { noise: 0.03, vibrato: 0.28, wrong: 0.35 }],
  ['떨림이 큰 목소리', { noise: 0.004, vibrato: 0.6, wrong: 0.35 }],
  ['음치', { noise: 0.004, vibrato: 0.3, wrong: 0.7 }],
] as const)('부르기 어려운 조건: %s', (_, voice) => {
  it.each([0, 1, 2, 3])('장면 %i 에서 부른 음의 85%% 이상을 제 박에 잡는다', (i) => {
    const demo = DEMO_TAKES[i]!;
    const got = fitToSection(analyzeHum(renderDemo(demo, SR, voice), SR), LEAD_SECTIONS[i]!).notes;
    const found = demo.melody.filter(([beat]) => got.some((n) => Math.abs(n.beat - beat) < 0.01)).length;
    expect(found / demo.melody.length).toBeGreaterThanOrEqual(0.85);
    expect(got.length).toBeLessThanOrEqual(Math.ceil(demo.melody.length * 1.15));
  });
});

it('"으악"은 음이 아니라 타격으로 잡는다', () => {
  expect(takes[2]!.melody.hits).toEqual([expect.objectContaining({ beat: 0 })]);
});

describe('맞추기 규칙', () => {
  it('빽빽한 시작 시각도 순서를 지키며 한 칸씩 앉힌다', () => {
    const q = quantizeOnsets([0, 0.05, 0.1, 0.9, 1.02, 15.9, 15.95]);
    expect(q).toHaveLength(7);
    for (let i = 1; i < q.length; i++) expect(q[i]!).toBeGreaterThan(q[i - 1]!);
  });
  it('같은 음을 반복해 부르면 같은 음으로 남는다', () => {
    const notes = [0, 0.5, 1, 1.5].map((beat) => ({ sung: 62.4, beat, durBeat: 0.5 }));
    expect(new Set(snapToChords(notes, LEAD_SECTIONS[0]!)).size).toBe(1);
  });
});

describe('편곡', () => {
  const melodies = takes.map((t) => t.melody);
  const score = buildScore(melodies);
  it('악보가 곡 길이를 벗어나지 않는다', () => {
    for (const e of score) {
      expect(e.beat).toBeGreaterThanOrEqual(0);
      expect(e.beat).toBeLessThan(TOTAL_BEATS);
    }
  });
  it('리드는 악기 음역 안에서 연주한다', () => {
    for (const e of score) {
      if (e.kind !== 'note' || e.role !== 'lead' || e.instrument === 'contrabass' || e.instrument === 'piano') continue;
      const r = LEAD_RANGE[e.instrument];
      expect(e.midi).toBeGreaterThanOrEqual(r.low - 5);
      expect(e.midi).toBeLessThanOrEqual(r.high + 5);
    }
  });
  it('엔딩에서는 네 악기가 모두 나온다', () => {
    const used = new Set(score.flatMap((e) => (e.kind === 'note' && e.role === 'lead' && e.beat >= 64 ? [e.instrument] : [])));
    expect([...used].sort()).toEqual(['cello', 'guitar', 'piano', 'violin']);
  });
  it('엔딩 멜로디는 으뜸화음으로 끝난다', () => {
    for (const m of melodies) {
      const last = refit(m, 0).at(-1)!;
      expect(last.beat).toBe(12);
      expect(chordAt(FINALE, 12).tones).toContain(pc(last.midi));
    }
  });
  it('아무도 부르지 않아도 반주는 나온다', () => {
    expect(buildScore([null, null, null, null]).length).toBeGreaterThan(100);
    expect(refit({ notes: [], hits: [], shiftSec: 0, transpose: 0 }, 0)).toEqual([]);
  });
  it('박→초 변환은 항상 앞으로 간다', () => {
    for (let b = 1; b <= TOTAL_BEATS; b++) expect(beatToSec(b)).toBeGreaterThan(beatToSec(b - 1));
  });
});
