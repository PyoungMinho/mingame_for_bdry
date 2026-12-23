import { FINALE, FINALE_START_BEAT, LEAD_RANGE, LEAD_SECTIONS, SECTION_BEATS, chordAt } from './scene';
import { nearestPc, octaveShift, rubs, snapToChords, voicing } from './melody';
import type { DrumKind, LeadInstrument, Melody, MelodyNote, SampledInstrument, ScoreEvent, Section } from './types';

type Take = Melody | null;

class Score {
  readonly events: ScoreEvent[] = [];
  constructor(private offset = 0) {}
  at(offset: number) {
    this.offset = offset;
    return this;
  }
  note(
    instrument: SampledInstrument,
    beat: number,
    durBeat: number,
    midi: number,
    velocity: number,
    role: 'lead' | 'backing' = 'backing',
    slurFrom?: number,
  ) {
    this.events.push({ kind: 'note', instrument, role, beat: this.offset + beat, durBeat, midi, velocity, slurFrom });
  }
  drum(drum: DrumKind, beat: number, velocity: number, role: 'lead' | 'backing' = 'backing', midi?: number) {
    this.events.push({ kind: 'drum', drum, role, beat: this.offset + beat, velocity, midi });
  }
}

/** beat 부터 dur 동안 울리는 멜로디 음들. 스쳐 가는 음(0.2박 미만)은 뺀다 */
type Hear = (beat: number, dur: number) => number[];
const listen =
  (notes: readonly { beat: number; durBeat: number; midi: number }[]): Hear =>
  (beat, dur) =>
    notes.filter((n) => Math.min(n.beat + n.durBeat, beat + dur) - Math.max(n.beat, beat) > 0.2).map((n) => n.midi);

const bassNote = (section: Section, beat: number) => nearestPc(chordAt(section, beat).bass, 36);

/* ── 장면별 반주 ───────────────────────────────────────────── */

/** 1. 청첩장: 피아노 왼손만 조용히 */
function backPiano(s: Score, sec: Section, hear: Hear) {
  for (let bar = 0; bar < 4; bar++) {
    const b = bar * 4;
    const c = chordAt(sec, b);
    const v = voicing(c, 55, hear(b + 1, 3));
    s.note('piano', b, 4, bassNote(sec, b), 0.42);
    s.note('piano', b + 1, 3, v[0]!, 0.27);
    s.note('piano', b + 2, 2, v[1]!, 0.29);
    s.note('piano', b + 3, 1, v[2] ?? v[0]! + 12, 0.25);
  }
}

/** 2. 식장: 피아노가 위에서 8분음표로 구르고 첼로가 아래에서 노래한다 */
function backCello(s: Score, sec: Section, hear: Hear) {
  for (let i = 0; i < 32; i++) {
    const beat = i / 2;
    const v = voicing(chordAt(sec, beat), 71, hear(beat, 0.9));
    const order = [0, 1, 2, 1, 2, 1, 0, 1];
    s.note('piano', beat, 0.9, v[Math.min(v.length - 1, order[i % 8]!)]!, i % 8 === 0 ? 0.34 : 0.25);
  }
  for (const b of [0, 4, 8, 12]) s.note('contrabass', b, b === 12 ? 2 : 4, bassNote(sec, b), 0.5);
  s.note('contrabass', 14, 2, bassNote(sec, 14), 0.5);
  s.drum('swell', 16, 0.5);
}

function ballad(s: Score, from: number, to: number, power: number) {
  for (let b = from; b < to; b += 4) {
    s.drum('kick', b, 0.8 * power);
    s.drum('kick', b + 2.5, 0.55 * power);
    s.drum('brush', b + 1, 0.55 * power);
    s.drum('brush', b + 3, 0.6 * power);
    for (let i = 0; i < 8; i++) s.drum('hat', b + i / 2, (i % 2 ? 0.2 : 0.32) * power);
  }
}

