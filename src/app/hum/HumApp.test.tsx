// @vitest-environment jsdom
/**
 * /hum 화면 흐름(테스트 설계서 B 표, C-01~C-21).
 * 소리 장치·마이크·canvas 는 가짜, 화면과 녹음(recorder.ts)과 음 맞추기는 진짜로 돌린다.
 * 음 읽기(analyzeHum)와 편곡 소리 만들기(renderScore)는 무거워서 정해 둔 값을 돌려준다.
 * 악기 소리 받기는 C-01~03 에서만 진짜 samples.ts 를 쓴다.
 */
import { StrictMode } from 'react';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import { buildScore } from '@/lib/hum/arrange';
import { analyzeHum, detectOnce } from '@/lib/hum/pitch';
import { LEAD_SECTIONS, SITUATION } from '@/lib/hum/scene';
import type { Analysis, Melody } from '@/lib/hum/types';
import { HumApp } from './HumApp';
import { metadata } from './page';
import { openMic, recordSection } from './audio/recorder';
import { renderScore } from './audio/render';
import { loadSamples, type SampleBank } from './audio/samples';
import { FakeAudioContext, FakeBuffer, FakeStream, getUserMedia, installAudio, installCanvas, liveMics, mics, openStream, pump } from './testkit';

vi.mock('./audio/recorder', async (original) => {
  const real = await original<typeof import('./audio/recorder')>();
  return { ...real, openMic: vi.fn(real.openMic), recordSection: vi.fn(real.recordSection) };
});
vi.mock('./audio/render', () => ({ renderScore: vi.fn() }));
vi.mock('./audio/samples', async (original) => ({ ...(await original<typeof import('./audio/samples')>()), loadSamples: vi.fn() }));
vi.mock('@/lib/hum/pitch', async (original) => ({
  ...(await original<typeof import('@/lib/hum/pitch')>()),
  analyzeHum: vi.fn(),
  detectOnce: vi.fn(),
}));
vi.mock('@/lib/hum/demo', async (original) => ({
  ...(await original<typeof import('@/lib/hum/demo')>()),
  renderDemo: () => new Float32Array(8),
}));
vi.mock('@/lib/hum/arrange', async (original) => {
  const real = await original<typeof import('@/lib/hum/arrange')>();
  return { ...real, buildScore: vi.fn(real.buildScore) };
});

const BANK = {} as SampleBank;
const KOREAN_ONLY = /^[^A-Za-z]*$/;

/** 네 음짜리 콧노래. 부를 때마다 음높이가 달라서 어느 녹음인지 구분된다 */
let sung = 0;
function hum(): Analysis {
  const pitch = 57 + (sung++ % 8);
  return {
    track: { hopSec: 0.01, midi: Float32Array.of(pitch, NaN, pitch), rms: Float32Array.of(0.1, 0, 0.1) },
    notes: [0, 1, 2, 3].map((i) => ({ startSec: 1.6 + i * 1.58, endSec: 2.9 + i * 1.58, pitch: pitch + i, level: 0.8 })),
    hits: [{ timeSec: 11.05, level: 0.9 }],
  };
}
const SILENT: Analysis = { track: { hopSec: 0.01, midi: new Float32Array(), rms: new Float32Array() }, notes: [], hits: [] };

/** 화면이 뱉은 경고·오류. 모든 테스트가 끝날 때 비어 있어야 한다 */
let consoleErrors: string[] = [];
let drawn: string[] = [];
/** 화면을 다시 그리는 간격. 그리기가 테스트 시간의 대부분이라 평소에는 듬성듬성 그린다 */
let frameMs = 100;

