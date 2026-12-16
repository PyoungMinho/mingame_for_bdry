// @vitest-environment jsdom
/**
 * /onair 앱 통합 테스트 — 실제 OnairApp 을 그려 처음부터 크레딧까지 사람처럼 누른다(가짜 타이머). 4판(2026-12-16, 편집 책상).
 * 기준: screens/types.ts 의 약속 + OnairApp/state.ts 머리말. 장면 종류는 "무엇을 고를지" 정할 때만 본다.
 * 씨앗은 fixSeed 로 고정하고, 주문·점수·논란은 엔진(orderFor·scoreEpisode)으로 미리 계산해 고른다.
 */
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CONTENT } from '@/lib/onair/content';
import { RATING_FLOOR_TENTHS, SCANDAL_TENTHS, WEEK_TARGET_TENTHS, baitOf, finaleCuts, formatRating, hostLine, planEnding, retryTarget, weekSummary } from '@/lib/onair';
import { STORAGE_KEYS } from '@/lib/onair/storage';
import type { DayId, Season } from '@/lib/onair/types';
import { COPY } from './copy';
import { CHIEF_PING_MS, OnairApp, PHASE_INPUT_GUARD_MS } from './OnairApp';
import {
  DAYS,
  FIRST_THREE,
  FakeAudioContext,
  ORDER_34,
  airBtn,
  attrLeak,
  binCells,
  btn,
  buildSeason,
  dayOf,
  deskPlace,
  editDay,
  expectedHome,
  fixSeed,
  goalText,
  issueCard,
  mainBtn,
  maxPlan,
  minPlan,
  monitorTitle,
  openToEdit,
  orderFrom,
  orderOf,
  passReview,
  phase,
  playEpisode,
  pressMain,
  putSeason,
  qbtn,
  rankChip,
  resume,
  saved,
  savedRaw,
  sceneById,
  scheduleLead,
  screenEl,
  seedWhere,
  selectClip,
  setCaption,
  settle,
  simulate,
  skeleton,
  slotEls,
  smallFirstThree,
  smallPlan,
  startToSchedule,
  stubReducedMotion,
  swapBtn,
  tapFinaleThrough,
  tapStoryThrough,
  tapTapeToOrder,
  tapeButton,
  tapeLabel,
  tick,
  tickUntil,
  timelineTitles,
  toolsAt,
  useFakeClock,
  waitResult,
  watchScreening,
  type EpPlan,
} from './test-utils';

