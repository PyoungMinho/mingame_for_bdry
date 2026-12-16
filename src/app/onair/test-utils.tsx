/**
 * /onair 화면 테스트 도우미(테스트에서만 import). 가짜 타이머로 시간을 흘리고, 실제 앱을 사람처럼 누른다. 4판(2026-12-16, 편집 책상).
 * 기준은 screens/types.ts 의 약속 — 장면 종류(kind)·점수는 "어떤 장면을 고를지" 정할 때만 테스트가 본다.
 * 규칙 쪽 testkit(src/lib/onair/play.testkit.ts)은 다른 사람이 고치는 중이라 쓰지 않는다 — 필요한 것은 아래에 따로 둔다.
 */
import { act, fireEvent, screen, within } from '@testing-library/react';
import { vi } from 'vitest';
import { CONTENT } from '@/lib/onair/content';
import { finishEpisode, newDraft, newSeason, orderFor, placeClip, reviewDue, scoreEpisode, setBait, toolLevelOf } from '@/lib/onair';
import { STORAGE_KEYS } from '@/lib/onair/storage';
import type { DayId, EditDraft, EpisodeOrdinal, EpisodeScore, Order, Scene, SceneId, SceneView, Season, SlotIndex, ToolLevel } from '@/lib/onair/types';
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

/** 조건이 될 때까지 시간을 흘린다(최대 maxMs). 됐으면 true */
export function tickUntil(cond: () => boolean, maxMs = 15000, step = 100): boolean {
  for (let t = 0; t < maxMs; t += step) {
    if (cond()) return true;
    tick(step, Math.min(step, 50));
  }
  return cond();
}

/** 사람처럼 화면을 잠깐 보고 누른다(OnairApp 의 입력 가드 뒤) */
export const settle = (): void => tick(PHASE_INPUT_GUARD_MS + 40);

export const phase = (): string | null => document.querySelector('main')?.getAttribute('data-phase') ?? null;
export const savedRaw = (): string | null => window.localStorage.getItem(STORAGE_KEYS.season);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const saved = (): any => JSON.parse(savedRaw() ?? 'null');
export const putSeason = (s: Season): void => window.localStorage.setItem(STORAGE_KEYS.season, JSON.stringify(s));
export const btn = (name: string | RegExp): HTMLElement => screen.getByRole('button', { name });
export const qbtn = (name: string | RegExp): HTMLElement | null => screen.queryByRole('button', { name });
export const screenEl = (name: string): HTMLElement | null => document.querySelector<HTMLElement>(`[data-screen="${name}"]`);

/* ───────────── 장면 · 하루 ───────────── */

export const DAYS: readonly DayId[] = CONTENT.dayOrder;

export const sceneById = (id: SceneId | string): Scene => {
  const s = CONTENT.scenes.find((x) => x.id === id);
  if (!s) throw new Error(`no scene ${id}`);
  return s;
};
/** 그 하루의 장면 8개(하루 순서) */
export const dayOf = (day: DayId): Scene[] => CONTENT.scenes.filter((s) => s.day === day);
export const viewOf = (s: Scene): SceneView => ({ id: s.id, day: s.day, time: s.time, title: s.title, line: s.line });
export const itemOf = (s: Scene): SceneItem => ({ view: viewOf(s), guest: CONTENT.days[s.day].guest });
export const viewsMap = (): ReadonlyMap<SceneId, SceneView> => new Map(CONTENT.scenes.map((s) => [s.id, viewOf(s)]));
export const tapeLabel = (day: DayId): string => `${CONTENT.days[day].guest}의 하루`;

/** 34세 시즌의 편 순서(첫 편은 또래 편 kim) */
export const ORDER_34: readonly DayId[] = ['kim', 'haneul', 'daeun', 'hansol', 'jung', 'lee'];
/** 나이 → 또래 편(3판 약속: 15~19 haneul · 20~23 daeun · 24~29 hansol · 30~39 kim · 40~49 jung · 50~59 lee) */
export function expectedHome(age: number): DayId {
  if (age >= 50) return 'lee';
  if (age >= 40) return 'jung';
  if (age >= 30) return 'kim';
  if (age >= 24) return 'hansol';
  if (age >= 20) return 'daeun';
  return 'haneul';
}
/** 또래 편을 맨 앞에 두고 나머지는 나이 순 */
export const orderFrom = (home: DayId): DayId[] => [home, ...DAYS.filter((d) => d !== home)];

/* ───────────── 씨앗 ───────────── */

/** 사원증 발급 때의 randomSeed() 를 고정한다(crypto.getRandomValues 를 가로챔. afterEach 의 restoreAllMocks 가 되돌린다) */
export function fixSeed(seed: number): void {
  vi.spyOn(globalThis.crypto, 'getRandomValues').mockImplementation(((a: Uint32Array) => {
    a[0] = seed >>> 0;
    return a;
  }) as never);
}