beforeEach(() => {
  vi.useFakeTimers();
  frameMs = 100;
  vi.stubGlobal('requestAnimationFrame', (fn: () => void) => setTimeout(fn, frameMs));
  vi.stubGlobal('cancelAnimationFrame', (id: number) => clearTimeout(id));
  installAudio({ userAgent: 'test' });
  drawn = installCanvas();
  sung = 0;
  consoleErrors = [];
  vi.spyOn(console, 'error').mockImplementation((...a) => void consoleErrors.push(a.map(String).join(' ')));
  vi.stubGlobal('confirm', vi.fn(() => true));
  vi.mocked(openMic).mockClear();
  vi.mocked(recordSection).mockClear();
  vi.mocked(buildScore).mockClear();
  vi.mocked(analyzeHum).mockReset().mockImplementation(hum);
  vi.mocked(detectOnce).mockReset().mockReturnValue(60);
  vi.mocked(loadSamples).mockReset().mockResolvedValue(BANK);
  vi.mocked(renderScore)
    .mockReset()
    .mockImplementation(async () => new FakeBuffer(2, 100, 8000) as unknown as AudioBuffer);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  expect(consoleErrors).toEqual([]);
});

/* ── 조작 ── */

const buttons = () => [...document.querySelectorAll('button')];
const find = (name: string) => buttons().filter((b) => b.textContent!.trim() === name);
const has = (name: string) => find(name).length > 0;
function button(name: string, nth = 0): HTMLButtonElement {
  const b = find(name)[nth];
  if (!b) throw new Error(`「${name}」 버튼이 없다. 지금 있는 버튼: ${buttons().map((x) => x.textContent!.trim()).join(' / ')}`);
  return b;
}
const heading = () => document.querySelector('h1')!.textContent;
const alertText = () => document.querySelector('[role=alert]')?.textContent ?? null;
const status = () => document.querySelector('[role=status]')?.textContent ?? null;
const text = () => document.body.textContent ?? '';
const ctx = () => FakeAudioContext.all[0]!;
/** 지금 울리거나 예약된 재생(박자 소리 제외) */
const sounding = () => ctx().sources.filter((s) => s.on);

/** 화면의 시간만 보낸다(소리 장치 시계는 그대로) */
const wait = (ms = 50) => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));
/** 눌러서 이어지는 일이 끝날 때까지 */
async function press(name: string, nth = 0) {
  const b = button(name, nth);
  expect(b.disabled, `「${name}」 버튼이 꺼져 있다`).toBe(false);
  // 키보드 사용자처럼 그 버튼에 포커스가 있는 채로 누른다
  b.focus();
  fireEvent.click(b);
  await wait();
}
/** 소리 장치와 화면의 시계를 함께 sec 초 보낸다 */
async function pass(sec: number, step = 1) {
  for (let left = sec; left > 1e-9; left -= step) {
    const s = Math.min(step, left);
    await act(async () => {
      pump(ctx(), s);
      await vi.advanceTimersByTimeAsync(s * 1000);
    });
  }
}
/** 세는 시간까지 넣어 한 장면을 다 부른다 */
async function sing(start = '녹음 시작') {
  await press(start);
  await pass(17);
}
async function toRecord() {
  render(<HumApp />);
  await press('부르러 가기');
  expect(heading()).toBe(LEAD_SECTIONS[0]!.caption);
}
async function toShow() {
  await toRecord();
  for (const last of [false, false, false, true]) {
    await sing();
    await press(last ? '완성하기' : '다음 장면');
  }
  expect(has('처음부터 보기')).toBe(true);
}
/** 편곡에 넘어간 네 멜로디 */
const arranged = () => vi.mocked(buildScore).mock.lastCall![0] as readonly (Melody | null)[];

/* ── 진짜 samples.ts 를 쓸 때: 파일마다 성공·실패·대기를 정한다 ── */

async function realSamples(answer: (url: string) => Promise<unknown>) {
  vi.resetModules();
  const fresh = await vi.importActual<typeof import('./audio/samples')>('./audio/samples');
  vi.mocked(loadSamples).mockImplementation(fresh.loadSamples);
  const fetcher = vi.fn(answer);
  vi.stubGlobal('fetch', fetcher);
  return fetcher;
}
const file = { ok: true, arrayBuffer: async () => new ArrayBuffer(8) };
const refuse = async () => {
  throw new TypeError('Failed to fetch');
};

