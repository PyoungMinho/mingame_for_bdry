// @vitest-environment jsdom
/**
 * /onair 화면 단위 테스트 — props 를 직접 넣어 screens/types.ts 의 약속(주석)을 하나씩 확인한다.
 * 가짜 타이머로 시간을 흘린다. 화면은 animationend 가 아니라 setTimeout 으로 넘어가야 한다(가짜 타이머에서 CSS 는 돌지 않음).
 */
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { StrictMode, type ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CONTENT } from '@/lib/onair/content';
import { newDraft, newSeason } from '@/lib/onair';
import type { CreditsModel, EditDraft, SceneId, SlotEntry } from '@/lib/onair/types';
import { COPY } from './copy';
import { Sheet } from './lib/Sheet';
import {
  CreditsScreen,
  EditScreen,
  IdCardScreen,
  PickScreen,
  PromptScreen,
  ResultScreen,
  ScheduleScreen,
  ScreeningScreen,
  StoryScreen,
  TitleScreen,
  AirScreen,
} from './screens';
import type { EditScreenProps, ScreeningPart } from './screens/types';
import type { Feedback } from './state';
import { dayOf, itemOf, tick, useFakeClock, viewOf, viewsMap } from './test-utils';

beforeEach(() => {
  useFakeClock();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const chrome = (reducedMotion = false) => ({ soundOn: true, onToggleSound: vi.fn(), reducedMotion });
const strict = (el: ReactElement) => render(<StrictMode>{el}</StrictMode>);

/** 모든 버튼에 접근 가능한 이름이 있다 */
function expectButtonsNamed(): void {
  for (const b of screen.queryAllByRole('button')) expect(accessibleName(b).trim(), b.outerHTML.slice(0, 120)).not.toBe('');
}

/** 버튼의 접근 가능한 이름: aria-label → aria-labelledby → 안의 글(그림의 aria-label 포함). package.json 에 없는 라이브러리에 기대지 않으려고 직접 센다 */
function accessibleName(el: Element): string {
  const label = el.getAttribute('aria-label');
  if (label) return label;
  const by = el.getAttribute('aria-labelledby');
  if (by) return by.split(/\s+/).map((id) => document.getElementById(id)?.textContent ?? '').join(' ');
  const inner = Array.from(el.querySelectorAll('[aria-label]')).map((n) => n.getAttribute('aria-label') ?? '').join(' ');
  return `${el.textContent ?? ''} ${inner}`;
}

/* ───────────────────────── ScreeningScreen ───────────────────────── */

describe('ScreeningScreen', () => {
  const b4 = dayOf(4);
  const b2 = dayOf(2);
  const two: ScreeningPart[] = [{ caption: COPY.screening.captionUnaired, items: [itemOf(b4[3]), itemOf(b4[4])] }];
  /** 어둠 1.0 + 자막 2.0 + 장면 3.2 × n */
  const total = (n: number, parts = 1) => parts * 3000 + n * 3200;
  const curTitle = () => document.querySelector('.oap-scr-scene.is-in h2')?.textContent ?? null;

  it('자동 진행: onMusicStart 는 첫 장면이 뜰 때 정확히 한 번, onDone 은 끝에 정확히 한 번', () => {
    const music = vi.fn();
    const done = vi.fn();
    render(<ScreeningScreen {...chrome()} parts={two} onMusicStart={music} onDone={done} />);
    tick(2900);
    expect(music).not.toHaveBeenCalled();
    expect(curTitle()).toBeNull();
    expect(document.querySelector('.oap-scr-cap')?.textContent).toBe(COPY.screening.captionUnaired);
    tick(300);
    expect(curTitle()).toBe(b4[3].title);
    expect(music).toHaveBeenCalledTimes(1);
    tick(total(2) - 3200 - 300);
    expect(done).not.toHaveBeenCalled();
    tick(600);
    expect(done).toHaveBeenCalledTimes(1);
    tick(10000);
    expect(music).toHaveBeenCalledTimes(1);
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('StrictMode 에서도 음악·끝 신호가 한 번씩', () => {
    const music = vi.fn();
    const done = vi.fn();
    strict(<ScreeningScreen {...chrome()} parts={two} onMusicStart={music} onDone={done} />);
    tick(total(2) + 3000);
    expect(music).toHaveBeenCalledTimes(1);
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('탭으로 먼저 넘김: 장면이 뜬 뒤 0.7초 안의 탭은 무시, 그 뒤엔 다음 장면 → 마지막에서 onDone 한 번(자동 진행이 겹쳐도)', () => {
    const done = vi.fn();
    render(<ScreeningScreen {...chrome()} parts={two} onMusicStart={vi.fn()} onDone={done} />);
    const root = document.querySelector('[data-screen="Screening"]')!;
    fireEvent.click(root); // 어둠: 무시
    tick(1500);
    fireEvent.click(root); // 자막: 무시
    tick(1600); // 첫 장면 뜬 지 약 0.1초
    expect(curTitle()).toBe(b4[3].title);
    fireEvent.click(root);
    tick(400);
    fireEvent.click(root); // 0.5초: 아직 무시
    expect(curTitle()).toBe(b4[3].title);
    tick(400);
    fireEvent.click(root); // 0.9초: 넘어감
    expect(curTitle()).toBe(b4[4].title);
    tick(800);
    fireEvent.click(root);
    expect(done).toHaveBeenCalledTimes(1);
    fireEvent.click(root);
    tick(8000);
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('parts 가 비면 곧바로 onDone 한 번(음악은 없음) — StrictMode 포함', () => {
    const music = vi.fn();
    const done = vi.fn();
    strict(<ScreeningScreen {...chrome()} parts={[]} onMusicStart={music} onDone={done} />);
    act(() => {});
    expect(done).toHaveBeenCalledTimes(1);
    tick(5000);
    expect(done).toHaveBeenCalledTimes(1);
    expect(music).not.toHaveBeenCalled();
  });

  it('items 가 빈 부는 건너뛴다(자막도 나오지 않음)', () => {
    const done = vi.fn();
    render(
      <ScreeningScreen
        {...chrome()}
        parts={[
          { caption: COPY.screening.captionUnaired, items: [] },
          { caption: COPY.screening.captionUpcoming, items: [itemOf(b2[0])] },
        ]}
        onMusicStart={vi.fn()}
        onDone={done}
      />,
    );
    tick(1200);
    expect(document.querySelector('.oap-scr-cap')?.textContent).toBe(COPY.screening.captionUpcoming);
    tick(total(1) - 1200 + 200);
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('두 부: 1부 장면들 → 어둠·2부 자막 → 2부 장면들 순서', () => {
    const titles: string[] = [];
    const caps: string[] = [];
    render(
      <ScreeningScreen
        {...chrome()}
        parts={[
          { caption: COPY.screening.captionUnaired, items: [itemOf(b2[0]), itemOf(b2[1])] },
          { caption: COPY.screening.captionUpcoming, items: [itemOf(b4[0])] },
        ]}
        onMusicStart={vi.fn()}
        onDone={vi.fn()}
      />,
    );
    for (let t = 0; t < total(3, 2) + 500; t += 100) {
      tick(100, 50);
      const c = document.querySelector('.oap-scr-cap')?.textContent;
      if (c && caps[caps.length - 1] !== c) caps.push(c);
      const h = curTitle();
      if (h && titles[titles.length - 1] !== h) titles.push(h);
    }
    expect(caps).toEqual([COPY.screening.captionUnaired, COPY.screening.captionUpcoming]);
    expect(titles).toEqual([b2[0].title, b2[1].title, b4[0].title]);
  });

  it('키보드 Enter·Space·→ 로도 넘긴다(장면이 뜨고 0.7초 뒤), 소리 버튼 위의 키는 넘기지 않는다', () => {
    const done = vi.fn();
    const three: ScreeningPart[] = [{ caption: COPY.screening.captionUnaired, items: [itemOf(b4[0]), itemOf(b4[1]), itemOf(b4[2])] }];
    render(<ScreeningScreen {...chrome()} parts={three} onMusicStart={vi.fn()} onDone={done} />);
    tick(3000 + 800);
    fireEvent.keyDown(screen.getByRole('button', { name: COPY.sound.on }), { key: 'Enter' });
    expect(curTitle()).toBe(b4[0].title);
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(curTitle()).toBe(b4[1].title);
    tick(800);
    fireEvent.keyDown(window, { key: ' ' });
    expect(curTitle()).toBe(b4[2].title);
    tick(800);
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('움직임 줄이기: 겹쳐 넘어가는 이전 장면 층·확대 움직임이 없다(시간 흐름은 그대로)', () => {
    render(<ScreeningScreen {...chrome(true)} parts={two} onMusicStart={vi.fn()} onDone={vi.fn()} />);
    tick(3000 + 3200 + 200);
    expect(curTitle()).toBe(b4[4].title);
    expect(document.querySelector('.oap-scr-scene.is-out')).toBeNull();
    expect(document.querySelector('.oap-scr-zoom')).toBeNull();
  });

  it('숫자·댓글·진행 표시가 없고, 버튼은 소리 하나뿐', () => {
    render(<ScreeningScreen {...chrome()} parts={two} onMusicStart={vi.fn()} onDone={vi.fn()} />);
    tick(3300);
    expect(screen.getAllByRole('button')).toHaveLength(1);
    // 낭독기 전용 알림(.oap-scr-sr, 보이지 않음)의 "장면 n / N" 은 COPY.screening.sr 이 의도한 것 — 보이는 글만 본다
    const visible = document.querySelector('.oap-scr-stage')!.textContent ?? '';
    expect(visible).not.toMatch(/%|\d+\s*\/\s*\d+/);
  });
});

/* ───────────────────────── PromptScreen ───────────────────────── */

describe('PromptScreen', () => {
  it('기본 갈래: 버튼은 4.0초 전에는 없고, 그 전의 탭은 아무 일도 안 한다', () => {
    const next = vi.fn();
    render(<PromptScreen {...chrome()} branch="unaired" chiefAired={CONTENT.chief.branchAired} onNext={next} />);
    for (let t = 0; t < 3900; t += 300) {
      fireEvent.click(document.querySelector('[data-screen="Prompt"]')!);
      fireEvent.keyDown(window, { key: 'Enter' });
      tick(300);
    }
    expect(screen.queryByRole('button', { name: COPY.prompt.button })).toBeNull();
    expect(screen.getByText(COPY.prompt.line)).toBeInTheDocument();
    expect(next).not.toHaveBeenCalled();
    tick(200);
    fireEvent.click(screen.getByRole('button', { name: COPY.prompt.button }));
    expect(next).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(CONTENT.chief.branchAired)).toBeNull();
  });

  it('방송분 갈래: 국장 말풍선이 먼저, 한 줄·버튼은 방송분 문구, 버튼은 6.0초 전에는 없다', () => {
    const next = vi.fn();
    render(<PromptScreen {...chrome()} branch="aired" chiefAired={CONTENT.chief.branchAired} onNext={next} />);
    tick(700);
    expect(screen.getByText(CONTENT.chief.branchAired)).toBeInTheDocument();
    expect(screen.queryByText(COPY.prompt.lineAired)).toBeNull();
    tick(5200);
    expect(screen.getByText(COPY.prompt.lineAired)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: COPY.prompt.buttonAired })).toBeNull();
    fireEvent.click(document.querySelector('[data-screen="Prompt"]')!);
    expect(next).not.toHaveBeenCalled();
    tick(200);
    fireEvent.click(screen.getByRole('button', { name: COPY.prompt.buttonAired }));
    expect(next).toHaveBeenCalledTimes(1);
  });
});

/* ───────────────────────── PickScreen ───────────────────────── */

describe('PickScreen', () => {
  const items = dayOf(4).slice(0, 5).map(itemOf);
  const base = { ...chrome(), branch: 'unaired' as const, items, upcomingCount: 0, feedback: null as Feedback | null };

  it('0장이면 만들기 버튼이 꺼진 모양이고 눌러도 onMake 없이 안내, 고르면 켜진다', () => {
    const make = vi.fn();
    const { rerender } = render(<PickScreen {...base} picks={[]} onToggle={vi.fn()} onMake={make} />);
    const mk = screen.getByRole('button', { name: COPY.pick.make });
    expect(mk).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(mk);
    expect(make).not.toHaveBeenCalled();
    expect(screen.getByText(COPY.pick.off)).toBeInTheDocument();
    rerender(<PickScreen {...base} picks={[items[1].view.id]} onToggle={vi.fn()} onMake={make} />);
    expect(screen.getByRole('button', { name: COPY.pick.make })).toHaveAttribute('aria-disabled', 'false');
    fireEvent.click(screen.getByRole('button', { name: COPY.pick.make }));
    expect(make).toHaveBeenCalledTimes(1);
  });

  it('카드를 누르면 onToggle(장면 id), 고른 카드는 aria-pressed, 칩은 "n / 3"', () => {
    const toggle = vi.fn();
    render(<PickScreen {...base} picks={[items[2].view.id, items[0].view.id]} onToggle={toggle} onMake={vi.fn()} />);
    const cards = Array.from(document.querySelectorAll<HTMLElement>('.oap-pick-card'));
    expect(cards.map((c) => c.getAttribute('aria-pressed'))).toEqual(['true', 'false', 'true', 'false', 'false']);
    expect(screen.getByLabelText(COPY.pick.chip(2))).toBeInTheDocument();
    fireEvent.click(cards[4]);
    expect(toggle).toHaveBeenCalledWith(items[4].view.id);
    expect(cards[0].querySelector('.oap-pick-num')?.textContent).toBe('2'); // 고른 순서
  });

  it('feedback limit(새 seq) → "3장까지 고를 수 있어요", 같은 seq 가 다시 와도 한 번, 들어오기 전 신호에는 반응 없음', () => {
    const limit = (seq: number): Feedback => ({ seq, event: { type: 'pick', result: 'limit' } });
    const picks = items.slice(0, 3).map((i) => i.view.id);
    const { rerender } = render(<PickScreen {...base} picks={picks} feedback={limit(4)} onToggle={vi.fn()} onMake={vi.fn()} />);
    expect(screen.queryByText(COPY.pick.limit)).toBeNull();
    rerender(<PickScreen {...base} picks={picks} feedback={limit(5)} onToggle={vi.fn()} onMake={vi.fn()} />);
    expect(screen.getByText(COPY.pick.limit)).toBeInTheDocument();
    tick(2100);
    expect(screen.queryByText(COPY.pick.limit)).toBeNull();
    rerender(<PickScreen {...base} picks={picks} feedback={limit(5)} onToggle={vi.fn()} onMake={vi.fn()} />);
    expect(screen.queryByText(COPY.pick.limit)).toBeNull();
  });

  it('upcomingCount > 0 이면 "아직 오지 않은 장면 N장", 방송분 갈래 제목은 "방송분"', () => {
    const { rerender } = render(<PickScreen {...base} upcomingCount={5} picks={[]} onToggle={vi.fn()} onMake={vi.fn()} />);
    expect(screen.getByText(COPY.pick.upcoming(5))).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: COPY.pick.titleUnaired })).toBeInTheDocument();
    rerender(<PickScreen {...base} branch="aired" picks={[]} onToggle={vi.fn()} onMake={vi.fn()} />);
    expect(screen.getByRole('heading', { name: COPY.pick.titleAired })).toBeInTheDocument();
    expect(screen.queryByText(/아직 오지 않은 장면/)).toBeNull();
  });

  it('items 가 비면 "고를 장면이 없어요" + "그대로 크레딧 보기"(onMake)', () => {
    const make = vi.fn();
    render(<PickScreen {...base} items={[]} picks={[]} onToggle={vi.fn()} onMake={make} />);
    expect(screen.getByText(COPY.pick.empty)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: COPY.pick.emptyMake }));
    expect(make).toHaveBeenCalledTimes(1);
    expectButtonsNamed();
  });
});

/* ───────────────────────── CreditsScreen ───────────────────────── */

describe('CreditsScreen', () => {
  const model = (n: number): CreditsModel => ({
    show: '오늘도 방송은 나갑니다',
    heading: '34세의 미방송분',
    scenes: dayOf(4)
      .slice(0, n)
      .map((s) => ({ id: s.id, title: s.title })),
    roles: [
      { label: '출연', value: '나' },
      { label: '연출', value: '새벽PD' },
      { label: '편집', value: '새벽PD' },
      { label: '제작', value: '34년의 하루들' },
    ],
    closing: '이 방송은 아직 끝나지 않았습니다.',
  });

  for (const n of [0, 1, 3]) {
    it(`장면 ${n}장: 그만큼의 칸과 제목`, () => {
      render(<CreditsScreen {...chrome()} credits={model(n)} hostLine={null} onNewSeason={vi.fn()} />);
      expect(document.querySelectorAll('.oap-cred-cell')).toHaveLength(n);
      expect(Array.from(document.querySelectorAll('.oap-cred-cap')).map((e) => e.textContent)).toEqual(dayOf(4).slice(0, n).map((s) => s.title));
      expect(screen.getByText('34세의 미방송분')).toBeInTheDocument();
      expect(screen.getByText('이 방송은 아직 끝나지 않았습니다.')).toBeInTheDocument();
    });
  }

  it('hostLine 이 있을 때만 진행자 줄', () => {
    const { rerender } = render(<CreditsScreen {...chrome()} credits={model(1)} hostLine={null} onNewSeason={vi.fn()} />);
    expect(document.querySelector('.oap-cred-host')).toBeNull();
    rerender(<CreditsScreen {...chrome()} credits={model(1)} hostLine="작은 장면 남음 7 / 15" onNewSeason={vi.fn()} />);
    expect(screen.getByText('작은 장면 남음 7 / 15')).toBeInTheDocument();
  });

  it('"새 시즌 시작"은 잠시 뒤 나타나고(움직임 줄이기면 즉시) 누르면 onNewSeason', () => {
    const go = vi.fn();
    const { unmount } = render(<CreditsScreen {...chrome()} credits={model(3)} hostLine={null} onNewSeason={go} />);
    expect(screen.queryByRole('button', { name: COPY.credits.newSeason })).toBeNull();
    tick(3000);
    fireEvent.click(screen.getByRole('button', { name: COPY.credits.newSeason }));
    expect(go).toHaveBeenCalledTimes(1);
    unmount();
    render(<CreditsScreen {...chrome(true)} credits={model(3)} hostLine={null} onNewSeason={go} />);
    act(() => {});
    expect(screen.getByRole('button', { name: COPY.credits.newSeason })).toBeInTheDocument();
    expect(screen.getByText('34년의 하루들')).toBeInTheDocument();
  });
});

/* ───────────────────────── StoryScreen ───────────────────────── */

describe('StoryScreen', () => {
  const root = () => document.querySelector('[data-screen="Story"]')!;

  it('intro: 건너뛰기 → onDone 한 번(연타해도)', () => {
    const done = vi.fn();
    render(<StoryScreen {...chrome()} variant="intro" cuts={CONTENT.story.brief} lastHint={COPY.story.toSchedule} onDone={done} />);
    const skip = screen.getByRole('button', { name: COPY.story.skip });
    fireEvent.click(skip);
    fireEvent.click(skip);
    fireEvent.click(root());
    expect(done).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('button', { name: COPY.story.back })).toBeNull();
  });

  it('intro: 탭으로 줄·컷을 넘기고 마지막 줄 뒤 탭에서 onDone, 마지막 컷에만 lastHint', () => {
    const done = vi.fn();
    render(<StoryScreen {...chrome()} variant="intro" cuts={CONTENT.story.brief} lastHint={COPY.story.toSchedule} onDone={done} />);
    fireEvent.click(root()); // 첫 줄 전 탭: 무시
    tick(400);
    expect(root().querySelectorAll('.oap-line')).toHaveLength(1);
    fireEvent.click(root());
    expect(screen.getByText(COPY.story.next)).toBeInTheDocument();
    fireEvent.click(root()); // 다음 컷
    tick(400);
    fireEvent.click(root());
    expect(screen.getByText(COPY.story.toSchedule)).toBeInTheDocument();
    expect(done).not.toHaveBeenCalled();
    fireEvent.click(root());
    fireEvent.click(root());
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('tape: ← 는 onBack(onDone 아님), 건너뛰기 없음, 그림 글자(artText)', () => {
    const back = vi.fn();
    const done = vi.fn();
    render(
      <StoryScreen {...chrome()} variant="tape" cuts={[{ art: 'tape', artText: '김대리의 하루', lines: CONTENT.days[4].tape }]} lastHint={COPY.story.toEdit} onBack={back} onDone={done} />,
    );
    expect(screen.queryByRole('button', { name: COPY.story.skip })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: COPY.story.back }));
    expect(back).toHaveBeenCalledTimes(1);
    expect(done).not.toHaveBeenCalled();
    expect(screen.getByRole('img', { name: '김대리의 하루' })).toBeInTheDocument();
  });

  it('키보드 Enter·Space·→ 로 넘긴다', () => {
    const done = vi.fn();
    render(<StoryScreen {...chrome()} variant="intro" cuts={CONTENT.story.arrive} lastHint={COPY.story.toIdcard} onDone={done} />);
    tick(400);
    fireEvent.keyDown(window, { key: ' ' });
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('finale: 건너뛰기·← 없음, 안내 없음, 마지막 탭 뒤 약 2.2초 뒤 onDone 한 번(연타해도)', () => {
    const done = vi.fn();
    render(<StoryScreen {...chrome()} variant="finale" cuts={CONTENT.story.finale} lastHint="" onDone={done} />);
    expect(screen.queryByRole('button', { name: COPY.story.skip })).toBeNull();
    expect(screen.queryByRole('button', { name: COPY.story.back })).toBeNull();
    tick(1000);
    fireEvent.click(root());
    fireEvent.click(root()); // 다음 컷
    tick(1000);
    expect(document.querySelector('.oap-hint')?.textContent).toBe('');
    fireEvent.click(root()); // 마지막 줄 뒤 탭 → 꺼짐 시작
    expect(document.querySelector('.oap-blackout')).not.toBeNull();
    for (let k = 0; k < 5; k++) fireEvent.click(root());
    fireEvent.keyDown(window, { key: 'Enter' });
    tick(2000);
    expect(done).not.toHaveBeenCalled();
    tick(500);
    expect(done).toHaveBeenCalledTimes(1);
    tick(5000);
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('finale + 움직임 줄이기: 마지막 탭에서 즉시 onDone', () => {
    const done = vi.fn();
    render(<StoryScreen {...chrome(true)} variant="finale" cuts={CONTENT.story.finale} lastHint="" onDone={done} />);
    tick(10);
    fireEvent.click(root());
    fireEvent.click(root());
    tick(10);
    fireEvent.click(root());
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('컷이 비면 곧바로 onDone 한 번(StrictMode 포함)', () => {
    const done = vi.fn();
    strict(<StoryScreen {...chrome()} variant="intro" cuts={[]} lastHint="" onDone={done} />);
    act(() => {});
    expect(done).toHaveBeenCalledTimes(1);
  });
});

/* ───────────────────────── IdCardScreen ───────────────────────── */

describe('IdCardScreen', () => {
  const form = (onIssue = vi.fn(), prefill = { age: null as number | null, nickname: null as string | null }) =>
    render(<IdCardScreen {...chrome()} mode="form" season={null} prefill={prefill} onIssue={onIssue} onDone={vi.fn()} />);
  const age = () => screen.getByLabelText(COPY.idcard.ageLabel);
  const nick = () => screen.getByLabelText(COPY.idcard.nickLabel);
  const submit = () => fireEvent.click(screen.getByRole('button', { name: COPY.idcard.issue }));

  const cases: [string, string | null][] = [
    ['14', COPY.idcard.errRange],
    ['15', null],
    ['59', null],
    ['60', COPY.idcard.errRange],
    ['', COPY.idcard.errNumber],
    ['3a', COPY.idcard.errNumber],
    ['３４', COPY.idcard.errNumber],
    [' 34 ', null],
    ['-20', COPY.idcard.errNumber],
    ['34.5', COPY.idcard.errNumber],
  ];
  for (const [value, err] of cases) {
    it(`나이 "${value}" → ${err ?? '통과'}`, () => {
      const issue = vi.fn();
      form(issue);
      fireEvent.change(age(), { target: { value } });
      submit();
      if (err) {
        expect(issue).not.toHaveBeenCalled();
        const msg = screen.getByText(err);
        expect(age()).toHaveAttribute('aria-invalid', 'true');
        expect(age().getAttribute('aria-describedby')).toBe(msg.id);
        expect(msg.id).not.toBe('');
        expect(document.activeElement).toBe(age());
      } else {
        expect(issue).toHaveBeenCalledWith({ age: parseInt(value.trim(), 10), nickname: '' });
      }
    });
  }

  it('별명 9자는 오류(aria-describedby 연결), 8자는 통과, 앞뒤 공백은 지운다', () => {
    const issue = vi.fn();
    form(issue);
    fireEvent.change(age(), { target: { value: '34' } });
    fireEvent.change(nick(), { target: { value: '가나다라마바사아자' } });
    submit();
    expect(issue).not.toHaveBeenCalled();
    const msg = screen.getByText(COPY.idcard.errNick);
    expect(nick().getAttribute('aria-describedby')).toBe(msg.id);
    expect(document.activeElement).toBe(nick());
    fireEvent.change(nick(), { target: { value: '  가나다라마바사아 ' } });
    submit();
    expect(issue).toHaveBeenCalledWith({ age: 34, nickname: '가나다라마바사아' });
  });

  it('한글 조합 중 Enter 는 제출이 아니다(기본 동작 막음), 조합이 아니면 막지 않는다', () => {
    const issue = vi.fn();
    form(issue);
    fireEvent.change(age(), { target: { value: '34' } });
    expect(fireEvent.keyDown(nick(), { key: 'Enter', isComposing: true })).toBe(false);
    expect(issue).not.toHaveBeenCalled();
    expect(fireEvent.keyDown(nick(), { key: 'Enter', isComposing: false })).toBe(true);
  });

  it('prefill 값이 입력칸에 미리 채워지고, 그대로 받으면 그 값으로', () => {
    const issue = vi.fn();
    form(issue, { age: 41, nickname: '옛PD' });
    expect(age()).toHaveValue('41');
    expect(nick()).toHaveValue('옛PD');
    submit();
    expect(issue).toHaveBeenCalledWith({ age: 41, nickname: '옛PD' });
  });

  it('입력칸마다 label 이 있고, 오류가 없을 때는 aria-describedby·aria-invalid 가 없다', () => {
    form();
    expect(age().tagName).toBe('INPUT');
    expect(nick().tagName).toBe('INPUT');
    expect(age()).not.toHaveAttribute('aria-invalid');
    expect(age()).not.toHaveAttribute('aria-describedby');
    expectButtonsNamed();
  });

  it('issued: 별명·나이·발급일이 카드에, "편집실로" → onDone', () => {
    const done = vi.fn();
    const season = newSeason({ age: 34, nickname: '새벽PD', seed: 1, issuedOn: '2026-12-15', version: CONTENT.version });
    render(<IdCardScreen {...chrome()} mode="issued" season={season} prefill={{ age: null, nickname: null }} onIssue={vi.fn()} onDone={done} />);
    expect(screen.getByText('새벽PD')).toBeInTheDocument();
    expect(screen.getByText(/34\s*세/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: COPY.idcard.go }));
    expect(done).toHaveBeenCalledTimes(1);
  });
});

/* ───────────────────────── EditScreen ───────────────────────── */

describe('EditScreen', () => {
  const views = viewsMap();
  const day = dayOf(4);
  const entry = (i: number, byChief = false): SlotEntry => ({ sceneId: day[i].id as SceneId, byChief });
  const draftAt = (over: Partial<EditDraft> = {}): EditDraft => ({ ...newDraft(CONTENT.scenes, 4, 0), ...over });
  const props = (over: Partial<EditScreenProps> = {}): EditScreenProps => ({
    ...chrome(),
    draft: draftAt(),
    views,
    programTitle: CONTENT.programs[4],
    tapeLabel: '김대리의 하루',
    chiefMemo: CONTENT.chief.memos[0],
    canPass: true,
    feedback: null,
    onKeep: vi.fn(),
    onPass: vi.fn(),
    onSwapInto: vi.fn(),
    onChiefAccept: vi.fn(),
    onChiefIgnore: vi.fn(),
    onBack: vi.fn(),
    ...over,
  });
  const mustKeep = (seq: number): Feedback => ({ seq, event: { type: 'mustKeep' } });

  it('feedback 의 seq 가 같은 값으로 다시 와도 두 번 반응하지 않는다', () => {
    const p = props();
    const { rerender } = render(<EditScreen {...p} />);
    rerender(<EditScreen {...p} feedback={mustKeep(1)} />);
    expect(screen.getByText(COPY.edit.mustKeep)).toBeInTheDocument();
    tick(2400);
    expect(screen.queryByText(COPY.edit.mustKeep)).toBeNull();
    rerender(<EditScreen {...p} feedback={{ ...mustKeep(1) }} />); // 같은 seq, 새 객체
    expect(screen.queryByText(COPY.edit.mustKeep)).toBeNull();
    rerender(<EditScreen {...p} feedback={mustKeep(2)} />);
    expect(screen.getByText(COPY.edit.mustKeep)).toBeInTheDocument();
  });

  it('화면이 열릴 때 이미 있던 feedback(full·mustKeep)에는 반응하지 않는다', () => {
    const { unmount } = render(<EditScreen {...props({ feedback: { seq: 9, event: { type: 'full' } }, draft: draftAt({ slots: [entry(0), entry(1), entry(2)], cursor: 3 }) })} />);
    expect(screen.queryByText(COPY.edit.swapAsk)).toBeNull();
    unmount();
    render(<EditScreen {...props({ feedback: mustKeep(9) })} />);
    expect(screen.queryByText(COPY.edit.mustKeep)).toBeNull();
  });

  it('kept 신호 뒤 떠나는 카드가 남아 있는 동안(약 0.46초) 넣는다·넘긴다는 무시, 그 뒤엔 된다', () => {
    const p = props();
    const { rerender } = render(<EditScreen {...p} />);
    const d1 = draftAt({ cursor: 1, slots: [entry(0), null, null] });
    rerender(<EditScreen {...p} draft={d1} feedback={{ seq: 1, event: { type: 'kept', slot: 0, sceneId: day[0].id } }} />);
    fireEvent.click(screen.getByRole('button', { name: COPY.edit.keep }));
    fireEvent.click(screen.getByRole('button', { name: COPY.edit.pass }));
    expect(p.onKeep).not.toHaveBeenCalled();
    expect(p.onPass).not.toHaveBeenCalled();
    tick(500);
    fireEvent.click(screen.getByRole('button', { name: COPY.edit.keep }));
    expect(p.onKeep).toHaveBeenCalledTimes(1);
    expect(screen.getByText(COPY.edit.srKept(1, day[0].title, 2))).toBeInTheDocument();
  });

  it("chief 'showing': 뒤 화면 inert, 카톡은 약간 늦게(움직임 줄이기면 바로) 뜨고 초점이 카톡 안, 넣는다는 먹지 않음", () => {
    const p = props({ draft: draftAt({ cursor: 4, chief: 'showing', slots: [entry(0), null, null] }), canPass: false });
    render(<EditScreen {...p} />);
    const main = document.querySelector<HTMLElement & { inert?: boolean }>('.oap-edit-main')!;
    expect(main.inert).toBe(true);
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(screen.getByText(COPY.edit.keep).closest('button')!);
    expect(p.onKeep).not.toHaveBeenCalled();
    tick(500);
    const memo = screen.getByRole('dialog', { name: COPY.edit.memoFrom });
    expect(memo).toHaveAttribute('aria-modal', 'true');
    expect(memo.contains(document.activeElement)).toBe(true);
    expect(within(memo).getByText(CONTENT.chief.memos[0])).toBeInTheDocument();
    fireEvent.click(within(memo).getByRole('button', { name: COPY.edit.memoAccept }));
    expect(p.onChiefAccept).toHaveBeenCalledTimes(1);
    cleanup();
    render(<EditScreen {...props({ reducedMotion: true, draft: draftAt({ cursor: 4, chief: 'showing' }) })} />);
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(screen.getByRole('dialog', { name: COPY.edit.memoFrom })).toBeInTheDocument();
  });

  it("full 신호 → 바꾸기 모드: 찬 칸만 버튼(이름 'X과(와) 바꾸기'), 누르면 onSwapInto(칸), Esc·취소로 끝", () => {
    const d = draftAt({ cursor: 3, slots: [entry(0), entry(1), entry(2)] });
    const p = props({ draft: d });
    const { rerender } = render(<EditScreen {...p} />);
    rerender(<EditScreen {...p} feedback={{ seq: 1, event: { type: 'full' } }} />);
    expect(screen.getByText(COPY.edit.swapAsk)).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByText(COPY.edit.swapAsk)).toBeNull();
    rerender(<EditScreen {...p} feedback={{ seq: 2, event: { type: 'full' } }} />);
    fireEvent.click(screen.getByRole('button', { name: COPY.edit.swapWith(day[2].title) }));
    expect(p.onSwapInto).toHaveBeenCalledWith(2);
  });

  it('canPass false 면 "넘긴다"는 aria-disabled(눌러도 onPass 는 불림 — mustKeep 신호용)', () => {
    const p = props({ canPass: false });
    render(<EditScreen {...p} />);
    const pass = screen.getByRole('button', { name: COPY.edit.pass });
    expect(pass).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(pass);
    expect(p.onPass).toHaveBeenCalledTimes(1);
  });

  it('하루 끝(cursor === 8): 넣는다·넘긴다 없음, "편집 끝" 안내, 진행은 8/8', () => {
    const p = props({ draft: draftAt({ cursor: 8, slots: [entry(0), entry(1), entry(2)], chief: 'ignored' }), canPass: false });
    render(<EditScreen {...p} />);
    expect(screen.queryByRole('button', { name: COPY.edit.keep })).toBeNull();
    expect(screen.queryByRole('button', { name: COPY.edit.pass })).toBeNull();
    expect(screen.getByText(COPY.edit.done)).toBeInTheDocument();
    expect(document.querySelector('.oap-dots')).toHaveAttribute('aria-label', COPY.edit.progress(8, 8));
  });

  it('하루 끝에는 ← 도 닫힌다(약속: "조작을 닫고 기다린다") — 확인 시트가 열리지 않는다', () => {
    const p = props({ draft: draftAt({ cursor: 8, slots: [entry(0), entry(1), entry(2)], chief: 'ignored' }), canPass: false });
    render(<EditScreen {...p} />);
    const back = screen.queryByRole('button', { name: COPY.edit.back });
    if (back) fireEvent.click(back);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('← 는 확인 시트 뒤에만 onBack. 시트는 role=dialog·처음 초점 "계속 편집"·Esc 취소·Tab 가둠', () => {
    const p = props();
    render(<EditScreen {...p} />);
    fireEvent.click(screen.getByRole('button', { name: COPY.edit.back }));
    const sheet = screen.getByRole('dialog', { name: COPY.edit.backSheet });
    const cancel = within(sheet).getByRole('button', { name: COPY.edit.backCancel });
    const ok = within(sheet).getByRole('button', { name: COPY.edit.backConfirm });
    expect(document.activeElement).toBe(cancel);
    expect((document.querySelector('.oap-edit-main') as HTMLElement & { inert?: boolean }).inert).toBe(true);
    ok.focus();
    fireEvent.keyDown(ok, { key: 'Tab' });
    expect(document.activeElement).toBe(cancel);
    fireEvent.keyDown(cancel, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(ok);
    fireEvent.keyDown(ok, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(p.onBack).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: COPY.edit.back }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: COPY.edit.backConfirm }));
    expect(p.onBack).toHaveBeenCalledTimes(1);
  });

  it('버튼마다 접근 가능한 이름(바꾸기 모드·카톡 포함)', () => {
    const p = props({ draft: draftAt({ cursor: 3, slots: [entry(0), entry(1), entry(2)] }) });
    const { rerender } = render(<EditScreen {...p} />);
    expectButtonsNamed();
    rerender(<EditScreen {...p} feedback={{ seq: 1, event: { type: 'full' } }} />);
    expectButtonsNamed();
    cleanup();
    render(<EditScreen {...props({ draft: draftAt({ cursor: 4, chief: 'showing' }) })} />);
    tick(500);
    expectButtonsNamed();
  });
});

/* ───────────────────────── ResultScreen ───────────────────────── */

describe('ResultScreen', () => {
  const aired = dayOf(4).slice(0, 3).map(viewOf);
  const base = { weekday: '월요일', programTitle: CONTENT.programs[4], tapeLabel: '김대리의 하루', ratingTenths: 123, chiefLine: '나쁘지 않네.', aired };
  /** 화면이 뜬 뒤 "퇴근하기"를 받기 시작하기까지(ResultScreen 의 ARM_MS) */
  const ARM = 500;

  for (const reduced of [false, true]) {
    it(`last false${reduced ? ' (움직임 줄이기)' : ''}: 짧게 어두워진 뒤 onLeave 한 번 — 클릭 뒤 500ms 가 지나서, 누른 뒤 버튼은 잠김`, () => {
      const leave = vi.fn();
      render(<ResultScreen {...chrome(reduced)} {...base} last={false} onLeave={leave} />);
      const b = screen.getByRole('button', { name: COPY.result.leave });
      tick(ARM);
      fireEvent.click(b);
      expect(b).toBeDisabled();
      fireEvent.click(b);
      tick(500);
      expect(leave).not.toHaveBeenCalled();
      tick(200);
      expect(leave).toHaveBeenCalledTimes(1);
      tick(5000);
      expect(leave).toHaveBeenCalledTimes(1);
    });
  }

  it('last true: ON AIR 불이 꺼지고 천천히 어두워진 뒤(약 3초) onLeave 한 번', () => {
    const leave = vi.fn();
    render(<ResultScreen {...chrome()} {...base} last onLeave={leave} />);
    tick(ARM);
    fireEvent.click(screen.getByRole('button', { name: COPY.result.leave }));
    expect(document.querySelector('.oap-onair--static')).toHaveClass('is-off');
    tick(2800);
    expect(leave).not.toHaveBeenCalled();
    expect(document.querySelector('.oap-blackout')).not.toBeNull();
    tick(400);
    expect(leave).toHaveBeenCalledTimes(1);
    tick(5000);
    expect(leave).toHaveBeenCalledTimes(1);
  });

  it('last true + 움직임 줄이기: onLeave 는 500ms 뒤, 한 번', () => {
    const leave = vi.fn();
    render(<ResultScreen {...chrome(true)} {...base} last onLeave={leave} />);
    tick(ARM);
    fireEvent.click(screen.getByRole('button', { name: COPY.result.leave }));
    tick(500);
    expect(leave).not.toHaveBeenCalled();
    tick(200);
    expect(leave).toHaveBeenCalledTimes(1);
  });

  it('StrictMode 에서도 onLeave 한 번, 방송된 장면 3장이 하루 순서로', () => {
    const leave = vi.fn();
    strict(<ResultScreen {...chrome()} {...base} last={false} onLeave={leave} />);
    expect(Array.from(document.querySelectorAll('.oap-result-thumb [role="img"]')).map((e) => e.getAttribute('aria-label'))).toEqual(aired.map((v) => v.title));
    tick(ARM);
    fireEvent.click(screen.getByRole('button', { name: COPY.result.leave }));
    tick(1000);
    expect(leave).toHaveBeenCalledTimes(1);
  });

  it('화면이 뜬 직후(0.5초 안)의 "퇴근하기" 탭은 받지 않는다 — 버튼은 켜진 채, onLeave 없음. 그 뒤의 탭은 받는다', () => {
    for (const last of [false, true]) {
      const leave = vi.fn();
      render(<ResultScreen {...chrome()} {...base} last={last} onLeave={leave} />);
      const b = screen.getByRole('button', { name: COPY.result.leave });
      fireEvent.click(b);
      tick(300);
      fireEvent.click(b);
      expect(b).not.toBeDisabled();
      tick(5000);
      expect(leave).not.toHaveBeenCalled();
      fireEvent.click(b);
      expect(b).toBeDisabled();
      tick(4000);
      expect(leave).toHaveBeenCalledTimes(1);
      cleanup();
    }
  });
});

/* ───────────────────────── 접근성 기본 · 나머지 화면 ───────────────────────── */

describe('접근성 기본', () => {
  it('Sheet: role=dialog·aria-modal·이름, 처음 초점 취소, Esc = 취소, Tab 가둠, 닫히면 초점 복귀', () => {
    const opener = document.createElement('button');
    opener.textContent = 'open';
    document.body.appendChild(opener);
    opener.focus();
    const cancel = vi.fn();
    const ok = vi.fn();
    const { unmount } = render(<Sheet message="지금까지 만든 편이 사라져요" confirmLabel="새로 시작" cancelLabel="취소" onConfirm={ok} onCancel={cancel} />);
    const d = screen.getByRole('dialog', { name: '지금까지 만든 편이 사라져요' });
    expect(d).toHaveAttribute('aria-modal', 'true');
    const c = within(d).getByRole('button', { name: '취소' });
    const o = within(d).getByRole('button', { name: '새로 시작' });
    expect(document.activeElement).toBe(c);
    fireEvent.keyDown(c, { key: 'Tab' });
    expect(document.activeElement).toBe(c); // 다음 칸으로(기본 동작) — 막지 않음
    o.focus();
    fireEvent.keyDown(o, { key: 'Tab' });
    expect(document.activeElement).toBe(c);
    fireEvent.keyDown(c, { key: 'Escape' });
    expect(cancel).toHaveBeenCalledTimes(1);
    expect(ok).not.toHaveBeenCalled();
    unmount();
    expect(document.activeElement).toBe(opener);
    opener.remove();
  });

  it('타이틀·편성표·방송 화면의 버튼은 모두 접근 가능한 이름이 있다', () => {
    render(<TitleScreen {...chrome()} hasSave saveSummary="화요일 · 1편 방송함" corruptNotice onStart={vi.fn()} onResume={vi.fn()} />);
    expectButtonsNamed();
    expect(screen.getByRole('status')).toHaveTextContent(COPY.title.corrupt);
    cleanup();
    const season = newSeason({ age: 34, nickname: '', seed: 1, issuedOn: '2026-12-15', version: CONTENT.version });
    render(
      <ScheduleScreen
        {...chrome()}
        weekday="월요일"
        rows={[2, 3, 4].map((band) => ({
          band: band as 2 | 3 | 4,
          label: `${band}`,
          title: CONTENT.programs[band as 2 | 3 | 4],
          tapeLabel: 'x',
          coverSceneId: `b${band}-s01` as SceneId,
          status: band === season.band ? ('open' as const) : ('locked' as const),
          ratingTenths: null,
        }))}
        chiefFirst={CONTENT.chief.first}
        doneCount={0}
        storageNotice
        onOpen={vi.fn()}
        onDismissNotice={vi.fn()}
      />,
    );
    expectButtonsNamed();
    cleanup();
    render(<AirScreen {...chrome()} programTitle={CONTENT.programs[4]} cuts={[]} onDone={vi.fn()} />);
    expectButtonsNamed();
  });

  it('타이틀: 저장이 있을 때 "새로 시작"은 확인 시트 뒤에만 onStart, 주 버튼은 이어 하기', () => {
    const start = vi.fn();
    const resume = vi.fn();
    render(<TitleScreen {...chrome()} hasSave saveSummary="화요일 · 1편 방송함" corruptNotice={false} onStart={start} onResume={resume} />);
    fireEvent.click(screen.getByRole('button', { name: COPY.title.resume }));
    expect(resume).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: COPY.title.startOver }));
    expect(start).not.toHaveBeenCalled();
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: COPY.title.startOverConfirm }));
    expect(start).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('AirScreen: cuts 가 비면 곧바로 onDone 한 번, 3컷은 약 9초 뒤 한 번(StrictMode)', () => {
    const done = vi.fn();
    strict(<AirScreen {...chrome()} programTitle="x" cuts={[]} onDone={done} />);
    act(() => {});
    expect(done).toHaveBeenCalledTimes(1);
    cleanup();
    const done2 = vi.fn();
    const cuts = dayOf(4)
      .slice(0, 3)
      .map((s, i) => ({ sceneId: s.id, byChief: false, deltaTenths: 10, ratingTenths: 10 * (i + 1), reason: null, time: s.time, title: s.title, caption: s.caption, comments: [] }));
    strict(<AirScreen {...chrome()} programTitle="x" cuts={cuts} onDone={done2} />);
    tick(8800);
    expect(done2).not.toHaveBeenCalled();
    tick(400);
    expect(done2).toHaveBeenCalledTimes(1);
  });
});