beforeEach(() => {
  window.localStorage.clear();
  window.history.replaceState({}, '', '/onair');
  useFakeClock();
  vi.stubGlobal('AudioContext', FakeAudioContext);
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const boot = (strict = false) => {
  const r = render(strict ? <StrictMode><OnairApp /></StrictMode> : <OnairApp />);
  act(() => {});
  return r;
};

const SEED = 4242;
/** 주간 목표(상수에서 읽는다) */
const T1 = formatRating(WEEK_TARGET_TENTHS[0]);
const T2 = formatRating(WEEK_TARGET_TENTHS[1]);
const KIM_NEED = seedWhere((s) => orderOf('kim', s).kind === 'need');
const KIM_FORBID = seedWhere((s) => orderOf('kim', s).kind === 'forbid');
const HANEUL_NEED = seedWhere((s) => orderOf('haneul', s).kind === 'need');
const HANEUL_FORBID = seedWhere((s) => orderOf('haneul', s).kind === 'forbid');

/** 34세 시즌 다섯 번째 편(정과장, 장비 2)의 논란: 낚시 셋이면 터지는 씨앗 / 낚시 둘이어도 안 터지는 씨앗 / 낚시 하나도 안 터지는 씨앗 */
const BAIT3: EpPlan = { order: [1, 2, 4], baits: [true, true, true] };
const BAIT2: EpPlan = { order: [1, 2, 4], baits: [true, true, false] };
const BAIT1: EpPlan = { order: [1, 2, 4], baits: [false, false, true] };
const scandalOf = (seed: number, plan: EpPlan) => simulate('jung', seed, plan, 2, 4).score.scandal;
const SEED_SCANDAL = seedWhere((s) => scandalOf(s, BAIT3)?.hit === true);
const SEED_SAFE2 = seedWhere((s) => scandalOf(s, BAIT2)?.hit === false);
const SEED_SAFE1 = seedWhere((s) => scandalOf(s, BAIT1)?.hit === false);
/** 34세 시즌을 4편까지 만든 저장(다음 편 = 정과장, 장비 2) */
const fourDone = (seed: number) => buildSeason(34, seed, ORDER_34.slice(0, 4));

const titlesOf = (ids: readonly string[]) => ids.map((id) => sceneById(id).title);
const orderTag = () => document.querySelector('.oap-desk-ask .oap-order-tag')?.textContent ?? null;
const pickHeaders = () => Array.from(document.querySelectorAll('.oap-pick-guest')).map((e) => e.textContent);
const pickNames = () => Array.from(document.querySelectorAll('.oap-pick-card .oap-pick-name')).map((e) => e.textContent);
const openGears = () => Array.from(document.querySelectorAll('.oap-gear-chip.is-open')).map((e) => e.textContent);
const notesText = () => Array.from(document.querySelectorAll('.oap-result-notes li')).map((li) => li.textContent);
const airArt = () => document.querySelector('.oap-air-art .oap-layer:not(.oap-xfade-out) svg[data-art]')?.getAttribute('data-art') ?? null;
const DAY_LABELS = ['1주차 월요일', '1주차 수요일', '1주차 금요일', '2주차 월요일', '2주차 수요일', '2주차 금요일'];

/** 회의 화면이 막 뜬 때까지(결과 "퇴근하기" 뒤) */
function leaveToReview(): void {
  settle();
  fireEvent.click(btn(COPY.result.leave));
  tickUntil(() => phase() === 'review', 1500, 20);
  expect(phase()).toBe('review');
}

/** 편성표에서 편 하나를 하고 회의 화면이 막 뜬 때에 멈춘다 */
function playIntoReview(day: DayId, plan: EpPlan): void {
  openToEdit(day);
  editDay(plan);
  waitResult();
  leaveToReview();
}

/** 마지막 밤 컷을 줄마다 모으며 상영이 나올 때까지 누른다(탭 수를 고정하지 않는다) */
function finaleLinesThrough(): string[] {
  const seen: string[] = [];
  for (let i = 0; i < 40 && phase() === 'finale'; i++) {
    tick(1000);
    for (const el of Array.from(document.querySelectorAll('[data-variant="finale"] .oap-line'))) {
      const t = el.textContent ?? '';
      if (t && !seen.includes(t)) seen.push(t);
    }
    const root = screenEl('Story');
    if (root && !root.querySelector('.oap-blackout')) fireEvent.click(root);
  }
  return seen;
}

/* ───────────────────────── 한 바퀴 ───────────────────────── */

describe('처음부터 크레딧까지(저장 없음, 34세, 6편 + 회의 2번, 책상 조작)', () => {
  it('타이틀 → 사원증 → 편성표 → 6편(장비 0·0·1·1·2·2, 회의 2번) → 마지막 밤 → 상영 → 한 줄 → 골라 넣기 → 크레딧', () => {
    fixSeed(SEED);
    boot();
    expect(phase()).toBe('title');
    expect(qbtn(COPY.title.resume)).toBeNull();
    settle();
    fireEvent.click(btn(COPY.title.start));
    tapStoryThrough();
    expect(phase()).toBe('idcard');
    settle();
    issueCard('14');
    expect(screen.getByText(COPY.idcard.errRange)).toBeInTheDocument();
    expect(savedRaw()).toBeNull();
    issueCard('34', '새벽PD');
    expect(saved()).toMatchObject({ age: 34, nickname: '새벽PD', home: 'kim', seed: SEED, episodes: [], reviewsSeen: 0, retried: [false, false], screeningSeen: false, picks: null });
    settle();
    fireEvent.click(btn(COPY.idcard.go));
    tapStoryThrough();
    expect(phase()).toBe('schedule');
    expect(scheduleLead()).toBe(COPY.schedule.lead('1주차 월요일'));
    expect(screen.getByText(CONTENT.chief.first)).toBeInTheDocument();
    expect(rankChip()).toBe(COPY.rank.trainee);
    expect(goalText()).toContain(COPY.schedule.target(T1));
    expect(goalText()).toContain(COPY.schedule.notYet);
    expect(document.querySelectorAll('.oap-grid > li')).toHaveLength(6);

    const leads: string[] = [];
    const ratings: number[] = [];
    ORDER_34.forEach((day, i) => {
      expect(phase()).toBe('schedule');
      leads.push(scheduleLead());
      expect(openGears()).toHaveLength(toolsAt(i) + 1);
      const plan = maxPlan(day, SEED, toolsAt(i));
      openToEdit(day);
      editDay(plan);
      waitResult();
      const { score } = simulate(day, SEED, plan, toolsAt(i), i as never);
      expect(saved().episodes[i].ratingTenths).toBe(score.finalTenths);
      ratings.push(score.finalTenths);
      settle();
      fireEvent.click(btn(COPY.result.leave));
      tick(800);
      if (i === 2 || i === 5) {
        expect(phase()).toBe('review');
      } else {
        expect(phase()).toBe('schedule');
        const wk = i < 3 ? ratings.slice(0, i + 1) : ratings.slice(3, i + 1);
        const avg = Math.round(wk.reduce((a, b) => a + b, 0) / wk.length);
        expect(goalText()).toContain(COPY.schedule.now(formatRating(avg), wk.length));
      }
      if (i === 2) {
        tick(2500);
        expect(screen.getByText(COPY.review.title(1))).toBeInTheDocument();
        expect(screen.getByText(COPY.review.pass)).toBeInTheDocument();
        expect(qbtn(new RegExp(COPY.review.retry('')))).toBeNull(); // 달성하면 재편집 없음
        expect(screen.getByText(COPY.review.rankChange(COPY.rank.trainee, COPY.rank.pd))).toBeInTheDocument();
        expect(screen.getByText(COPY.review.next(T2))).toBeInTheDocument();
        fireEvent.click(btn(COPY.review.toNextWeek));
        tick(900);
        expect(phase()).toBe('schedule');
        expect(saved().reviewsSeen).toBe(1);
        expect(scheduleLead()).toBe(COPY.schedule.lead('2주차 월요일'));
        expect(goalText()).toContain(COPY.schedule.target(T2));
        expect(rankChip()).toBe(COPY.rank.pd);
      }
      if (i === 5) {
        tick(2500);
        expect(screen.getByText(COPY.review.title(2))).toBeInTheDocument();
        expect(screen.getByText(COPY.review.pass)).toBeInTheDocument();
        expect(screen.getByText(COPY.review.rankChange(COPY.rank.pd, COPY.rank.main))).toBeInTheDocument();
        fireEvent.click(btn(COPY.review.leave));
        tick(3200);
        expect(saved().reviewsSeen).toBe(2);
      }
    });
    expect(leads).toEqual(DAY_LABELS.map((l) => COPY.schedule.lead(l)));

    expect(phase()).toBe('finale');
    const lines = finaleLinesThrough();
    expect(lines).toContain(CONTENT.story.finaleByRank.main);
    expect(phase()).toBe('screening');
    const plan = planEnding(saved() as Season, CONTENT);
    expect(plan.branch).toBe('unaired');
    const { captions, titles, guests } = watchScreening();
    expect(captions).toEqual([COPY.screening.captionUnaired, COPY.screening.captionUpcoming]);
    expect(titles).toEqual(titlesOf([...plan.screening, ...plan.upcoming]));
    expect(guests.slice(6, 11)).toEqual(Array(5).fill('김대리'));
    expect(phase()).toBe('prompt');
    tick(4200);
    fireEvent.click(btn(COPY.prompt.button));
    expect(document.querySelectorAll('.oap-pick-card')).toHaveLength(20);
    expect(pickHeaders()).toEqual(['하늘이의 하루', '다은이의 하루', '한솔 씨의 하루', '김대리의 하루']);
    const cards = Array.from(document.querySelectorAll('.oap-pick-card'));
    fireEvent.click(cards[0]);
    settle();
    fireEvent.click(btn(COPY.pick.make));
    expect(phase()).toBe('credits');
    expect(saved().picks).toEqual([plan.selectable[0]]);
    tick(3000);
    settle();
    fireEvent.click(btn(COPY.credits.newSeason));
    expect(phase()).toBe('title');
    expect(savedRaw()).toBeNull();
  });
});

/* ───────────────────────── 편성표 ───────────────────────── */

describe('편성표', () => {
  for (const age of [17, 21, 26, 34, 43, 55, 19, 20, 24, 30, 40, 50]) {
    it(`${age}세: 첫 편은 또래 편(${expectedHome(age)})만 열리고 나머지는 잠김(눌러도 무반응)`, () => {
      boot();
      startToSchedule(String(age));
      const home = expectedHome(age);
      expect(saved().home).toBe(home);
      for (const d of DAYS) {
        if (d === home) expect(tapeButton(d)).not.toHaveAttribute('aria-disabled');
        else expect(tapeButton(d)).toHaveAttribute('aria-disabled', 'true');
      }
      fireEvent.click(tapeButton(DAYS.find((d) => d !== home)!)!);
      expect(phase()).toBe('schedule');
    });
  }
});

/* ───────────────────────── 장비 해금 ───────────────────────── */

describe('장비 해금(끝낸 편 수 0·1 → 0, 2·3 → 1, 4 이상 → 2)', () => {
  it('편성표 칩·기술팀 알림·책상의 새 장비 안내·⇄·"순서는 시간순으로"·자막 고르기가 편 수에 맞게', () => {
    fixSeed(SEED);
    boot();
    startToSchedule('34');
    ORDER_34.slice(0, 6).forEach((day, i) => {
      expect(phase()).toBe('schedule');
      const tools = toolsAt(i);
      const gears = [COPY.schedule.gearBasic, COPY.schedule.gearOrder, COPY.schedule.gearCaption];
      expect(openGears().map((t) => t?.replace(/\d+편째부터/, ''))).toEqual(gears.slice(0, tools + 1));
      const notice = i === 2 ? COPY.schedule.toolNoticeOrder : i === 4 ? COPY.schedule.toolNoticeCaption : null;
      if (notice) {
        expect(screen.getByText(notice)).toBeInTheDocument();
        expect(screen.getByText(COPY.schedule.techName)).toBeInTheDocument();
      } else {
        expect(screen.queryByText(COPY.schedule.toolNoticeOrder)).toBeNull();
        expect(screen.queryByText(COPY.schedule.toolNoticeCaption)).toBeNull();
      }
      openToEdit(day);
      // 새 장비 안내(책상): 3편째 순서 편집, 5편째 자막기 — "알겠어요"로 닫힌다
      const note = i === 2 ? COPY.desk.newToolOrder : i === 4 ? COPY.desk.newToolCaption : null;
      if (note) {
        expect(screen.getByText(note)).toBeInTheDocument();
        fireEvent.click(btn(COPY.desk.newToolClose));
        expect(screen.queryByText(note)).toBeNull();
      } else {
        expect(document.querySelector('.oap-desk-note')).toBeNull();
      }
      expect(qbtn(COPY.desk.swap(1, 2)) !== null).toBe(tools >= 1);
      expect(qbtn(COPY.desk.swap(2, 3)) !== null).toBe(tools >= 1);
      expect(screen.queryByText(COPY.desk.orderLocked) !== null).toBe(tools === 0);
      pressMain(1);
      selectClip(1);
      expect(screen.queryByRole('radiogroup', { name: COPY.desk.captionLabel }) !== null).toBe(tools === 2);
      expect(screen.queryByText(COPY.desk.risk(0)) !== null).toBe(tools === 2);
      pressMain(2);
      pressMain(3);
      fireEvent.click(airBtn());
      tickUntil(() => phase() === 'air', 1500, 20);
      waitResult();
      settle();
      fireEvent.click(btn(COPY.result.leave));
      tick(800);
      if (phase() === 'review') passReview();
    });
    expect(phase()).toBe('finale');
  });

  it('장비 0: 올린 순서와 무관하게 타임라인은 시각순, 방송·기록도 시각순', () => {
    fixSeed(SEED);
    boot();
    startToSchedule('34');
    openToEdit('kim');
    const day = dayOf('kim');
    pressMain(5);
    pressMain(1);
    pressMain(3);
    expect(timelineTitles()).toEqual([day[1].title, day[3].title, day[5].title]);
    fireEvent.click(airBtn());
    tickUntil(() => phase() === 'air', 1500, 20);
    const seen: string[] = [];
    for (let t = 0; t < 12000 && phase() === 'air'; t += 100) {
      tick(100, 50);
      const a = airArt();
      if (a && seen[seen.length - 1] !== a) seen.push(a);
    }
    expect(seen).toEqual([day[1].id, day[3].id, day[5].id]);
    expect(saved().episodes[0].aired).toEqual([day[1].id, day[3].id, day[5].id]);
  });

  it('장비 1: ⇄ 로 바꾼 순서가 방송 순서·결과 그림 순서·흐름 줄·기록에 그대로', () => {
    putSeason(buildSeason(34, SEED, ['kim', 'haneul']));
    boot();
    resume();
    openToEdit('daeun');
    const day = dayOf('daeun');
    pressMain(1);
    pressMain(2);
    pressMain(3);
    expect(timelineTitles()).toEqual([day[1].title, day[2].title, day[3].title]);
    fireEvent.click(swapBtn(0));
    expect(timelineTitles()).toEqual([day[2].title, day[1].title, day[3].title]);
    fireEvent.click(swapBtn(1));
    expect(timelineTitles()).toEqual([day[2].title, day[3].title, day[1].title]);
    const order = [2, 3, 1];
    const { score } = simulate('daeun', SEED, { order }, 1, 2);
    fireEvent.click(airBtn());
    tickUntil(() => phase() === 'air', 1500, 20);
    const seen: string[] = [];
    for (let t = 0; t < 14000 && phase() === 'air'; t += 100) {
      tick(100, 50);
      const a = airArt();
      if (a && seen[seen.length - 1] !== a) seen.push(a);
    }
    const ids = order.map((i) => day[i].id);
    expect(seen).toEqual(ids);
    expect(phase()).toBe('result');
    expect(saved().episodes[2].aired).toEqual(ids);
    expect(saved().episodes[2].flowTenths).toBe(score.flowTenths);
    expect(Array.from(document.querySelectorAll('.oap-result-thumb [role="img"]')).map((e) => e.getAttribute('aria-label'))).toEqual(order.map((i) => day[i].title));
    const flowLine = notesText().find((t) => t?.startsWith(COPY.result.flowLabel));
    if (score.flowTenths > 0) expect(flowLine).toBe(`${COPY.result.flowLabel}${COPY.result.flowUp(formatRating(score.flowTenths))}`);
    else if (score.flowTenths < 0) expect(flowLine).toBe(`${COPY.result.flowLabel}${COPY.result.flowDown(formatRating(-score.flowTenths))}`);
    else expect(flowLine).toBeUndefined();
  });

  it('장비 0 에서는 흐름이 붙지 않는다(결과에 흐름 줄 없음, 기록 0)', () => {
    fixSeed(SEED);
    boot();
    startToSchedule('34');
    openToEdit('kim');
    editDay({ order: [1, 2, 3] });
    waitResult();
    expect(saved().episodes[0].flowTenths).toBe(0);
    expect(notesText().some((t) => t?.startsWith(COPY.result.flowLabel))).toBe(false);
  });
});

/* ───────────────────────── 낚시 자막 · 논란 ───────────────────────── */

describe('낚시 자막(장비 2) · 논란', () => {
  it('낚시를 켜면 논란 위험 %가 오르고(0 → 10 → 40 → 80%), 칸에 "낚시" 표시, 모니터 자막이 낚시 글로', () => {
    putSeason(fourDone(SEED_SAFE1));
    boot();
    resume();
    openToEdit('jung');
    const day = dayOf('jung');
    deskPlace({ order: [1, 2, 4] });
    expect(screen.getByText(COPY.desk.risk(0))).toBeInTheDocument();
    setCaption(0, true);
    expect(screen.getByText(COPY.desk.risk(10))).toBeInTheDocument();
    expect(document.querySelector('.oap-desk-cap-line')?.textContent).toContain(baitOf(day[1].id));
    expect(slotEls()[0].querySelector('.oap-desk-baittag')?.textContent).toBe(COPY.desk.captionBait);
    setCaption(1, true);
    expect(screen.getByText(COPY.desk.risk(40))).toBeInTheDocument();
    setCaption(2, true);
    expect(screen.getByText(COPY.desk.risk(80))).toBeInTheDocument();
    setCaption(2, false);
    expect(screen.getByText(COPY.desk.risk(40))).toBeInTheDocument();
    expect(document.querySelector('.oap-desk-cap-line')?.textContent).toBe(day[4].line);
  });

  it('낚시 하나·무사: 방송 자막이 낚시 글 + "낚시" 표시, 결과 "자막" 줄, 문자는 기본(none/some/all)', () => {
    putSeason(fourDone(SEED_SAFE1));
    boot();
    resume();
    openToEdit('jung');
    const day = dayOf('jung');
    editDay(BAIT1);
    // 세 번째 컷(낚시)의 자막
    tickUntil(() => document.querySelector('.oap-caption-tag') !== null, 12000, 50);
    expect(document.querySelector('.oap-caption')?.textContent).toContain(baitOf(day[4].id));
    expect(document.querySelector('.oap-caption-tag')?.textContent).toBe(COPY.desk.captionBait);
    waitResult();
    expect(saved().episodes[4]).toMatchObject({ baits: 1, scandal: false });
    expect(notesText()).toContain(`${COPY.result.captionLabel}${COPY.result.baitSafe(1)}`);
    tick(1800);
    const small = BAIT1.order.filter((i) => day[i].kind === 'small').length;
    const r = CONTENT.days.jung.reactions[small === 0 ? 'none' : small === 3 ? 'all' : 'some'];
    expect(document.querySelector('.oap-reaction')?.textContent).toContain(r.text);
  });

  it('낚시 둘·무사: 방송 끝 박자 둘(주문 → "낚시 자막 무사 통과"), 문자는 출연자의 낚시 반응', () => {
    putSeason(fourDone(SEED_SAFE2));
    boot();
    resume();
    openToEdit('jung');
    const { score } = simulate('jung', SEED_SAFE2, BAIT2, 2, 4);
    editDay(BAIT2);
    const balloons: string[] = [];
    for (let t = 0; t < 16000 && phase() === 'air'; t += 50) {
      tick(50, 50);
      const b = document.querySelector('.oap-balloon:not(.oap-balloon--flow)')?.textContent;
      if (b && balloons[balloons.length - 1] !== b) balloons.push(b);
    }
    expect(balloons.slice(-2)).toEqual([score.order.balloon.text, score.scandal!.balloon.text]);
    expect(phase()).toBe('result');
    expect(saved().episodes[4]).toMatchObject({ baits: 2, scandal: false });
    tick(1800);
    expect(document.querySelector('.oap-reaction')?.textContent).toContain(CONTENT.baitReactions.jung.text);
  });

  it('낚시 셋·논란: 마지막 박자 "과장 자막 논란"(-10), 결과 자막 줄은 논란, 문자는 시청자 게시판', () => {
    putSeason(fourDone(SEED_SCANDAL));
    boot();
    resume();
    openToEdit('jung');
    const { score } = simulate('jung', SEED_SCANDAL, BAIT3, 2, 4);
    expect(score.scandal?.hit).toBe(true);
    editDay(BAIT3);
    const balloons: string[] = [];
    for (let t = 0; t < 16000 && phase() === 'air'; t += 50) {
      tick(50, 50);
      const b = document.querySelector('.oap-balloon:not(.oap-balloon--flow)')?.textContent;
      if (b && balloons[balloons.length - 1] !== b) balloons.push(b);
    }
    expect(balloons[balloons.length - 1]).toBe(score.scandal!.balloon.text);
    expect(phase()).toBe('result');
    expect(saved().episodes[4]).toMatchObject({ baits: 3, scandal: true, ratingTenths: score.finalTenths });
    expect(notesText()).toContain(`${COPY.result.captionLabel}${COPY.result.baitScandal(formatRating(-SCANDAL_TENTHS))}`);
    tick(1800);
    expect(document.querySelector('.oap-reaction')?.textContent).toContain(CONTENT.scandalReaction.text);
  });
});

/* ───────────────────────── 국장 · 주문 · 방송 내보내기 ───────────────────────── */

describe('책상 — 국장 지시 · 주문 · 방송 내보내기', () => {
  it('국장 지시 줄: 책상이 뜬 뒤 0.9초 전에는 없고 그 뒤에 보인다, 국장 딱지는 다섯 번째 클립에만', () => {
    fixSeed(SEED);
    boot();
    startToSchedule('34');
    fireEvent.click(tapeButton('kim')!);
    tapStoryThrough();
    expect(phase()).toBe('edit');
    tick(CHIEF_PING_MS - 200);
    expect(document.querySelector('.oap-desk-chief')).toBeNull();
    tick(300);
    const line = document.querySelector('.oap-desk-chief')!;
    expect(line.textContent).toContain(CONTENT.chief.memos[0]);
    const tagged = binCells().map((c) => c.querySelector('.oap-desk-ctag') !== null);
    expect(tagged).toEqual([false, false, false, false, true, false, false, false]);
    settle();
    pressMain(4);
    expect(line.querySelector('.oap-order-tag')?.textContent).toBe(COPY.desk.chiefBonus);
    pressMain(4); // 빼기
    expect(document.querySelector('.oap-desk-chief .oap-order-tag')).toBeNull();
    pressMain(4);
    pressMain(0);
    pressMain(1);
    fireEvent.click(airBtn());
    tickUntil(() => phase() === 'air', 1500, 20);
    waitResult();
    expect(saved().episodes[0].chief).toBe('accepted');
  });

  it('국장 장면을 안 올리면 기록은 ignored', () => {
    fixSeed(SEED);
    boot();
    startToSchedule('34');
    openToEdit('kim');
    editDay({ order: [0, 1, 2] });
    waitResult();
    expect(saved().episodes[0].chief).toBe('ignored');
  });

  it('need 주문: 가리키는 장면을 올리면 "지킴", 빼면 표시 없음', () => {
    fixSeed(KIM_NEED);
    boot();
    startToSchedule('34');
    openToEdit('kim');
    const order = orderOf('kim', KIM_NEED);
    const target = dayOf('kim').findIndex((s) => order.scenes.includes(s.id));
    const line = document.querySelector('.oap-desk-ask .oap-order-line-text')!;
    expect(line.textContent).toContain(order.from);
    expect(line.textContent).toContain(order.text);
    expect(orderTag()).toBeNull();
    pressMain(target === 0 ? 1 : 0);
    expect(orderTag()).toBeNull();
    pressMain(target);
    expect(orderTag()).toBe(COPY.order.met);
    pressMain(target);
    expect(orderTag()).toBeNull();
  });

  it('forbid 주문: 금지 장면을 올리면 "어김", 금지 장면 없이 세 칸이 차면 "지킴"', () => {
    fixSeed(KIM_FORBID);
    boot();
    startToSchedule('34');
    openToEdit('kim');
    const order = orderOf('kim', KIM_FORBID);
    const target = dayOf('kim').findIndex((s) => order.scenes.includes(s.id));
    const others = [0, 1, 2, 3, 5, 6, 7].filter((i) => i !== target);
    pressMain(target);
    expect(orderTag()).toBe(COPY.order.broken);
    pressMain(target);
    pressMain(others[0]);
    pressMain(others[1]);
    expect(orderTag()).toBeNull();
    pressMain(others[2]);
    expect(orderTag()).toBe(COPY.order.met);
  });

  it('주문 대상 장면도 원본 칸·타임라인 칸의 DOM 모양이 다른 장면과 같다', () => {
    fixSeed(KIM_NEED);
    boot();
    startToSchedule('34');
    openToEdit('kim');
    const order = orderOf('kim', KIM_NEED);
    expect(order.scenes).toEqual([dayOf('kim')[0].id]);
    expect(dayOf('kim')[3].kind).toBe(dayOf('kim')[0].kind);
    selectClip(7);
    expect(skeleton(binCells()[0])).toBe(skeleton(binCells()[3]));
    pressMain(0);
    pressMain(3);
    pressMain(7);
    expect(skeleton(binCells()[0])).toBe(skeleton(binCells()[3]));
    expect(skeleton(slotEls()[0])).toBe(skeleton(slotEls()[1])); // 칸 1 = 대상, 칸 2 = 대상 아님
    expect(document.body.innerHTML).not.toContain(order.id);
  });

  it('"방송 내보내기"는 세 칸이 찼을 때만 켜지고(그 전엔 남은 장 수 안내), 한 번만, 약 0.6초 뒤 방송', () => {
    fixSeed(SEED);
    boot();
    startToSchedule('34');
    openToEdit('kim');
    expect(airBtn()).toHaveAttribute('aria-disabled', 'true');
    expect(airBtn().textContent).toBe(COPY.desk.airNeed(3));
    fireEvent.click(airBtn());
    tick(1000);
    expect(phase()).toBe('edit');
    pressMain(0);
    pressMain(1);
    expect(airBtn().textContent).toBe(COPY.desk.airNeed(1));
    pressMain(2);
    expect(airBtn()).not.toHaveAttribute('aria-disabled');
    expect(airBtn().textContent?.trim()).toBe(COPY.desk.air);
    fireEvent.click(airBtn());
    fireEvent.click(airBtn());
    expect(screen.getByText(COPY.desk.airing)).toBeInTheDocument();
    tick(480);
    expect(phase()).toBe('edit');
    tick(200);
    expect(phase()).toBe('air');
    waitResult();
    expect(saved().episodes).toHaveLength(1);
  });

  it('움직임 줄이기: "방송 내보내기"를 누르면 바로 방송', () => {
    stubReducedMotion(true);
    fixSeed(SEED);
    boot();
    startToSchedule('34');
    openToEdit('kim');
    deskPlace(FIRST_THREE);
    fireEvent.click(airBtn());
    act(() => {});
    expect(phase()).toBe('air');
  });

  it('칸이 다 찼을 때 안 올라간 클립은 "바꿔 넣기" → 칸을 누르면 바뀜(장비 0 이면 다시 시각순), 취소하면 그대로', () => {
    fixSeed(SEED);
    boot();
    startToSchedule('34');
    openToEdit('kim');
    const day = dayOf('kim');
    deskPlace({ order: [0, 1, 2] });
    selectClip(6);
    expect(mainBtn().textContent).toContain(COPY.desk.replace);
    fireEvent.click(mainBtn());
    expect(screen.getByText(COPY.desk.replaceAsk)).toBeInTheDocument();
    fireEvent.click(btn(new RegExp(COPY.desk.replaceCancel)));
    expect(screen.queryByText(COPY.desk.replaceAsk)).toBeNull();
    expect(timelineTitles()).toEqual([day[0].title, day[1].title, day[2].title]);
    fireEvent.click(mainBtn());
    fireEvent.click(slotEls()[0]); // 칸 1(장면 0)과 바꾸기
    expect(timelineTitles()).toEqual([day[1].title, day[2].title, day[6].title]);
    selectClip(1);
    expect(mainBtn().textContent).toContain(COPY.desk.remove);
  });

  it('책상 진입 직후(0.5초 안) "올리기"는 무시', () => {
    fixSeed(SEED);
    boot();
    startToSchedule('34');
    fireEvent.click(tapeButton('kim')!);
    tapStoryThrough();
    expect(phase()).toBe('edit');
    fireEvent.click(mainBtn());
    expect(timelineTitles()).toEqual([COPY.desk.emptySlot, COPY.desk.emptySlot, COPY.desk.emptySlot]);
    settle();
    fireEvent.click(mainBtn());
    expect(timelineTitles()[0]).toBe(dayOf('kim')[0].title);
  });

  it('← : 올린 게 있으면 확인 시트("계속 편집"이면 그대로, "나가기"면 편성표), 기기 뒤로가기는 책상에서 아무 일 없음', () => {
    fixSeed(SEED);
    boot();
    startToSchedule('34');
    openToEdit('kim');
    pressMain(0);
    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    expect(phase()).toBe('edit');
    fireEvent.click(btn(COPY.edit.back));
    const sheet = screen.getByRole('dialog', { name: COPY.desk.backAsk });
    fireEvent.click(within(sheet).getByRole('button', { name: COPY.desk.backStay }));
    expect(phase()).toBe('edit');
    expect(timelineTitles()[0]).toBe(dayOf('kim')[0].title);
    fireEvent.click(btn(COPY.edit.back));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: COPY.desk.backLeave }));
    expect(phase()).toBe('schedule');
  });
});