describe('악기 소리를 못 받을 때', () => {
  it('C-01 한 악기를 못 받으면 한국어로 알리고, 남은 파일이 늦게 와도 버튼이 다시 잠기지 않는다', async () => {
    const late: (() => void)[] = [];
    await realSamples((url) => (url.includes('/violin/') ? refuse() : new Promise((ok) => late.push(() => ok(file)))));
    render(<HumApp />);
    await press('예시 먼저 듣기');
    await wait(500);
    expect(alertText()).toContain('악기 소리를 받지 못했어요');
    expect(alertText()).toMatch(KOREAN_ONLY);
    expect(late.length).toBeGreaterThan(30);
    await act(async () => late.forEach((go) => go()));
    await wait(15_000);
    expect(status()).toBeNull();
    expect([button('부르러 가기').disabled, button('예시 먼저 듣기').disabled]).toEqual([false, false]);
  });

  it('C-01 파일 하나쯤 못 받은 건 이웃 음으로 대신하고 그대로 진행한다', async () => {
    const fetcher = await realSamples((url) => (url.endsWith('violin/G5.mp3') ? refuse() : Promise.resolve(file)));
    render(<HumApp />);
    await press('예시 먼저 듣기');
    await wait(500);
    expect(alertText()).toBeNull();
    expect(has('처음부터 보기')).toBe(true);
    expect(fetcher.mock.calls.filter(([u]) => u.endsWith('violin/G5.mp3')).length).toBe(2);
  });

  it('C-02 못 받은 뒤 다시 누르면 처음부터 받아서 끝까지 간다', async () => {
    let broken = true;
    await realSamples((url) => (broken && url.includes('/cello/') ? refuse() : Promise.resolve(file)));
    render(<HumApp />);
    await press('예시 먼저 듣기');
    await wait(500);
    expect(alertText()).toContain('악기 소리를 받지 못했어요');
    broken = false;
    await press('예시 먼저 듣기');
    await wait(500);
    expect([alertText(), has('처음부터 보기')]).toEqual([null, true]);
  });

  it('C-02 악기 소리를 못 받아도 부르러 갈 수 있고, 완성할 때 다시 받는다', async () => {
    let broken = true;
    await realSamples(() => (broken ? refuse() : Promise.resolve(file)));
    await toRecord();
    expect(alertText()).toBeNull();
    for (const last of [false, false, false, true]) {
      await sing();
      if (!last) await press('다음 장면');
    }
    await press('완성하기');
    expect(alertText()).toContain('악기 소리를 받지 못했어요');
    // 부른 것은 그대로 있고 같은 버튼으로 다시 할 수 있다
    broken = false;
    await press('완성하기');
    expect([alertText(), has('처음부터 보기')]).toEqual([null, true]);
    expect(arranged().every(Boolean)).toBe(true);
  });

  it('C-03 첫 화면에서는 마이크가 켜진 채 남지 않는다', async () => {
    await realSamples(refuse);
    render(<HumApp />);
    await press('예시 먼저 듣기');
    await wait(500);
    expect(alertText()).toContain('악기 소리를 받지 못했어요');
    expect(getUserMedia).not.toHaveBeenCalled();
    // 부르러 갔다가 그만두면 꺼진다
    await press('부르러 가기');
    expect(liveMics()).toBe(1);
    await press('그만두기');
    expect([heading(), liveMics(), mics[0]!.track.stops]).toEqual([SITUATION, 0, 1]);
  });
});

describe('마이크가 끊길 때', () => {
  it('C-04 마이크가 죽어 있으면 녹음을 시작할 때 새로 연다', async () => {
    await toRecord();
    expect(openMic).toHaveBeenCalledTimes(1);
    mics[0]!.track.readyState = 'ended';
    await sing();
    expect(openMic).toHaveBeenCalledTimes(2);
    expect([alertText(), has('다음 장면'), liveMics()]).toEqual([null, true, 1]);
  });

  it('C-05 녹음 중에 끊기면 바로 멈추고 알려 주며, 앞 녹음은 그대로 있다', async () => {
    await toRecord();
    await sing();
    await press('다시 부르기');
    await pass(7);
    expect(text()).toContain('지금 흥얼거리세요');
    act(() => mics[0]!.track.unplug());
    await wait();
    expect(alertText()).toContain('마이크 연결이 끊겼어요');
    expect([has('멈추기'), has('다음 장면')]).toEqual([false, true]);
    // 다시 부르면 새 마이크로 된다
    await sing('다시 부르기');
    expect([mics.length, liveMics(), alertText()]).toEqual([2, 1, null]);
  });

  it('C-05 첫 녹음 중에 끊기면 녹음 시작으로 돌아간다', async () => {
    await toRecord();
    await press('녹음 시작');
    await pass(7);
    act(() => mics[0]!.track.unplug());
    await wait();
    expect(alertText()).toContain('마이크 연결이 끊겼어요');
    expect([button('녹음 시작').disabled, has('멈추기')]).toEqual([false, false]);
  });
});