function bigPiano(s: Score, sec: Section, hear: Hear, from: number, to: number, power: number) {
  for (let b = from; b < to; b += 1) {
    const c = chordAt(sec, b);
    const v = voicing(c, 60, hear(b, 1));
    if (b % 2 === 0) s.note('piano', b, 2, bassNote(sec, b), 0.5 * power);
    v.forEach((m, k) => s.note('piano', b, 0.95, m, (b % 4 === 0 ? 0.36 : 0.27) * power + (k === v.length - 1 ? 0.04 : 0)));
    s.note('piano', b + 0.5, 0.5, v[1]!, 0.2 * power);
  }
}

/** 3. 눈이 마주쳤다: 드럼과 첼로까지 들어오는 가장 큰 장면 */
function backViolin(s: Score, sec: Section, hear: Hear) {
  s.drum('crash', 0, 0.55);
  bigPiano(s, sec, hear, 0, 16, 0.88);
  ballad(s, 0, 16, 0.95);
  for (const b of [0, 4, 8, 12]) {
    const c = chordAt(sec, b);
    s.note('contrabass', b, 2.4, bassNote(sec, b), 0.6);
    s.note('contrabass', b + 2.5, 1.5, bassNote(sec, b), 0.5);
    const low = voicing(c, 55, hear(b, 2));
    s.note('cello', b, 2, low[0]!, 0.36);
    const next = voicing(c, 55, hear(b + 2, 2));
    s.note('cello', b + 2, 2, next[1]!, 0.36);
  }
}

/** 4. 뷔페: 갑자기 가볍게 통통 */
function backGuitar(s: Score, sec: Section, hear: Hear) {
  for (const b of [0, 4, 8, 12]) {
    const c = chordAt(sec, b);
    const low = bassNote(sec, b);
    const fifth = nearestPc(c.tones[2]!, 38);
    s.note('contrabass', b, 0.8, low, 0.62);
    s.note('contrabass', b + 1.5, 0.4, low, 0.45);
    s.note('contrabass', b + 2, 0.8, fifth, 0.58);
    s.note('contrabass', b + 3.5, 0.4, fifth, 0.42);
    for (const off of [0.5, 1.5, 2.5, 3.5]) for (const m of voicing(c, 62, hear(b + off, 0.25))) s.note('piano', b + off, 0.22, m, off === 1.5 ? 0.38 : 0.32);
    s.drum('snap', b + 1, 0.55);
    s.drum('snap', b + 3, 0.55);
    for (let i = 0; i < 8; i++) s.drum('shaker', b + i / 2, i % 2 ? 0.34 : 0.22);
  }
  s.drum('swell', 16, 0.8);
}

const BACKING = [backPiano, backCello, backViolin, backGuitar];

/* ── 멜로디 ───────────────────────────────────────────────── */

const LEAD_VELOCITY: Record<LeadInstrument, number> = { piano: 0.82, cello: 0.8, violin: 0.8, guitar: 0.86 };

function lead(s: Score, instrument: LeadInstrument, take: Melody, sec: Section) {
  const shift = octaveShift(take.notes.map((n) => n.midi), LEAD_RANGE[instrument]);
  take.notes.forEach((n, i) => {
    const prev = take.notes[i - 1];
    const v = LEAD_VELOCITY[instrument] * (0.72 + 0.28 * n.level);
    const slurFrom = n.slur && prev && prev.beat + prev.durBeat >= n.beat - 0.01 ? prev.midi + shift : undefined;
    s.note(instrument, n.beat, n.durBeat, n.midi + shift, v, 'lead', slurFrom);
    // 피아노는 한 음만 불러도 힘 있는 박에서 아래로 화음을 받쳐 준다
    if (instrument === 'piano' && n.beat % 2 === 0 && n.durBeat >= 1) {
      const under = voicing(chordAt(sec, n.beat), n.midi + shift - 7).filter((m) => m < n.midi + shift - 2);
      for (const m of under.slice(-2)) s.note('piano', n.beat, n.durBeat, m, v * 0.45, 'lead');
    }
  });
  for (const h of take.hits) hit(s, h.beat, h.level, sec);
}

