import type { Chord, LeadInstrument, Section } from './types';

export const BPM = 76;
export const SEC_PER_BEAT = 60 / BPM;
export const BEATS_PER_BAR = 4;
export const BARS_PER_SECTION = 4;
export const SECTION_BEATS = BEATS_PER_BAR * BARS_PER_SECTION;
export const SECTION_SEC = SECTION_BEATS * SEC_PER_BEAT;

const C_MAJOR = [0, 2, 4, 5, 7, 9, 11] as const;
/** 엔딩의 Fm 한 마디에서만 쓰는 음계(라 → 라♭) */
const C_BORROWED = [0, 2, 5, 7, 8, 10] as const;

function chord(name: string, bass: number, tones: number[], scale: readonly number[] = C_MAJOR): Chord {
  return { name, bass, tones, scale };
}

const C = chord('C', 0, [0, 4, 7]);
const C_E = chord('C/E', 4, [0, 4, 7]);
const C_G = chord('C/G', 7, [0, 4, 7]);
const Dm7 = chord('Dm7', 2, [2, 5, 9, 0]);
const Em7 = chord('Em7', 4, [4, 7, 11, 2]);
const F = chord('F', 5, [5, 9, 0]);
const Fmaj7 = chord('Fmaj7', 5, [5, 9, 0, 4]);
const Fm = chord('Fm', 5, [5, 8, 0], C_BORROWED);
const G = chord('G', 7, [7, 11, 2]);
const G_B = chord('G/B', 11, [7, 11, 2]);
const Gsus = chord('Gsus4', 7, [7, 0, 2]);
const G7 = chord('G7', 7, [7, 11, 2, 5]);
const Am7 = chord('Am7', 9, [9, 0, 4, 7]);

const bars = (...list: Chord[]): Section['chords'] =>
  list.map((c, i) => ({ atBeat: i * BEATS_PER_BAR, chord: c }));

export const SITUATION = '전 애인 결혼식에 왔다';

export const SECTIONS: readonly Section[] = [
  { caption: '청첩장이 도착했다', instrument: 'piano', chords: bars(C, G_B, Am7, Em7) },
  {
    caption: '식장에 들어섰다',
    instrument: 'cello',
    chords: [...bars(F, C_E, Dm7, Gsus), { atBeat: 14, chord: G }],
  },
  { caption: '눈이 마주쳤다', instrument: 'violin', chords: bars(Fmaj7, G, Em7, Am7) },
  { caption: '뷔페가 맛있다', instrument: 'guitar', chords: bars(C, Am7, Dm7, G7) },
  {
    caption: '잘 살아라',
    instrument: null,
    chords: [
      { atBeat: 0, chord: F },
      { atBeat: 4, chord: Fm },
      { atBeat: 8, chord: C_G },
      { atBeat: 10, chord: G7 },
      { atBeat: 12, chord: C },
    ],
  },
];

export const LEAD_SECTIONS = SECTIONS.slice(0, 4);
export const FINALE = SECTIONS[4]!;
export const FINALE_START_BEAT = SECTION_BEATS * 4;
export const TOTAL_BEATS = SECTION_BEATS * 5;

export const INSTRUMENT_NAME: Record<LeadInstrument, string> = {
  piano: '피아노',
  cello: '첼로',
  violin: '바이올린',
  guitar: '기타',
};

/** 리드로 연주할 때의 음역(MIDI). 콧노래 음역에서 옥타브 단위로 옮겨 온다 */
export const LEAD_RANGE: Record<LeadInstrument, { low: number; high: number; center: number }> = {
  piano: { low: 60, high: 88, center: 74 },
  cello: { low: 38, high: 69, center: 53 },
  violin: { low: 62, high: 91, center: 76 },
  guitar: { low: 52, high: 81, center: 67 },
};

export function chordAt(section: Section, beat: number): Chord {
  let found = section.chords[0]!.chord;
  for (const c of section.chords) if (c.atBeat <= beat + 1e-6) found = c.chord;
  return found;
}

/** 곡 전체 박 → 초. 마지막 두 마디는 천천히 느려진다 */
export function beatToSec(beat: number): number {
  const slowFrom = TOTAL_BEATS - 6;
  if (beat <= slowFrom) return beat * SEC_PER_BEAT;
  const over = beat - slowFrom;
  // 박 하나의 길이가 1배에서 시작해 박마다 7%씩 길어진다
  return (slowFrom + over + 0.035 * over * over) * SEC_PER_BEAT;
}