/** 조건에 맞는 씨앗(1부터 차례로 찾는다 — 결정론) */
export function seedWhere(pred: (seed: number) => boolean, from = 1): number {
  for (let s = from; s < from + 20000; s++) if (pred(s)) return s;
  throw new Error('씨앗을 못 찾음');
}
export const orderOf = (day: DayId, seed: number): Order => orderFor(CONTENT, day, seed);

/* ───────────── 편집 계획(엔진으로 미리 계산) ───────────── */

export interface EpPlan {
  /** 타임라인에 올릴 장면 번호(0~7, 하루 순서의 번호) 3개 — 올리는 순서 = 장비 1 이상에서는 방송 순서 */
  order: readonly number[];
  /** 칸마다 낚시 자막(장비 2에서만 뜻이 있다). 없으면 모두 담백 */
  baits?: readonly boolean[];
}

/** 계획대로 엔진을 돌려 편집 끝의 초안과 점수를 만든다(UI 의 PLACE·BAIT 와 같은 순서) */
export function simulate(day: DayId, seed: number, plan: EpPlan, tools: ToolLevel = 0, ordinal: EpisodeOrdinal = 0, retry = false): { draft: EditDraft; score: EpisodeScore } {
  if (plan.order.length !== 3) throw new Error('order 는 3개');
  let d = newDraft(CONTENT, day, ordinal, seed, { tools, retry });
  for (const i of plan.order) d = placeClip(d, d.scenes[i]).draft;
  (plan.baits ?? []).forEach((b, slot) => {
    if (b) d = setBait(d, slot as SlotIndex, true).draft;
  });
  return { draft: d, score: scoreEpisode(d, CONTENT.scenes, seed, retry ? 1 : 0) };
}

export interface PlanInfo extends EpPlan {
  final: number;
  small: number;
  met: boolean;
  chief: boolean;
  scandal: boolean;
}

/** 그 하루에서 할 수 있는 모든 계획. 장비 0 은 조합 56가지, 1 은 순서까지 336가지, 2 는 낚시 조합까지 */
const planCache = new Map<string, PlanInfo[]>();
export function allPlans(day: DayId, seed: number, tools: ToolLevel = 0, retry = false): PlanInfo[] {
  const key = `${day}:${seed}:${tools}:${retry}`;
  const hit = planCache.get(key);
  if (hit) return hit;
  const scenes = dayOf(day);
  const out: PlanInfo[] = [];
  const baitSets: boolean[][] = tools === 2 ? [0, 1, 2, 3, 4, 5, 6, 7].map((m) => [Boolean(m & 1), Boolean(m & 2), Boolean(m & 4)]) : [[false, false, false]];
  for (let a = 0; a < 8; a++)
    for (let b = 0; b < 8; b++)
      for (let c = 0; c < 8; c++) {
        if (a === b || b === c || a === c) continue;
        if (tools === 0 && !(a < b && b < c)) continue;
        for (const baits of baitSets) {
          const order = [a, b, c];
          const { draft, score } = simulate(day, seed, { order, baits }, tools, 0, retry);
          out.push({
            order,
            baits,
            final: score.finalTenths,
            small: order.filter((i) => scenes[i].kind === 'small').length,
            met: score.order.met,
            chief: draft.timeline.some((e) => e?.sceneId === draft.chiefScene),
            scandal: score.scandal?.hit === true,
          });
        }
      }
  planCache.set(key, out);
  return out;
}
export const maxPlan = (day: DayId, seed: number, tools: ToolLevel = 0, retry = false): PlanInfo => allPlans(day, seed, tools, retry).reduce((a, b) => (b.final > a.final ? b : a));
export const minPlan = (day: DayId, seed: number, tools: ToolLevel = 0, retry = false): PlanInfo => allPlans(day, seed, tools, retry).reduce((a, b) => (b.final < a.final ? b : a));
/** 작은 장면을 정확히 n장 넣는 계획(낚시 없음, 가장 앞쪽 조합) */
export const smallPlan = (day: DayId, seed: number, n: number): PlanInfo => {
  const p = allPlans(day, seed, 0).find((x) => x.small === n);
  if (!p) throw new Error(`작은 장면 ${n}장 계획 없음`);
  return p;
};
/** 작은 장면만, 앞에서부터 3장 */
export const smallFirstThree = (day: DayId): EpPlan => ({
  order: dayOf(day)
    .map((s, i) => (s.kind === 'small' ? i : -1))
    .filter((i) => i >= 0)
    .slice(0, 3),
});
export const FIRST_THREE: EpPlan = { order: [0, 1, 2] };

/** 끝낸 편 수 → 장비 단계(약속: 2 미만 0 · 2~3 1 · 4 이상 2) */
export const toolsAt = (done: number): ToolLevel => (done >= 4 ? 2 : done >= 2 ? 1 : 0);