/** "으악"은 팀파니와 심벌로 */
function hit(s: Score, beat: number, level: number, sec: Section) {
  s.drum('timpani', beat, 0.6 + 0.4 * level, 'lead', nearestPc(chordAt(sec, beat).bass, 41));
  if (level > 0.6) s.drum('crash', beat, 0.45 * level, 'lead');
}

/** 엔딩에 쓸 음을 고른다. 짧게만 불렀거나 마지막 마디에만 불렀어도 네 사람 모두 나오게 한다 */
function pick(take: Melody, minDur: number): MelodyNote[] {
  const early = take.notes.filter((n) => n.beat < FINALE_HOLD);
  const pool = early.length ? early : take.notes.map((n) => ({ ...n, beat: n.beat - 4 }));
  const long = pool.filter((n) => n.durBeat >= minDur);
  if (long.length >= Math.min(3, pool.length)) return long;
  // 긴 음이 모자라면 센 박에 있는 음부터 네 개까지
  return [...pool]
    .sort((a, b) => b.durBeat - a.durBeat || (a.beat % 2) - (b.beat % 2) || a.beat - b.beat)
    .slice(0, 4)
    .sort((a, b) => a.beat - b.beat);
}

/** 이 박부터 마지막 화음을 길게 끈다 */
const FINALE_HOLD = 12;

/** 다른 장면에서 부른 멜로디를 엔딩 코드에 다시 맞춘다. 마지막 마디는 한 음으로 길게 */
export function refit(take: Melody, minDur: number): MelodyNote[] {
  const picked = pick(take, minDur);
  if (picked.length === 0) return [];
  const merged = picked.map((n, i) => {
    const next = picked[i + 1]?.beat ?? FINALE_HOLD;
    return { ...n, durBeat: Math.min(next - n.beat, minDur > 0.5 ? Infinity : n.durBeat), sung: n.sungMidi };
  });
  const last = merged[merged.length - 1]!;
  const all = [...merged, { ...last, beat: FINALE_HOLD, durBeat: 4, slur: false, sung: last.sung }];
  const snapped = snapToChords(all, FINALE);
  // 끝 음은 반드시 으뜸화음 안에서 끝난다
  const end = [0, 1, -1, 2, -2, 3, -3].map((d) => Math.round(last.sung) + d).find((m) => [0, 4, 7].includes(((m % 12) + 12) % 12));
  return all.map((n, i) => ({ ...n, midi: i === all.length - 1 ? end! : snapped[i]! }));
}

/** 코드가 바뀐 뒤까지 끌리는 음이 새 코드에 없으면 바뀌는 자리에서 끊는다 */
function trimAtChange(n: MelodyNote, sec: Section): MelodyNote {
  for (const { atBeat, chord } of sec.chords) {
    if (atBeat <= n.beat || atBeat >= n.beat + n.durBeat) continue;
    if (!chord.tones.includes(((n.midi % 12) + 12) % 12)) return { ...n, durBeat: atBeat - n.beat };
  }
  return n;
}

/** 앞에 나선 멜로디와 반음으로 부딪히는 음은 가까운 코드음으로 비켜서고, 비킬 데가 없으면 쉰다 */
function giveWay(notes: readonly MelodyNote[], front: Hear, sec: Section): MelodyNote[] {
  return notes.flatMap((n) => {
    const heard = front(n.beat, n.durBeat);
    if (!heard.some((h) => rubs(h, n.midi))) return [n];
    const c = chordAt(sec, n.beat);
    const free = [1, -1, 2, -2, 3, -3, 4, -4]
      .map((d) => n.midi + d)
      .find((m) => c.tones.includes(((m % 12) + 12) % 12) && !heard.some((h) => rubs(h, m)));
    return free === undefined ? [] : [{ ...n, midi: free }];
  });
}

