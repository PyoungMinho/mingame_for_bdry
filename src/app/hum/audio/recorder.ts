import { BEATS_PER_BAR, SECTION_BEATS, SECTION_SEC, SEC_PER_BEAT } from '@/lib/hum/scene';

/**
 * 마이크 녹음. 재생과 같은 AudioContext 시계로 받아서, 부른 시각이 박자와 바로 맞는다.
 * 콧노래처럼 길게 이어지는 소리는 브라우저의 잡음 제거가 지워 버리므로 보정 기능을 전부 끈다.
 */

const WORKLET = `
registerProcessor('hum-tap', class extends AudioWorkletProcessor {
  process(inputs) {
    const ch = inputs[0] && inputs[0][0];
    if (ch) this.port.postMessage({ at: currentTime, data: ch.slice(0) });
    return true;
  }
});`;

/** 같은 이름을 두 번 등록하면 오류가 나서, 등록을 마친 컨텍스트를 기억해 둔다 */
const ready = new WeakSet<AudioContext>();

export interface Mic {
  readonly stream: MediaStream;
  readonly node: AudioWorkletNode;
  /** 장치가 빠지거나 권한이 풀리면 false */
  alive(): boolean;
  close(): void;
}

/** 아이폰: 마이크를 쓸 때는 통화용, 듣기만 할 때는 음악용 소리로 바꾼다(무음 스위치와 상관없이 크게 들린다) */
export function audioMode(type: 'play-and-record' | 'playback') {
  const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
  if (!session) return;
  try {
    session.type = type;
  } catch {
    /* 지원하지 않는 값이면 그대로 둔다 */
  }
}

export function micErrorMessage(e: unknown): string | null {
  if (!(e instanceof DOMException)) return null;
  switch (e.name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return '마이크를 쓸 수 없어요. 브라우저 설정에서 마이크를 허용하고 다시 눌러 주세요. 카카오톡 같은 앱 안에서 열었다면 사파리나 크롬으로 열어 주세요.';
    case 'NotFoundError':
    case 'OverconstrainedError':
      return '연결된 마이크가 없어요. 마이크를 연결하고 다시 눌러 주세요.';
    case 'NotReadableError':
    case 'AbortError':
      return '다른 앱이 마이크를 쓰고 있는 것 같아요. 그 앱을 닫고 다시 눌러 주세요.';
    default:
      return null;
  }
}

export async function openMic(ctx: AudioContext): Promise<Mic> {
  if (!navigator.mediaDevices?.getUserMedia || !ctx.audioWorklet) {
    throw new Error('이 브라우저에서는 녹음할 수 없어요. 카카오톡 같은 앱 안에서 열었다면 사파리나 크롬으로 열어 주세요.');
  }
  audioMode('play-and-record');
  let stream: MediaStream | null = null;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 },
    });
    if (!ready.has(ctx)) {
      const url = URL.createObjectURL(new Blob([WORKLET], { type: 'text/javascript' }));
      try {
        await ctx.audioWorklet.addModule(url);
        ready.add(ctx);
      } finally {
        URL.revokeObjectURL(url);
      }
    }
    return connect(ctx, stream);
  } catch (e) {
    stream?.getTracks().forEach((t) => t.stop());
    audioMode('playback');
    throw e;
  }
}

function connect(ctx: AudioContext, stream: MediaStream): Mic {
  const src = ctx.createMediaStreamSource(stream);
  const node = new AudioWorkletNode(ctx, 'hum-tap', { numberOfInputs: 1, numberOfOutputs: 1 });
  const mute = ctx.createGain();
  mute.gain.value = 0;
  src.connect(node).connect(mute).connect(ctx.destination);
  return {
    stream,
    node,
    alive: () => stream.getAudioTracks().some((t) => t.readyState === 'live'),
    close() {
      node.port.onmessage = null;
      src.disconnect();
      node.disconnect();
      mute.disconnect();
      stream.getTracks().forEach((t) => t.stop());
      audioMode('playback');
    },
  };
}

/** 화면을 나갔다 오거나 전화가 오면 소리 장치가 멈춰 있다. 깨워 보고 안 되면 알려 준다 */
export async function wake(ctx: AudioContext): Promise<void> {
  if (ctx.state === 'running') return;
  await Promise.race([ctx.resume().catch(() => {}), new Promise((r) => setTimeout(r, 1500))]);
  if ((ctx.state as string) !== 'running') throw new Error('소리 장치가 멈춰 있어요. 화면을 새로고침하고 다시 해 주세요.');
}