/* ───────────────────────── 테이프 컷의 주문 쪽지 ───────────────────────── */

describe('테이프 컷의 주문 쪽지', () => {
  it('마지막 줄 뒤 탭 → 쪽지(보낸 곳·글) → 다음 탭에 책상, 같은 시즌에서 다시 열어도 같은 주문', () => {
    fixSeed(KIM_FORBID);
    boot();
    startToSchedule('34');
    const order = orderOf('kim', KIM_FORBID);
    fireEvent.click(tapeButton('kim')!);
    tapTapeToOrder();
    const note = document.querySelector<HTMLElement>('.oap-order-note')!;
    expect(within(note).getByText(order.from)).toBeInTheDocument();
    expect(within(note).getByText(order.text)).toBeInTheDocument();
    fireEvent.click(btn(COPY.story.back));
    expect(phase()).toBe('schedule');
    settle();
    fireEvent.click(tapeButton('kim')!);
    tapTapeToOrder();
    expect(document.querySelector('.oap-order-note')?.textContent).toContain(order.text);
    fireEvent.click(screenEl('Story')!);
    expect(phase()).toBe('edit');
    expect(document.querySelector('.oap-desk-ask')?.textContent).toContain(order.text);
  });
});

/* ───────────────────────── 방송 · 결과 ───────────────────────── */