describe('다시 부르기', () => {
  it('C-06 다시 부르다 멈추면 앞 녹음 결과로 돌아간다', async () => {
    await toRecord();
    await sing();
    await press('다시 부르기');
    await pass(5);
    await press('멈추기');
    expect([has('다음 장면'), has('녹음 시작'), alertText()]).toEqual([true, false, null]);
    // 앞 녹음으로 들어 볼 수 있다
    await press('피아노');
    expect(arranged()[0]!.notes.length).toBeGreaterThan(0);
  });

  it('C-07 완성한 뒤 다시 부르다 멈춰도, 완성한 음악으로 돌아갈 수 있다', async () => {
    await toShow();
    const rendered = vi.mocked(renderScore).mock.calls.length;
    await press('다시 부르기', 1);
    expect(heading()).toBe(LEAD_SECTIONS[1]!.caption);
    await press('다시 부르기');
    await pass(5);
    await press('멈추기');
    expect([has('완성하기'), has('완성한 음악으로')]).toEqual([true, true]);
    await press('완성한 음악으로');
    // 바뀐 게 없으니 곡을 새로 만들지 않고, 사라진다고 겁주지도 않는다
    expect([has('처음부터 보기'), liveMics()]).toEqual([true, 0]);
    expect(renderScore).toHaveBeenCalledTimes(rendered);
    expect(window.confirm).not.toHaveBeenCalled();
  });

  it('C-08 다시 불렀는데 소리가 안 잡히면, 알려 주되 앞 녹음으로 돌아간다', async () => {
    await toRecord();
    await sing();
    vi.mocked(analyzeHum).mockReturnValueOnce(SILENT);
    await sing('다시 부르기');
    expect(alertText()).toContain('소리가 잡히지 않았어요');
    expect(has('다음 장면'), '앞 녹음 결과(다음 장면 버튼)로 돌아와야 한다').toBe(true);
  });

  it('C-08 처음 불렀는데 소리가 안 잡히면 알려 주고 다시 녹음할 수 있다', async () => {
    await toRecord();
    vi.mocked(analyzeHum).mockReturnValueOnce(SILENT);
    await sing();
    expect(alertText()).toContain('소리가 잡히지 않았어요');
    await sing();
    expect([alertText(), has('다음 장면')]).toEqual([null, true]);
  });
});

describe('기기마다 다른 것', () => {
  it('C-09 roundRect 가 없는 브라우저에서도 결과가 그려진다', async () => {
    drawn = installCanvas({ roundRect: false });
    await toRecord();
    await sing();
    expect(has('다음 장면')).toBe(true);
    expect(drawn.filter((n) => n === 'rect').length).toBeGreaterThanOrEqual(4);
    expect(drawn).not.toContain('roundRect');
  });

  it('C-10 마이크 거부, 없음, 사용 중을 서로 다른 한국어로 알리고 다시 누를 수 있다', async () => {
    render(<HumApp />);
    const said: string[] = [];
    for (const name of ['NotAllowedError', 'NotFoundError', 'NotReadableError']) {
      getUserMedia.mockRejectedValueOnce(new DOMException('Permission denied', name));
      await press('부르러 가기');
      expect(alertText()).toMatch(KOREAN_ONLY);
      said.push(alertText()!);
      expect([button('부르러 가기').disabled, status()]).toEqual([false, null]);
    }
    expect(new Set(said).size).toBe(3);
    await press('부르러 가기');
    expect([heading(), alertText()]).toEqual([LEAD_SECTIONS[0]!.caption, null]);
  });

  it('C-11 권한 창이 떠 있는 동안 떠나면, 나중에 허용해도 마이크가 켜져 있지 않다', async () => {
    let allow!: (s: FakeStream) => void;
    getUserMedia.mockImplementationOnce(() => new Promise((ok) => (allow = ok)));
    const { unmount } = render(<HumApp />);
    await press('부르러 가기');
    expect(status()).toBe('마이크를 켜는 중이에요');
    unmount();
    await act(async () => allow(openStream()));
    await wait();
    expect([mics[0]!.track.stops, liveMics()]).toEqual([1, 0]);
  });

  it('C-12 StrictMode 에서도 소리 장치는 하나만 만들고 끝까지 녹음된다', async () => {
    render(
      <StrictMode>
        <HumApp />
      </StrictMode>,
    );
    await press('부르러 가기');
    await sing();
    expect([has('다음 장면'), alertText()]).toEqual([true, null]);
    expect([FakeAudioContext.all.length, mics.length]).toEqual([1, 1]);
  });
});

