// @vitest-environment jsdom
/** 소리 — 가짜 AudioContext 로: 첫 터치에서만 만들고, 꺼지면 조용하며, 실패해도 던지지 않는다. */
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useOnairSound } from './useOnairSound';

let created = 0;
let oscillators = 0;
let resumed = 0;
let last: FakeContext | null = null;

class FakeParam {
  value = 0;
  setValueAtTime() {}
  exponentialRampToValueAtTime() {}
  linearRampToValueAtTime() {}
  cancelScheduledValues() {}
}
class FakeNode {
  gain = new FakeParam();
  frequency = new FakeParam();
  type = '';
  buffer: unknown = null;
  connect() {}
  disconnect() {}
  start() {}
  stop() {}
}
class FakeContext {
  state: string = 'suspended';
  currentTime = 0;
  destination = new FakeNode();
  constructor() {
    created++;
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    last = this;
  }
  resume() {
    resumed++;
    this.state = 'running';
    return Promise.resolve();
  }
  suspend() {
    this.state = 'suspended';
    return Promise.resolve();
  }
  createGain() {
    return new FakeNode();
  }
  createOscillator() {
    oscillators++;
    return new FakeNode();
  }
  createBufferSource() {
    return new FakeNode();
  }
  createBuffer() {
    return {};
  }
}

beforeEach(() => {
  created = 0;
  oscillators = 0;
  resumed = 0;
  vi.useFakeTimers();
  vi.stubGlobal('AudioContext', FakeContext);
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('useOnairSound', () => {
  it('unlock 전에는 컨텍스트를 만들지 않고 소리도 없다. unlock 은 한 번만 만든다', () => {
    const { result } = renderHook(() => useOnairSound(true));
    result.current.play('clack');
    expect(created).toBe(0);
    expect(oscillators).toBe(0);
    result.current.unlock();
    result.current.unlock();
    expect(created).toBe(1);
    expect(resumed).toBeGreaterThan(0);
    result.current.play('clack');
    expect(oscillators).toBeGreaterThan(0);
  });

  it('소리를 끄면 효과음도 진동도 음악도 없다', () => {
    const vibrate = vi.fn();
    vi.stubGlobal('navigator', { ...navigator, vibrate });
    const { result, rerender } = renderHook(({ on }) => useOnairSound(on), { initialProps: { on: false } });
    result.current.unlock();
    for (const cue of ['clack', 'tuk', 'tick', 'click', 'soft'] as const) result.current.play(cue);
    result.current.startMusic();
    expect(oscillators).toBe(0);
    expect(vibrate).not.toHaveBeenCalled();
    rerender({ on: true });
    result.current.play('clack');
    expect(oscillators).toBeGreaterThan(0);
  });

  it("진동은 'clack' 때만 10ms(지원하는 기기에서만)", () => {
    const vibrate = vi.fn();
    vi.stubGlobal('navigator', { ...navigator, vibrate });
    const { result } = renderHook(() => useOnairSound(true));
    result.current.unlock();
    result.current.play('tuk');
    result.current.play('tick');
    expect(vibrate).not.toHaveBeenCalled();
    result.current.play('clack');
    expect(vibrate).toHaveBeenCalledWith(10);
    vi.stubGlobal('navigator', { ...navigator, vibrate: undefined });
    expect(() => result.current.play('clack')).not.toThrow();
  });

  it('음악은 한 번만 시작하고 멈추면 더는 음을 내지 않는다', () => {
    const { result } = renderHook(() => useOnairSound(true));
    result.current.unlock();
    result.current.startMusic();
    const n = oscillators;
    expect(n).toBeGreaterThan(0);
    result.current.startMusic();
    expect(oscillators).toBe(n);
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(oscillators).toBeGreaterThan(n);
    result.current.stopMusic(500);
    const m = oscillators;
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(oscillators).toBe(m);
  });

  it("iOS 'interrupted'(앱 전환·전화 뒤)도 효과음·unlock 때 깨운다(QA B3)", () => {
    const { result } = renderHook(() => useOnairSound(true));
    result.current.unlock();
    const n = resumed;
    // 가장 최근에 만든 컨텍스트를 interrupted 로
    last!.state = 'interrupted';
    result.current.play('tuk');
    expect(resumed).toBe(n + 1);
    last!.state = 'interrupted';
    result.current.unlock();
    expect(resumed).toBe(n + 2);
  });

  it('탭이 숨겨진 동안에는 음악 음을 예약하지 않는다(돌아와서 몰아 나지 않음, QA B4)', () => {
    const { result } = renderHook(() => useOnairSound(true));
    result.current.unlock();
    result.current.startMusic();
    const vis = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    const n = oscillators;
    act(() => {
      vi.advanceTimersByTime(30000);
    });
    expect(oscillators).toBe(n);
    vis.mockReturnValue('visible');
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
      vi.advanceTimersByTime(1000);
    });
    expect(oscillators).toBeGreaterThan(n);
    expect(oscillators - n).toBeLessThanOrEqual(4); // 한두 음씩만, 몰아서 수십 개가 아니다
    vis.mockRestore();
  });

  it('상영 중 소리를 껐다 켜면 음악이 이어진다, 멈춘 뒤에는 켜도 다시 시작하지 않는다(QA B5)', () => {
    const { result, rerender } = renderHook(({ on }) => useOnairSound(on), { initialProps: { on: true } });
    result.current.unlock();
    result.current.startMusic();
    rerender({ on: false });
    const n = oscillators;
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(oscillators).toBe(n);
    rerender({ on: true });
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(oscillators).toBeGreaterThan(n);
    result.current.stopMusic(100);
    rerender({ on: false });
    rerender({ on: true });
    const m = oscillators;
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(oscillators).toBe(m);
  });

  it('AudioContext 가 없거나 만들다 던져도 아무것도 던지지 않는다', () => {
    vi.stubGlobal('AudioContext', undefined);
    const a = renderHook(() => useOnairSound(true));
    expect(() => {
      a.result.current.unlock();
      a.result.current.play('clack');
      a.result.current.startMusic();
      a.result.current.stopMusic(100);
    }).not.toThrow();
    vi.stubGlobal(
      'AudioContext',
      class {
        constructor() {
          throw new Error('blocked');
        }
      },
    );
    const b = renderHook(() => useOnairSound(true));
    expect(() => {
      b.result.current.unlock();
      b.result.current.play('tuk');
    }).not.toThrow();
  });

  it('반환 객체는 렌더가 바뀌어도 같다(effect 의존성에 넣어도 다시 돌지 않는다)', () => {
    const { result, rerender } = renderHook(({ on }) => useOnairSound(on), { initialProps: { on: true } });
    const first = result.current;
    rerender({ on: false });
    expect(result.current).toBe(first);
  });
});