describe('방송 · 결과', () => {
  it('낚시가 없으면 끝 박자는 주문 하나, 최종 시청률로 굴러간 뒤 결과 — 탭으로 건너뛸 수 없다', () => {
    fixSeed(KIM_NEED);
    boot();
    startToSchedule('34');
    openToEdit('kim');
    const plan = { order: [0, 1, 2] };
    const { score } = simulate('kim', KIM_NEED, plan, 0, 0);
    expect(score.scandal).toBeNull();
    editDay(plan);
    for (let t = 0; t < 8400; t += 400) {
      fireEvent.click(screenEl('Air')!);
      fireEvent.keyDown(window, { key: 'Enter' });
      tick(400);
    }
    expect(phase()).toBe('air');
    tickUntil(() => document.querySelector('.oap-balloon')?.textContent === score.order.balloon.text, 1500, 40);
    expect(document.querySelector('.oap-balloon')?.textContent).toBe(score.order.balloon.text);
    tick(1100);
    expect(document.querySelector('.oap-rating b')?.textContent).toBe(`${formatRating(score.finalTenths)}%`);
    tickUntil(() => phase() === 'result', 1500, 40);
    expect(phase()).toBe('result');
    expect(notesText()).toEqual([`${COPY.result.orderLabel}${score.order.balloon.text}`]);
    expect(document.querySelector('.oap-retry-mark')).toBeNull();
  });

  const reactions = CONTENT.days.kim.reactions;
  for (const [n, key] of [
    [0, 'none'],
    [1, 'some'],
    [2, 'some'],
    [3, 'all'],
  ] as const) {
    it(`작은 장면 ${n}장(낚시 없음) → 약 1.6초 뒤 ${key} 문자, "퇴근하기"는 문자 카드가 떠 있어도 눌린다`, () => {
      fixSeed(SEED);
      boot();
      startToSchedule('34');
      openToEdit('kim');
      editDay(smallPlan('kim', SEED, n));
      waitResult();
      tick(1400);
      expect(document.querySelector('.oap-reaction')).toBeNull();
      tick(400);
      const card = document.querySelector<HTMLElement>('.oap-reaction')!;
      expect(card).toHaveAttribute('role', 'status');
      expect(within(card).getByText(reactions[key].from)).toBeInTheDocument();
      expect(within(card).getByText(reactions[key].text)).toBeInTheDocument();
      fireEvent.click(btn(COPY.result.leave));
      tick(800);
      expect(phase()).toBe('schedule');
    });
  }

  it('결과가 뜬 직후(0.5초 안)의 "퇴근하기"는 무시되고, 그 뒤엔 된다', () => {
    fixSeed(SEED);
    boot();
    startToSchedule('34');
    openToEdit('kim');
    editDay(FIRST_THREE);
    tickUntil(() => phase() === 'result', 14000, 40);
    fireEvent.click(btn(COPY.result.leave));
    tick(1500);
    expect(phase()).toBe('result');
    fireEvent.click(btn(COPY.result.leave));
    tick(800);
    expect(phase()).toBe('schedule');
  });

  for (const reduced of [false, true]) {
    it(`"퇴근하기"를 아무 때나 눌러도 검은 화면에서 멈추지 않는다(세 번째 편 → 회의, 움직임 줄이기 ${reduced})`, () => {
      stubReducedMotion(reduced);
      putSeason(buildSeason(34, 9, ['kim', 'haneul']));
      boot();
      resume();
      openToEdit('daeun');
      editDay(FIRST_THREE);
      tickUntil(() => phase() === 'result', 14000, 40);
      for (const at of [0, 100, 300, 460]) {
        if (phase() !== 'result') break;
        if (at) tick(at);
        fireEvent.click(btn(COPY.result.leave));
        tick(4000);
        const stuck = phase() === 'result' && (qbtn(COPY.result.leave) as HTMLButtonElement | null)?.disabled === true;
        expect(stuck).toBe(false);
      }
      settle();
      if (phase() === 'result') {
        fireEvent.click(btn(COPY.result.leave));
        tick(1000);
      }
      expect(phase()).toBe('review');
    });
  }
});