describe('녹음', () => {
  it('C-13 녹음 시작을 빠르게 두 번 눌러도 한 번만 녹음한다', async () => {
    await toRecord();
    const b = button('녹음 시작');
    fireEvent.click(b);
    fireEvent.click(b);
    await wait();
    expect(recordSection).toHaveBeenCalledTimes(1);
  });

  it('C-14 녹음과 멈추기를 다섯 번 되풀이해도 타이머와 리스너가 쌓이지 않는다', async () => {
    const { recordSection: real } = await vi.importActual<typeof import('./audio/recorder')>('./audio/recorder');
    const cancels: Mock<[], void>[] = [];
    vi.mocked(recordSection).mockImplementation((...args) => {
      const h = real(...args);
      const cancel = vi.fn(h.cancel);
      cancels.push(cancel);
      return { ...h, cancel };
    });
    await toRecord();
    await wait(2000);
    const timers = vi.getTimerCount();
    for (let i = 0; i < 5; i++) {
      await press('녹음 시작');
      await pass(i, 1);
      await press('멈추기');
      expect(vi.getTimerCount(), `${i + 1}번째 뒤 남은 타이머`).toBe(timers);
      expect([ctx().listeners, mics[0]!.track.listeners]).toEqual([0, 0]);
      expect(cancels[i]).toHaveBeenCalledTimes(1);
    }
    expect([cancels.length, mics.length, alertText()]).toEqual([5, 1, null]);
    vi.mocked(recordSection).mockImplementation(real);
  });

  it('C-15 세는 숫자는 언제나 4, 3, 2, 1 순서로만 나온다', async () => {
    await toRecord();
    const countdown = async (start: string) => {
      const seen: string[] = [];
      const look = () => {
        const n = [...document.querySelectorAll('[aria-hidden]')].find((e) => /^\d+$/.test(e.textContent ?? ''))?.textContent;
        if (n && seen.at(-1) !== n) seen.push(n);
      };
      fireEvent.click(button(start));
      look();
      await wait(0);
      look();
      for (let t = 0; t < 3.6; t += 0.04) {
        await pass(0.04, 0.04);
        look();
      }
      expect(text()).toContain('지금 흥얼거리세요');
      return seen;
    };
    expect(await countdown('녹음 시작')).toEqual(['4', '3', '2', '1']);
    await pass(14);
    expect(await countdown('다시 부르기')).toEqual(['4', '3', '2', '1']);
  });

  it('C-16 네 장면을 다 부르면 마이크가 꺼지고 완성 화면이 나온다', async () => {
    await toShow();
    expect([liveMics(), mics.length, alertText(), status()]).toEqual([0, 1, null, null]);
    expect(recordSection).toHaveBeenCalledTimes(4);
    expect(arranged().map((m) => m?.notes.length)).toEqual([4, 4, 4, 4]);
    expect(find('다시 부르기').length).toBe(4);
  });

  it('C-17 완성 뒤 3번만 다시 부르면 새 3번과 앞의 1·2·4번으로 편곡한다', async () => {
    await toShow();
    const before = [...arranged()];
    await press('다시 부르기', 2);
    expect(heading()).toBe(LEAD_SECTIONS[2]!.caption);
    await sing('다시 부르기');
    await press('완성하기');
    expect(has('처음부터 보기')).toBe(true);
    const after = arranged();
    expect([0, 1, 2, 3].map((i) => after[i] === before[i])).toEqual([true, true, false, true]);
    expect(after[2]!.notes.length).toBe(4);
  });

  it('C-18 녹음하는 동안 소리 장치를 프레임마다 깨우지 않는다', async () => {
    await toRecord();
    await press('녹음 시작');
    await pass(4);
    frameMs = 16;
    const before = ctx().resumes;
    const frames = drawn.filter((n) => n === 'clearRect').length;
    await pass(1);
    expect(drawn.filter((n) => n === 'clearRect').length - frames, '그린 프레임').toBeGreaterThan(50);
    expect(ctx().resumes - before).toBeLessThanOrEqual(2);
  });
});

