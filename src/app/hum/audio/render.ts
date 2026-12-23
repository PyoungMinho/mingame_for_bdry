import { seeded } from '@/lib/hum/demo';
import { midiToHz } from '@/lib/hum/pitch';
import { SECTION_BEATS, TOTAL_BEATS, beatToSec } from '@/lib/hum/scene';
import type { SampledInstrument, ScoreEvent } from '@/lib/hum/types';
import { RENDER_RATE, type SampleBank } from './samples';

/** 악보 → 소리. 전부 미리 계산해 버퍼 하나로 만든다(재생 중 끊김이 없다) */

interface Voice {
  readonly gain: number;
  readonly pan: number;
  readonly wet: number;
  readonly attack: number;
  readonly release: number;
  readonly bowed: boolean;
}

const VOICE: Record<SampledInstrument, Voice> = {
  piano: { gain: 0.72, pan: -0.12, wet: 0.26, attack: 0.002, release: 0.35, bowed: false },
  cello: { gain: 0.5, pan: 0.22, wet: 0.36, attack: 0.06, release: 0.28, bowed: true },
  violin: { gain: 1.0, pan: -0.2, wet: 0.42, attack: 0.05, release: 0.3, bowed: true },
  guitar: { gain: 0.95, pan: 0.15, wet: 0.24, attack: 0.002, release: 0.22, bowed: false },
  contrabass: { gain: 0.5, pan: 0.04, wet: 0.12, attack: 0.03, release: 0.18, bowed: true },
};

function noiseBuffer(ctx: BaseAudioContext, sec: number, seed: number): AudioBuffer {
  const rnd = seeded(seed);
  const buf = ctx.createBuffer(1, Math.ceil(sec * ctx.sampleRate), ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1;
  return buf;
}

/** 작은 홀 정도의 울림 */
function hall(ctx: BaseAudioContext): AudioBuffer {
  const sec = 2.4;
  const buf = ctx.createBuffer(2, sec * ctx.sampleRate, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const rnd = seeded(71 + ch);
    const d = buf.getChannelData(ch);
    const pre = Math.floor(0.018 * ctx.sampleRate);
    let lp = 0;
    for (let i = pre; i < d.length; i++) {
      const t = (i - pre) / ctx.sampleRate;
      // 뒤로 갈수록 높은 소리가 먼저 사라진다
      const k = 0.55 * Math.exp(-t / 0.7) + 0.06;
      lp += k * (rnd() * 2 - 1 - lp);
      d[i] = lp * Math.exp(-t / 0.42) * Math.min(1, t / 0.012);
    }
  }
  return buf;
}

function drum(ctx: BaseAudioContext, out: AudioNode, noise: AudioBuffer, e: Extract<ScoreEvent, { kind: 'drum' }>, t: number) {
  const v = e.velocity ** 1.4;
  const burst = (type: BiquadFilterType, freq: number, q: number, level: number, attack: number, decay: number, at = t) => {
    const src = ctx.createBufferSource();
    src.buffer = noise;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.value = 0.0001;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, level * v), at + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay);
    src.connect(f).connect(g).connect(out);
    src.start(at, (t * 0.37) % 1.5);
    src.stop(at + attack + decay + 0.02);
  };
  const tone = (from: number, to: number, slide: number, level: number, decay: number) => {
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + slide);
    const g = ctx.createGain();
    g.gain.value = 0.0001;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(level * v, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + decay + 0.02);
  };
  switch (e.drum) {
    case 'kick':
      tone(120, 48, 0.09, 0.5, 0.26);
      break;
    case 'brush':
      burst('bandpass', 2100, 0.7, 0.2, 0.006, 0.17);
      tone(210, 170, 0.05, 0.07, 0.09);
      break;
    case 'hat':
      burst('highpass', 8200, 0.7, 0.07, 0.002, 0.05);
      break;
    case 'shaker':
      burst('bandpass', 6400, 1.1, 0.09, 0.022, 0.06);
      break;
    case 'snap':
      burst('bandpass', 2500, 2.6, 0.32, 0.001, 0.07);
      burst('bandpass', 1500, 4, 0.18, 0.001, 0.05);
      break;
    case 'crash':
      burst('highpass', 4200, 0.4, 0.13, 0.003, 2.2);
      burst('bandpass', 7600, 0.8, 0.09, 0.003, 1.3);
      break;
    case 'swell':
      burst('highpass', 4600, 0.4, 0.14, 1.5, 0.12, Math.max(0, t - 1.5));
      break;
    case 'timpani': {
      const hz = midiToHz(e.midi ?? 41);
      tone(hz * 1.06, hz, 0.05, 0.62, 1.3);
      tone(hz * 1.5, hz * 1.49, 0.05, 0.16, 0.7);
      burst('lowpass', 420, 0.7, 0.3, 0.002, 0.08);
      break;
    }
  }
}

