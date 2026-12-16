// @vitest-environment jsdom
/**
 * /onair 화면 단위 테스트 — props 를 직접 넣어 screens/types.ts 의 약속(주석)을 하나씩 확인한다. 4판(2026-12-16, 편집 책상).
 * 가짜 타이머로 시간을 흘린다. 화면은 animationend 가 아니라 setTimeout 으로 넘어가야 한다(가짜 타이머에서 CSS 는 돌지 않음).
 */
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { StrictMode, type ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CONTENT } from '@/lib/onair/content';
import { WEEK_TARGET_TENTHS, baitOf, formatRating, newSeason, programRows } from '@/lib/onair';
import type { AirCut, CreditsModel, DayId, Rank, Reaction, ReviewModel, SlotIndex, WeekSummary } from '@/lib/onair/types';
import { COPY } from './copy';
import { Sheet } from './lib/Sheet';
import {
  AirScreen,
  CreditsScreen,
  EditScreen,
  IdCardScreen,
  PickScreen,
  PromptScreen,
  ResultScreen,
  ReviewScreen,
  ScheduleScreen,
  ScreeningScreen,
  StoryScreen,
  TitleScreen,
} from './screens';
import type { DeskClip, DeskSlot, EditScreenProps, ResultScreenProps, ScheduleScreenProps, ScreeningPart } from './screens/types';
import type { Feedback } from './state';
import { DAYS, accessibleName, attrLeak, buildSeason, dayOf, itemOf, skeleton, tapeLabel, tick, useFakeClock, viewOf } from './test-utils';

beforeEach(() => {
  useFakeClock();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const T1 = formatRating(WEEK_TARGET_TENTHS[0]);
const T2 = formatRating(WEEK_TARGET_TENTHS[1]);
const chrome = (reducedMotion = false) => ({ soundOn: true, onToggleSound: vi.fn(), reducedMotion });
const strict = (el: ReactElement) => render(<StrictMode>{el}</StrictMode>);

/** 모든 버튼에 접근 가능한 이름이 있다 */
function expectButtonsNamed(): void {
  for (const b of screen.queryAllByRole('button')) expect(accessibleName(b).trim(), b.outerHTML.slice(0, 120)).not.toBe('');
}

/* ───────────────────────── ReviewScreen ───────────────────────── */

describe('ReviewScreen', () => {
  const rows = (ratings: number[], week: 0 | 1): ReviewModel['rows'] =>
    (week === 0 ? (['kim', 'haneul', 'daeun'] as DayId[]) : (['hansol', 'jung', 'lee'] as DayId[])).map((day, i) => ({
      day,
      tapeLabel: tapeLabel(day),
      weekday: ['월요일', '수요일', '금요일'][i],
      ratingTenths: ratings[i],
    }));
  const model = (pass: boolean, last: boolean, over: Partial<ReviewModel> = {}): ReviewModel => {
    const week = last ? 1 : 0;
    const target = WEEK_TARGET_TENTHS[week];
    const ratings = pass ? [target + 100, target + 20, target + 40] : [80, 120, 60];
    const avg = Math.round(ratings.reduce((a, b) => a + b, 0) / 3);
    const before: Rank = last ? 'pd' : 'trainee';
    const after: Rank = last ? (pass ? 'main' : 'pd') : pass ? 'pd' : 'trainee';
    return {
      week,
      targetTenths: target,
      rows: rows(ratings, week),
      avgTenths: avg,
      pass,
      chiefLine: pass ? CONTENT.chief.review.pass[week] : CONTENT.chief.review.fail[week],
      rankBefore: before,
      rankAfter: after,
      nextTargetTenths: last ? null : WEEK_TARGET_TENTHS[1],
      ...over,
    };
  };
  type RP = Parameters<typeof ReviewScreen>[0];
  const props = (pass: boolean, last: boolean, over: Partial<RP> = {}): RP => ({
    ...chrome(),
    review: model(pass, last),
    last,
    retry: null,
    retried: null,
    onRetry: vi.fn(),
    onDone: vi.fn(),
    ...over,
  });
  const buttonName = (last: boolean) => (last ? COPY.review.leave : COPY.review.toNextWeek);
  const revBtns = () => screen.queryAllByRole('button').filter((b) => b.classList.contains('oap-rev-btn'));

  for (const pass of [true, false]) {
    for (const last of [false, true]) {
      it(`pass ${pass} · last ${last} · retry 없음: 제목·도장·서류·직함·국장·다음 목표, 버튼 하나는 약 2.4초에 "${buttonName(last)}"`, () => {
        const p = props(pass, last);
        const m = p.review;
        render(<ReviewScreen {...p} />);
        expect(screen.getByRole('heading', { name: COPY.review.title(last ? 2 : 1) })).toBeInTheDocument();
        expect(screen.getByText(COPY.review.target(last ? T2 : T1))).toBeInTheDocument();
        expect(Array.from(document.querySelectorAll('.oap-rev-labels li')).map((li) => li.textContent)).toEqual(m.rows.map((r) => `${r.weekday}${r.tapeLabel}`));
        tick(1300);
        expect(document.querySelector('.oap-rev-stamp')).toBeNull();
        tick(200);
        expect(document.querySelector('.oap-rev-stamp')?.textContent).toBe(pass ? COPY.review.pass : COPY.review.fail);
        expect(screen.getByRole('heading', { name: pass ? COPY.review.paperPass : COPY.review.paperFail })).toBeInTheDocument();
        if (pass) expect(screen.queryByText(COPY.review.failBody)).toBeNull();
        else expect(screen.getByText(COPY.review.failBody)).toBeInTheDocument();
        const rankLine = m.rankBefore === m.rankAfter ? COPY.review.rankSame(COPY.rank[m.rankBefore]) : COPY.review.rankChange(COPY.rank[m.rankBefore], COPY.rank[m.rankAfter]);
        expect(screen.getByText(rankLine)).toBeInTheDocument();
        expect(screen.getByText(m.chiefLine)).toBeInTheDocument();
        if (last) expect(screen.queryByText(/다음 주 목표/)).toBeNull();
        else expect(screen.getByText(COPY.review.next(T2))).toBeInTheDocument();
        tick(800);
        expect(revBtns()).toHaveLength(0);
        tick(160);
        expect(revBtns()).toHaveLength(1);
        expect(screen.queryByText(COPY.review.retryNote)).toBeNull();
        const b = screen.getByRole('button', { name: buttonName(last) });
        fireEvent.click(b);
        fireEvent.click(b);
        tick(560);
        expect(p.onDone).not.toHaveBeenCalled();
        if (last) {
          tick(1440);
          expect(p.onDone).not.toHaveBeenCalled();
          expect(document.querySelector('.oap-blackout')).not.toBeNull();
          tick(1100);
        } else {
          tick(240);
        }
        expect(p.onDone).toHaveBeenCalledTimes(1);
        expect(p.onRetry).not.toHaveBeenCalled();
        tick(5000);
        expect(p.onDone).toHaveBeenCalledTimes(1);
      });
    }
  }

  for (const last of [false, true]) {
    it(`retry 가 오면(last ${last}) 버튼 둘: "{이름표} 재편집" → onRetry 한 번(짧게, 560ms 뒤) / "경위서 쓰고 넘어가기" → onDone, 위에 "한 주에 한 번"`, () => {
      const retry = { tapeLabel: tapeLabel(last ? 'lee' : 'daeun'), ratingTenths: 60 };
      const p = props(false, last, { retry });
      render(<ReviewScreen {...p} />);
      tick(2300);
      expect(revBtns()).toHaveLength(0);
      tick(200);
      expect(revBtns()).toHaveLength(2);
      expect(screen.getByText(COPY.review.retryNote)).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: buttonName(last) })).toBeNull();
      // 경위서는 지금 바로 보인다
      expect(screen.getByText(COPY.review.failBody)).toBeInTheDocument();
      // 다시 편집할 막대 표시(가장 낮은 편)
      const bars = Array.from(document.querySelectorAll('.oap-rev-bar'));
      expect(bars.map((b) => b.classList.contains('is-retry'))).toEqual(p.review.rows.map((r) => r.tapeLabel === retry.tapeLabel && r.ratingTenths === retry.ratingTenths));
      const re = screen.getByRole('button', { name: COPY.review.retry(retry.tapeLabel) });
      fireEvent.click(re);
      fireEvent.click(screen.getByRole('button', { name: COPY.review.skip }));
      tick(560);
      expect(p.onRetry).not.toHaveBeenCalled();
      tick(200); // 마지막 주여도 재편집은 짧게
      expect(p.onRetry).toHaveBeenCalledTimes(1);
      expect(p.onDone).not.toHaveBeenCalled();
      tick(4000);
      expect(p.onRetry).toHaveBeenCalledTimes(1);
      expect(p.onDone).not.toHaveBeenCalled();
    });

    it(`retry 가 와도 "경위서 쓰고 넘어가기"를 고르면 onDone(last ${last}${last ? ': 천천히 꺼진 뒤' : ''}), onRetry 는 안 불림`, () => {
      const p = props(false, last, { retry: { tapeLabel: tapeLabel('daeun'), ratingTenths: 60 } });
      render(<ReviewScreen {...p} />);
      tick(2500);
      fireEvent.click(screen.getByRole('button', { name: COPY.review.skip }));
      tick(last ? 2000 : 560);
      expect(p.onDone).not.toHaveBeenCalled();
      tick(last ? 1100 : 240);
      expect(p.onDone).toHaveBeenCalledTimes(1);
      expect(p.onRetry).not.toHaveBeenCalled();
    });
  }

  it('retried 가 오면 그 하루의 이름표 옆에만 "재편집" 표시', () => {
    render(<ReviewScreen {...props(true, false, { retried: 'haneul' })} />);
    const marks = Array.from(document.querySelectorAll('.oap-rev-labels li')).map((li) => li.querySelector('.oap-rev-retried')?.textContent ?? null);
    expect(marks).toEqual([null, COPY.review.retriedMark, null]);
  });

  it('움직임 줄이기: 처음부터 끝난 상태(도장·버튼), 화면이 뜬 뒤 0.5초 안의 탭은 받지 않고, 그 뒤 클릭은 560ms 이상 지나서 onDone 한 번', () => {
    for (const last of [false, true]) {
      const p = props(false, last, { reducedMotion: true });
      render(<ReviewScreen {...p} />);
      act(() => {});
      expect(document.querySelector('.oap-rev-stamp')?.textContent).toBe(COPY.review.fail);
      expect(document.querySelector('.oap-rev-avgnum')?.textContent).toBe(`${(p.review.avgTenths / 10).toFixed(1)}%`);
      const b = screen.getByRole('button', { name: buttonName(last) });
      fireEvent.click(b);
      tick(1500);
      expect(p.onDone).not.toHaveBeenCalled();
      fireEvent.click(b);
      tick(560);
      expect(p.onDone).not.toHaveBeenCalled();
      tick(400);
      expect(p.onDone).toHaveBeenCalledTimes(1);
      cleanup();
    }
  });

  it('StrictMode 에서도 onDone·onRetry 한 번씩', () => {
    for (const last of [false, true]) {
      const p = props(true, last);
      strict(<ReviewScreen {...p} />);
      tick(2500);
      fireEvent.click(screen.getByRole('button', { name: buttonName(last) }));
      tick(4000);
      expect(p.onDone).toHaveBeenCalledTimes(1);
      cleanup();
    }
    const p = props(false, false, { retry: { tapeLabel: tapeLabel('daeun'), ratingTenths: 60 } });
    strict(<ReviewScreen {...p} />);
    tick(2500);
    fireEvent.click(screen.getByRole('button', { name: COPY.review.retry(tapeLabel('daeun')) }));
    tick(4000);
    expect(p.onRetry).toHaveBeenCalledTimes(1);
  });

  it('두 주 미달은 "수습 PD → 자료실 PD", 그대로면 "(그대로)", 버튼에 이름', () => {
    render(<ReviewScreen {...props(false, true, { review: model(false, true, { rankBefore: 'trainee', rankAfter: 'archive' }) })} />);
    expect(screen.getByText(COPY.review.rankChange(COPY.rank.trainee, COPY.rank.archive))).toBeInTheDocument();
    cleanup();
    render(<ReviewScreen {...props(false, false, { reducedMotion: true, retry: { tapeLabel: '김대리의 하루', ratingTenths: 3 } })} />);
    expect(screen.getByText(COPY.review.rankSame(COPY.rank.trainee))).toBeInTheDocument();
    expectButtonsNamed();
  });
});