describe('화면이 바뀔 때 포커스', () => {
  const focused = () => `${document.activeElement?.tagName}: ${document.activeElement === document.body ? '' : document.activeElement?.textContent}`;
  it('C-19 첫 화면에서 녹음 화면으로 가면 장면 제목으로 간다', async () => {
    await toRecord();
    expect(focused()).toBe(`H1: ${LEAD_SECTIONS[0]!.caption}`);
  });
  it('C-19 녹음이 끝나고 결과가 나오면 장면 제목으로 간다', async () => {
    await toRecord();
    await sing();
    expect(focused()).toBe(`H1: ${LEAD_SECTIONS[0]!.caption}`);
  });
  it('C-19 다음 장면과 완성 화면으로 넘어가도 그 제목으로 간다', async () => {
    await toRecord();
    await sing();
    await press('다음 장면');
    expect(focused()).toBe(`H1: ${LEAD_SECTIONS[1]!.caption}`);
    for (const next of ['다음 장면', '다음 장면', '완성하기']) {
      await sing();
      await press(next);
    }
    expect(focused()).toBe(`H1: ${SITUATION}`);
  });
  it('C-19 그만두고 첫 화면으로 돌아와도 그 제목으로 간다', async () => {
    await toRecord();
    await press('그만두기');
    expect(focused()).toBe(`H1: ${SITUATION}`);
  });
});

describe('듣기', () => {
  it('C-20 처음부터 보기 → 음악만 듣기 → 멈추기에서 한 번에 하나만 울린다', async () => {
    await toShow();
    await press('처음부터 보기');
    // 날것 네 개 + 완성곡
    expect(sounding().length).toBe(5);
    await pass(2);
    await press('음악만 듣기');
    expect(sounding().length).toBe(1);
    await press('음악만 듣기');
    expect(sounding().length).toBe(1);
    await press('멈추기');
    expect([sounding().length, has('처음부터 보기')]).toEqual([0, true]);
  });

  it('처음부터 보기는 날것 다음에 장면 자막이 차례로 나오고, 끝나면 제자리로 돌아온다', async () => {
    await toShow();
    await press('처음부터 보기');
    const caption = () => document.querySelector('section p')!.textContent!;
    const seen: string[] = [];
    for (let t = 0; t < 80 && has('멈추기'); t++) {
      if (seen.at(-1) !== caption()) seen.push(caption());
      await pass(1);
    }
    expect(seen).toEqual(['먼저, 부른 소리 그대로', '', '청첩장이 도착했다', '식장에 들어섰다', '눈이 마주쳤다', '뷔페가 맛있다', '잘 살아라']);
    expect(has('처음부터 보기')).toBe(true);
  });

  it('결과 화면에서 듣는 중인 버튼은 멈추기로 바뀌고, 다 들으면 돌아온다', async () => {
    await toRecord();
    await sing();
    for (const name of ['내 목소리', '피아노']) {
      await press(name);
      expect([has(name), find('멈추기').length, sounding().length]).toEqual([false, 1, 1]);
      await press('멈추기');
      expect([has(name), sounding().length]).toEqual([true, 0]);
    }
    await press('내 목소리');
    await press('피아노');
    expect([sounding().length, has('내 목소리'), find('멈추기').length]).toEqual([1, true, 1]);
    await pass(15);
    expect([has('피아노'), has('멈추기')]).toEqual([true, false]);
  });

  it('듣다가 다시 부르기나 다음 장면을 누르면 소리가 멈춘다', async () => {
    await toRecord();
    await sing();
    await press('내 목소리');
    await press('다시 부르기');
    expect(sounding().length).toBe(0);
    await pass(17);
    await press('내 목소리');
    await press('다음 장면');
    expect(sounding().length).toBe(0);
  });

  it('듣는 동안 폰 화면을 켜 두고, 멈추면 푼다', async () => {
    const release = vi.fn(async () => {});
    const request = vi.fn(async () => ({ release }));
    installAudio({ userAgent: 'test', wakeLock: { request } });
    render(<HumApp />);
    await press('예시 먼저 듣기');
    await wait(500);
    expect(request).not.toHaveBeenCalled();
    await press('처음부터 보기');
    expect([request.mock.calls.length, release.mock.calls.length]).toEqual([1, 0]);
    await press('멈추기');
    expect([request.mock.calls.length, release.mock.calls.length]).toEqual([1, 1]);
  });
});

