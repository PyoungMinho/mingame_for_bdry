/**
 * /hum 테스트 도구 — 가짜 소리 장치·마이크·canvas.
 * 소리 장치의 시계(currentTime)는 저절로 가지 않는다. pump() 로 돌린 만큼만 가고, 그만큼 마이크 조각이 들어온다.
 * 테스트에서만 쓴다(제품 코드는 import 하지 않는다).
 */
import { vi } from 'vitest';

type Fn = (e: { type: string }) => void;

/** 남은 리스너 수를 셀 수 있는 EventTarget */
class Emitter {
  private readonly map = new Map<string, Set<Fn>>();
  addEventListener(type: string, fn: Fn) {
    this.map.set(type, (this.map.get(type) ?? new Set()).add(fn));
  }
  removeEventListener(type: string, fn: Fn) {
    this.map.get(type)?.delete(fn);
  }
  emit(type: string) {
    for (const fn of [...(this.map.get(type) ?? [])]) fn({ type });
  }
  get listeners(): number {
    return [...this.map.values()].reduce((s, l) => s + l.size, 0);
  }
}

class FakeParam {
  value = 1;
  setValueAtTime(v: number) {
    this.value = v;
    return this;
  }
  linearRampToValueAtTime() {
    return this;
  }
  exponentialRampToValueAtTime() {
    return this;
  }
}

export class FakeNode {
  outputs: FakeNode[] = [];
  readonly gain = new FakeParam();
  readonly frequency = new FakeParam();
  connect<T extends FakeNode>(next: T): T {
    this.outputs.push(next);
    return next;
  }
  disconnect() {
    this.outputs = [];
  }
}

export class FakeBuffer {
  private readonly data: Float32Array[];
  constructor(
    readonly numberOfChannels: number,
    readonly length: number,
    readonly sampleRate: number,
  ) {
    this.data = Array.from({ length: numberOfChannels }, () => new Float32Array(length));
  }
  get duration() {
    return this.length / this.sampleRate;
  }
  getChannelData(c: number) {
    return this.data[c]!;
  }
}

/** 재생 한 번(악기 소리, 박자 소리) */
export class FakeSource extends FakeNode {
  buffer: FakeBuffer | null = null;
  onended: (() => void) | null = null;
  startAt: number | null = null;
  stopAt: number | null = null;
  offset = 0;
  constructor(private readonly ctx: FakeAudioContext) {
    super();
  }
  start(when = 0, offset = 0) {
    if (this.startAt !== null) throw new Error('같은 소리를 두 번 시작했다');
    this.startAt = when;
    this.offset = offset;
  }
  stop(when?: number) {
    if (this.startAt === null) throw new Error('시작하지 않은 소리를 멈췄다');
    this.stopAt = when ?? this.ctx.currentTime;
  }
  /** 예약돼 있거나 울리는 중 */
  get on() {
    return this.startAt !== null && (this.stopAt === null || this.stopAt > this.ctx.currentTime);
  }
}

export class FakeWorkletNode extends FakeNode {
  readonly port: { onmessage: ((ev: { data: { at: number; data: Float32Array } }) => void) | null } = { onmessage: null };
  constructor(ctx: FakeAudioContext) {
    super();
    ctx.taps.push(this);
  }
}

export class FakeAudioContext extends Emitter {
  static all: FakeAudioContext[] = [];
  currentTime = 5;
  /** 계산이 가볍게 실제보다 낮춰 둔다 */
  readonly sampleRate = 8000;
  readonly baseLatency = 0.01;
  outputLatency = 0;
  /** 브라우저처럼 멈춘 채로 만들어지고 resume 해야 돈다 */
  state: string = 'suspended';
  resumes = 0;
  /** true 면 깨워도 돌지 않는다 */
  stuck = false;
  readonly destination = new FakeNode();
  readonly taps: FakeWorkletNode[] = [];
  readonly sources: FakeSource[] = [];
  readonly ticks: FakeSource[] = [];
  readonly gains: FakeNode[] = [];
  readonly audioWorklet = { addModule: vi.fn(async (): Promise<void> => {}) };