/* ───────────────────────── ScheduleScreen ───────────────────────── */

describe('ScheduleScreen', () => {
  const week = (over: Partial<WeekSummary> = {}): WeekSummary => ({ week: 0, targetTenths: WEEK_TARGET_TENTHS[0], ratings: [], avgTenths: null, done: false, pass: null, ...over });
  const fresh = newSeason({ age: 34, nickname: '', seed: 1, issuedOn: '2026-12-16', version: CONTENT.version }, CONTENT);
  const base = (over: Partial<ScheduleScreenProps> = {}): ScheduleScreenProps => ({
    ...chrome(),
    dayLabel: '1주차 월요일',
    rows: programRows(fresh, CONTENT),
    chiefFirst: CONTENT.chief.first,
    week: week(),
    rank: 'trainee',
    tools: 0,
    toolNotice: null,
    storageNotice: false,
    onOpen: vi.fn(),
    onDismissNotice: vi.fn(),
    ...over,
  });
  const cell = (day: DayId) => screen.getByText(CONTENT.days[day].program, { selector: '.oap-cell-title' }).closest('li')!;
  const chips = () => Array.from(document.querySelectorAll('.oap-gear-chip')).map((c) => ({ open: c.classList.contains('is-open'), text: c.textContent }));

  it('테이프 6개(나이 오름차순): 이름표·제목·나이, open 만 눌러서 onOpen(day), locked 는 눌러도 무반응', () => {
    const p = base();
    render(<ScheduleScreen {...p} />);
    const items = Array.from(document.querySelectorAll('.oap-grid > li'));
    expect(items).toHaveLength(6);
    expect(items.map((li) => li.querySelector('.oap-cell-title')?.textContent)).toEqual(DAYS.map((d) => CONTENT.days[d].program));
    expect(items.map((li) => li.querySelector('.oap-tape-sticker')?.textContent)).toEqual(DAYS.map(tapeLabel));
    for (const d of DAYS.filter((x) => x !== 'kim')) {
      const b = within(cell(d)).getByRole('button');
      expect(b).toHaveAttribute('aria-disabled', 'true');
      fireEvent.click(b);
    }
    expect(p.onOpen).not.toHaveBeenCalled();
    fireEvent.click(within(cell('kim')).getByRole('button'));
    expect(p.onOpen).toHaveBeenCalledWith('kim');
    expectButtonsNamed();
  });

  it('장비 칩 세 단계: 0 = 컷 고르기만 열림(나머지 자물쇠 + "3편째부터"·"5편째부터") · 1 = 순서 편집까지 · 2 = 셋 다', () => {
    const { rerender } = render(<ScheduleScreen {...base({ tools: 0 })} />);
    expect(screen.getByRole('list', { name: COPY.schedule.gear })).toBeInTheDocument();
    expect(chips()).toEqual([
      { open: true, text: COPY.schedule.gearBasic },
      { open: false, text: `${COPY.schedule.gearOrder}${COPY.schedule.gearLockedAt(3)}` },
      { open: false, text: `${COPY.schedule.gearCaption}${COPY.schedule.gearLockedAt(5)}` },
    ]);
    rerender(<ScheduleScreen {...base({ tools: 1 })} />);
    expect(chips().map((c) => c.open)).toEqual([true, true, false]);
    expect(chips()[1].text).toBe(COPY.schedule.gearOrder);
    rerender(<ScheduleScreen {...base({ tools: 2 })} />);
    expect(chips().map((c) => c.open)).toEqual([true, true, true]);
    expect(chips().map((c) => c.text)).toEqual([COPY.schedule.gearBasic, COPY.schedule.gearOrder, COPY.schedule.gearCaption]);
  });

  it('toolNotice 가 있을 때만 기술팀 말풍선(보낸 이·글), 없으면 없음', () => {
    const { rerender } = render(<ScheduleScreen {...base({ chiefFirst: null })} />);
    expect(screen.queryByText(COPY.schedule.techName)).toBeNull();
    rerender(<ScheduleScreen {...base({ chiefFirst: null, tools: 1, toolNotice: { from: COPY.schedule.techName, text: COPY.schedule.toolNoticeOrder } })} />);
    expect(screen.getByText(COPY.schedule.techName)).toBeInTheDocument();
    expect(screen.getByText(COPY.schedule.toolNoticeOrder)).toBeInTheDocument();
    expect(screen.queryByText(CONTENT.chief.first)).toBeNull();
  });

  it('done 은 버튼이 아니고 "방송 완료" + 시청률', () => {
    const s = buildSeason(34, 1, ['kim', 'haneul']);
    render(<ScheduleScreen {...base({ rows: programRows(s, CONTENT), chiefFirst: null, dayLabel: '1주차 금요일' })} />);
    for (const d of ['kim', 'haneul'] as DayId[]) {
      expect(within(cell(d)).queryByRole('button')).toBeNull();
      expect(within(cell(d)).getByText(COPY.schedule.done)).toBeInTheDocument();
    }
    expect(screen.queryByText(COPY.schedule.locked)).toBeNull();
  });

  it('목표 줄 세 경우: 방송 전 · 미달 중 · 달성 중(달성 중일 때만 막대가 목표 도달)', () => {
    const goal = () => document.querySelector('.oap-goal')?.textContent ?? '';
    const fill = () => document.querySelector('.oap-goalbar-fill')!;
    const { rerender } = render(<ScheduleScreen {...base()} />);
    expect(goal()).toContain(COPY.schedule.target(T1));
    expect(goal()).toContain(COPY.schedule.notYet);
    expect(fill().classList.contains('is-reached')).toBe(false);
    rerender(<ScheduleScreen {...base({ week: week({ ratings: [150, 170], avgTenths: 160 }) })} />);
    expect(goal()).toContain(COPY.schedule.now('16.0', 2));
    expect(fill().classList.contains('is-reached')).toBe(false);
    rerender(<ScheduleScreen {...base({ week: week({ ratings: [234], avgTenths: 234 }) })} />);
    expect(goal()).toContain(COPY.schedule.now('23.4', 1));
    expect(fill().classList.contains('is-reached')).toBe(true);
    rerender(<ScheduleScreen {...base({ week: week({ week: 1, targetTenths: WEEK_TARGET_TENTHS[1], ratings: [WEEK_TARGET_TENTHS[1]], avgTenths: WEEK_TARGET_TENTHS[1] }) })} />);
    expect(goal()).toContain(COPY.schedule.target(T2));
    expect(fill().classList.contains('is-reached')).toBe(true);
  });

  it('직함 칩은 rank 대로, 저장소 안내는 닫기 → onDismissNotice', () => {
    const p = base({ storageNotice: true });
    const { rerender } = render(<ScheduleScreen {...p} />);
    fireEvent.click(screen.getByRole('button', { name: COPY.schedule.noticeClose }));
    expect(p.onDismissNotice).toHaveBeenCalledTimes(1);
    for (const r of ['trainee', 'pd', 'main', 'archive'] as Rank[]) {
      rerender(<ScheduleScreen {...base({ rank: r })} />);
      expect(document.querySelector('.oap-rank-chip')?.textContent).toBe(COPY.rank[r]);
    }
  });
});