/* ───────────────────────── 주간 회의 · 재도전 ───────────────────────── */

describe('주간 시청률 회의', () => {
  it('세 번째·여섯 번째 편 뒤에만 회의(첫째·둘째·넷째·다섯째 뒤에는 없음)', () => {
    putSeason(buildSeason(34, SEED, ['kim']));
    boot();
    resume();
    playEpisode('haneul');
    expect(phase()).toBe('schedule');
    playEpisode('daeun');
    expect(phase()).toBe('review');
    passReview();
    playEpisode('hansol');
    expect(phase()).toBe('schedule');
    playEpisode('jung');
    expect(phase()).toBe('schedule');
    playEpisode('lee');
    expect(phase()).toBe('review');
  });

  it('1주차 달성: 버튼 하나("다음 주로"), 약 2.4초 전에는 없음 → 2주차 월요일(목표는 상수의 2주차 값)', () => {
    putSeason(buildSeason(34, SEED, ['kim', 'haneul'], (d, _i, t) => maxPlan(d, SEED, t)));
    boot();
    resume();
    playIntoReview('daeun', maxPlan('daeun', SEED, 1));
    tick(1300);
    expect(document.querySelector('.oap-rev-stamp')).toBeNull();
    tick(200);
    expect(document.querySelector('.oap-rev-stamp')?.textContent).toBe(COPY.review.pass);
    tick(800);
    expect(qbtn(COPY.review.toNextWeek)).toBeNull();
    tick(200);
    expect(screen.getAllByRole('button').filter((b) => b.classList.contains('oap-rev-btn'))).toHaveLength(1);
    expect(screen.getByText(CONTENT.chief.review.pass[0])).toBeInTheDocument();
    fireEvent.click(btn(COPY.review.toNextWeek));
    tick(900);
    expect(phase()).toBe('schedule');
    expect(scheduleLead()).toBe(COPY.schedule.lead('2주차 월요일'));
    expect(goalText()).toContain(COPY.schedule.target(T2));
  });

  it('1주차 미달(재편집 안 씀): 버튼 둘 — "{이름표} 재편집"(가장 낮은 편) · "경위서 쓰고 넘어가기", 경위서는 바로 보인다, 넘어가기 → 2주차', () => {
    putSeason(buildSeason(34, SEED, ['kim', 'haneul'], (d) => minPlan(d, SEED, 0)));
    boot();
    resume();
    playIntoReview('daeun', minPlan('daeun', SEED, 1));
    const s = saved() as Season;
    expect(weekSummary(s, 0).pass).toBe(false);
    const target = retryTarget(s, 0)!;
    tick(2500);
    expect(screen.getByText(COPY.review.fail)).toBeInTheDocument();
    expect(screen.getByText(COPY.review.failBody)).toBeInTheDocument();
    expect(screen.getByText(COPY.review.rankSame(COPY.rank.trainee))).toBeInTheDocument();
    expect(screen.getByText(COPY.review.retryNote)).toBeInTheDocument();
    expect(btn(COPY.review.retry(tapeLabel(target.day)))).toBeInTheDocument();
    expect(qbtn(COPY.review.toNextWeek)).toBeNull();
    fireEvent.click(btn(COPY.review.skip));
    tick(900);
    expect(phase()).toBe('schedule');
    expect(saved()).toMatchObject({ reviewsSeen: 1, retried: [false, false] });
    expect(scheduleLead()).toBe(COPY.schedule.lead('2주차 월요일'));
  });

  it('2주차(마지막 주) 달성: "퇴근하기" → 천천히 꺼진 뒤(2.0초 전엔 아님, 3.1초 안) 마지막 밤', () => {
    putSeason(buildSeason(34, SEED, ORDER_34.slice(0, 5), (d, _i, t) => maxPlan(d, SEED, t)));
    boot();
    resume();
    playIntoReview('lee', maxPlan('lee', SEED, 2));
    tick(2500);
    expect(screen.getByText(COPY.review.pass)).toBeInTheDocument();
    fireEvent.click(btn(COPY.review.leave));
    tick(2000);
    expect(phase()).toBe('review');
    tickUntil(() => phase() === 'finale', 1100, 40);
    expect(phase()).toBe('finale');
  });

  it('회의 도중 다시 그리면 "이어 하기" → 회의로, 회의를 본 뒤에는 다시 안 나온다', () => {
    putSeason(buildSeason(34, SEED, ['kim', 'haneul', 'daeun']));
    const first = boot();
    resume();
    expect(phase()).toBe('review');
    first.unmount();
    const second = boot();
    expect(screen.getByText(COPY.title.saveReview(1, 3))).toBeInTheDocument();
    resume();
    expect(phase()).toBe('review');
    passReview();
    expect(phase()).toBe('schedule');
    second.unmount();
    boot();
    resume();
    expect(phase()).toBe('schedule');
  });

  it('움직임 줄이기: 결과에서 회의로 넘어간 직후의 연타가 회의 버튼을 누르지 않는다', () => {
    stubReducedMotion(true);
    putSeason(buildSeason(34, SEED, ['kim', 'haneul'], (d, _i, t) => maxPlan(d, SEED, t)));
    boot();
    resume();
    openToEdit('daeun');
    editDay(maxPlan('daeun', SEED, 1));
    waitResult();
    leaveToReview();
    tick(40);
    const b = qbtn(COPY.review.toNextWeek) ?? qbtn(COPY.review.skip);
    if (b) fireEvent.click(b);
    tick(1500);
    expect(phase()).toBe('review');
  });
});

