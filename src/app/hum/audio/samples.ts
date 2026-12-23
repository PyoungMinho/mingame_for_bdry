import type { SampledInstrument } from '@/lib/hum/types';

/**
 * 악기 음원: tonejs-instruments (Nicholaus Brosowsky 정리, CC BY 3.0). 파일은 public/hum/samples 에 있다.
 * 출처를 화면에 적는 것이 사용 조건이다. 원래 녹음의 출처까지 public/hum/samples/CREDITS.txt 에 적어 두었다.
 */
export const SAMPLE_BASE = '/hum/samples';

const FILES: Record<SampledInstrument, { dir: string; notes: readonly string[] }> = {
  piano: { dir: 'piano', notes: ['C2', 'Fs2', 'C3', 'F3', 'A3', 'C4', 'E4', 'G4', 'B4', 'D5', 'Fs5', 'A5', 'C6', 'E6'] },
  cello: { dir: 'cello', notes: ['D2', 'F2', 'A2', 'C3', 'E3', 'G3', 'B3', 'D4', 'F4', 'A4'] },
  violin: { dir: 'violin', notes: ['A3', 'C4', 'E4', 'G4', 'A4', 'C5', 'E5', 'G5', 'A5', 'C6', 'E6', 'G6'] },
  guitar: { dir: 'guitar-acoustic', notes: ['E3', 'G3', 'B3', 'D4', 'F4', 'A4', 'C5', 'D5'] },
  contrabass: { dir: 'contrabass', notes: ['Fs1', 'G1', 'As1', 'C2', 'D2', 'E2', 'Fs2', 'Gs2', 'A2'] },
};

export const SAMPLE_PATHS: readonly string[] = Object.values(FILES).flatMap(({ dir, notes }) => notes.map((n) => `${dir}/${n}.mp3`));

/** 재 보니 이름보다 높거나 낮게 녹음된 샘플(반음 단위). 재생할 때 그만큼 되돌린다 */
const OFF_PITCH: Partial<Record<SampledInstrument, Record<string, number>>> = {
  violin: { C4: -0.08, A4: 0.14, E5: 0.2 },
};

const PC: Record<string, number> = { C: 0, Cs: 1, D: 2, Ds: 3, E: 4, F: 5, Fs: 6, G: 7, Gs: 8, A: 9, As: 10, B: 11 };

export function noteNameToMidi(name: string): number {
  const m = /^([A-G]s?)(\d)$/.exec(name);
  if (!m) throw new Error(`음 이름을 읽을 수 없어요: ${name}`);
  return PC[m[1]!]! + (Number(m[2]) + 1) * 12;
}

export interface Sample {
  readonly name: string;
  /** 실제로 나는 음(소수점 포함) */
  readonly midi: number;
  readonly buffer: AudioBuffer;
  /** 소리가 실제로 시작하는 자리(초). 파일마다 앞에 20~50ms 의 빈 소리가 있다 */
  readonly onset: number;
  /** 활이 다 붙어 제 크기로 울리기 시작하는 자리(초). 뜯거나 치는 악기는 onset 과 같다 */
  readonly body: number;
  /** 샘플끼리 크기를 맞추는 배율 */
  readonly gain: number;
}

/** 녹음마다 시작점과 크기가 제각각이라, 파형을 재서 맞춘다 */
export function measure(d: Float32Array, rate: number, bowed: boolean): { onset: number; body: number; gain: number } {
  const w = Math.max(1, Math.round(rate * 0.005));
  const env: number[] = [];
  for (let i = 0; i + w <= Math.min(d.length, rate * 1.5); i += w) {
    let e = 0;
    for (let j = i; j < i + w; j++) e += d[j]! * d[j]!;
    env.push(Math.sqrt(e / w));
  }
  const peak = Math.max(1e-6, ...env);
  const first = (level: number) => Math.max(0, env.findIndex((v) => v >= level));
  const start = first(peak * 0.08);
  const onset = Math.max(0, start * 0.005 - 0.004);
  // 활로 켜는 악기는 이어지는 소리의 크기로, 치는 악기는 처음 0.4초로 견준다
  const from = Math.floor((onset + (bowed ? 0.3 : 0)) * rate);
  const to = Math.min(d.length, from + Math.floor((bowed ? 1.4 : 0.4) * rate));
  let sum = 0;
  for (let i = from; i < to; i++) sum += d[i]! * d[i]!;
  const rms = Math.sqrt(sum / Math.max(1, to - from));
  const body = bowed ? Math.max(onset, first(rms * 0.7) * 0.005) : onset;
  return { onset, body, gain: Math.min(2.5, Math.max(0.4, 0.18 / Math.max(1e-4, rms))) };
}

const BOWED: readonly SampledInstrument[] = ['cello', 'violin', 'contrabass'];

export type SampleBank = Record<SampledInstrument, readonly Sample[]>;

export const RENDER_RATE = 44100;
type Progress = (done: number, total: number) => void;
let cached: Promise<SampleBank> | null = null;
let watcher: Progress | null = null;

/** 여러 번 불러도 한 번만 받는다. 미리 받아 두던 중에 다시 부르면 진행 상황만 이어서 알려 준다 */
export function loadSamples(onProgress?: Progress): Promise<SampleBank> {
  if (onProgress) watcher = onProgress;
  cached ??= load((d, t) => watcher?.(d, t))
    .catch((e) => {
      cached = null;
      throw e;
    })
    .finally(() => {
      watcher = null;
    });
  return cached;
}

/** 한 번 실패하면 한 번 더 받아 본다. 응답이 없으면 15초에 끊는다 */
async function fetchFile(url: string): Promise<ArrayBuffer> {
  for (let attempt = 0; ; attempt++) {
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), 15_000);
    try {
      const res = await fetch(url, { signal: abort.signal });
      if (!res.ok) throw new Error(String(res.status));
      return await res.arrayBuffer();
    } catch (e) {
      if (attempt >= 1) throw e;
    } finally {
      clearTimeout(timer);
    }
  }
}

/** 이웃 음으로 대신할 수 있으니, 악기마다 이만큼만 받아지면 진행한다 */
const ENOUGH = 0.6;

async function load(onProgress?: Progress): Promise<SampleBank> {
  const decoder = new OfflineAudioContext(1, 1, RENDER_RATE);
  const total = Object.values(FILES).reduce((s, f) => s + f.notes.length, 0);
  let done = 0;
  const entries = await Promise.all(
    (Object.keys(FILES) as SampledInstrument[]).map(async (id) => {
      const { dir, notes } = FILES[id];
      const got = await Promise.all(
        notes.map(async (name): Promise<Sample | null> => {
          try {
            const buffer = await decoder.decodeAudioData(await fetchFile(`${SAMPLE_BASE}/${dir}/${name}.mp3`));
            return {
              name,
              midi: noteNameToMidi(name) + (OFF_PITCH[id]?.[name] ?? 0),
              buffer,
              ...measure(buffer.getChannelData(0), buffer.sampleRate, BOWED.includes(id)),
            };
          } catch {
            return null;
          } finally {
            onProgress?.(++done, total);
          }
        }),
      );
      const list = got.filter((x): x is Sample => x !== null);
      if (list.length < notes.length * ENOUGH) throw new Error('악기 소리를 받지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.');
      return [id, list] as const;
    }),
  );
  return Object.fromEntries(entries) as unknown as SampleBank;
}