/** 다른 악기가 짧은 음을 내는 자리는 비워 둔다. 그러면 거의 안 남을 때는 센 박만 함께 낸다 */
function inTheGaps(line: readonly MelodyNote[], busy: readonly MelodyNote[]): MelodyNote[] {
  const gaps = line.filter((n) => n.beat >= FINALE_HOLD || !busy.some((o) => o.beat === n.beat && o.durBeat < 1));
  return gaps.length >= 3 ? gaps : line.filter((n) => n.beat % 2 === 0 || gaps.includes(n));
}

function finale(s: Score, takes: readonly Take[]) {
  s.drum('crash', 0, 0.8);
  s.drum('timpani', 0, 0.8, 'backing', 41);
  ballad(s, 0, 12, 1.1);
  for (const b of [0, 4, 8, 10]) s.note('contrabass', b, b >= 8 ? 2 : 4, bassNote(FINALE, b), 0.66);
  s.drum('swell', 12, 0.7);

  // 바이올린이 앞에서 노래하고, 첼로와 피아노는 긴 음만, 기타는 그 사이사이에. 뒤로 갈수록 앞 사람에게 비켜선다
  const [piano, cello, violin, guitar] = takes;
  const sung: MelodyNote[] = [];
  const place = (take: Take | undefined, inst: LeadInstrument, minDur: number, vel: number, between = false) => {
    if (!take) return;
    const busy = [...sung];
    const line = refit(take, minDur).map((n) => trimAtChange(n, FINALE));
    const notes = giveWay(
      between ? inTheGaps(line, busy) : line,
      listen(busy),
      FINALE,
    );
    const shift = octaveShift(notes.map((n) => n.midi), LEAD_RANGE[inst]);
    for (const n of notes) s.note(inst, n.beat, n.durBeat, n.midi + shift, vel * (0.75 + 0.25 * n.level), 'lead');
    sung.push(...notes);
  };
  place(violin, 'violin', 0, 0.8);
  place(cello, 'cello', 1, 0.7);
  place(piano, 'piano', 1, 0.6);
  place(guitar, 'guitar', 0, violin?.notes.length ? 0.66 : 0.8, true);
  bigPiano(s, FINALE, listen(sung), 0, 12, 1.05);

  // 마지막 화음
  for (const m of [36, 48, 55, 60, 64, 67, 72]) s.note('piano', 12, 6, m, 0.42);
  s.note('contrabass', 12, 5, 36, 0.66);
  s.note('cello', 12, 5, 48, 0.4);
  s.drum('crash', 12, 0.6);
  s.drum('timpani', 12, 0.7, 'backing', 36);
}

export interface BuildOptions {
  /** 이 장면만 만든다(녹음 직후 들어 보기) */
  readonly only?: number;
  readonly withoutLead?: boolean;
}

/** 곡 전체의 악보. only 를 주면 그 장면이 0박에서 시작한다 */
export function buildScore(takes: readonly Take[], opts: BuildOptions = {}): ScoreEvent[] {
  const s = new Score();
  LEAD_SECTIONS.forEach((sec, i) => {
    if (opts.only !== undefined && opts.only !== i) return;
    s.at(opts.only === undefined ? i * SECTION_BEATS : 0);
    const take = takes[i];
    // 멜로디를 빼고 반주만 만들 때도 멜로디를 피해 둔 자리는 그대로 둔다
    BACKING[i]!(s, sec, listen(take?.notes ?? []));
    if (take && !opts.withoutLead) lead(s, sec.instrument!, take, sec);
  });
  if (opts.only === undefined) finale(s.at(FINALE_START_BEAT), takes);
  // 혼자 들어 볼 때는 다음 장면으로 넘어가는 심벌이 필요 없다
  const events = opts.only === undefined ? s.events : s.events.filter((e) => e.beat < SECTION_BEATS);
  return events.sort((a, b) => a.beat - b.beat);
}