describe('재도전(재편집)', () => {
  /** 1주차: 김대리 최고 · 하늘이 최저 · 다은이 최저 → 미달. 재편집 대상 = 가장 낮은 편 */
  const weekOneFail = () => buildSeason(34, SEED, ['kim', 'haneul', 'daeun'], (d, i, t) => (i === 0 ? maxPlan(d, SEED, t) : minPlan(d, SEED, t)));

  it('미달 → 재편집 → 테이프 → 책상 → 방송 → 결과(재편집본) → 같은 주 회의가 새 평균으로(버튼 하나, "재편집" 표시) → 달성이면 직함·국장 말도 달성 쪽', () => {
    const s0 = weekOneFail();
    expect(weekSummary(s0, 0).pass).toBe(false);
    const target = retryTarget(s0, 0)!;
    putSeason(s0);
    boot();
    resume();
    expect(phase()).toBe('review');
    tick(2500);
    fireEvent.click(btn(COPY.review.retry(tapeLabel(target.day))));
    tick(500);
    expect(phase()).toBe('review');
    tick(200);
    expect(phase()).toBe('tape');
    tapStoryThrough();
    settle();
    expect(phase()).toBe('edit');
    expect(document.querySelector('.oap-desk-note')).toBeNull();
    const tools = toolsAt(3);
    const plan = maxPlan(target.day, SEED, tools, true);
    const { score } = simulate(target.day, SEED, plan, tools, target.ordinal, true);
    editDay(plan);
    waitResult();
    // 결과: 재편집본 표시, 그 편 요일
    expect(document.querySelector('.oap-retry-mark')?.textContent).toBe(COPY.result.retryMark);
    expect(document.querySelector('.oap-result-head')?.textContent).toContain(DAY_LABELS[target.ordinal]);
    const s1 = saved() as Season;
    expect(s1.retried).toEqual([true, false]);
    expect(s1.episodes).toHaveLength(3);
    expect(s1.episodes[target.ordinal]).toMatchObject({ day: target.day, retried: true, ratingTenths: score.finalTenths });
    expect(s1.reviewsSeen).toBe(0);
    leaveToReview();
    tick(2500);
    const sum = weekSummary(s1, 0);
    expect(sum.pass).toBe(true);
    expect(document.querySelector('.oap-rev-avgnum')?.textContent).toBe(`${formatRating(sum.avgTenths!)}%`);
    expect(screen.getByText(COPY.review.pass)).toBeInTheDocument();
    expect(screen.getByText(COPY.review.rankChange(COPY.rank.trainee, COPY.rank.pd))).toBeInTheDocument();
    expect(screen.getByText(CONTENT.chief.review.pass[0])).toBeInTheDocument();
    expect(qbtn(new RegExp(`${COPY.review.retry('').trim()}$`))).toBeNull();
    expect(qbtn(COPY.review.skip)).toBeNull();
    expect(screen.getAllByRole('button').filter((b) => b.classList.contains('oap-rev-btn'))).toHaveLength(1);
    const labels = Array.from(document.querySelectorAll('.oap-rev-labels li'));
    expect(labels.map((li) => li.querySelector('.oap-rev-retried')?.textContent ?? null)).toEqual(
      s1.episodes.map((e) => (e.ordinal === target.ordinal ? COPY.review.retriedMark : null)),
    );
    fireEvent.click(btn(COPY.review.toNextWeek));
    tick(900);
    expect(phase()).toBe('schedule');
    expect(rankChip()).toBe(COPY.rank.pd);
  });

  it('재편집해도 미달이면 회의는 버튼 하나("다음 주로" — 재편집은 한 주에 한 번)', () => {
    const s0 = buildSeason(34, SEED, ['kim', 'haneul', 'daeun'], (d, _i, t) => minPlan(d, SEED, t));
    const target = retryTarget(s0, 0)!;
    putSeason(s0);
    boot();
    resume();
    tick(2500);
    fireEvent.click(btn(COPY.review.retry(tapeLabel(target.day))));
    tick(800);
    tapStoryThrough();
    settle();
    editDay(minPlan(target.day, SEED, 1, true));
    waitResult();
    leaveToReview();
    tick(2500);
    expect(screen.getByText(COPY.review.fail)).toBeInTheDocument();
    expect(qbtn(COPY.review.skip)).toBeNull();
    expect(btn(COPY.review.toNextWeek)).toBeInTheDocument();
    expect(screen.getByText(COPY.review.retriedMark)).toBeInTheDocument();
  });

  it('재편집 도중: 테이프 ←·책상 ← 는 회의로, 새로고침하면 이어 하기가 회의로(재편집은 아직 남아 있음)', () => {
    const s0 = weekOneFail();
    const target = retryTarget(s0, 0)!;
    putSeason(s0);
    const first = boot();
    resume();
    tick(2500);
    fireEvent.click(btn(COPY.review.retry(tapeLabel(target.day))));
    tick(800);
    expect(phase()).toBe('tape');
    tick(400);
    fireEvent.click(btn(COPY.story.back));
    expect(phase()).toBe('review');
    tick(2500);
    fireEvent.click(btn(COPY.review.retry(tapeLabel(target.day))));
    tick(800);
    tapStoryThrough();
    settle();
    pressMain(0);
    fireEvent.click(btn(COPY.edit.back));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: COPY.desk.backLeave }));
    expect(phase()).toBe('review');
    expect(saved().retried).toEqual([false, false]);
    tick(2500);
    fireEvent.click(btn(COPY.review.retry(tapeLabel(target.day))));
    tick(800);
    tapStoryThrough();
    settle();
    pressMain(0);
    first.unmount();
    boot();
    resume();
    expect(phase()).toBe('review');
    tick(2500);
    expect(btn(COPY.review.retry(tapeLabel(target.day)))).toBeInTheDocument();
  });
});

/* ───────────────────────── 직함 네 갈래 ───────────────────────── */

describe('직함(실제로 6편을 그렇게 플레이)', () => {
  const R = CONTENT.chief.review;
  const F = CONTENT.story.finaleByRank;
  const cases: [string, 'max' | 'min', 'max' | 'min', string, string, string, string][] = [
    ['두 주 달성', 'max', 'max', COPY.rank.pd, COPY.review.rankChange(COPY.rank.pd, COPY.rank.main), R.pass[1], F.main],
    ['1주만 달성', 'max', 'min', COPY.rank.pd, COPY.review.rankSame(COPY.rank.pd), R.turn.down, F.pd],
    ['2주만 달성', 'min', 'max', COPY.rank.trainee, COPY.review.rankChange(COPY.rank.trainee, COPY.rank.pd), R.turn.up, F.pd],
    ['둘 다 미달', 'min', 'min', COPY.rank.trainee, COPY.review.rankChange(COPY.rank.trainee, COPY.rank.archive), R.fail[1], F.archive],
  ];
  for (const [name, w1, w2, chipAfter1, finalLine, chiefLine, finaleLine] of cases) {
    it(`${name}(재편집 없이) → 1주 뒤 칩 "${chipAfter1}", 2주차 "${finalLine}"·국장 말, 마지막 밤 직함 한 줄`, () => {
      fixSeed(SEED);
      boot();
      startToSchedule('34');
      ORDER_34.forEach((day, i) => {
        const how = i < 3 ? w1 : w2;
        playEpisode(day, how === 'max' ? maxPlan(day, SEED, toolsAt(i)) : minPlan(day, SEED, toolsAt(i)));
        if (i === 2) {
          tick(2500);
          expect(document.querySelector('.oap-rev-stamp')?.textContent).toBe(w1 === 'max' ? COPY.review.pass : COPY.review.fail);
          passReview();
          expect(rankChip()).toBe(chipAfter1);
        }
      });
      expect(phase()).toBe('review');
      tick(2500);
      expect(document.querySelector('.oap-rev-stamp')?.textContent).toBe(w2 === 'max' ? COPY.review.pass : COPY.review.fail);
      expect(screen.getByText(finalLine)).toBeInTheDocument();
      expect(screen.getByText(chiefLine)).toBeInTheDocument();
      for (const e of saved().episodes) expect(e.ratingTenths).toBeGreaterThanOrEqual(RATING_FLOOR_TENTHS);
      fireEvent.click(qbtn(COPY.review.skip) ?? btn(COPY.review.leave));
      tickUntil(() => phase() === 'finale', 4000, 40);
      const lines = finaleLinesThrough();
      expect(lines).toEqual(finaleCuts(saved() as Season, CONTENT).flatMap((c) => c.lines));
      expect(lines).toContain(finaleLine);
      for (const other of Object.values(F)) if (other !== finaleLine) expect(lines).not.toContain(other);
      expect(phase()).toBe('screening');
    });
  }

  it('재편집으로 뒤집힘: 1주차 미달 → 재편집으로 달성(PD) → 2주차 달성 = 메인 PD, 국장 pass[1]', () => {
    putSeason(buildSeason(34, SEED, ['kim', 'haneul', 'daeun'], (d, i, t) => (i === 0 ? maxPlan(d, SEED, t) : minPlan(d, SEED, t))));
    boot();
    resume();
    const target = retryTarget(saved() as Season, 0)!;
    tick(2500);
    fireEvent.click(btn(COPY.review.retry(tapeLabel(target.day))));
    tick(800);
    tapStoryThrough();
    settle();
    editDay(maxPlan(target.day, SEED, 1, true));
    waitResult();
    leaveToReview();
    passReview();
    expect(rankChip()).toBe(COPY.rank.pd);
    ORDER_34.slice(3).forEach((day, k) => playEpisode(day, maxPlan(day, SEED, toolsAt(3 + k))));
    expect(phase()).toBe('review');
    tick(2500);
    expect(screen.getByText(COPY.review.rankChange(COPY.rank.pd, COPY.rank.main))).toBeInTheDocument();
    expect(screen.getByText(CONTENT.chief.review.pass[1])).toBeInTheDocument();
  });
});

/* ───────────────────────── 엔딩 ───────────────────────── */