/**
 * 엔진으로 시즌을 만든다(이어 하기 테스트용). days[i] 를 plans[i] 대로(장비는 그때 끝낸 편 수로). 회의는 다음 주 편을 하기 전에 본 것으로 친다.
 * reviewsSeen 을 주면 마지막에 그 값으로 덮는다.
 */
export function buildSeason(
  age: number,
  seed: number,
  days: readonly DayId[],
  plans: readonly EpPlan[] | ((day: DayId, i: number, tools: ToolLevel) => EpPlan) = () => FIRST_THREE,
  reviewsSeen?: number,
): Season {
  let s = newSeason({ age, nickname: '새벽PD', seed, issuedOn: '2026-12-16', version: CONTENT.version }, CONTENT);
  days.forEach((day, i) => {
    if (reviewDue(s) !== null) s = { ...s, reviewsSeen: s.reviewsSeen + 1 };
    const tools = toolLevelOf(s);
    const plan = typeof plans === 'function' ? plans(day, i, tools) : plans[i];
    const { draft, score } = simulate(day, seed, plan, tools, i as EpisodeOrdinal);
    const next = finishEpisode(s, draft, score);
    if (next.episodes.length !== s.episodes.length + 1) throw new Error(`편 기록 실패: ${day}`);
    s = next;
  });
  if (reviewsSeen !== undefined) s = { ...s, reviewsSeen };
  return s;
}

/* ───────────── 사람처럼 누르기 ───────────── */

/** 이야기 컷을 끝까지 탭으로 넘긴다(intro·tape — tape 는 주문 쪽지까지). 화면(phase)이 바뀌면 멈춘다 */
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