/* ───────────────────────── StoryScreen ───────────────────────── */

describe('StoryScreen', () => {
  const root = () => document.querySelector('[data-screen="Story"]')!;
  const tapeCut = [{ art: 'tape' as const, artText: '김대리의 하루', lines: CONTENT.days.kim.tape }];
  const order = { from: '협찬사', text: '커피 협찬입니다. 커피 나오는 장면 꼭.' };

  it('tape + order: 마지막 줄 뒤 탭 → 주문 쪽지(보낸 곳·글) → 다음 탭에 onDone 한 번', () => {
    const done = vi.fn();
    render(<StoryScreen {...chrome()} variant="tape" cuts={tapeCut} lastHint={COPY.story.toEdit} order={order} onBack={vi.fn()} onDone={done} />);
    tick(400);
    fireEvent.click(root());
    expect(root().querySelectorAll('.oap-line')).toHaveLength(2);
    expect(screen.getByText(COPY.story.toOrder)).toBeInTheDocument();
    expect(document.querySelector('.oap-order-note')).toBeNull();
    fireEvent.click(root());
    const note = document.querySelector<HTMLElement>('.oap-order-note')!;
    expect(note).not.toBeNull();
    expect(within(note).getByText(COPY.story.orderTitle)).toBeInTheDocument();
    expect(within(note).getByText(order.from)).toBeInTheDocument();
    expect(within(note).getByText(order.text)).toBeInTheDocument();
    expect(screen.getByText(COPY.story.toEdit)).toBeInTheDocument();
    expect(done).not.toHaveBeenCalled();
    fireEvent.click(root());
    fireEvent.click(root());
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('tape + order: 키보드(Enter·Space)로도 줄 → 쪽지 → onDone', () => {
    const done = vi.fn();
    render(<StoryScreen {...chrome()} variant="tape" cuts={tapeCut} lastHint={COPY.story.toEdit} order={order} onBack={vi.fn()} onDone={done} />);
    tick(400);
    fireEvent.keyDown(window, { key: 'Enter' });
    fireEvent.keyDown(window, { key: ' ' });
    expect(document.querySelector('.oap-order-note')).not.toBeNull();
    expect(done).not.toHaveBeenCalled();
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('tape 인데 order 가 없으면 마지막 줄 뒤 탭에서 바로 onDone(쪽지 없음, 안내는 lastHint)', () => {
    const done = vi.fn();
    render(<StoryScreen {...chrome()} variant="tape" cuts={tapeCut} lastHint={COPY.story.toEdit} onBack={vi.fn()} onDone={done} />);
    tick(400);
    fireEvent.click(root());
    expect(screen.getByText(COPY.story.toEdit)).toBeInTheDocument();
    fireEvent.click(root());
    expect(document.querySelector('.oap-order-note')).toBeNull();
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('order 는 tape 에서만: intro 에 넘겨도 쪽지 없이 끝난다', () => {
    const done = vi.fn();
    render(<StoryScreen {...chrome()} variant="intro" cuts={CONTENT.story.arrive} lastHint={COPY.story.toIdcard} order={order} onDone={done} />);
    tick(400);
    fireEvent.click(root());
    fireEvent.click(root());
    expect(document.querySelector('.oap-order-note')).toBeNull();
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('tape: ← 는 onBack(onDone 아님, 쪽지가 떠 있어도), 건너뛰기 없음, 그림 글자(artText)', () => {
    const back = vi.fn();
    const done = vi.fn();
    render(<StoryScreen {...chrome()} variant="tape" cuts={tapeCut} lastHint={COPY.story.toEdit} order={order} onBack={back} onDone={done} />);
    expect(screen.queryByRole('button', { name: COPY.story.skip })).toBeNull();
    expect(screen.getByRole('img', { name: '김대리의 하루' })).toBeInTheDocument();
    tick(400);
    fireEvent.click(root());
    fireEvent.click(root());
    fireEvent.click(screen.getByRole('button', { name: COPY.story.back }));
    expect(back).toHaveBeenCalledTimes(1);
    expect(done).not.toHaveBeenCalled();
  });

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
    fireEvent.click(root());
    tick(400);
    expect(root().querySelectorAll('.oap-line')).toHaveLength(1);
    fireEvent.click(root());
    expect(screen.getByText(COPY.story.next)).toBeInTheDocument();
    fireEvent.click(root());
    tick(400);
    fireEvent.click(root());
    expect(screen.getByText(COPY.story.toSchedule)).toBeInTheDocument();
    expect(done).not.toHaveBeenCalled();
    fireEvent.click(root());
    fireEvent.click(root());
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('finale: 건너뛰기·← 없음, 안내 없음, 마지막 탭 뒤 약 2.2초 뒤 onDone 한 번(연타해도)', () => {
    const done = vi.fn();
    render(<StoryScreen {...chrome()} variant="finale" cuts={CONTENT.story.finale} lastHint="" onDone={done} />);
    expect(screen.queryByRole('button', { name: COPY.story.skip })).toBeNull();
    expect(screen.queryByRole('button', { name: COPY.story.back })).toBeNull();
    tick(1000);
    fireEvent.click(root());
    fireEvent.click(root());
    tick(1000);
    expect(document.querySelector('.oap-hint')?.textContent).toBe('');
    fireEvent.click(root());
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

/* ───────────────────────── EditScreen(편집 책상) ───────────────────────── */

describe('EditScreen(편집 책상)', () => {
  const day = dayOf('kim');
  const ORDER = { from: '협찬사', text: '커피 협찬입니다. 커피 나오는 장면 꼭.' };
  /** tl = 타임라인 세 칸에 올라간 장면 번호(하루 순서 번호, 빈 칸 null) */
  const deskProps = (tl: (number | null)[] = [null, null, null], over: Partial<EditScreenProps> = {}, baits: boolean[] = [false, false, false]): EditScreenProps => {
    const clips: DeskClip[] = day.map((s, i) => {
      const at = tl.indexOf(i);
      return { id: s.id, time: s.time, title: s.title, line: s.line, bait: baitOf(s.id), slot: at >= 0 ? (at as SlotIndex) : null, chief: i === 4 };
    });
    const slot = (k: number): DeskSlot => ({ clipId: tl[k] === null ? null : day[tl[k] as number].id, bait: baits[k] });
    return {
      ...chrome(),
      programTitle: CONTENT.days.kim.program,
      tapeLabel: '김대리의 하루',
      clips,
      timeline: [slot(0), slot(1), slot(2)],
      tools: 0,
      newTool: null,
      order: { ...ORDER, state: 'open' },
      chief: { memo: CONTENT.chief.memos[0], kept: tl.includes(4) },
      risk: null,
      ready: tl.every((x) => x !== null),
      feedback: null,
      onPlace: vi.fn(),
      onRemove: vi.fn(),
      onReplace: vi.fn(),
      onSwap: vi.fn(),
      onBait: vi.fn(),
      onAir: vi.fn(),
      onBack: vi.fn(),
      ...over,
    };
  };
  const cells = () => Array.from(document.querySelectorAll<HTMLElement>('.oap-desk-bin button'));
  const main = () => document.querySelector<HTMLElement>('.oap-desk-main-btn')!;
  const air = () => document.querySelector<HTMLElement>('.oap-desk-air')!;
  const slots = () => Array.from(document.querySelectorAll<HTMLElement>('.oap-desk-slot'));
  const monTitle = () => document.querySelector('.oap-desk-cap-title')?.textContent;
  const monLine = () => document.querySelector('.oap-desk-cap-line')?.textContent;

  it('원본 8장(하루 순서)이 펼쳐져 있고 처음엔 첫 클립이 모니터에, 원본을 누르면 모니터만 바뀐다(콜백 없음)', () => {
    const p = deskProps();
    render(<EditScreen {...p} />);
    expect(cells()).toHaveLength(8);
    expect(cells().map((c) => c.getAttribute('aria-label'))).toEqual(day.map((s) => `${s.time} ${s.title}${s === day[4] ? `, ${COPY.desk.chiefTag}` : ''}`));
    expect(monTitle()).toBe(day[0].title);
    expect(monLine()).toBe(day[0].line);
    expect(cells()[0]).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(cells()[5]);
    expect(monTitle()).toBe(day[5].title);
    expect(cells()[5]).toHaveAttribute('aria-pressed', 'true');
    expect(cells()[0]).toHaveAttribute('aria-pressed', 'false');
    for (const fn of [p.onPlace, p.onRemove, p.onReplace, p.onSwap, p.onBait, p.onAir, p.onBack]) expect(fn).not.toHaveBeenCalled();
  });

  it('주 버튼: 안 올라간 클립 → "올리기"(onPlace) · 올라간 클립 → "빼기"(onRemove), 찬 칸을 누르면 그 클립이 모니터에', () => {
    const p = deskProps([2, null, null]);
    render(<EditScreen {...p} />);
    expect(main().textContent).toContain(COPY.desk.place);
    fireEvent.click(main());
    expect(p.onPlace).toHaveBeenCalledWith(day[0].id);
    fireEvent.click(slots()[0]);
    expect(monTitle()).toBe(day[2].title);
    expect(main().textContent).toContain(COPY.desk.remove);
    fireEvent.click(main());
    expect(p.onRemove).toHaveBeenCalledWith(day[2].id);
    expect(cells()[2].querySelector('.oap-desk-badge')?.textContent).toBe('1');
    expect(cells()[2].getAttribute('aria-label')).toContain(COPY.desk.onSlot(1));
  });

  it('칸이 다 찼는데 안 올라간 클립 → "바꿔 넣기" → 칸을 고르면 onReplace(칸, id) / 취소·Esc·다른 클립 고르기로 끝', () => {
    const p = deskProps([0, 1, 2]);
    render(<EditScreen {...p} />);
    fireEvent.click(cells()[6]);
    expect(main().textContent).toContain(COPY.desk.replace);
    fireEvent.click(main());
    expect(screen.getByText(COPY.desk.replaceAsk)).toBeInTheDocument();
    expect(slots()[1].getAttribute('aria-label')).toContain(COPY.desk.replace);
    fireEvent.click(screen.getByRole('button', { name: new RegExp(COPY.desk.replaceCancel) }));
    expect(screen.queryByText(COPY.desk.replaceAsk)).toBeNull();
    fireEvent.click(main());
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByText(COPY.desk.replaceAsk)).toBeNull();
    fireEvent.click(main());
    fireEvent.click(cells()[7]);
    expect(screen.queryByText(COPY.desk.replaceAsk)).toBeNull();
    expect(p.onReplace).not.toHaveBeenCalled();
    fireEvent.click(main());
    fireEvent.click(slots()[1]);
    expect(p.onReplace).toHaveBeenCalledWith(1, day[7].id);
    expect(p.onReplace).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(COPY.desk.replaceAsk)).toBeNull();
  });

  it('⇄: 장비 0 이면 없고 "순서는 시간순으로 나가요", 장비 1 이면 두 개(두 칸이 다 찼을 때만 onSwap)', () => {
    const p0 = deskProps([0, 1, 2]);
    const { rerender } = render(<EditScreen {...p0} />);
    expect(screen.queryByRole('button', { name: COPY.desk.swap(1, 2) })).toBeNull();
    expect(screen.getByText(COPY.desk.orderLocked)).toBeInTheDocument();
    const p1 = deskProps([0, 1, null], { tools: 1 });
    rerender(<EditScreen {...p1} />);
    expect(screen.queryByText(COPY.desk.orderLocked)).toBeNull();
    const s12 = screen.getByRole('button', { name: COPY.desk.swap(1, 2) });
    const s23 = screen.getByRole('button', { name: COPY.desk.swap(2, 3) });
    expect(s23).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(s23);
    expect(p1.onSwap).not.toHaveBeenCalled();
    fireEvent.click(s12);
    expect(p1.onSwap).toHaveBeenCalledWith(0, 1);
  });

  it('자막 고르기: 장비 2 + 올라간 클립일 때만 라디오(담백/낚시), 낚시 → onBait(칸, true), 이미 고른 쪽은 무반응', () => {
    const p = deskProps([0, 1, 2], { tools: 2, risk: 0 });
    const { rerender } = render(<EditScreen {...p} />);
    const group = screen.getByRole('radiogroup', { name: COPY.desk.captionLabel });
    const [plain, bait] = within(group).getAllByRole('radio');
    expect(plain).toHaveAttribute('aria-checked', 'true');
    expect(bait).toHaveAttribute('aria-checked', 'false');
    fireEvent.click(plain);
    expect(p.onBait).not.toHaveBeenCalled();
    fireEvent.click(bait);
    expect(p.onBait).toHaveBeenCalledWith(0, true);
    fireEvent.click(cells()[6]);
    expect(screen.queryByRole('radiogroup')).toBeNull(); // 안 올라간 클립
    rerender(<EditScreen {...deskProps([0, 1, 2], { tools: 1 })} />);
    fireEvent.click(cells()[0]);
    expect(screen.queryByRole('radiogroup')).toBeNull(); // 장비 1
  });

  it('낚시를 단 칸: 칸에 "낚시" 표시, 모니터 자막이 낚시 글, 논란 위험 %(장비 2에서만)', () => {
    const p = deskProps([0, 1, 2], { tools: 2, risk: 0.4 }, [true, false, true]);
    const { rerender } = render(<EditScreen {...p} />);
    expect(screen.getByText(COPY.desk.risk(40))).toBeInTheDocument();
    expect(slots().map((s) => s.querySelector('.oap-desk-baittag')?.textContent ?? null)).toEqual([COPY.desk.captionBait, null, COPY.desk.captionBait]);
    expect(monLine()).toContain(baitOf(day[0].id));
    fireEvent.click(slots()[1]);
    expect(monLine()).toBe(day[1].line);
    rerender(<EditScreen {...deskProps([0, 1, 2], { tools: 1, risk: null }, [true, false, true])} />);
    expect(screen.queryByText(/논란 위험/)).toBeNull();
    expect(document.querySelector('.oap-desk-baittag')).toBeNull();
  });

  for (const [tool, text] of [
    ['order', COPY.desk.newToolOrder],
    ['caption', COPY.desk.newToolCaption],
  ] as const) {
    it(`newTool '${tool}' → 안내 한 줄, "알겠어요"로 닫힘(다시 안 뜸)`, () => {
      const p = deskProps([null, null, null], { tools: tool === 'order' ? 1 : 2, newTool: tool });
      const { rerender } = render(<EditScreen {...p} />);
      expect(screen.getByText(text)).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: COPY.desk.newToolClose }));
      expect(screen.queryByText(text)).toBeNull();
      rerender(<EditScreen {...p} />);
      expect(screen.queryByText(text)).toBeNull();
    });
  }

  it('newTool null 이면 안내 없음', () => {
    render(<EditScreen {...deskProps()} />);
    expect(document.querySelector('.oap-desk-note')).toBeNull();
  });

  it('주문 줄: "보낸 곳 · 글", open 은 표시 없음 · met "지킴" · broken "어김"', () => {
    const { rerender } = render(<EditScreen {...deskProps()} />);
    const line = document.querySelector('.oap-desk-ask .oap-order-line-text')!;
    expect(line.textContent).toContain(`${ORDER.from} · ${ORDER.text}`);
    expect(line.textContent).toContain(COPY.order.sr(ORDER.from, ORDER.text));
    expect(document.querySelector('.oap-desk-ask .oap-order-tag')).toBeNull();
    rerender(<EditScreen {...deskProps([0, null, null], { order: { ...ORDER, state: 'met' } })} />);
    expect(document.querySelector('.oap-desk-ask .oap-order-tag')?.textContent).toBe(COPY.order.met);
    rerender(<EditScreen {...deskProps([0, null, null], { order: { ...ORDER, state: 'broken' } })} />);
    expect(document.querySelector('.oap-desk-ask .oap-order-tag')?.textContent).toBe(COPY.order.broken);
  });

  it('국장 지시 줄은 약 0.9초 뒤(움직임 줄이기면 바로), 국장 장면이 올라가면 "+3" 체크', () => {
    const { rerender } = render(<EditScreen {...deskProps()} />);
    tick(800);
    expect(document.querySelector('.oap-desk-chief')).toBeNull();
    tick(200);
    expect(document.querySelector('.oap-desk-chief')?.textContent).toContain(CONTENT.chief.memos[0]);
    expect(document.querySelector('.oap-desk-chief .oap-order-tag')).toBeNull();
    rerender(<EditScreen {...deskProps([4, null, null])} />);
    expect(document.querySelector('.oap-desk-chief .oap-order-tag')?.textContent).toBe(COPY.desk.chiefBonus);
    cleanup();
    render(<EditScreen {...deskProps([null, null, null], { reducedMotion: true })} />);
    act(() => {});
    expect(document.querySelector('.oap-desk-chief')).not.toBeNull();
  });

  it('feedback: 화면이 열릴 때 이미 있던 신호는 무시, 새 seq 의 full 은 바꿔 넣기 모드, 같은 seq 는 다시 반응하지 않음', () => {
    const base = deskProps([0, 1, 2]);
    const asking = () => document.querySelector('.oap-desk-ask-pick') !== null;
    const { rerender } = render(<EditScreen {...base} feedback={{ seq: 5, event: 'full' }} />);
    fireEvent.click(cells()[6]);
    expect(asking()).toBe(false);
    rerender(<EditScreen {...base} feedback={{ seq: 6, event: 'full' }} />);
    expect(asking()).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: new RegExp(COPY.desk.replaceCancel) }));
    rerender(<EditScreen {...base} feedback={{ seq: 6, event: 'full' }} />);
    expect(asking()).toBe(false);
  });

  it('feedback placed → 낭독 영역에 "제목, n번 칸에 올라감"', () => {
    const p = deskProps([null, null, null]);
    const { rerender } = render(<EditScreen {...p} />);
    rerender(<EditScreen {...deskProps([3, null, null])} feedback={{ seq: 1, event: 'placed', slot: 0 }} />);
    expect(document.querySelector('[data-screen="Edit"] > .oap-sr')?.textContent).toBe(`${day[3].title}, ${COPY.desk.onSlot(1)}`);
  });

  it('"방송 내보내기": ready 가 아니면 꺼진 모양·"n장 더 올리면…"·눌러도 무반응, ready 면 누른 뒤 약 0.6초 연출 뒤 onAir 한 번(연타해도)', () => {
    const { rerender } = render(<EditScreen {...deskProps([0, null, null])} />);
    expect(air()).toHaveAttribute('aria-disabled', 'true');
    expect(air().textContent).toBe(COPY.desk.airNeed(2));
    const p = deskProps([0, 1, 2]);
    rerender(<EditScreen {...deskProps([0, null, null], { onAir: p.onAir })} />);
    fireEvent.click(air());
    tick(1000);
    expect(p.onAir).not.toHaveBeenCalled();
    rerender(<EditScreen {...p} />);
    expect(air()).not.toHaveAttribute('aria-disabled');
    expect(air().textContent?.trim()).toBe(COPY.desk.air);
    fireEvent.click(air());
    fireEvent.click(air());
    expect(screen.getByText(COPY.desk.airing)).toBeInTheDocument();
    expect(document.querySelector<HTMLElement & { inert?: boolean }>('.oap-desk-main')?.inert).toBe(true);
    fireEvent.click(main()); // 연출 중 조작은 무시
    tick(560);
    expect(p.onAir).not.toHaveBeenCalled();
    expect(p.onRemove).not.toHaveBeenCalled();
    tick(100);
    expect(p.onAir).toHaveBeenCalledTimes(1);
    tick(3000);
    expect(p.onAir).toHaveBeenCalledTimes(1);
  });

  it('"방송 내보내기" + 움직임 줄이기: 바로 onAir 한 번', () => {
    const p = deskProps([0, 1, 2], { reducedMotion: true });
    render(<EditScreen {...p} />);
    fireEvent.click(air());
    fireEvent.click(air());
    expect(p.onAir).toHaveBeenCalledTimes(1);
  });

  it('StrictMode 에서도 onAir 한 번', () => {
    const p = deskProps([0, 1, 2]);
    strict(<EditScreen {...p} />);
    fireEvent.click(air());
    tick(2000);
    expect(p.onAir).toHaveBeenCalledTimes(1);
  });

  it('← (올린 것이 있을 때): 확인 시트 뒤에만 onBack — role=dialog·처음 초점 "계속 편집"·Esc 취소', () => {
    const p = deskProps([0, null, null]);
    render(<EditScreen {...p} />);
    fireEvent.click(screen.getByRole('button', { name: COPY.edit.back }));
    const sheet = screen.getByRole('dialog', { name: COPY.desk.backAsk });
    const stay = within(sheet).getByRole('button', { name: COPY.desk.backStay });
    expect(document.activeElement).toBe(stay);
    fireEvent.keyDown(stay, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(p.onBack).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: COPY.edit.back }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: COPY.desk.backLeave }));
    expect(p.onBack).toHaveBeenCalledTimes(1);
  });

  it('종류가 DOM 에 안 드러난다: 자극·작은 장면의 원본 칸·타임라인 칸·모니터 모양이 같다(국장 딱지만 다르다)', () => {
    expect(day[1].kind).toBe('stim');
    expect(day[3].kind).toBe('small');
    expect(day[4].kind).toBe('stim');
    render(<EditScreen {...deskProps([0, 1, 3])} />);
    fireEvent.click(cells()[7]);
    expect(skeleton(cells()[1])).toBe(skeleton(cells()[3]));
    expect(skeleton(cells()[6])).toBe(skeleton(cells()[5]));
    // 국장 칸 = 자극 칸 + 국장 딱지 하나
    const chiefCell = cells()[4].cloneNode(true) as HTMLElement;
    chiefCell.querySelector('.oap-desk-ctag')?.remove();
    expect(skeleton(chiefCell)).toBe(skeleton(cells()[2]));
    expect(skeleton(slots()[1])).toBe(skeleton(slots()[2])); // 자극 · 작은
    fireEvent.click(cells()[2]);
    const a = skeleton(document.querySelector('.oap-desk-mon')!);
    fireEvent.click(cells()[6]);
    expect(skeleton(document.querySelector('.oap-desk-mon')!)).toBe(a);
    expect(attrLeak()).toEqual([]);
  });

  it('버튼마다 접근 가능한 이름(바꿔 넣기 모드·⇄·자막·안내 포함), 빈 칸은 이름 있는 그림', () => {
    const p = deskProps([0, 1, 2], { tools: 2, risk: 0.1, newTool: 'caption' });
    render(<EditScreen {...p} />);
    expectButtonsNamed();
    fireEvent.click(cells()[6]);
    fireEvent.click(main());
    expectButtonsNamed();
    cleanup();
    render(<EditScreen {...deskProps([0, null, null], { tools: 1 })} />);
    expect(screen.getByRole('img', { name: `${COPY.desk.slotName(2)}, ${COPY.desk.emptySlot}` })).toBeInTheDocument();
    expectButtonsNamed();
  });
});

/* ───────────────────────── AirScreen ───────────────────────── */

describe('AirScreen', () => {
  const kim = dayOf('kim');
  const cutOf = (i: number, rating: number, over: Partial<AirCut> = {}): AirCut => ({
    sceneId: kim[i].id,
    byChief: false,
    bait: false,
    flow: null,
    flowTenths: 0,
    deltaTenths: 100,
    ratingTenths: rating,
    reason: { tone: 'up', text: `+10.0 ${kim[i].cue}` },
    time: kim[i].time,
    title: kim[i].title,
    caption: kim[i].caption,
    comments: [],
    ...over,
  });
  const balloon = () => document.querySelector('.oap-balloon:not(.oap-balloon--flow)')?.textContent ?? null;
  const flowB = () => document.querySelector('.oap-balloon--flow');
  const beatOrder = { balloon: { tone: 'up' as const, text: '+4.0 협찬사 만족' }, ratingTenths: 340 };
  const beatScandal = { balloon: { tone: 'down' as const, text: '-10.0 과장 자막 논란' }, ratingTenths: 240 };

  for (const tone of ['up', 'down'] as const) {
    it(`흐름 풍선(${tone})이 컷의 이유 풍선보다 먼저(약 0.5초) 뜬다`, () => {
      const flow = tone === 'up' ? { tone, text: '+3.0 흐름' } : { tone, text: '-2.0 김 빠짐' };
      const cuts = [cutOf(1, 100), cutOf(2, 230, { flow, flowTenths: tone === 'up' ? 30 : -20 }), cutOf(3, 330)];
      render(<AirScreen {...chrome()} programTitle="x" cuts={cuts} endBeats={[beatOrder]} onDone={vi.fn()} />);
      tick(3000 + 400);
      expect(flowB()?.textContent).toBe(flow.text);
      expect(flowB()!.classList.contains('oap-balloon--flowdown')).toBe(tone === 'down');
      expect(balloon()).toBeNull();
      tick(500);
      expect(balloon()).toBe(cuts[1].reason!.text);
      expect(document.querySelector('.oap-sr')?.textContent).toContain(flow.text);
    });
  }

  it('낚시 자막 컷: 자막 글 옆에 "낚시" 표시, 아닌 컷에는 없음', () => {
    const cuts = [cutOf(1, 100), cutOf(2, 230, { bait: true, caption: '[단독] 부풀린 자막' }), cutOf(3, 330)];
    render(<AirScreen {...chrome()} programTitle="x" cuts={cuts} endBeats={[beatOrder]} onDone={vi.fn()} />);
    tick(500);
    expect(document.querySelector('.oap-caption-tag')).toBeNull();
    tick(3000);
    expect(document.querySelector('.oap-caption')?.textContent).toContain('[단독] 부풀린 자막');
    expect(document.querySelector('.oap-caption-tag')?.textContent).toBe(COPY.desk.captionBait);
  });

  it('끝 박자 하나: 세 컷 뒤 주문 풍선·최종 시청률, onDone 한 번(약 10.8초)', () => {
    const done = vi.fn();
    const cuts = [cutOf(1, 100), cutOf(2, 200), cutOf(3, 300)];
    render(<AirScreen {...chrome()} programTitle="x" cuts={cuts} endBeats={[beatOrder]} onDone={done} />);
    tick(9300);
    expect(balloon()).toBe(beatOrder.balloon.text);
    expect(document.querySelector('.oap-caption')).toBeNull();
    tick(1100);
    expect(document.querySelector('.oap-rating b')?.textContent).toBe('34.0%');
    expect(done).not.toHaveBeenCalled();
    tick(500);
    expect(done).toHaveBeenCalledTimes(1);
    tick(5000);
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('끝 박자 둘(낚시): 주문 → 논란 풍선(down)·시청률이 차례로, onDone 은 두 번째 박자 뒤 한 번(약 12.6초)', () => {
    const done = vi.fn();
    const cuts = [cutOf(1, 100), cutOf(2, 200), cutOf(3, 300)];
    render(<AirScreen {...chrome()} programTitle="x" cuts={cuts} endBeats={[beatOrder, beatScandal]} onDone={done} />);
    tick(9300);
    expect(balloon()).toBe(beatOrder.balloon.text);
    tick(1800);
    expect(balloon()).toBe(beatScandal.balloon.text);
    expect(document.querySelector('.oap-balloon.oap-balloon--down')).not.toBeNull();
    tick(1100);
    expect(document.querySelector('.oap-rating b')?.textContent).toBe('24.0%');
    expect(done).not.toHaveBeenCalled();
    tick(600);
    expect(done).toHaveBeenCalledTimes(1);
    tick(5000);
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('StrictMode 에서도 onDone 한 번, cuts 가 비면 곧바로 한 번, 탭으로 건너뛸 수 없고 버튼이 없다', () => {
    const done = vi.fn();
    const cuts = [cutOf(1, 100), cutOf(2, 200), cutOf(3, 300)];
    strict(<AirScreen {...chrome()} programTitle="x" cuts={cuts} endBeats={[beatOrder, beatScandal]} onDone={done} />);
    for (let t = 0; t < 12000; t += 500) {
      fireEvent.click(document.querySelector('[data-screen="Air"]')!);
      fireEvent.keyDown(window, { key: 'Enter' });
      tick(500);
    }
    expect(done).not.toHaveBeenCalled();
    expect(screen.queryAllByRole('button')).toHaveLength(0);
    tick(1500);
    expect(done).toHaveBeenCalledTimes(1);
    cleanup();
    const done2 = vi.fn();
    strict(<AirScreen {...chrome()} programTitle="x" cuts={[]} endBeats={[beatOrder]} onDone={done2} />);
    act(() => {});
    expect(done2).toHaveBeenCalledTimes(1);
  });
});

/* ───────────────────────── ResultScreen ───────────────────────── */

describe('ResultScreen', () => {
  const aired = [dayOf('kim')[5], dayOf('kim')[1], dayOf('kim')[3]].map(viewOf); // 방송 순서(하루 순서가 아님)
  const reaction: Reaction = CONTENT.days.kim.reactions.none;
  const N = {
    order: { label: COPY.result.orderLabel, good: true, text: '+4 협찬사 만족' },
    flow: { label: COPY.result.flowLabel, good: false, text: COPY.result.flowDown('2.0') },
    caption: { label: COPY.result.captionLabel, good: false, text: COPY.result.baitScandal('10.0') },
  };
  const base = (over: Partial<ResultScreenProps> = {}): ResultScreenProps => ({
    ...chrome(),
    dayLabel: '1주차 월요일',
    programTitle: CONTENT.days.kim.program,
    tapeLabel: '김대리의 하루',
    ratingTenths: 123,
    chiefLine: '나쁘지 않네.',
    aired,
    notes: [N.order],
    retry: false,
    reaction,
    onLeave: vi.fn(),
    ...over,
  });
  const lines = () => Array.from(document.querySelectorAll('.oap-result-notes li')).map((li) => ({ text: li.textContent, good: li.querySelector('i')?.classList.contains('is-met') }));

  it('요일·프로그램·이름표·시청률, 방송된 3장은 받은 순서(방송 순서) 그대로', () => {
    render(<ResultScreen {...base()} />);
    expect(document.querySelector('.oap-result-head')?.textContent).toContain('1주차 월요일 · 김대리의 하루');
    expect(Array.from(document.querySelectorAll('.oap-result-thumb [role="img"]')).map((e) => e.getAttribute('aria-label'))).toEqual(aired.map((v) => v.title));
    tick(1500);
    expect(document.querySelector('.oap-result-num')?.textContent).toBe('12.3%');
  });

  it('notes 0~3줄: 받은 순서대로 "라벨 + 글", good 이면 노란 점(is-met)', () => {
    const { rerender } = render(<ResultScreen {...base({ notes: [] })} />);
    expect(document.querySelector('.oap-result-notes')).toBeNull();
    rerender(<ResultScreen {...base({ notes: [N.order] })} />);
    expect(lines()).toEqual([{ text: `${N.order.label}${N.order.text}`, good: true }]);
    rerender(<ResultScreen {...base({ notes: [N.order, N.flow] })} />);
    expect(lines()).toHaveLength(2);
    rerender(<ResultScreen {...base({ notes: [N.order, N.flow, N.caption] })} />);
    expect(lines()).toEqual([
      { text: `${N.order.label}${N.order.text}`, good: true },
      { text: `${N.flow.label}${N.flow.text}`, good: false },
      { text: `${N.caption.label}${N.caption.text}`, good: false },
    ]);
  });

  it('retry 면 프로그램 제목 옆에 "재편집본", 아니면 없음', () => {
    const { rerender } = render(<ResultScreen {...base()} />);
    expect(document.querySelector('.oap-retry-mark')).toBeNull();
    rerender(<ResultScreen {...base({ retry: true })} />);
    expect(document.querySelector('.oap-result-head b .oap-retry-mark')?.textContent).toBe(COPY.result.retryMark);
  });

  it('방송 뒤 문자: 약 1.6초 뒤 role=status 카드(보낸 사람·글·버튼 없음), 움직임 줄이기면 바로', () => {
    render(<ResultScreen {...base()} />);
    tick(1500);
    expect(document.querySelector('.oap-reaction')).toBeNull();
    tick(160);
    const card = document.querySelector<HTMLElement>('.oap-reaction')!;
    expect(card).toHaveAttribute('role', 'status');
    expect(within(card).getByText(reaction.from)).toBeInTheDocument();
    expect(within(card).getByText(reaction.text)).toBeInTheDocument();
    expect(within(card).queryAllByRole('button')).toHaveLength(0);
    cleanup();
    render(<ResultScreen {...base({ reducedMotion: true })} />);
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(document.querySelector('.oap-reaction')).not.toBeNull();
  });

  for (const reduced of [false, true]) {
    it(`"퇴근하기"(문자 카드가 떠 있어도) → onLeave 한 번 — 클릭 뒤 500ms 가 지나서, 누른 뒤 버튼은 잠김${reduced ? ' (움직임 줄이기)' : ''}`, () => {
      const leave = vi.fn();
      render(<ResultScreen {...base({ reducedMotion: reduced, onLeave: leave })} />);
      tick(1700);
      const b = screen.getByRole('button', { name: COPY.result.leave });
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

  it('화면이 뜬 직후(0.5초 안)의 "퇴근하기" 탭은 받지 않는다(버튼은 켜진 채), 그 뒤는 받는다', () => {
    const leave = vi.fn();
    render(<ResultScreen {...base({ onLeave: leave })} />);
    const b = screen.getByRole('button', { name: COPY.result.leave });
    fireEvent.click(b);
    tick(300);
    fireEvent.click(b);
    expect(b).not.toBeDisabled();
    tick(5000);
    expect(leave).not.toHaveBeenCalled();
    fireEvent.click(b);
    tick(1000);
    expect(leave).toHaveBeenCalledTimes(1);
  });

  it('StrictMode 에서도 onLeave 한 번, 문자 카드 하나', () => {
    const leave = vi.fn();
    strict(<ResultScreen {...base({ onLeave: leave })} />);
    tick(1700);
    expect(document.querySelectorAll('.oap-reaction')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: COPY.result.leave }));
    tick(1000);
    expect(leave).toHaveBeenCalledTimes(1);
  });
});

/* ───────────────────────── PickScreen ───────────────────────── */

describe('PickScreen', () => {
  const all30 = DAYS.flatMap((d) => dayOf(d).slice(0, 5).map(itemOf));
  const items = dayOf('kim').slice(0, 5).map(itemOf);
  const base = { ...chrome(), branch: 'unaired' as const, items, upcomingCount: 0, feedback: null as Feedback | null };

  it('30장: 출연자별 머리글 6개(나이 순), 카드 30장, 카드에 "출연자 · 시각"', () => {
    render(<PickScreen {...base} items={all30} picks={[]} onToggle={vi.fn()} onMake={vi.fn()} />);
    expect(document.querySelectorAll('.oap-pick-card')).toHaveLength(30);
    expect(Array.from(document.querySelectorAll('.oap-pick-guest')).map((e) => e.textContent)).toEqual(DAYS.map(tapeLabel));
    const groups = Array.from(document.querySelectorAll('.oap-pick-group'));
    expect(groups.map((g) => g.querySelectorAll('.oap-pick-card').length)).toEqual([5, 5, 5, 5, 5, 5]);
    expect(groups.map((g) => g.getAttribute('aria-label'))).toEqual(DAYS.map(tapeLabel));
    const first = document.querySelector('.oap-pick-card .oap-pick-meta')!;
    expect(first.textContent).toBe(`${all30[0].guest} · ${all30[0].view.time}`);
    expectButtonsNamed();
  });

  it('카드를 누르면 onToggle(장면 id), 고른 카드는 aria-pressed·고른 순서 번호, 칩은 "n / 3"', () => {
    const toggle = vi.fn();
    render(<PickScreen {...base} items={all30} picks={[all30[27].view.id, all30[3].view.id]} onToggle={toggle} onMake={vi.fn()} />);
    const cards = Array.from(document.querySelectorAll<HTMLElement>('.oap-pick-card'));
    expect(cards.filter((c) => c.getAttribute('aria-pressed') === 'true').map((c) => cards.indexOf(c))).toEqual([3, 27]);
    expect(screen.getByLabelText(COPY.pick.chip(2))).toBeInTheDocument();
    fireEvent.click(cards[12]);
    expect(toggle).toHaveBeenCalledWith(all30[12].view.id);
    expect(cards[27].querySelector('.oap-pick-num')?.textContent).toBe('1');
    expect(cards[3].querySelector('.oap-pick-num')?.textContent).toBe('2');
  });

  it('3장을 고르면 나머지는 흐려지고, feedback limit(새 seq) → "3장까지 고를 수 있어요"(같은 seq 는 한 번, 들어오기 전 신호는 무시)', () => {
    const limit = (seq: number): Feedback => ({ seq, event: { type: 'pick', result: 'limit' } });
    const picks = items.slice(0, 3).map((i) => i.view.id);
    const { rerender } = render(<PickScreen {...base} picks={picks} feedback={limit(4)} onToggle={vi.fn()} onMake={vi.fn()} />);
    expect(document.querySelectorAll('.oap-pick-card.is-dim')).toHaveLength(2);
    expect(screen.queryByText(COPY.pick.limit)).toBeNull();
    rerender(<PickScreen {...base} picks={picks} feedback={limit(5)} onToggle={vi.fn()} onMake={vi.fn()} />);
    expect(screen.getByText(COPY.pick.limit)).toBeInTheDocument();
    tick(2100);
    expect(screen.queryByText(COPY.pick.limit)).toBeNull();
    rerender(<PickScreen {...base} picks={picks} feedback={limit(5)} onToggle={vi.fn()} onMake={vi.fn()} />);
    expect(screen.queryByText(COPY.pick.limit)).toBeNull();
  });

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

  it('upcomingCount > 0 이면 "아직 오지 않은 장면 N장", 방송분 갈래 제목은 "방송분"', () => {
    const { rerender } = render(<PickScreen {...base} upcomingCount={4} picks={[]} onToggle={vi.fn()} onMake={vi.fn()} />);
    expect(screen.getByText(COPY.pick.upcoming(4))).toBeInTheDocument();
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

/* ───────────────────────── ScreeningScreen ───────────────────────── */

describe('ScreeningScreen', () => {
  const kim = dayOf('kim');
  const hn = dayOf('haneul');
  const two: ScreeningPart[] = [{ caption: COPY.screening.captionUnaired, items: [itemOf(kim[3]), itemOf(kim[4])] }];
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
    expect(curTitle()).toBe(kim[3].title);
    expect(document.querySelector('.oap-scr-tape')?.textContent).toBe(`김대리 · ${kim[3].time}`);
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

  it('탭으로 먼저 넘김: 장면이 뜬 뒤 0.7초 안의 탭은 무시, 그 뒤엔 다음 장면 → 마지막에서 onDone 한 번', () => {
    const done = vi.fn();
    render(<ScreeningScreen {...chrome()} parts={two} onMusicStart={vi.fn()} onDone={done} />);
    const root = document.querySelector('[data-screen="Screening"]')!;
    fireEvent.click(root);
    tick(1500);
    fireEvent.click(root);
    tick(1600);
    expect(curTitle()).toBe(kim[3].title);
    fireEvent.click(root);
    tick(400);
    fireEvent.click(root);
    expect(curTitle()).toBe(kim[3].title);
    tick(400);
    fireEvent.click(root);
    expect(curTitle()).toBe(kim[4].title);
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
          { caption: COPY.screening.captionUpcoming, items: [itemOf(hn[0])] },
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
          { caption: COPY.screening.captionUnaired, items: [itemOf(hn[0]), itemOf(hn[1])] },
          { caption: COPY.screening.captionUpcoming, items: [itemOf(kim[0])] },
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
    expect(titles).toEqual([hn[0].title, hn[1].title, kim[0].title]);
  });

  it('키보드 Enter·Space·→ 로도 넘긴다(장면이 뜨고 0.7초 뒤), 소리 버튼 위의 키는 넘기지 않는다', () => {
    const done = vi.fn();
    const three: ScreeningPart[] = [{ caption: COPY.screening.captionUnaired, items: [itemOf(kim[0]), itemOf(kim[1]), itemOf(kim[2])] }];
    render(<ScreeningScreen {...chrome()} parts={three} onMusicStart={vi.fn()} onDone={done} />);
    tick(3000 + 800);
    fireEvent.keyDown(screen.getByRole('button', { name: COPY.sound.on }), { key: 'Enter' });
    expect(curTitle()).toBe(kim[0].title);
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(curTitle()).toBe(kim[1].title);
    tick(800);
    fireEvent.keyDown(window, { key: ' ' });
    expect(curTitle()).toBe(kim[2].title);
    tick(800);
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('움직임 줄이기: 겹쳐 넘어가는 이전 장면 층·확대 움직임이 없다(시간 흐름은 그대로)', () => {
    render(<ScreeningScreen {...chrome(true)} parts={two} onMusicStart={vi.fn()} onDone={vi.fn()} />);
    tick(3000 + 3200 + 200);
    expect(curTitle()).toBe(kim[4].title);
    expect(document.querySelector('.oap-scr-scene.is-out')).toBeNull();
    expect(document.querySelector('.oap-scr-zoom')).toBeNull();
  });

  it('숫자·댓글·진행 표시가 없고, 버튼은 소리 하나뿐', () => {
    render(<ScreeningScreen {...chrome()} parts={two} onMusicStart={vi.fn()} onDone={vi.fn()} />);
    tick(3300);
    expect(screen.getAllByRole('button')).toHaveLength(1);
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

/* ───────────────────────── CreditsScreen ───────────────────────── */

describe('CreditsScreen', () => {
  const model = (n: number): CreditsModel => ({
    show: '오늘도 방송은 나갑니다',
    heading: '34세의 미방송분',
    scenes: dayOf('kim')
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
      expect(Array.from(document.querySelectorAll('.oap-cred-cap')).map((e) => e.textContent)).toEqual(dayOf('kim').slice(0, n).map((s) => s.title));
      expect(screen.getByText('34세의 미방송분')).toBeInTheDocument();
      expect(screen.getByText('이 방송은 아직 끝나지 않았습니다.')).toBeInTheDocument();
    });
  }

  it('hostLine 이 있을 때만 진행자 줄', () => {
    const line = '작은 장면 남음 21 / 30 · 국장 수락 4 / 6 · 주문 지킴 3 / 6 · 주간 달성 1 / 2 · 갈래 미방송분';
    const { rerender } = render(<CreditsScreen {...chrome()} credits={model(1)} hostLine={null} onNewSeason={vi.fn()} />);
    expect(document.querySelector('.oap-cred-host')).toBeNull();
    rerender(<CreditsScreen {...chrome()} credits={model(1)} hostLine={line} onNewSeason={vi.fn()} />);
    expect(screen.getByText(line)).toBeInTheDocument();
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
    const season = newSeason({ age: 34, nickname: '새벽PD', seed: 1, issuedOn: '2026-12-16', version: CONTENT.version }, CONTENT);
    render(<IdCardScreen {...chrome()} mode="issued" season={season} prefill={{ age: null, nickname: null }} onIssue={vi.fn()} onDone={done} />);
    expect(screen.getByText('새벽PD')).toBeInTheDocument();
    expect(screen.getByText(/34\s*세/)).toBeInTheDocument();
    expect(screen.getByText(/2026\.12\.16/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: COPY.idcard.go }));
    expect(done).toHaveBeenCalledTimes(1);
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

  it('타이틀·결과·회의·방송 화면의 버튼은 모두 접근 가능한 이름이 있다', () => {
    render(<TitleScreen {...chrome()} hasSave saveSummary="1주차 수요일 · 1편 방송함" corruptNotice onStart={vi.fn()} onResume={vi.fn()} />);
    expectButtonsNamed();
    expect(screen.getByRole('status')).toHaveTextContent(COPY.title.corrupt);
    cleanup();
    render(
      <ResultScreen
        {...chrome()}
        dayLabel="1주차 월요일"
        programTitle="x"
        tapeLabel="x"
        ratingTenths={10}
        chiefLine="x"
        aired={[]}
        notes={[]}
        retry={false}
        reaction={CONTENT.days.kim.reactions.some}
        onLeave={vi.fn()}
      />,
    );
    expectButtonsNamed();
    cleanup();
    render(<AirScreen {...chrome()} programTitle="x" cuts={[]} endBeats={[{ balloon: { tone: 'up', text: '+4' }, ratingTenths: 0 }]} onDone={vi.fn()} />);
    expectButtonsNamed();
  });

  it('타이틀: 저장이 있을 때 "새로 시작"은 확인 시트 뒤에만 onStart, 주 버튼은 이어 하기', () => {
    const start = vi.fn();
    const resume = vi.fn();
    render(<TitleScreen {...chrome()} hasSave saveSummary="1주차 수요일 · 1편 방송함" corruptNotice={false} onStart={start} onResume={resume} />);
    expect(screen.getByText('1주차 수요일 · 1편 방송함')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: COPY.title.resume }));
    expect(resume).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: COPY.title.startOver }));
    expect(start).not.toHaveBeenCalled();
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: COPY.title.startOverConfirm }));
    expect(start).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