describe('엔딩 상영 표본 · 골라 넣기', () => {
  function toScreening(age: number): Season {
    const s = buildSeason(age, SEED, orderFrom(expectedHome(age)), (d, _i, t) => maxPlan(d, SEED, t), 2);
    putSeason(s);
    boot();
    resume();
    expect(phase()).toBe('finale');
    tapFinaleThrough();
    expect(phase()).toBe('screening');
    return s;
  }

  it('55세: 1부 15장(이부장 5장이 맨 뒤), 2부 없음, 골라 넣기 30장(머리글 6개)', () => {
    const plan = planEnding(toScreening(55), CONTENT);
    const { captions, titles, guests } = watchScreening();
    expect(captions).toEqual([COPY.screening.captionUnaired]);
    expect(titles).toEqual(titlesOf(plan.screening));
    expect(titles).toHaveLength(15);
    expect(guests.slice(10)).toEqual(Array(5).fill('이부장'));
    tick(4200);
    fireEvent.click(btn(COPY.prompt.button));
    expect(document.querySelectorAll('.oap-pick-card')).toHaveLength(30);
    expect(pickHeaders()).toEqual(DAYS.map(tapeLabel));
  });

  it('17세: 1부 5장, 2부 10장, 골라 넣기 5장 + "아직 오지 않은 장면 10장"', () => {
    const plan = planEnding(toScreening(17), CONTENT);
    const { captions, titles } = watchScreening();
    expect(captions).toEqual([COPY.screening.captionUnaired, COPY.screening.captionUpcoming]);
    expect(titles).toEqual(titlesOf([...plan.screening, ...plan.upcoming]));
    expect(plan.screening).toHaveLength(5);
    expect(plan.upcoming).toHaveLength(10);
    tick(4200);
    fireEvent.click(btn(COPY.prompt.button));
    expect(document.querySelectorAll('.oap-pick-card')).toHaveLength(5);
    expect(screen.getByText(COPY.pick.upcoming(10))).toBeInTheDocument();
  });

  it('34세(이어 하기): 1부 11장 · 2부 4장 · 골라 넣기 20장', () => {
    const plan = planEnding(toScreening(34), CONTENT);
    const { titles } = watchScreening();
    expect(plan.screening).toHaveLength(11);
    expect(plan.upcoming).toHaveLength(4);
    expect(titles).toEqual(titlesOf([...plan.screening, ...plan.upcoming]));
    tick(4200);
    fireEvent.click(btn(COPY.prompt.button));
    expect(document.querySelectorAll('.oap-pick-card')).toHaveLength(20);
  });

  for (const [name, seed] of [
    ['need 씨앗', HANEUL_NEED],
    ['forbid 씨앗', HANEUL_FORBID],
  ] as const) {
    it(`17세가 첫 편에 작은 장면만 방송 → 방송분 갈래(${name})`, () => {
      fixSeed(seed);
      boot();
      startToSchedule('17');
      orderFrom('haneul').forEach((day, i) => {
        playEpisode(day, i === 0 ? smallFirstThree('haneul') : FIRST_THREE);
        if (phase() === 'review') passReview();
      });
      const s = saved() as Season;
      expect(s.episodes[0].aired.every((id) => sceneById(id).kind === 'small')).toBe(true);
      const plan = planEnding(s, CONTENT);
      expect(plan.branch).toBe('aired');
      tapFinaleThrough();
      watchScreening();
      expect(phase()).toBe('prompt');
      tick(800);
      expect(screen.getByText(CONTENT.chief.branchAired)).toBeInTheDocument();
      tick(5400);
      fireEvent.click(btn(COPY.prompt.buttonAired));
      expect(screen.getByRole('heading', { name: COPY.pick.titleAired })).toBeInTheDocument();
      expect(pickNames()).toEqual(titlesOf(plan.selectable));
      fireEvent.click(document.querySelector('.oap-pick-card')!);
      settle();
      fireEvent.click(btn(COPY.pick.make));
      expect(screen.getByText('17세의 방송분')).toBeInTheDocument();
    });
  }

  it('?host=1 일 때만 크레딧에 진행자 기록 줄(엔진의 hostLine 그대로)', () => {
    window.history.replaceState({}, '', '/onair?host=1');
    const s = { ...buildSeason(34, 3, ORDER_34, () => FIRST_THREE, 2), screeningSeen: true, picks: [] };
    putSeason(s);
    boot();
    resume();
    expect(phase()).toBe('credits');
    expect(screen.getByText(hostLine(s, planEnding(s, CONTENT), CONTENT.scenes))).toBeInTheDocument();
  });
});

/* ───────────────────────── 저장 · 이어 하기 ───────────────────────── */

describe('저장', () => {
  it('키는 air:season:v4, 편이 끝날 때(결과가 뜰 때) 저장되고 테이프·책상·방송 도중에는 바뀌지 않는다, 기록에 4판 필드', () => {
    expect(STORAGE_KEYS.season).toBe('air:season:v4');
    fixSeed(SEED);
    boot();
    startToSchedule('34');
    const atSchedule = savedRaw();
    fireEvent.click(tapeButton('kim')!);
    tapStoryThrough();
    settle();
    deskPlace(FIRST_THREE);
    expect(savedRaw()).toBe(atSchedule);
    fireEvent.click(airBtn());
    tick(4000);
    expect(phase()).toBe('air');
    expect(savedRaw()).toBe(atSchedule);
    waitResult();
    expect(saved().episodes[0]).toMatchObject({ day: 'kim', ordinal: 0, baits: 0, scandal: false, flowTenths: 0, retried: false });
  });

  it('회의를 본 때 reviewsSeen 이 저장된다', () => {
    putSeason(buildSeason(34, SEED, ['kim', 'haneul', 'daeun']));
    boot();
    resume();
    const before = savedRaw();
    tick(2500);
    expect(savedRaw()).toBe(before);
    passReview();
    expect(saved().reviewsSeen).toBe(1);
  });

  it('옛 키(v1·v2·v3)는 무시: 안내도 이어 하기도 없다', () => {
    const v3 = { v: 4, seed: 1, age: 34, nickname: '옛PD', home: 'kim', issuedOn: '2026-12-16', episodes: [], reviewsSeen: 0, screeningSeen: false, picks: null };
    for (const k of ['air:season:v1', 'air:season:v2', 'air:season:v3']) window.localStorage.setItem(k, JSON.stringify(v3));
    boot();
    expect(screen.queryByText(COPY.title.corrupt)).toBeNull();
    expect(qbtn(COPY.title.resume)).toBeNull();
  });

  it('3판 모양의 시즌이 v4 키에 있으면 → 깨진 저장 안내 + 나이·별명 미리 채움', () => {
    window.localStorage.setItem(
      STORAGE_KEYS.season,
      JSON.stringify({ v: 4, seed: 1, age: 34, nickname: '옛PD', home: 'kim', issuedOn: '2026-12-16', episodes: [], reviewsSeen: 0, screeningSeen: false, picks: null }),
    );
    boot();
    expect(screen.getByText(COPY.title.corrupt)).toBeInTheDocument();
    settle();
    fireEvent.click(btn(COPY.title.start));
    tapStoryThrough();
    expect(screen.getByLabelText(COPY.idcard.ageLabel)).toHaveValue('34');
    expect(screen.getByLabelText(COPY.idcard.nickLabel)).toHaveValue('옛PD');
  });

  it('저장소 쓰기가 실패하면 편성표에 안내(닫을 수 있음)', () => {
    boot();
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    startToSchedule('34');
    expect(screen.getByText(COPY.schedule.storageNotice)).toBeInTheDocument();
    fireEvent.click(btn(COPY.schedule.noticeClose));
    expect(screen.queryByText(COPY.schedule.storageNotice)).toBeNull();
    spy.mockRestore();
  });
});

describe('새로고침 → 이어 하기', () => {
  const six = () => buildSeason(34, 77, ORDER_34, () => FIRST_THREE, 2);

  it('편성표 갈래: 1편 뒤 → "1주차 수요일 · 1편 방송함" → 편성표', () => {
    putSeason(buildSeason(34, 77, ['kim']));
    boot();
    expect(screen.getByText(COPY.title.saveSummary('1주차 수요일', 1))).toBeInTheDocument();
    resume();
    expect(scheduleLead()).toBe(COPY.schedule.lead('1주차 수요일'));
  });

  it('회의 갈래: 세 편 끝, 회의 전 → 요약 "1주차 시청률 회의 · 3편 방송함" → 회의', () => {
    putSeason(buildSeason(34, 77, ['kim', 'haneul', 'daeun']));
    boot();
    expect(screen.getByText(COPY.title.saveReview(1, 3))).toBeInTheDocument();
    resume();
    expect(phase()).toBe('review');
  });

  it('마지막 회의 전 → 2주차 회의', () => {
    putSeason(buildSeason(34, 77, ORDER_34, () => FIRST_THREE, 1));
    boot();
    resume();
    expect(screen.getByText(COPY.review.title(2))).toBeInTheDocument();
  });

  it('마지막 밤 갈래 → 마지막 밤', () => {
    putSeason(six());
    boot();
    expect(screen.getByText(COPY.title.saveComplete)).toBeInTheDocument();
    resume();
    expect(phase()).toBe('finale');
  });

  it('한 줄 갈래 · 크레딧 갈래', () => {
    putSeason({ ...six(), screeningSeen: true });
    const first = boot();
    resume();
    expect(phase()).toBe('prompt');
    first.unmount();
    const s = six();
    const pick = planEnding(s, CONTENT).selectable[2];
    putSeason({ ...s, screeningSeen: true, picks: [pick] });
    boot();
    resume();
    expect(phase()).toBe('credits');
    expect(screen.getByText(sceneById(pick).title, { selector: '.oap-cred-cap' })).toBeInTheDocument();
  });

  it('책상 도중 새로고침하면 그 편은 처음부터(편성표로)', () => {
    const first = boot();
    startToSchedule('34');
    openToEdit('kim');
    pressMain(0);
    first.unmount();
    boot();
    resume();
    expect(phase()).toBe('schedule');
    expect(tapeButton('kim')).not.toHaveAttribute('aria-disabled');
  });
});