/** 테이프 컷을 주문 쪽지가 뜰 때까지만 넘긴다(쪽지는 남겨 둔다) */
export function tapTapeToOrder(): void {
  for (let i = 0; i < 20 && !document.querySelector('.oap-order-note') && phase() === 'tape'; i++) {
    tick(400);
    fireEvent.click(screenEl('Story')!);
  }
  if (!document.querySelector('.oap-order-note')) throw new Error('주문 쪽지가 안 뜸');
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

/** 사원증 입력 → 발급 */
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

/** 타이틀 "이어 하기" */
export function resume(): void {
  settle();
  fireEvent.click(btn(COPY.title.resume));
}

/** 편성표의 테이프(프로그램 제목이 든 칸). open·locked 는 버튼, done 은 버튼이 아니라 null */
export function tapeButton(day: DayId): HTMLElement | null {
  const title = screen.getByText(CONTENT.days[day].program, { selector: '.oap-cell-title' });
  return title.closest('button');
}
/** 편성표 칸(li) */
export function tapeCell(day: DayId): HTMLElement {
  return screen.getByText(CONTENT.days[day].program, { selector: '.oap-cell-title' }).closest('li') as HTMLElement;
}

/** 편성표 머리의 글 */
export const scheduleLead = (): string => document.querySelector('.oap-sched-lead')?.textContent ?? '';
export const goalText = (): string => document.querySelector('.oap-goal')?.textContent ?? '';
export const rankChip = (): string => document.querySelector('.oap-rank-chip')?.textContent ?? '';

/* ───────────── 편집 책상(UI) ───────────── */

export const binCells = (): HTMLElement[] => Array.from(document.querySelectorAll<HTMLElement>('.oap-desk-bin button'));
export const mainBtn = (): HTMLElement => document.querySelector<HTMLElement>('.oap-desk-main-btn')!;
export const airBtn = (): HTMLElement => document.querySelector<HTMLElement>('.oap-desk-air')!;
export const slotEls = (): Element[] => Array.from(document.querySelectorAll('.oap-desk-slot'));
/** 타임라인 칸의 제목(빈 칸은 COPY.desk.emptySlot) */
export const timelineTitles = (): (string | null)[] => slotEls().map((e) => e.querySelector('.oap-desk-slottitle')?.textContent ?? null);
export const swapBtn = (k: 0 | 1): HTMLElement => screen.getByRole('button', { name: COPY.desk.swap(k + 1, k + 2) });
export const monitorTitle = (): string | null => document.querySelector('.oap-desk-cap-title')?.textContent ?? null;

/** 원본 i번(하루 순서)을 모니터에 띄운다 */
export function selectClip(i: number): void {
  fireEvent.click(binCells()[i]);
}
/** 원본 i번을 띄우고 주 버튼(올리기/빼기/바꿔 넣기) */
export function pressMain(i: number): void {
  selectClip(i);
  fireEvent.click(mainBtn());
}
/** 칸 slot 의 자막을 낚시(true)/담백(false)으로(그 칸의 클립을 띄우고 라디오) */
export function setCaption(slot: number, bait: boolean): void {
  fireEvent.click(slotEls()[slot]);
  fireEvent.click(screen.getByRole('radio', { name: new RegExp(bait ? COPY.desk.captionBait : COPY.desk.captionPlain) }));
}

/** 책상에서 계획대로 올리고(+낚시) — "방송 내보내기"는 누르지 않는다 */
export function deskPlace(plan: EpPlan): void {
  for (const i of plan.order) pressMain(i);
  (plan.baits ?? []).forEach((b, slot) => {
    if (b) setCaption(slot, true);
  });
}

/** 계획대로 올리고 "방송 내보내기" → 방송이 막 시작된 때에 멈춘다 */
export function editDay(plan: EpPlan): void {
  deskPlace(plan);
  fireEvent.click(airBtn());
  if (!tickUntil(() => phase() === 'air', 1500, 20)) throw new Error(`방송이 시작되지 않음: ${phase()}`);
}

/** 방송이 끝나 결과가 뜰 때까지 */
export function waitResult(): void {
  if (!tickUntil(() => phase() === 'result', 18000)) throw new Error(`결과가 아님: ${phase()}`);
}

/** 편성표 → 테이프(+주문 쪽지) → 책상 진입(입력 가드 뒤) */
export function openToEdit(day: DayId): void {
  settle();
  const b = tapeButton(day);
  if (!b || b.getAttribute('aria-disabled') === 'true') throw new Error(`테이프 ${day} 를 열 수 없음`);
  fireEvent.click(b);
  tapStoryThrough();
  settle();
}

/** 편성표에서 편 하나: 테이프 → 책상 → 방송 → 결과 → 퇴근하기. 끝나면 편성표 또는 회의 */
export function playEpisode(day: DayId, plan: EpPlan = FIRST_THREE): void {
  openToEdit(day);
  editDay(plan);
  waitResult();
  settle();
  fireEvent.click(btn(COPY.result.leave));
  tick(800);
}

/** 회의 화면: 버튼이 나오면 누르고 다음 화면까지. 재편집을 권하면 "경위서 쓰고 넘어가기" */
export function passReview(): void {
  if (phase() !== 'review') throw new Error(`회의가 아님: ${phase()}`);
  tick(2500);
  const b = qbtn(COPY.review.skip) ?? qbtn(COPY.review.toNextWeek) ?? btn(COPY.review.leave);
  const nextIsFinale = qbtn(COPY.review.toNextWeek) === null && document.querySelector('.oap-rev-title')?.textContent === COPY.review.title(2);
  fireEvent.click(b);
  tick(nextIsFinale ? 2600 : 900);
}

/** 상영을 끝까지(자동 진행) 보고, 지나간 자막·장면 제목·출연자 줄을 순서대로 모은다 */
export function watchScreening(maxMs = 120_000): { captions: string[]; titles: string[]; guests: string[] } {
  const captions: string[] = [];
  const titles: string[] = [];
  const guests: string[] = [];
  for (let t = 0; t < maxMs && phase() === 'screening'; t += 100) {
    tick(100, 50);
    const cap = document.querySelector('.oap-scr-cap')?.textContent ?? null;
    if (cap && captions[captions.length - 1] !== cap) captions.push(cap);
    const layer = document.querySelector('.oap-scr-scene.is-in');
    const h = layer?.querySelector('h2')?.textContent ?? null;
    if (h && titles[titles.length - 1] !== h) {
      titles.push(h);
      guests.push((layer?.querySelector('.oap-scr-tape')?.textContent ?? '').split('·')[0].trim());
    }
  }
  return { captions, titles, guests };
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

/** 문서 안 어떤 속성 값에도 종류 낱말이 없다 */
export function attrLeak(): string[] {
  const hits: string[] = [];
  document.querySelectorAll('*').forEach((el) => {
    for (const a of Array.from(el.attributes)) {
      if (/\b(stim|small|kind)\b/i.test(a.name) || /\b(stim|small)\b/i.test(a.value)) hits.push(`${el.tagName}[${a.name}=${a.value}]`);
    }
  });
  return hits;
}

/** 버튼의 접근 가능한 이름: aria-label → aria-labelledby → 안의 글(그림의 aria-label 포함). package.json 에 없는 라이브러리에 기대지 않으려고 직접 센다 */
export function accessibleName(el: Element): string {
  const label = el.getAttribute('aria-label');
  if (label) return label;
  const by = el.getAttribute('aria-labelledby');
  if (by) return by.split(/\s+/).map((id) => document.getElementById(id)?.textContent ?? '').join(' ');
  const inner = Array.from(el.querySelectorAll('[aria-label]')).map((n) => n.getAttribute('aria-label') ?? '').join(' ');
  return `${el.textContent ?? ''} ${inner}`;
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