export interface RenderOptions {
  readonly only?: boolean;
  /** 점검용: 고른 소리만 남긴다 */
  readonly filter?: (e: ScoreEvent) => boolean;
  readonly normalize?: boolean;
}

/** 이만큼씩 나눠서 동시에 계산한다. 한 번에 다 하면 아직 울리지 않은 음까지 내내 계산해서 몇 배로 느리다 */
const CHUNK_BEATS = 8;
/** 마지막 음 뒤로 울림이 사라지는 시간 */
const TAIL_SEC = 2.6;

/** 박에 붙인 사람다운 흔들림까지 정해진 이벤트 */
interface Timed {
  readonly e: ScoreEvent;
  readonly t: number;
  readonly touch: number;
}

const startOf = ({ e, t }: Timed) => (e.kind === 'drum' && e.drum === 'swell' ? Math.max(0, t - 1.6) : t);
const endOf = ({ e, t }: Timed) =>
  e.kind === 'drum' ? t + (e.drum === 'crash' ? 2.4 : 1.4) : t + beatToSec(e.beat + e.durBeat) - beatToSec(e.beat) + VOICE[e.instrument].release * 2;

export async function renderScore(score: readonly ScoreEvent[], bank: SampleBank, opts: RenderOptions = {}): Promise<AudioBuffer> {
  const beats = opts.only ? SECTION_BEATS : TOTAL_BEATS;
  const length = Math.ceil((beatToSec(beats) + (opts.only ? 1.6 : 3.5)) * RENDER_RATE);
  const rnd = seeded(9);
  const chunks = new Map<number, Timed[]>();
  for (const e of score) {
    const backing = e.role === 'backing';
    const late = (rnd() - 0.5) * 0.014;
    const touch = 0.92 + rnd() * 0.16;
    if (opts.filter && !opts.filter(e)) continue;
    const k = Math.floor(e.beat / CHUNK_BEATS);
    const item = { e, t: Math.max(0, beatToSec(e.beat) + (backing ? late : 0)), touch: backing ? touch : 1 };
    chunks.set(k, [...(chunks.get(k) ?? []), item]);
  }

  // 여기까지는 더하기만 하는 계산이라 나눠서 해도 결과가 같다
  const ctx = new OfflineAudioContext(2, length, RENDER_RATE);
  const mix = ctx.createBuffer(2, length, RENDER_RATE);
  await Promise.all(
    [...chunks.values()].map(async (items) => {
      const at = Math.floor(Math.min(...items.map(startOf)) * RENDER_RATE);
      const size = Math.min(length - at, Math.ceil((Math.max(...items.map(endOf)) + TAIL_SEC) * RENDER_RATE) - at);
      if (size <= 0) return;
      const part = await renderPart(items, bank, at / RENDER_RATE, size);
      for (let c = 0; c < 2; c++) {
        const from = part.getChannelData(c);
        const to = mix.getChannelData(c);
        for (let i = 0; i < from.length; i++) to[at + i]! += from[i]!;
      }
    }),
  );

  // 크기를 눌러 주는 건 앞뒤 소리에 따라 달라지므로 합친 뒤에 한 번만 한다
  const all = ctx.createBufferSource();
  all.buffer = mix;
  const master = ctx.createDynamicsCompressor();
  master.threshold.value = -16;
  master.ratio.value = 2.5;
  master.attack.value = 0.012;
  master.release.value = 0.22;
  all.connect(master).connect(ctx.destination);
  all.start();
  const buf = await ctx.startRendering();
  if (opts.normalize !== false) finish(buf);
  return buf;
}

