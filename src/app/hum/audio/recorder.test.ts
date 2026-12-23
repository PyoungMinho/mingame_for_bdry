/**
 * 마이크 녹음 — 가짜 소리 장치에 마이크 조각을 직접 넣어 본다. 어떻게 끝나든 타이머와 리스너가 남지 않아야 한다.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SECTION_SEC, SEC_PER_BEAT } from '@/lib/hum/scene';
import { FakeAudioContext, FakeBuffer, getUserMedia, installAudio, liveMics, mics, pump } from '../testkit';
import { micErrorMessage, openMic, recordSection, wake, type Mic } from './recorder';

const COUNT_SEC = 4 * SEC_PER_BEAT;
/** 녹음 버튼을 누르고 끝날 때까지보다 조금 긴 시간 */
const WHOLE = 0.25 + COUNT_SEC + SECTION_SEC + 1;

let ctx: FakeAudioContext;
const real = () => ctx as unknown as AudioContext;
const session = { type: 'auto' };

beforeEach(() => {
  vi.useFakeTimers();
  session.type = 'auto';
  installAudio({ audioSession: session });
  ctx = new FakeAudioContext();
  ctx.state = 'running';
});
afterEach(() => {
  vi.unstubAllGlobals();
});

async function setup(opts: Partial<Parameters<typeof recordSection>[2]> = {}) {
  const mic = await openMic(real());
  const h = recordSection(real(), mic, { backing: null, ...opts });
  const ended = vi.fn();
  // 실패를 바로 받아 두지 않으면 '처리하지 않은 거부'가 된다
  const result = h.done.then((pcm) => pcm, (e: Error) => e).finally(ended);
  return { mic, h, result, ended };
}

/** 끝난 뒤 남은 것이 없는지 */
function expectClean(mic: Mic) {
  expect(vi.getTimerCount(), '남은 타이머').toBe(0);
  expect(ctx.listeners, '소리 장치에 남은 리스너').toBe(0);
  expect(mics.map((s) => s.track.listeners), '마이크에 남은 리스너').toEqual(mics.map(() => 0));
  expect(mic.node.port.onmessage, '조각 받는 곳').toBeNull();
}

describe('네 마디 녹음', () => {
  it('한 마디를 센 뒤 네 마디를 다 받으면, 1박에서 시작하는 소리를 돌려준다', async () => {
    ctx.outputLatency = 0.1;
    const { mic, h, result } = await setup();
    expect(h.startAt).toBeCloseTo(ctx.currentTime + 0.25 + COUNT_SEC, 6);
    // 조각의 값에 시각을 적어 두면, 돌려받은 소리가 몇 초부터인지 알 수 있다
    pump(ctx, WHOLE, { sample: (t) => t });
    const pcm = (await result) as Float32Array;
    expect(pcm).toBeInstanceOf(Float32Array);
    expect(pcm.length).toBe(Math.ceil((SECTION_SEC + 0.3) * ctx.sampleRate));
    const from = h.startAt + 0.1 + 0.02;
    expect(pcm[0]).toBeCloseTo(from, 3);
    expect(pcm[pcm.length - 1]).toBeCloseTo(from + (pcm.length - 1) / ctx.sampleRate, 3);
    expectClean(mic);
  });

  it('부른 시각은 1박을 0초로 해서 알려 준다', async () => {
    const at: number[] = [];
    const { h, result } = await setup({ onChunk: (_, sec) => at.push(sec) });
    const begin = ctx.currentTime;
    pump(ctx, WHOLE);
    await result;
    expect(at[0]).toBeCloseTo(begin - h.startAt - 0.03, 6);
    expect(at.filter((s) => s >= 0).length).toBeGreaterThan(100);
  });

  it('반주가 없으면 박자 소리만, 있으면 반주를 1박에 맞춰 튼다', async () => {
    const plain = await setup();
    expect([ctx.ticks.length, ctx.sources.length]).toEqual([4 + 16, 0]);
    expect(ctx.ticks[4]!.startAt).toBeCloseTo(plain.h.startAt, 6);
    plain.h.cancel();

    const backed = await setup({ backing: new FakeBuffer(2, 100, 44100) as unknown as AudioBuffer });
    expect([ctx.ticks.length, ctx.sources.length]).toEqual([20 + 4, 1]);
    expect(ctx.sources[0]!.startAt).toBeCloseTo(backed.h.startAt, 6);
    backed.h.cancel();
    expect(ctx.sources[0]!.on).toBe(false);
  });

  it('조각이 0.6초어치 비면 조용히 넘기지 않고 끊겼다고 알려 준다', async () => {
    const { mic, h, result } = await setup();
    pump(ctx, WHOLE, { drop: (t) => t > h.startAt + 4 && t < h.startAt + 4.6 });
    expect((await result) as Error).toMatchObject({ message: '녹음이 중간에 끊겼어요. 다시 불러 주세요.' });
    expectClean(mic);
  });

  it('조각이 0.2초쯤 빠진 건 그대로 쓴다', async () => {
    const { mic, h, result } = await setup();
    pump(ctx, WHOLE, { drop: (t) => t > h.startAt + 4 && t < h.startAt + 4.2 });
    expect(await result).toBeInstanceOf(Float32Array);
    expectClean(mic);
  });

  it('녹음 중에 마이크가 빠지면 끝까지 기다리지 않고 바로 알려 준다', async () => {
    const { mic, result, ended } = await setup();
    pump(ctx, 6);
    await vi.advanceTimersByTimeAsync(0);
    expect(ended).not.toHaveBeenCalled();
    mics[0]!.track.unplug();
    await vi.advanceTimersByTimeAsync(0);
    expect(ended).toHaveBeenCalled();
    expect(((await result) as Error).message).toContain('마이크 연결이 끊겼어요');
    expect(mic.alive()).toBe(false);
    expectClean(mic);
  });

  it.each(['suspended', 'interrupted', 'closed'])('소리 장치가 %s 로 바뀌면 바로 멈춘다', async (state) => {
    const { mic, result } = await setup();
    pump(ctx, 6);
    ctx.turn(state);
    expect((await result) as Error).toMatchObject({ message: '녹음이 중간에 끊겼어요. 다시 불러 주세요.' });
    expectClean(mic);
  });

  it('조각이 하나도 안 들어오면, 다 부를 시간이 지난 뒤 3초 안에 알려 준다', async () => {
    const { mic, h, result, ended } = await setup();
    const limit = (h.startAt - ctx.currentTime + SECTION_SEC) * 1000;
    await vi.advanceTimersByTimeAsync(limit);
    expect(ended).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(3001);
    expect(ended).toHaveBeenCalled();
    expect(((await result) as Error).message).toContain('마이크 소리가 들어오지 않아요');
    expectClean(mic);
  });

  it.each([
    ['세는 중에', 1],
    ['부르는 중에', 8],
  ])('%s 멈추면 취소로 끝나고 아무것도 남지 않는다', async (_, sec) => {
    const { mic, h, result } = await setup();
    pump(ctx, sec);
    h.cancel();
    expect((await result) as Error).toMatchObject({ name: 'AbortError', message: '취소' });
    expectClean(mic);
    // 두 번 멈추거나, 멈춘 뒤에 조각이 늦게 와도 괜찮다
    h.cancel();
    pump(ctx, WHOLE);
    expectClean(mic);
  });

  it('같은 마이크로 이어서 녹음해도 앞 녹음의 리스너가 쌓이지 않는다', async () => {
    const mic = await openMic(real());
    for (let i = 0; i < 5; i++) {
      const h = recordSection(real(), mic, { backing: null });
      const end = h.done.catch(() => 'cancelled');
      expect([ctx.listeners, mics[0]!.track.listeners, vi.getTimerCount()]).toEqual([1, 1, 1]);
      h.cancel();
      expect(await end).toBe('cancelled');
      expectClean(mic);
    }
  });
});

