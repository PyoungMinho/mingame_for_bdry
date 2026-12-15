/**
 * /onair 화면 테스트 도우미(테스트에서만 import). 가짜 타이머로 시간을 흘리고, 실제 앱을 사람처럼 누른다.
 * 기준은 screens/types.ts 의 약속 — 장면 종류(kind)는 "어떤 장면을 고를지" 정할 때만 테스트가 본다.
 */
import { act, fireEvent, screen, within } from '@testing-library/react';
import { vi } from 'vitest';
import { CONTENT } from '@/lib/onair/content';
import { STORAGE_KEYS } from '@/lib/onair/storage';
import type { PlayBand, Scene, SceneId, SceneView } from '@/lib/onair/types';
import { COPY } from './copy';
import { PHASE_INPUT_GUARD_MS } from './OnairApp';
import type { SceneItem } from './screens/types';

export const FAKE_TIMERS = { toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance'] } as const;

export function useFakeClock(): void {
  vi.useFakeTimers({ toFake: [...FAKE_TIMERS.toFake] });
  // jsdom 에 없는 것(브라우저에는 있음): 사원증 입력의 scrollIntoView
  if (typeof Element !== 'undefined' && typeof Element.prototype.scrollIntoView !== 'function') {
    Element.prototype.scrollIntoView = function scrollIntoView() {};
  }
}

/** ms 만큼 시간을 흘린다(잘게 나눠서 — 타이머가 다음 타이머를 effect 에서 거는 구조라 한 번에 흘리면 시간이 샌다) */
export function tick(ms: number, step = 40): void {
  for (let left = ms; left > 0; left -= step) {
    act(() => {
      vi.advanceTimersByTime(Math.min(step, left));
    });
  }
}

/** 사람처럼 화면을 잠깐 보고 누른다(OnairApp 의 입력 가드 뒤) */
export const settle = (): void => tick(PHASE_INPUT_GUARD_MS + 40);

export const phase = (): string | null => document.querySelector('main')?.getAttribute('data-phase') ?? null;
export const savedRaw = (): string | null => window.localStorage.getItem(STORAGE_KEYS.season);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const saved = (): any => JSON.parse(savedRaw() ?? 'null');
export const btn = (name: string | RegExp): HTMLElement => screen.getByRole('button', { name });
export const qbtn = (name: string | RegExp): HTMLElement | null => screen.queryByRole('button', { name });
export const screenEl = (name: string): HTMLElement | null => document.querySelector<HTMLElement>(`[data-screen="${name}"]`);

export const sceneById = (id: SceneId): Scene => {
  const s = CONTENT.scenes.find((x) => x.id === id);
  if (!s) throw new Error(`no scene ${id}`);
  return s;
};
export const dayOf = (band: PlayBand): Scene[] => CONTENT.scenes.filter((s) => s.band === band);
export const viewOf = (s: Scene): SceneView => ({ id: s.id, band: s.band, time: s.time, title: s.title, line: s.line });
export const itemOf = (s: Scene): SceneItem => ({ view: viewOf(s), guest: CONTENT.days[s.band as PlayBand].guest });
export const viewsMap = (): ReadonlyMap<SceneId, SceneView> => new Map(CONTENT.scenes.map((s) => [s.id, viewOf(s)]));

/** 이야기 컷을 끝까지 탭으로 넘긴다(intro·tape). 화면(phase)이 바뀌면 멈춘다 */
export function tapStoryThrough(): void {
  const start = phase();
  for (let i = 0; i < 40 && phase() === start; i++) {
    tick(400);
    const el = screenEl('Story');
    if (!el) break;
    fireEvent.click(el);
  }
  if (phase() === start) throw new Error(`이야기 컷이 끝나지 않음: ${start}`);
}

/** 마지막 밤 컷을 끝까지 탭으로 넘기고 화면이 꺼질 때까지 기다린다 */
export function tapFinaleThrough(): void {
  for (let i = 0; i < 20 && !document.querySelector('[data-variant="finale"] .oap-blackout'); i++) {
    tick(1000);
    const el = screenEl('Story');
    if (!el) break;
    fireEvent.click(el);
  }
  tick(2400);
}

/** 사원증 입력 → 발급 → "편집실로" */
export function issueCard(age: string, nick = '새벽PD'): void {
  fireEvent.change(screen.getByLabelText(COPY.idcard.ageLabel), { target: { value: age } });
  fireEvent.change(screen.getByLabelText(COPY.idcard.nickLabel), { target: { value: nick } });
  fireEvent.click(btn(COPY.idcard.issue));
}

/** 타이틀 → 컷 → 사원증 → 컷 → 편성표 */
export function startToSchedule(age = '34', nick = '새벽PD'): void {
  settle();
  fireEvent.click(btn(COPY.title.start));
  tapStoryThrough();
  settle();
  issueCard(age, nick);
  settle();
  fireEvent.click(btn(COPY.idcard.go));
  tapStoryThrough();
  settle();
}

/** 편성표의 테이프(프로그램 제목이 든 버튼) */
export function tapeButton(band: PlayBand): HTMLElement | null {
  const title = screen.getByText(CONTENT.programs[band], { selector: '.oap-tape-title' });
  return title.closest('button');
}

export type EditMove = 'keep' | 'pass';

/**
 * 하루 편집. plan = 장면 8개 각각의 조작. 다섯 번째 장면(4)에서 국장 카톡이 뜨면 chief 대로 —
 * 수락하면 그 장면은 국장 지시로 들어가 plan[4] 는 쓰지 않는다.
 */
export function editDay(plan: readonly EditMove[], chief: 'accept' | 'ignore'): void {
  for (let i = 0; i < 8; i++) {
    if (i === 4) {
      tick(520);
      const memo = screen.getByRole('dialog', { name: COPY.edit.memoFrom });
      fireEvent.click(within(memo).getByRole('button', { name: chief === 'accept' ? COPY.edit.memoAccept : COPY.edit.memoIgnore }));
      tick(520);
      if (chief === 'accept') continue;
    }
    fireEvent.click(btn(plan[i] === 'keep' ? COPY.edit.keep : COPY.edit.pass));
    tick(520);
  }
}

export const FIRST_THREE: EditMove[] = ['keep', 'keep', 'keep', 'pass', 'pass', 'pass', 'pass', 'pass'];

/** 그 나이대에서 작은 장면만 3장 넣는 계획(국장 무시 전제) */
export function smallOnlyPlan(band: PlayBand): EditMove[] {
  return dayOf(band).map((s) => (s.kind === 'small' ? 'keep' : 'pass')).map((m, i, arr) => {
    // 작은 장면이 4장이므로 넷째 작은 장면은 넘긴다
    const smallBefore = arr.slice(0, i).filter((x) => x === 'keep').length;
    return m === 'keep' && smallBefore >= 3 ? 'pass' : m;
  });
}

/** 편성표에서 편 하나: 테이프 → 컷 → 편집 → 방송 → 결과 → 퇴근하기 */
export function playEpisode(band: PlayBand, plan: readonly EditMove[] = FIRST_THREE, chief: 'accept' | 'ignore' = 'ignore', last = false): void {
  settle();
  const b = tapeButton(band);
  if (!b) throw new Error(`테이프 ${band} 를 열 수 없음`);
  fireEvent.click(b);
  tapStoryThrough();
  settle();
  editDay(plan, chief);
  tick(1000); // 편집 끝 → 방송
  tick(9600); // 방송 3컷
  if (phase() !== 'result') throw new Error(`결과가 아님: ${phase()}`);
  settle();
  fireEvent.click(btn(COPY.result.leave));
  tick(last ? 3300 : 800);
}

/** 상영을 끝까지(자동 진행) 보고, 지나간 자막·장면 제목을 순서대로 모은다 */
export function watchScreening(maxMs = 80_000): { captions: string[]; titles: string[] } {
  const captions: string[] = [];
  const titles: string[] = [];
  for (let t = 0; t < maxMs && phase() === 'screening'; t += 100) {
    tick(100, 50);
    const cap = document.querySelector('.oap-scr-cap')?.textContent ?? null;
    if (cap && captions[captions.length - 1] !== cap) captions.push(cap);
    const h = document.querySelector('.oap-scr-scene.is-in h2')?.textContent ?? null;
    if (h && titles[titles.length - 1] !== h) titles.push(h);
  }
  return { captions, titles };
}

/** 요소 아래 DOM 의 "모양"(태그·class·속성 이름과 값). 그림(svg) 속과 글 내용, 장면마다 다른 낭독 이름은 뺀다 */
export function skeleton(el: Element): string {
  const out: string[] = [];
  const walk = (n: Element, depth: number) => {
    const attrs = Array.from(n.attributes)
      .filter((a) => !['aria-label', 'data-art'].includes(a.name))
      .map((a) => `${a.name}=${a.name === 'style' ? '*' : a.value}`)
      .sort()
      .join(' ');
    out.push(`${'  '.repeat(depth)}<${n.tagName.toLowerCase()} ${attrs}>`);
    if (n.tagName.toLowerCase() === 'svg') return;
    for (const c of Array.from(n.children)) walk(c, depth + 1);
  };
  walk(el, 0);
  return out.join('\n');
}

/** matchMedia 를 움직임 줄이기 켬으로 */
export function stubReducedMotion(on: boolean): void {
  vi.stubGlobal(
    'matchMedia',
    (query: string) =>
      ({
        matches: on && query.includes('reduce'),
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
      }) as unknown as MediaQueryList,
  );
}

/** 가짜 AudioContext(소리 경로가 실제로 돌게) */
export class FakeAudioContext {
  state = 'suspended';
  currentTime = 0;
  destination = {};
  resume() {
    this.state = 'running';
    return Promise.resolve();
  }
  suspend() {
    this.state = 'suspended';
    return Promise.resolve();
  }
  close() {
    return Promise.resolve();
  }
  private node() {
    const param = { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {}, cancelScheduledValues() {}, setTargetAtTime() {} };
    return { gain: param, frequency: param, detune: param, Q: param, type: '', buffer: null, connect() {}, disconnect() {}, start() {}, stop() {}, onended: null };
  }
  createGain() {
    return this.node();
  }
  createOscillator() {
    return this.node();
  }
  createBiquadFilter() {
    return this.node();
  }
  createBufferSource() {
    return this.node();
  }
  createBuffer() {
    return { getChannelData: () => new Float32Array(1) };
  }
}