function renderPart(items: readonly Timed[], bank: SampleBank, origin: number, size: number): Promise<AudioBuffer> {
  const ctx = new OfflineAudioContext(2, size, RENDER_RATE);
  const room = ctx.createConvolver();
  room.buffer = hall(ctx);
  room.connect(ctx.destination);

  const bus = (gain: number, pan: number, wet: number): AudioNode => {
    const g = ctx.createGain();
    g.gain.value = gain;
    const p = ctx.createStereoPanner();
    p.pan.value = pan;
    const send = ctx.createGain();
    send.gain.value = wet;
    g.connect(p);
    p.connect(ctx.destination);
    p.connect(send).connect(room);
    return g;
  };
  const out = Object.fromEntries(
    (Object.keys(VOICE) as SampledInstrument[]).map((k) => [k, bus(VOICE[k].gain, VOICE[k].pan, VOICE[k].wet)]),
  ) as Record<SampledInstrument, AudioNode>;
  const drums = bus(0.88, 0, 0.14);
  const noise = noiseBuffer(ctx, 2, 5);

  for (const { e, t: absolute, touch } of items) {
    const t = Math.max(0, absolute - origin);
    if (e.kind === 'drum') {
      drum(ctx, drums, noise, e, t);
      continue;
    }
    const v = VOICE[e.instrument];
    const list = bank[e.instrument];
    const s = list.reduce((a, b) => (Math.abs(b.midi - e.midi) < Math.abs(a.midi - e.midi) ? b : a));
    const rate = 2 ** ((e.midi - s.midi) / 12);
    const dur = beatToSec(e.beat + e.durBeat) - beatToSec(e.beat);
    const g = ctx.createGain();
    const level = s.gain * e.velocity ** 1.5 * touch;
    const slurred = v.bowed && e.slurFrom !== undefined;
    // 새로 긋는 음은 소리가 붙기 직전부터, 활을 떼지 않고 이어 켠 음은 다 붙은 자리부터 쓴다
    const skip = slurred ? s.body + 0.04 : v.bowed ? Math.max(s.onset, s.body - 0.07) : s.onset;
    const end = t + dur;
    // 시작값을 0으로 두지 않으면, 시작 시각이 샘플 사이에 걸릴 때 첫 샘플이 최대 크기로 새어 "틱" 소리가 난다
    g.gain.value = 0;
    g.gain.setValueAtTime(0, t);
    if (v.bowed) {
      const attack = slurred ? 0.03 : v.attack;
      g.gain.linearRampToValueAtTime(level * 0.85, t + attack);
      g.gain.linearRampToValueAtTime(level, t + Math.max(attack + 0.01, dur * 0.4));
      g.gain.linearRampToValueAtTime(level * 0.82, end);
    } else {
      g.gain.linearRampToValueAtTime(level, t + v.attack);
      g.gain.setValueAtTime(level, Math.max(t + v.attack, end));
    }
    g.gain.setTargetAtTime(0, end, v.release / 3);
    g.connect(out[e.instrument]);

    const stopAt = end + v.release * 2;
    /** 샘플 한 번으로 낼 수 있는 길이. 끝의 줄어드는 부분은 쓰지 않는다 */
    const once = (from: number) => (s.buffer.duration - from - 0.35) / rate;
    const CROSS = 0.35;
    let at = t;
    let from = skip;
    for (;;) {
      const src = ctx.createBufferSource();
      src.buffer = s.buffer;
      src.playbackRate.setValueAtTime(rate, at);
      if (at === t && slurred) {
        const slide = Math.max(-3, Math.min(3, e.slurFrom! - e.midi));
        src.playbackRate.setValueAtTime(rate * 2 ** (slide / 12), t);
        src.playbackRate.exponentialRampToValueAtTime(rate, t + 0.07);
      }
      const until = at + once(from);
      const more = v.bowed && until < stopAt;
      const fade = ctx.createGain();
      fade.gain.value = at === t ? 1 : 0;
      fade.gain.setValueAtTime(fade.gain.value, at);
      if (at !== t) fade.gain.linearRampToValueAtTime(1, at + CROSS);
      if (more) {
        fade.gain.setValueAtTime(1, until - CROSS);
        fade.gain.linearRampToValueAtTime(0, until);
      }
      src.connect(fade).connect(g);
      src.start(at, from);
      src.stop(more ? until : stopAt);
      if (!more) break;
      // 긴 음은 샘플 가운데부터 다시 겹쳐 이어 붙인다
      at = until - CROSS;
      from = Math.min(0.6, s.buffer.duration * 0.25);
    }
  }

  return ctx.startRendering();
}

/**
 * 마무리: 폰 스피커에서도 작지 않게 키우고, 넘치는 봉우리만 부드럽게 눌러 찌그러짐을 막는다.
 * 가장 큰 2초의 평균 크기를 기준으로 삼아, 조용한 장면은 조용한 채로 둔다.
 */
function finish(buf: AudioBuffer) {
  const chans = Array.from({ length: buf.numberOfChannels }, (_, c) => buf.getChannelData(c));
  const block = Math.floor(buf.sampleRate * 2);
  let loudest = 0;
  for (let i = 0; i + block <= buf.length; i += block >> 1) {
    let sum = 0;
    for (const d of chans) for (let k = i; k < i + block; k += 4) sum += d[k]! * d[k]!;
    loudest = Math.max(loudest, Math.sqrt((sum * 4) / (block * chans.length)));
  }
  if (loudest < 1e-5) return;
  const gain = 0.2 / loudest;
  const KNEE = 0.72;
  const ROOM = 0.24;
  for (const d of chans) {
    for (let i = 0; i < d.length; i++) {
      const x = d[i]! * gain;
      const a = Math.abs(x);
      d[i] = a <= KNEE ? x : Math.sign(x) * (KNEE + ROOM * Math.tanh((a - KNEE) / ROOM));
    }
  }
}