function tick(ctx: AudioContext, at: number, strong: boolean, level: number, out: AudioNode) {
  // 콧노래 음역과 겹치지 않는 짧고 높은 소리라, 스피커로 새어 들어가도 음으로 잡히지 않는다
  const o = ctx.createOscillator();
  o.frequency.value = strong ? 3200 : 2500;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(level, at + 0.001);
  g.gain.exponentialRampToValueAtTime(0.0001, at + 0.025);
  o.connect(g).connect(out);
  o.start(at);
  o.stop(at + 0.03);
}

export interface RecordHandle {
  /** 1박이 시작하는 시각(ctx 기준) */
  readonly startAt: number;
  readonly done: Promise<Float32Array>;
  cancel(): void;
}

/** 한 마디를 세고 나서 네 마디를 녹음한다. 돌려주는 소리는 1박에서 시작한다 */
export function recordSection(
  ctx: AudioContext,
  mic: Mic,
  opts: { backing: AudioBuffer | null; onChunk?: (chunk: Float32Array, atSec: number) => void },
): RecordHandle {
  const out = ctx.createGain();
  out.connect(ctx.destination);
  const countAt = ctx.currentTime + 0.25;
  const startAt = countAt + BEATS_PER_BAR * SEC_PER_BEAT;
  for (let b = 0; b < BEATS_PER_BAR; b++) tick(ctx, countAt + b * SEC_PER_BEAT, b === 0, 0.35, out);
  let guide: AudioBufferSourceNode | null = null;
  if (opts.backing) {
    guide = ctx.createBufferSource();
    guide.buffer = opts.backing;
    const g = ctx.createGain();
    g.gain.value = 0.6;
    guide.connect(g).connect(out);
    guide.start(startAt);
    guide.stop(startAt + SECTION_SEC + 0.1);
  } else {
    for (let b = 0; b < SECTION_BEATS; b++) tick(ctx, startAt + b * SEC_PER_BEAT, b % 4 === 0, 0.1, out);
  }
  // 들리는 데 걸린 시간 + 마이크로 들어오는 데 걸린 시간만큼 늦게 도착한다
  const latency = (ctx.outputLatency || ctx.baseLatency || 0.01) + 0.02;
  const from = startAt + latency;
  const pcm = new Float32Array(Math.ceil((SECTION_SEC + 0.3) * ctx.sampleRate));

  let stop = () => {};
  const done = new Promise<Float32Array>((resolve, reject) => {
    let filled = 0;
    const tracks = mic.stream.getAudioTracks();
    const finish = () => {
      mic.node.port.onmessage = null;
      clearTimeout(guard);
      tracks.forEach((t) => t.removeEventListener('ended', lost));
      ctx.removeEventListener('statechange', interrupted);
      try {
        guide?.stop();
      } catch {
        /* 이미 멈춤 */
      }
      out.disconnect();
    };
    const fail = (message: string) => {
      finish();
      reject(new Error(message));
    };
    const lost = () => fail('마이크 연결이 끊겼어요. 다시 연결하고 처음부터 불러 주세요.');
    const interrupted = () => {
      if (ctx.state !== 'running') fail('녹음이 중간에 끊겼어요. 다시 불러 주세요.');
    };
    const guard = setTimeout(
      () => fail('마이크 소리가 들어오지 않아요. 마이크 연결을 확인해 주세요.'),
      (startAt - ctx.currentTime + SECTION_SEC + 3) * 1000,
    );
    tracks.forEach((t) => t.addEventListener('ended', lost));
    ctx.addEventListener('statechange', interrupted);
    mic.node.port.onmessage = (ev: MessageEvent<{ at: number; data: Float32Array }>) => {
      const { at, data } = ev.data;
      const offset = Math.round((at - from) * ctx.sampleRate);
      for (let i = 0; i < data.length; i++) {
        const k = offset + i;
        if (k >= 0 && k < pcm.length) {
          pcm[k] = data[i]!;
          filled++;
        }
      }
      opts.onChunk?.(data, at - from);
      if (offset >= pcm.length) {
        if (filled < pcm.length * 0.97) {
          fail('녹음이 중간에 끊겼어요. 다시 불러 주세요.');
          return;
        }
        finish();
        resolve(pcm);
      }
    };
    stop = () => {
      finish();
      reject(new DOMException('취소', 'AbortError'));
    };
  });
  return { startAt, done, cancel: () => stop() };
}
