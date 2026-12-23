import { describe, expect, it } from 'vitest';
import { analyzeHum } from './pitch';
import { fitToSection, rubs, voicing } from './melody';
import { buildScore, refit } from './arrange';
import { DEMO_TAKES, renderDemo, seeded } from './demo';
import { FINALE, LEAD_SECTIONS, SECTION_BEATS, SEC_PER_BEAT } from './scene';
import type { Analysis, LeadInstrument, Melody, MelodyNote, RawNote } from './types';

/** 네 멜로디와 반주를 겹쳤을 때 */
const SR = 44100;

/** 분석을 거친 것처럼 만든 멜로디 */
function tune(list: readonly (readonly [number, number, number])[], sec: number): Melody {
  const notes: RawNote[] = list.map(([beat, dur, pitch]) => ({
    startSec: beat * SEC_PER_BEAT,
    endSec: (beat + dur) * SEC_PER_BEAT - 0.02,
    pitch,
    level: 1,
  }));
  const track = { hopSec: 0.01, midi: new Float32Array(0), rms: new Float32Array(0) };
  return fitToSection({ track, notes, hits: [] } as Analysis, LEAD_SECTIONS[sec]!);
}
const leadsInFinale = (takes: Melody[], inst: LeadInstrument) =>
  buildScore(takes).flatMap((e) => (e.kind === 'note' && e.role === 'lead' && e.instrument === inst && e.beat >= 64 ? [e] : []));
const INSTRUMENTS: readonly LeadInstrument[] = ['piano', 'cello', 'violin', 'guitar'];

describe('부딪히는 소리 막기', () => {
  it('반주 화음 안에 반음으로 붙은 음이 없다', () => {
    for (const sec of [...LEAD_SECTIONS, FINALE]) {
      for (const { chord } of sec.chords) {
        const v = voicing(chord, 60);
        expect(v.length).toBeGreaterThanOrEqual(2);
        for (const a of v) for (const b of v) expect(rubs(a, b)).toBe(false);
      }
    }
  });
  it('장면 안에서 반주가 길게 끄는 멜로디 음과 반음으로 부딪히지 않는다', () => {
    const takes = DEMO_TAKES.map((d, i) => fitToSection(analyzeHum(renderDemo(d, SR), SR), LEAD_SECTIONS[i]!));
    const notes = buildScore(takes).flatMap((e) => (e.kind === 'note' ? [e] : []));
    let rubbing = 0;
    for (const a of notes) {
      for (const b of notes) {
        if (a === b || a.midi >= b.midi) continue;
        const gap = b.midi - a.midi;
        const together = Math.min(a.beat + a.durBeat, b.beat + b.durBeat) - Math.max(a.beat, b.beat);
        if (together > 0.2 && (gap === 1 || gap === 13)) rubbing += together;
      }
    }
    // 80박 가운데 스치는 정도(1박)까지만
    expect(rubbing).toBeLessThanOrEqual(1);
  });
  it('엔딩에서 두 멜로디가 같은 박에 반음으로 겹치면 뒤에 선 쪽이 비킨다', () => {
    const line = (midi: number): Melody => {
      const notes: MelodyNote[] = Array.from({ length: 8 }, (_, k) => ({ beat: k * 2, durBeat: 2, midi, sungMidi: midi, level: 1, slur: false }));
      return { notes, hits: [], shiftSec: 0, transpose: 0, score: 1 } as unknown as Melody;
    };
    const lead = buildScore([null, line(64), line(65), null]).flatMap((e) => (e.kind === 'note' && e.role === 'lead' && e.beat >= 64 ? [e] : []));
    expect(lead.length).toBeGreaterThan(4);
    for (const a of lead) {
      for (const b of lead) {
        const together = Math.min(a.beat + a.durBeat, b.beat + b.durBeat) - Math.max(a.beat, b.beat);
        if (a !== b && together > 0.2) expect(rubs(a.midi, b.midi)).toBe(false);
      }
    }
  });
  it('네 장면 길이를 넘는 멜로디 음이 없다', () => {
    const m = tune([[12, 3, 57], [15.5, 4, 59]], 0);
    for (const n of m.notes) expect(n.beat + n.durBeat).toBeLessThanOrEqual(SECTION_BEATS + 1e-6);
  });
});

describe('엔딩', () => {
  it('마지막 화음 앞 음은 화음이 울릴 때 끝난다', () => {
    const notes = refit(tune([[8, 2, 60], [10, 6, 59]], 2), 0);
    for (const n of notes.slice(0, -1)) expect(n.beat + n.durBeat).toBeLessThanOrEqual(12);
    expect(notes[notes.length - 1]).toMatchObject({ beat: 12, durBeat: 4 });
  });
  it('짧게 끊어서만 불러도 네 악기가 모두 나온다', () => {
    const list = Array.from({ length: 16 }, (_, k) => [k, 0.5, 57 + (k % 3) * 2] as const);
    const takes = [0, 1, 2, 3].map((i) => tune(list, i));
    for (const inst of INSTRUMENTS) expect(leadsInFinale(takes, inst).length).toBeGreaterThan(1);
  });
  it('마지막 마디에만 불러도 네 악기가 모두 나온다', () => {
    const takes = [0, 1, 2, 3].map((i) => tune([[12, 1, 57], [13, 1, 60], [14, 2, 59]], i));
    for (const inst of INSTRUMENTS) expect(leadsInFinale(takes, inst).length).toBeGreaterThan(1);
  });
  it('아무렇게나 부른 60곡에서도 길게 부딪히는 음이 곡당 한 번이 안 된다', () => {
    const roll = seeded(5);
    let clashes = 0;
    const SONGS = 60;
    for (let n = 0; n < SONGS; n++) {
      const takes = [0, 1, 2, 3].map((i) => {
        const list: [number, number, number][] = [];
        let p = 52 + roll() * 10;
        for (let b = Math.floor(roll() * 4) / 2; b < 15.4; ) {
          const dur = Math.min(16 - b, [0.5, 0.5, 1, 1, 1.5, 2, 3][Math.floor(roll() * 7)]!);
          p = Math.max(45, Math.min(70, p + Math.round(roll() * 10 - 5) + (roll() - 0.5) * 0.5));
          list.push([b, dur, p]);
          b += dur;
        }
        return tune(list, i);
      });
      const notes = buildScore(takes).flatMap((e) => (e.kind === 'note' ? [e] : []));
      for (const inst of INSTRUMENTS) {
        const own = leadsInFinale(takes, inst);
        own.slice(1).forEach((b, k) => {
          const a = own[k]!;
          if (b.beat > a.beat) expect(a.beat + a.durBeat).toBeLessThanOrEqual(b.beat + 1e-6);
        });
      }
      notes.forEach((a, i) => {
        for (const b of notes.slice(i + 1)) {
          const together = Math.min(a.beat + a.durBeat, b.beat + b.durBeat) - Math.max(a.beat, b.beat);
          const gap = Math.abs(a.midi - b.midi);
          if (together >= 0.9 && (gap === 1 || gap === 13)) clashes++;
        }
      });
    }
    expect(clashes / SONGS).toBeLessThan(1);
  });
});