  constructor() {
    super();
    FakeAudioContext.all.push(this);
  }
  async resume() {
    this.resumes++;
    if (!this.stuck) this.turn('running');
  }
  async close() {
    this.turn('closed');
  }
  /** 전화가 오거나 화면을 나가면 상태가 바뀐다 */
  turn(state: string) {
    if (this.state === state) return;
    this.state = state;
    this.emit('statechange');
  }
  createMediaStreamSource() {
    return new FakeNode();
  }
  createGain() {
    const g = new FakeNode();
    this.gains.push(g);
    return g;
  }
  createOscillator() {
    const s = new FakeSource(this);
    this.ticks.push(s);
    return s;
  }
  createBufferSource() {
    const s = new FakeSource(this);
    this.sources.push(s);
    return s;
  }
  createBuffer(channels: number, length: number, rate: number) {
    return new FakeBuffer(channels, length, rate);
  }
}

/** 악기 파일을 풀 때만 쓴다 */
class FakeOffline {
  async decodeAudioData() {
    return new FakeBuffer(1, 400, 8000);
  }
}

export class FakeTrack extends Emitter {
  readyState: 'live' | 'ended' = 'live';
  stops = 0;
  stop() {
    this.stops++;
    this.readyState = 'ended';
  }
  /** 이어폰을 뽑거나 권한을 거둔 것 */
  unplug() {
    this.readyState = 'ended';
    this.emit('ended');
  }
}

export class FakeStream {
  readonly track = new FakeTrack();
  getTracks() {
    return [this.track];
  }
  getAudioTracks() {
    return [this.track];
  }
}

/** 지금까지 열린 마이크. ask 를 바꾸면 거부·대기를 흉내 낸다 */
export const mics: FakeStream[] = [];
export const getUserMedia = vi.fn(async (): Promise<FakeStream> => openStream());
export function openStream(): FakeStream {
  const s = new FakeStream();
  mics.push(s);
  return s;
}
export const liveMics = () => mics.filter((s) => s.track.readyState === 'live').length;

/** 전역을 가짜로 바꾼다. 되돌리는 건 vi.unstubAllGlobals */
export function installAudio(nav: Record<string, unknown> = {}) {
  FakeAudioContext.all = [];
  mics.length = 0;
  getUserMedia.mockReset();
  getUserMedia.mockImplementation(async () => openStream());
  vi.stubGlobal('AudioContext', FakeAudioContext);
  vi.stubGlobal('OfflineAudioContext', FakeOffline);
  vi.stubGlobal('AudioWorkletNode', FakeWorkletNode);
  vi.stubGlobal('navigator', { mediaDevices: { getUserMedia }, ...nav });
  // jsdom 에는 없다
  URL.createObjectURL ??= () => 'blob:test';
  URL.revokeObjectURL ??= () => {};
}

/** 시계를 sec 만큼 돌리며 마이크 조각을 보낸다. drop 이 true 인 조각은 잃어버린다 */
export function pump(
  ctx: FakeAudioContext,
  sec: number,
  opts: { chunk?: number; sample?: (t: number) => number; drop?: (t: number) => boolean } = {},
) {
  const { chunk = 128, sample = () => 0.1, drop = () => false } = opts;
  const end = ctx.currentTime + sec;
  while (ctx.currentTime < end - 1e-9) {
    const at = ctx.currentTime;
    const n = Math.min(chunk, Math.max(1, Math.round((end - at) * ctx.sampleRate)));
    ctx.currentTime = at + n / ctx.sampleRate;
    if (drop(at)) continue;
    const data = Float32Array.from({ length: n }, (_, i) => sample(at + i / ctx.sampleRate));
    for (const tap of ctx.taps) tap.port.onmessage?.({ data: { at, data } });
  }
}

/** jsdom 에는 canvas 가 없다. 그린 것의 이름만 적어 둔다 */
export function installCanvas(opts: { roundRect: boolean } = { roundRect: true }): string[] {
  const log: string[] = [];
  const names = ['setTransform', 'clearRect', 'fillRect', 'beginPath', 'rect', 'arc', 'fill', ...(opts.roundRect ? ['roundRect'] : [])];
  const g = Object.fromEntries(names.map((n) => [n, () => void log.push(n)]));
  HTMLCanvasElement.prototype.getContext = (() => g) as unknown as HTMLCanvasElement['getContext'];
  return log;
}