describe('새로 시작', () => {
  it('확인 시트를 거쳐야 하고(취소·Esc 는 그대로), 확인하면 저장이 지워지고 사원증에 나이·별명이 미리 채워진다', () => {
    putSeason({ ...buildSeason(41, 5, ['jung']), nickname: '옛PD' });
    boot();
    settle();
    fireEvent.click(btn(COPY.title.startOver));
    const sheet = screen.getByRole('dialog', { name: COPY.title.startOverSheet });
    fireEvent.click(within(sheet).getByRole('button', { name: COPY.cancel }));
    expect(savedRaw()).not.toBeNull();
    fireEvent.click(btn(COPY.title.startOver));
    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(btn(COPY.title.startOver));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: COPY.title.startOverConfirm }));
    expect(phase()).toBe('arrive');
    expect(savedRaw()).toBeNull();
    tapStoryThrough();
    expect(screen.getByLabelText(COPY.idcard.ageLabel)).toHaveValue('41');
    expect(screen.getByLabelText(COPY.idcard.nickLabel)).toHaveValue('옛PD');
  });
});

/* ───────────────────────── 입력 가드 · 기타 ───────────────────────── */

describe(`화면이 바뀐 직후 ${PHASE_INPUT_GUARD_MS}ms 안의 주 버튼 탭은 무시`, () => {
  it('타이틀·사원증 발급 카드·편성표 테이프', () => {
    boot();
    fireEvent.click(btn(COPY.title.start));
    expect(phase()).toBe('title');
    settle();
    fireEvent.click(btn(COPY.title.start));
    tapStoryThrough();
    settle();
    issueCard('34');
    fireEvent.click(btn(COPY.idcard.go));
    expect(phase()).toBe('idcard');
    settle();
    fireEvent.click(btn(COPY.idcard.go));
    tapStoryThrough();
    expect(phase()).toBe('schedule');
    fireEvent.click(tapeButton('kim')!);
    expect(phase()).toBe('schedule');
    settle();
    fireEvent.click(tapeButton('kim')!);
    expect(phase()).toBe('tape');
  });
});

describe('화면 어디에도 장면의 종류가 드러나지 않는다', () => {
  it('책상(원본 칸·모니터·타임라인 칸) / 상영 / 골라 넣기의 DOM 모양이 자극·작은 장면에서 같다', () => {
    fixSeed(SEED);
    boot();
    const day = dayOf('kim');
    expect(day[1].kind).toBe('stim');
    expect(day[3].kind).toBe('small');
    startToSchedule('34');
    openToEdit('kim');
    selectClip(7);
    expect(skeleton(binCells()[1])).toBe(skeleton(binCells()[3]));
    selectClip(1);
    const mon = () => document.querySelector('.oap-desk-mon')!;
    const stimMon = skeleton(mon());
    selectClip(3);
    expect(monitorTitle()).toBe(day[3].title);
    expect(skeleton(mon())).toBe(stimMon);
    pressMain(1);
    pressMain(3);
    pressMain(0); // 장비 0: [0, 1, 3] — 마지막에 꽂힌 칸·고른 칸은 칸 1
    expect(timelineTitles()).toEqual([day[0].title, day[1].title, day[3].title]);
    expect(skeleton(slotEls()[1])).toBe(skeleton(slotEls()[2]));
    expect(attrLeak()).toEqual([]);
    fireEvent.click(airBtn());
    tickUntil(() => phase() === 'air', 1500, 20);
    waitResult();
    settle();
    fireEvent.click(btn(COPY.result.leave));
    tick(800);
    ORDER_34.slice(1).forEach((d) => {
      playEpisode(d);
      if (phase() === 'review') passReview();
    });
    tapFinaleThrough();
    const byKind: Record<string, string> = {};
    for (let t = 0; t < 120000 && phase() === 'screening'; t += 100) {
      tick(100, 50);
      const layer = document.querySelector('.oap-scr-scene.is-in');
      const title = layer?.querySelector('h2')?.textContent;
      if (!layer || !title) continue;
      const sc = CONTENT.scenes.find((x) => x.title === title)!;
      if (sc.day !== 'kim' || document.querySelector('.oap-scr-scene.is-out')) continue;
      byKind[sc.kind] = byKind[sc.kind] ?? skeleton(layer);
    }
    expect(byKind.small).toBeDefined();
    expect(byKind.stim).toBeDefined();
    expect(byKind.small).toBe(byKind.stim);
    tick(4200);
    fireEvent.click(btn(COPY.prompt.button));
    const cards = Array.from(document.querySelectorAll('.oap-pick-card'));
    const kindOf = (el: Element) => CONTENT.scenes.find((x) => x.title === el.querySelector('.oap-pick-name')?.textContent)!.kind;
    expect(skeleton(cards.find((c) => kindOf(c) === 'small')!)).toBe(skeleton(cards.find((c) => kindOf(c) === 'stim')!));
    expect(attrLeak()).toEqual([]);
  });
});

describe('소리 버튼', () => {
  it('누르면 aria-pressed·aria-label 이 바뀌고 설정이 저장되며, 다시 그려도 그대로', () => {
    const first = boot();
    fireEvent.click(btn(COPY.sound.on));
    expect(btn(COPY.sound.off)).toHaveAttribute('aria-pressed', 'false');
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEYS.prefs)!)).toEqual({ sound: false });
    first.unmount();
    boot();
    expect(btn(COPY.sound.off)).toHaveAttribute('aria-pressed', 'false');
  });

  it('책상·회의 화면에서 소리 버튼을 눌러도 화면이 넘어가지 않고 책상 상태도 그대로', () => {
    fixSeed(SEED);
    boot();
    startToSchedule('34');
    openToEdit('kim');
    pressMain(2);
    fireEvent.click(btn(COPY.sound.on));
    expect(phase()).toBe('edit');
    expect(timelineTitles()[0]).toBe(dayOf('kim')[2].title);
    cleanup();
    putSeason(buildSeason(34, SEED, ['kim', 'haneul', 'daeun']));
    boot();
    resume();
    tick(2500);
    fireEvent.click(btn(COPY.sound.off));
    tick(1000);
    expect(phase()).toBe('review');
  });
});

describe('StrictMode 로 감싸도 onDone·onAir 류가 두 번 불리지 않는다', () => {
  it('6편 + 회의 2번 → 마지막 밤 → 상영 → 한 줄', () => {
    fixSeed(SEED);
    boot(true);
    startToSchedule('34');
    ORDER_34.forEach((day, i) => {
      expect(phase()).toBe('schedule');
      openToEdit(day);
      editDay(FIRST_THREE);
      waitResult();
      expect(saved().episodes).toHaveLength(i + 1);
      settle();
      fireEvent.click(btn(COPY.result.leave));
      tick(800);
      if (i === 2 || i === 5) passReview();
    });
    expect(phase()).toBe('finale');
    tapFinaleThrough();
    expect(phase()).toBe('screening');
    watchScreening();
    expect(phase()).toBe('prompt');
  });
});

describe('깨진 저장', () => {
  it('잘못된 JSON → 안내, 이어 하기 없음, 저장은 지워짐', () => {
    window.localStorage.setItem(STORAGE_KEYS.season, '{not json');
    boot();
    expect(screen.getByText(COPY.title.corrupt)).toBeInTheDocument();
    expect(qbtn(COPY.title.resume)).toBeNull();
    expect(savedRaw()).toBeNull();
  });

  it('안내는 한 번뿐 — 새로 시작해 사원증을 받은 뒤 다시 그리면 안내 없이 이어 하기', () => {
    window.localStorage.setItem(STORAGE_KEYS.season, '[]');
    const first = boot();
    settle();
    fireEvent.click(btn(COPY.title.start));
    tapStoryThrough();
    settle();
    issueCard('30');
    first.unmount();
    boot();
    expect(screen.queryByText(COPY.title.corrupt)).toBeNull();
    expect(btn(COPY.title.resume)).toBeInTheDocument();
  });
});