describe('링크 카드', () => {
  it('C-21 자기 제목이 나오고 검색에는 걸리지 않는다', () => {
    expect(metadata.openGraph!.title).toContain('콧노래');
    expect(metadata.twitter!.title).toContain('콧노래');
    expect(metadata.robots).toMatchObject({ index: false, follow: false });
  });
});

describe('설계서 뒤에 바뀐 동작', () => {
  it('부르러 가기는 악기 소리를 기다리지 않는다', async () => {
    vi.mocked(loadSamples).mockReturnValue(new Promise(() => {}));
    await toRecord();
    await sing();
    expect([has('다음 장면'), status()]).toEqual([true, null]);
  });

  it('이어폰을 꼈으면 반주를 깔고, 아니면 박자 소리만 낸다', async () => {
    await toRecord();
    await press('녹음 시작');
    expect(vi.mocked(recordSection).mock.lastCall![2].backing).toBeNull();
    cleanup();
    render(<HumApp />);
    fireEvent.click(document.querySelector('input[type=checkbox]')!);
    await press('부르러 가기');
    await press('녹음 시작');
    expect(vi.mocked(recordSection).mock.lastCall![2].backing).toBeInstanceOf(FakeBuffer);
  });

  it('이어폰을 꼈는데 악기 소리를 못 받으면 박자 소리로 대신하고 알려 준다', async () => {
    vi.mocked(loadSamples).mockRejectedValue(new TypeError('Failed to fetch'));
    render(<HumApp />);
    fireEvent.click(document.querySelector('input[type=checkbox]')!);
    await press('부르러 가기');
    await press('녹음 시작');
    expect(vi.mocked(recordSection).mock.lastCall![2].backing).toBeNull();
    expect(document.querySelector('[role=alert]')!.textContent).toContain('박자 소리만');
  });

  it('부른 게 있으면 그만두기 전에 묻고, 아니라고 하면 그대로 있는다', async () => {
    await toRecord();
    await sing();
    vi.mocked(window.confirm).mockReturnValueOnce(false);
    await press('그만두기');
    expect([heading(), has('다음 장면'), liveMics()]).toEqual([LEAD_SECTIONS[0]!.caption, true, 1]);
    await press('그만두기');
    expect([heading(), has('부르러 가기'), liveMics()]).toEqual([SITUATION, true, 0]);
    expect(window.confirm).toHaveBeenCalledTimes(2);
    // 다시 들어가면 빈 채로 시작한다
    await press('부르러 가기');
    expect(has('녹음 시작')).toBe(true);
  });

  it('부른 게 없으면 묻지 않고 나간다', async () => {
    await toRecord();
    await press('그만두기');
    expect([heading(), window.confirm]).toEqual([SITUATION, expect.any(Function)]);
    expect(window.confirm).not.toHaveBeenCalled();
  });

  it('완성 화면의 처음으로도 한 번 묻는다. 예시에서는 묻지 않는다', async () => {
    await toShow();
    vi.mocked(window.confirm).mockReturnValueOnce(false);
    await press('처음으로');
    expect(has('처음부터 보기')).toBe(true);
    await press('처음으로');
    expect(has('부르러 가기')).toBe(true);
    expect(window.confirm).toHaveBeenCalledTimes(2);
    await press('예시 먼저 듣기');
    await wait(500);
    await press('직접 불러 보기');
    expect(has('부르러 가기')).toBe(true);
    expect(window.confirm).toHaveBeenCalledTimes(2);
  });

  it('부른 게 있을 때만 새로고침 전에 묻는다', async () => {
    const asks = () => !window.dispatchEvent(new Event('beforeunload', { cancelable: true }));
    await toRecord();
    expect(asks()).toBe(false);
    await sing();
    expect(asks()).toBe(true);
    await press('그만두기');
    expect(asks()).toBe(false);
  });

  it('완성한 음악을 WAV 로 저장한다. 예시에는 저장이 없다', async () => {
    const saved: { name: string; blob: Blob }[] = [];
    let blob!: Blob;
    vi.spyOn(URL, 'createObjectURL').mockImplementation((b) => ((blob = b as Blob), 'blob:x'));
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      saved.push({ name: this.download, blob });
    });
    await toShow();
    await press('저장하기');
    expect(saved.map((s) => [s.name, s.blob.type, s.blob.size])).toEqual([[`${SITUATION}.wav`, 'audio/wav', 44 + 100 * 2 * 2]]);
    await press('처음으로');
    await press('예시 먼저 듣기');
    await wait(500);
    expect([has('처음부터 보기'), has('저장하기'), has('다시 부르기')]).toEqual([true, false, false]);
  });
});

