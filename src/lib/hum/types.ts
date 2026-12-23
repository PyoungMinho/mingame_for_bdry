/** 콧노래 시제품 — 공용 타입. 시간 단위는 이름에 적는다(Sec = 초, Beat = 박). */

export type LeadInstrument = 'piano' | 'cello' | 'violin' | 'guitar';
export type SampledInstrument = LeadInstrument | 'contrabass';
export type DrumKind = 'kick' | 'brush' | 'hat' | 'shaker' | 'snap' | 'crash' | 'swell' | 'timpani';

/** 콧노래에서 뽑은 음 하나. pitch 는 반올림하지 않은 MIDI 번호다. */
export interface RawNote {
  readonly startSec: number;
  readonly endSec: number;
  readonly pitch: number;
  /** 그 테이크 안에서의 상대 세기 0~1 */
  readonly level: number;
}

/** 음이 없는 소리("으악", 책상 두드리기) */
export interface RawHit {
  readonly timeSec: number;
  readonly level: number;
}

export interface PitchTrack {
  readonly hopSec: number;
  /** 프레임별 MIDI 번호. 음이 없으면 NaN */
  readonly midi: Float32Array;
  readonly rms: Float32Array;
}

export interface Analysis {
  readonly track: PitchTrack;
  readonly notes: readonly RawNote[];
  readonly hits: readonly RawHit[];
}

/** 박자와 음을 맞춘 뒤의 멜로디 음 */
export interface MelodyNote {
  readonly beat: number;
  readonly durBeat: number;
  readonly midi: number;
  readonly level: number;
  /** 앞 음에서 끊지 않고 이어 부른 음 */
  readonly slur: boolean;
  /** 옮기기 전 음(조옮김만 적용). 엔딩에서 다른 코드에 다시 맞출 때 쓴다 */
  readonly sungMidi: number;
}

export interface MelodyHit {
  readonly beat: number;
  readonly level: number;
}

export interface Melody {
  readonly notes: readonly MelodyNote[];
  readonly hits: readonly MelodyHit[];
  /** 부른 시각에 더한 보정값(초) */
  readonly shiftSec: number;
  /** 반음 단위 조옮김 */
  readonly transpose: number;
}

export interface Chord {
  readonly name: string;
  readonly bass: number;
  readonly tones: readonly number[];
  readonly scale: readonly number[];
}

export interface Section {
  readonly caption: string;
  readonly instrument: LeadInstrument | null;
  readonly chords: readonly { readonly atBeat: number; readonly chord: Chord }[];
}

export type ScoreEvent =
  | {
      readonly kind: 'note';
      readonly instrument: SampledInstrument;
      readonly role: 'lead' | 'backing';
      readonly beat: number;
      readonly durBeat: number;
      readonly midi: number;
      readonly velocity: number;
      readonly slurFrom?: number;
    }
  | {
      readonly kind: 'drum';
      readonly drum: DrumKind;
      readonly role: 'lead' | 'backing';
      readonly beat: number;
      readonly velocity: number;
      readonly midi?: number;
    };