describe('마이크 열고 닫기', () => {
  it('목소리 보정을 모두 끄고 열고, 닫으면 트랙이 멈춘다', async () => {
    const mic = await openMic(real());
    expect(getUserMedia).toHaveBeenCalledWith({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 },
    });
    expect([mic.alive(), session.type]).toEqual([true, 'play-and-record']);
    mic.close();
    expect([mic.alive(), liveMics(), session.type]).toEqual([false, 0, 'playback']);
  });

  it('녹음 준비가 실패하면 이미 켜진 마이크를 끈다', async () => {
    ctx.audioWorklet.addModule.mockRejectedValueOnce(new Error('실패'));
    await expect(openMic(real())).rejects.toThrow('실패');
    expect([mics.length, liveMics(), session.type]).toEqual([1, 0, 'playback']);
    // 그다음에는 다시 된다
    await openMic(real());
    expect(liveMics()).toBe(1);
  });

  it('두 번째부터는 녹음 장치를 다시 등록하지 않는다', async () => {
    (await openMic(real())).close();
    await openMic(real());
    expect(ctx.audioWorklet.addModule).toHaveBeenCalledTimes(1);
  });

  it('녹음을 지원하지 않는 브라우저에는 다른 브라우저를 안내한다', async () => {
    vi.stubGlobal('navigator', {});
    await expect(openMic(real())).rejects.toThrow('사파리나 크롬');
  });
});

describe('마이크 오류 안내', () => {
  const say = (name: string) => micErrorMessage(new DOMException('english message', name));
  it('거부, 없음, 사용 중을 서로 다르게 알려 준다', () => {
    expect(say('NotAllowedError')).toContain('허용');
    expect(say('NotFoundError')).toContain('연결된 마이크가 없어요');
    expect(say('NotReadableError')).toContain('다른 앱');
    expect(new Set([say('NotAllowedError'), say('NotFoundError'), say('NotReadableError')]).size).toBe(3);
    expect(say('SecurityError')).toBe(say('NotAllowedError'));
    expect(say('OverconstrainedError')).toBe(say('NotFoundError'));
    expect(say('AbortError')).toBe(say('NotReadableError'));
  });
  it('마이크 오류가 아니면 null 을 돌려줘 다른 안내를 쓰게 한다', () => {
    expect(micErrorMessage(new Error('x'))).toBeNull();
    expect(micErrorMessage('x')).toBeNull();
    expect(say('SyntaxError')).toBeNull();
  });
});

describe('소리 장치 깨우기', () => {
  it('돌고 있으면 건드리지 않고, 멈춰 있으면 깨운다', async () => {
    await wake(real());
    expect(ctx.resumes).toBe(0);
    ctx.state = 'suspended';
    await wake(real());
    expect([ctx.resumes, ctx.state]).toEqual([1, 'running']);
  });
  it('1.5초 안에 깨지 않으면 새로고침을 안내한다', async () => {
    ctx.state = 'suspended';
    ctx.resume = () => new Promise(() => {});
    const failed = expect(wake(real())).rejects.toThrow('새로고침');
    await vi.advanceTimersByTimeAsync(1500);
    await failed;
  });
});