/* 버그 리포트 docs/qa/hum-bug-report.md 의 번호와 짝이다 */
describe('새로 찾은 것', () => {
  it('BUG-01 완성 화면에서 다시 부르기를 두 번 눌러도 마이크는 하나만 열리고, 끝나면 꺼진다', async () => {
    await toShow();
    const opened = mics.length;
    const b = button('다시 부르기');
    fireEvent.click(b);
    fireEvent.click(b);
    await wait();
    await press('완성한 음악으로');
    expect({ opened: mics.length - opened, stillOn: liveMics() }).toEqual({ opened: 1, stillOn: 0 });
  });

  it('BUG-02 마이크를 켜는 동안 처음으로를 눌러도 빈 화면이 되지 않는다', async () => {
    await toShow();
    let allow!: (s: FakeStream) => void;
    getUserMedia.mockImplementationOnce(() => new Promise((ok) => (allow = ok)));
    await press('다시 부르기');
    const home = button('처음으로');
    if (!home.disabled) fireEvent.click(home);
    await act(async () => allow(openStream()));
    await wait();
    if (has('완성한 음악으로')) await press('완성한 음악으로');
    expect(document.querySelector('main')!.textContent).not.toBe('');
    // 첫 화면으로 갔으면 마이크도 꺼져 있어야 한다
    if (has('부르러 가기')) expect(liveMics()).toBe(0);
  });

  it('BUG-04 듣다가 다시 부르기를 눌렀는데 마이크를 못 켜면, 소리 없이 자막만 흘러가지 않는다', async () => {
    await toShow();
    await press('처음부터 보기');
    await pass(8);
    getUserMedia.mockRejectedValueOnce(new DOMException('Permission denied', 'NotAllowedError'));
    await press('다시 부르기');
    expect(alertText()).toContain('마이크를 쓸 수 없어요');
    // 소리가 울리면 멈추기, 멈췄으면 처음부터 보기
    expect({ sound: sounding().length > 0, playing: has('멈추기') }).toEqual({ sound: false, playing: false });
  });

  it('BUG-05 앞 장면의 오류 안내가 다음 장면까지 따라오지 않는다', async () => {
    await toRecord();
    await sing();
    await press('다시 부르기');
    await pass(5);
    act(() => mics[0]!.track.unplug());
    await wait();
    expect(alertText()).toContain('마이크 연결이 끊겼어요');
    await press('다음 장면');
    expect([heading(), alertText()]).toEqual([LEAD_SECTIONS[1]!.caption, null]);
  });

  it('BUG-07 브라우저가 낸 모르는 오류를 영어 그대로 보여 주지 않는다', async () => {
    render(<HumApp />);
    getUserMedia.mockRejectedValueOnce(new Error('Connecting AudioNodes from AudioContexts with different sample-rate is currently not supported.'));
    await press('부르러 가기');
    expect(alertText()).toMatch(KOREAN_ONLY);
  });
});
