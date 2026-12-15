// @vitest-environment jsdom
/**
 * /onair 앱 통합 테스트 — 실제 OnairApp 을 그려 처음부터 크레딧까지 사람처럼 누른다(가짜 타이머).
 * 기준: screens/types.ts 의 약속 + OnairApp/state.ts 머리말. 장면 종류는 "무엇을 고를지" 정할 때만 본다.
 */
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CONTENT } from '@/lib/onair/content';
import { planEnding } from '@/lib/onair';
import { STORAGE_KEYS } from '@/lib/onair/storage';
import { playSeason, STRATEGIES } from '@/lib/onair/play.testkit';
import type { PlayBand, Season } from '@/lib/onair/types';
import { COPY } from './copy';
import { EDIT_END_MS, OnairApp, PHASE_INPUT_GUARD_MS } from './OnairApp';
import {
  FIRST_THREE,
  FakeAudioContext,
  btn,
  dayOf,
  editDay,
  issueCard,
  phase,
  playEpisode,
  qbtn,
  saved,
  savedRaw,
  screenEl,
  sceneById,
  settle,
  skeleton,
  smallOnlyPlan,
  startToSchedule,
  stubReducedMotion,
  tapFinaleThrough,
  tapStoryThrough,
  tapeButton,
  tick,
  useFakeClock,
  watchScreening,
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

const progressLabel = () => document.querySelector('.oap-dots')?.getAttribute('aria-label');
const slotTitles = () => Array.from(document.querySelectorAll('.oap-slot .oap-slot-t')).map((e) => e.textContent);
const titlesOf = (ids: readonly string[]) => ids.map((id) => sceneById(id as never).title);

/** 저장 없음에서 편성표 → 3편(34세: 4 → 2 → 3) 끝내고 마지막 밤 앞까지 */
function threeEpisodes(age = '34', order: PlayBand[] = [4, 2, 3], plans: Partial<Record<PlayBand, readonly ('keep' | 'pass')[]>> = {}) {
  startToSchedule(age);
  order.forEach((band, i) => playEpisode(band, plans[band] ?? FIRST_THREE, 'ignore', i === order.length - 1));
}

/** 한 줄 화면부터 크레딧까지(고르기 n장) */
function promptToCredits(n = 1) {
  const aired = planEnding(saved() as Season, CONTENT.scenes).branch === 'aired';
  tick(aired ? 6200 : 4200);
  fireEvent.click(btn(aired ? COPY.prompt.buttonAired : COPY.prompt.button));
  settle();
  const cards = screen.getAllByRole('button', { pressed: false }).filter((b) => b.classList.contains('oap-pick-card'));
  for (let k = 0; k < n; k++) fireEvent.click(cards[k]);
  settle();
  fireEvent.click(btn(COPY.pick.make));
}

/* ───────────────────────── 한 바퀴 ───────────────────────── */

describe('처음부터 크레딧까지(저장 없음, 34세)', () => {
  it('타이틀 → 컷 → 사원증(14 오류·34 통과) → 컷 → 편성표 → 3편 → 마지막 밤 → 상영 → 한 줄 → 골라 넣기 → 크레딧', () => {
    boot();
    expect(phase()).toBe('title');
    expect(qbtn(COPY.title.resume)).toBeNull();
    settle();
    fireEvent.click(btn(COPY.title.start));
    expect(phase()).toBe('arrive');
    tapStoryThrough();
    expect(phase()).toBe('idcard');

    // 사원증: 14세는 오류, 34세는 통과
    settle();
    issueCard('14');
    expect(screen.getByText(COPY.idcard.errRange)).toBeInTheDocument();
    expect(screenEl('IdCard')).toHaveAttribute('data-mode', 'form');
    expect(savedRaw()).toBeNull();
    issueCard('34', '새벽PD');
    expect(screenEl('IdCard')).toHaveAttribute('data-mode', 'issued');
    expect(saved()).toMatchObject({ age: 34, nickname: '새벽PD', band: 4, episodes: [] });
    settle();
    fireEvent.click(btn(COPY.idcard.go));
    expect(phase()).toBe('brief');
    tapStoryThrough();
    expect(phase()).toBe('schedule');

    // 편성표: 월요일, 내 나이대(30~59세)만 열림 + 국장 첫마디
    expect(screen.getByText(COPY.schedule.lead('월요일'))).toBeInTheDocument();
    expect(screen.getByText(CONTENT.chief.first)).toBeInTheDocument();
    expect(tapeButton(4)).not.toHaveAttribute('aria-disabled');
    expect(tapeButton(2)).toHaveAttribute('aria-disabled', 'true');
    expect(tapeButton(3)).toHaveAttribute('aria-disabled', 'true');
    settle();
    fireEvent.click(tapeButton(2)!); // 잠긴 테이프는 아무 일 없음
    expect(phase()).toBe('schedule');

    // 첫 편: 테이프 → 편집 8장면 → 방송 3컷 → 결과
    fireEvent.click(tapeButton(4)!);
    expect(phase()).toBe('tape');
    tapStoryThrough();
    expect(phase()).toBe('edit');
    expect(progressLabel()).toBe(COPY.edit.progress(1, 8));
    settle();
    const beforeEdit = savedRaw();
    editDay(FIRST_THREE, 'ignore');
    expect(savedRaw()).toBe(beforeEdit); // 편집 도중에는 저장이 바뀌지 않는다
    expect(phase()).toBe('edit');
    tick(EDIT_END_MS + 100);
    expect(phase()).toBe('air');
    const airSr = () => document.querySelector('[data-screen="Air"] .oap-sr')?.textContent ?? '';
    const seen: string[] = [];
    for (let t = 0; t < 9600 && phase() === 'air'; t += 200) {
      tick(200);
      const m = airSr().match(/방송 (\d)번째 장면/);
      if (m && seen[seen.length - 1] !== m[1]) seen.push(m[1]);
    }
    expect(seen).toEqual(['1', '2', '3']);
    expect(phase()).toBe('result');
    expect(saved().episodes).toHaveLength(1);
    expect(saved().episodes[0].aired).toEqual(dayOf(4).slice(0, 3).map((s) => s.id));
    settle();
    fireEvent.click(btn(COPY.result.leave));
    tick(800);

    // 편성표: 화요일, 끝난 편은 방송 완료, 나머지 열림
    expect(phase()).toBe('schedule');
    expect(screen.getByText(COPY.schedule.lead('화요일'))).toBeInTheDocument();
    expect(screen.queryByText(CONTENT.chief.first)).toBeNull();
    expect(tapeButton(4)).toBeNull(); // 방송 완료 행은 버튼이 아니다
    expect(screen.getByText(COPY.schedule.done)).toBeInTheDocument();
    expect(tapeButton(2)).not.toHaveAttribute('aria-disabled');
    expect(tapeButton(3)).not.toHaveAttribute('aria-disabled');
    settle();

    playEpisode(2);
    expect(screen.getByText(COPY.schedule.lead('수요일'))).toBeInTheDocument();
    expect(saved().episodes).toHaveLength(2);
    settle();
    playEpisode(3, FIRST_THREE, 'ignore', true);
    expect(saved().episodes).toHaveLength(3);

    // 마지막 밤: 건너뛰기·← 없음
    expect(phase()).toBe('finale');
    expect(qbtn(COPY.story.skip)).toBeNull();
    expect(qbtn(COPY.story.back)).toBeNull();
    tapFinaleThrough();
    expect(phase()).toBe('screening');
    expect(saved().screeningSeen).toBe(false);

    const plan = planEnding(saved() as Season, CONTENT.scenes);
    const { captions, titles } = watchScreening();
    expect(captions).toEqual([COPY.screening.captionUnaired]); // 34세는 한 부
    expect(titles).toEqual(titlesOf(plan.screening));
    expect(titles).toHaveLength(15);
    expect(phase()).toBe('prompt');
    expect(saved().screeningSeen).toBe(true);

    expect(plan.branch).toBe('unaired');
    tick(4200);
    fireEvent.click(btn(COPY.prompt.button));
    expect(phase()).toBe('pick');
    expect(screen.getByRole('heading', { name: COPY.pick.titleUnaired })).toBeInTheDocument();
    const cards = Array.from(document.querySelectorAll('.oap-pick-card'));
    expect(cards).toHaveLength(15);
    expect(screen.queryByText(/아직 오지 않은 장면/)).toBeNull();
    fireEvent.click(cards[0]);
    fireEvent.click(cards[5]);
    settle();
    fireEvent.click(btn(COPY.pick.make));
    expect(phase()).toBe('credits');
    expect(saved().picks).toEqual([plan.selectable[0], plan.selectable[5]]);
    expect(screen.getByText('34세의 미방송분')).toBeInTheDocument();
    expect(screen.queryByText(/작은 장면 남음/)).toBeNull(); // ?host=1 이 아니면 진행자 줄 없음
    tick(3000);
    settle();
    fireEvent.click(btn(COPY.credits.newSeason));
    expect(phase()).toBe('title');
    expect(savedRaw()).toBeNull();
  });
});

/* ───────────────────────── 이어 하기 ───────────────────────── */

describe('새로고침 → 이어 하기', () => {
  const put = (s: Season) => window.localStorage.setItem(STORAGE_KEYS.season, JSON.stringify(s));
  const one = () => playSeason(34, 77, STRATEGIES.firstThree, 1);
  const three = () => playSeason(34, 77, STRATEGIES.firstThree, 3);

  it('편성표 갈래: 1편 뒤 → "화요일 · 1편 방송함" → 편성표(화요일)', () => {
    put(one());
    boot();
    expect(screen.getByText(COPY.title.saveSummary('화요일', 1))).toBeInTheDocument();
    settle();
    fireEvent.click(btn(COPY.title.resume));
    expect(phase()).toBe('schedule');
    expect(screen.getByText(COPY.schedule.lead('화요일'))).toBeInTheDocument();
  });

  it('마지막 밤 갈래: 세 편 끝, 상영 전 → 마지막 밤 컷', () => {
    put(three());
    boot();
    expect(screen.getByText(COPY.title.saveComplete)).toBeInTheDocument();
    settle();
    fireEvent.click(btn(COPY.title.resume));
    expect(phase()).toBe('finale');
    expect(screenEl('Story')).toHaveAttribute('data-variant', 'finale');
  });

  it('한 줄 갈래: 상영을 본 뒤 → 한 줄(상영은 다시 안 나옴)', () => {
    put({ ...three(), screeningSeen: true });
    boot();
    settle();
    fireEvent.click(btn(COPY.title.resume));
    expect(phase()).toBe('prompt');
  });

  it('크레딧 갈래: 고른 뒤 → 크레딧(고른 장면 그대로)', () => {
    const s = three();
    const pick = planEnding(s, CONTENT.scenes).selectable[2];
    put({ ...s, screeningSeen: true, picks: [pick] });
    boot();
    settle();
    fireEvent.click(btn(COPY.title.resume));
    expect(phase()).toBe('credits');
    expect(screen.getByText(sceneById(pick).title, { selector: '.oap-cred-cap' })).toBeInTheDocument();
  });

  it('실제로 한 편 하고 다시 그리면(새로고침) 이어 하기가 뜨고 편성표로 돌아간다', () => {
    const first = boot();
    startToSchedule('34');
    playEpisode(4);
    first.unmount();
    boot();
    expect(btn(COPY.title.resume)).toBeInTheDocument();
    settle();
    fireEvent.click(btn(COPY.title.resume));
    expect(phase()).toBe('schedule');
    expect(screen.getByText(COPY.schedule.done)).toBeInTheDocument();
  });

  it('편집 도중 새로고침하면 그 편은 처음부터(편성표로)', () => {
    const first = boot();
    startToSchedule('34');
    fireEvent.click(tapeButton(4)!);
    tapStoryThrough();
    settle();
    fireEvent.click(btn(COPY.edit.keep));
    tick(520);
    first.unmount();
    boot();
    settle();
    fireEvent.click(btn(COPY.title.resume));
    expect(phase()).toBe('schedule');
    expect(tapeButton(4)).not.toHaveAttribute('aria-disabled');
  });
});

describe('새로 시작', () => {
  it('확인 시트를 거쳐야 하고(취소·Esc 는 그대로), 확인하면 저장이 지워지고 사원증에 나이·별명이 미리 채워진다', () => {
    window.localStorage.setItem(STORAGE_KEYS.season, JSON.stringify({ ...playSeason(41, 5, STRATEGIES.firstThree, 1), nickname: '옛PD' }));
    boot();
    settle();
    fireEvent.click(btn(COPY.title.startOver));
    const sheet = screen.getByRole('dialog', { name: COPY.title.startOverSheet });
    expect(sheet).toHaveAttribute('aria-modal', 'true');
    expect(document.activeElement).toBe(within(sheet).getByRole('button', { name: COPY.cancel })); // 처음 초점은 취소
    fireEvent.click(within(sheet).getByRole('button', { name: COPY.cancel }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(savedRaw()).not.toBeNull();

    fireEvent.click(btn(COPY.title.startOver));
    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(phase()).toBe('title');
    expect(savedRaw()).not.toBeNull();

    fireEvent.click(btn(COPY.title.startOver));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: COPY.title.startOverConfirm }));
    expect(phase()).toBe('arrive');
    expect(savedRaw()).toBeNull();
    tapStoryThrough();
    expect(screen.getByLabelText(COPY.idcard.ageLabel)).toHaveValue('41');
    expect(screen.getByLabelText(COPY.idcard.nickLabel)).toHaveValue('옛PD');
  });
});

/* ───────────────────────── 입력 가드 ───────────────────────── */

describe(`화면이 바뀐 직후 ${PHASE_INPUT_GUARD_MS}ms 안의 주 버튼 탭은 무시`, () => {
  it('타이틀 "첫 출근하기": 바로 누르면 무시, 잠깐 뒤엔 된다', () => {
    boot();
    fireEvent.click(btn(COPY.title.start));
    expect(phase()).toBe('title');
    settle();
    fireEvent.click(btn(COPY.title.start));
    expect(phase()).toBe('arrive');
  });

  it('사원증 "받기" 직후 연타가 발급 카드의 "편집실로"를 누르지 않는다', () => {
    boot();
    settle();
    fireEvent.click(btn(COPY.title.start));
    tapStoryThrough();
    settle();
    issueCard('34');
    fireEvent.click(btn(COPY.idcard.go));
    expect(phase()).toBe('idcard');
    settle();
    fireEvent.click(btn(COPY.idcard.go));
    expect(phase()).toBe('brief');
  });

  it('편성표가 뜬 직후 테이프 탭은 무시', () => {
    boot();
    settle();
    fireEvent.click(btn(COPY.title.start));
    tapStoryThrough();
    settle();
    issueCard('34');
    settle();
    fireEvent.click(btn(COPY.idcard.go));
    tapStoryThrough();
    expect(phase()).toBe('schedule');
    fireEvent.click(tapeButton(4)!);
    expect(phase()).toBe('schedule');
    settle();
    fireEvent.click(tapeButton(4)!);
    expect(phase()).toBe('tape');
  });

  it('테이프 컷을 탭으로 끝낸 직후의 두 번째 탭이 편집의 "넣는다"를 누르지 않는다', () => {
    boot();
    startToSchedule('34');
    fireEvent.click(tapeButton(4)!);
    tapStoryThrough();
    expect(phase()).toBe('edit');
    fireEvent.click(btn(COPY.edit.keep)); // 연타의 두 번째 탭
    tick(520);
    expect(progressLabel()).toBe(COPY.edit.progress(1, 8));
    expect(slotTitles()).toEqual([COPY.edit.emptySlot, COPY.edit.emptySlot, COPY.edit.emptySlot]);
  });

  it('결과가 뜬 직후(방송 화면을 두드리던 손) "퇴근하기" 탭은 무시되고 결과 화면이 남는다', () => {
    boot();
    startToSchedule('34');
    fireEvent.click(tapeButton(4)!);
    tapStoryThrough();
    settle();
    editDay(FIRST_THREE, 'ignore');
    tick(EDIT_END_MS + 100);
    for (let t = 0; t < 12000 && phase() === 'air'; t += 40) tick(40);
    expect(phase()).toBe('result');
    fireEvent.click(btn(COPY.result.leave)); // 결과가 뜨고 40ms 안
    tick(1500);
    expect(phase()).toBe('result');
    expect(btn(COPY.result.leave)).not.toBeDisabled();
  });

  for (const reduced of [false, true]) {
    for (const last of [false, true]) {
      it(`결과 "퇴근하기"를 아무 때나 눌러도 검은 화면에서 멈추지 않는다(마지막 편 ${last}, 움직임 줄이기 ${reduced})`, () => {
        stubReducedMotion(reduced);
        if (last) {
          window.localStorage.setItem(STORAGE_KEYS.season, JSON.stringify(playSeason(34, 9, STRATEGIES.firstThree, 2)));
        }
        boot();
        if (last) {
          settle();
          fireEvent.click(btn(COPY.title.resume));
          settle();
          fireEvent.click(tapeButton(3)!);
        } else {
          startToSchedule('34');
          fireEvent.click(tapeButton(4)!);
        }
        tapStoryThrough();
        settle();
        editDay(FIRST_THREE, 'ignore');
        tick(EDIT_END_MS + 100);
        for (let t = 0; t < 12000 && phase() === 'air'; t += 40) tick(40);
        expect(phase()).toBe('result');
        for (const at of [0, 100, 300, 460]) {
          // 결과가 뜬 뒤 at ms 에 누른다 → 4초 뒤 "결과 + 꺼진 버튼 + 검은 막"으로 멈춰 있으면 안 된다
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
          tick(4000);
        }
        expect(phase()).toBe(last ? 'finale' : 'schedule');
      });
    }
  }
});

/* ───────────────────────── 편집 ───────────────────────── */

/** 34세 편성표에서 n번째 편의 편집 화면까지(앞 편들은 FIRST_THREE) */
function toEdit(ordinal: 0 | 1 | 2): PlayBand {
  const bands: PlayBand[] = [4, 2, 3];
  startToSchedule('34');
  for (let i = 0; i < ordinal; i++) {
    playEpisode(bands[i]);
    settle();
  }
  fireEvent.click(tapeButton(bands[ordinal])!);
  tapStoryThrough();
  settle();
  return bands[ordinal];
}

describe('편집 — 국장 카톡', () => {
  it('다섯 번째 장면에서 뜨고, 떠 있는 동안 넣는다/넘긴다가 먹지 않고, 수락하면 그 장면이 칸에 들어간다', () => {
    boot();
    const band = toEdit(0);
    const day = dayOf(band);
    fireEvent.click(btn(COPY.edit.keep));
    tick(520);
    fireEvent.click(btn(COPY.edit.pass));
    tick(520);
    fireEvent.click(btn(COPY.edit.pass));
    tick(520);
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(btn(COPY.edit.pass));
    expect(progressLabel()).toBe(COPY.edit.progress(5, 8));
    tick(520);
    const memo = screen.getByRole('dialog', { name: COPY.edit.memoFrom });
    expect(within(memo).getByText(CONTENT.chief.memos[0])).toBeInTheDocument();
    expect(document.querySelector<HTMLElement & { inert?: boolean }>('.oap-edit-main')?.inert).toBe(true);
    // 떠 있는 동안: 넣는다·넘긴다는 아무 일 없음(브라우저는 inert 로 막고, 화면도 busy 로 막는다)
    fireEvent.click(screen.getByText(COPY.edit.keep).closest('button')!);
    fireEvent.click(screen.getByText(COPY.edit.pass).closest('button')!);
    tick(520);
    expect(progressLabel()).toBe(COPY.edit.progress(5, 8));
    expect(slotTitles()).toEqual([day[0].title, COPY.edit.emptySlot, COPY.edit.emptySlot]);
    fireEvent.click(within(memo).getByRole('button', { name: COPY.edit.memoAccept }));
    tick(520);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(slotTitles()).toEqual([day[0].title, day[4].title, COPY.edit.emptySlot]);
    expect(progressLabel()).toBe(COPY.edit.progress(6, 8));
    expect(document.querySelector<HTMLElement & { inert?: boolean }>('.oap-edit-main')?.inert).toBe(false);
  });

  it('편마다 카톡 문구가 다르다(memos[0] → [1] → [2])', () => {
    boot();
    const bands: PlayBand[] = [4, 2, 3];
    startToSchedule('34');
    const seenMemos: string[] = [];
    bands.forEach((band, i) => {
      fireEvent.click(tapeButton(band)!);
      tapStoryThrough();
      settle();
      for (let k = 0; k < 4; k++) {
        fireEvent.click(btn(k < 3 ? COPY.edit.keep : COPY.edit.pass));
        tick(520);
      }
      const memo = screen.getByRole('dialog', { name: COPY.edit.memoFrom });
      seenMemos.push(memo.querySelector('.oap-memo-text')?.textContent ?? '');
      fireEvent.click(within(memo).getByRole('button', { name: COPY.edit.memoIgnore }));
      tick(520);
      for (let k = 4; k < 8; k++) {
        fireEvent.click(btn(COPY.edit.pass));
        tick(520);
      }
      tick(1000 + 9600);
      settle();
      fireEvent.click(btn(COPY.result.leave));
      tick(i === 2 ? 3300 : 800);
      settle();
    });
    expect(seenMemos).toEqual([...CONTENT.chief.memos]);
  });
});

describe('편집 — 칸이 꽉 참 · 넘길 수 없음 · 하루 끝', () => {
  it('꽉 찬 채 "넣는다" → "어느 장면과 바꿀까요?" → 칸을 누르면 바뀜 / 취소하면 그대로', () => {
    boot();
    const band = toEdit(0);
    const day = dayOf(band);
    for (let k = 0; k < 3; k++) {
      fireEvent.click(btn(COPY.edit.keep));
      tick(520);
    }
    // 4번째 장면: 꽉 찬 채 넣는다 → 바꾸기 모드
    fireEvent.click(btn(COPY.edit.keep));
    expect(screen.getByText(COPY.edit.swapAsk)).toBeInTheDocument();
    expect(qbtn(COPY.edit.keep)).toBeNull();
    fireEvent.click(btn(COPY.edit.swapCancel));
    expect(screen.queryByText(COPY.edit.swapAsk)).toBeNull();
    expect(slotTitles()).toEqual([day[0].title, day[1].title, day[2].title]);
    expect(progressLabel()).toBe(COPY.edit.progress(4, 8));

    fireEvent.click(btn(COPY.edit.keep));
    fireEvent.click(btn(COPY.edit.swapWith(day[1].title)));
    tick(520);
    expect(slotTitles()).toEqual([day[0].title, day[3].title, day[2].title]);
    expect(progressLabel()).toBe(COPY.edit.progress(5, 8));
    expect(screen.queryByText(COPY.edit.swapAsk)).toBeNull();
  });

  it('남은 장면 = 빈칸일 때 "넘긴다"는 꺼진 모양이고, 누르면 안내 한 줄', () => {
    boot();
    toEdit(0);
    for (let k = 0; k < 4; k++) {
      fireEvent.click(btn(COPY.edit.pass));
      tick(520);
    }
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: COPY.edit.memoIgnore }));
    tick(520);
    fireEvent.click(btn(COPY.edit.pass)); // 5번째 장면 넘김 → 남은 3, 빈칸 3
    tick(520);
    expect(btn(COPY.edit.pass)).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(btn(COPY.edit.pass));
    expect(screen.getByText(COPY.edit.mustKeep)).toBeInTheDocument();
    expect(progressLabel()).toBe(COPY.edit.progress(6, 8));
    tick(2400);
    expect(screen.queryByText(COPY.edit.mustKeep)).toBeNull();
  });

  /** 앞 7장면(0~6)을 정한다: 앞 셋 넣고 나머지 넘김, 국장 무시 */
  function sevenScenes() {
    for (let i = 0; i < 7; i++) {
      if (i === 4) {
        fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: COPY.edit.memoIgnore }));
        tick(520);
      }
      fireEvent.click(btn(i < 3 ? COPY.edit.keep : COPY.edit.pass));
      tick(520);
    }
    expect(progressLabel()).toBe(COPY.edit.progress(8, 8));
  }

  it('하루의 마지막 장면을 정하면 버튼이 사라지고 약 0.9초 뒤 방송, 방송은 탭·키로 건너뛸 수 없다', () => {
    boot();
    toEdit(0);
    sevenScenes();
    fireEvent.click(btn(COPY.edit.pass));
    expect(qbtn(COPY.edit.keep)).toBeNull();
    expect(qbtn(COPY.edit.pass)).toBeNull();
    expect(screen.getByText(COPY.edit.done)).toBeInTheDocument();
    tick(EDIT_END_MS - 120);
    expect(phase()).toBe('edit');
    tick(200);
    expect(phase()).toBe('air');

    // 방송: 탭·Enter·→ 로 건너뛸 수 없다(3컷 × 3초)
    for (let t = 0; t < 8400; t += 600) {
      fireEvent.click(screenEl('Air')!);
      fireEvent.keyDown(window, { key: 'Enter' });
      fireEvent.keyDown(window, { key: 'ArrowRight' });
      fireEvent.click(document.querySelector('main')!);
      tick(600);
    }
    expect(phase()).toBe('air');
    tick(1200);
    expect(phase()).toBe('result');
  });

  it('하루가 끝나 방송을 기다리는 동안은 조작이 닫혀 있다 — ← 로 편집을 버리고 나갈 수 없다(약속: "조작을 닫고 기다린다")', () => {
    boot();
    toEdit(0);
    sevenScenes();
    fireEvent.click(btn(COPY.edit.pass));
    const back = qbtn(COPY.edit.back);
    if (back) {
      fireEvent.click(back);
      const sheet = screen.queryByRole('dialog');
      if (sheet) fireEvent.click(within(sheet).getByRole('button', { name: COPY.edit.backConfirm }));
    }
    tick(EDIT_END_MS + 100);
    expect(phase()).toBe('air');
  });

  it('편집 ← 는 확인 시트("이 편의 편집이 처음으로 돌아가요") 뒤에만 편성표로, "계속 편집"이면 그대로', () => {
    boot();
    toEdit(0);
    fireEvent.click(btn(COPY.edit.keep));
    tick(520);
    fireEvent.click(btn(COPY.edit.back));
    const sheet = screen.getByRole('dialog', { name: COPY.edit.backSheet });
    fireEvent.click(within(sheet).getByRole('button', { name: COPY.edit.backCancel }));
    expect(phase()).toBe('edit');
    expect(progressLabel()).toBe(COPY.edit.progress(2, 8));
    fireEvent.click(btn(COPY.edit.back));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: COPY.edit.backConfirm }));
    expect(phase()).toBe('schedule');
  });

  it('기기 뒤로가기: 편집 중에는 아무 일 없음, 테이프 컷에서는 편성표로', () => {
    boot();
    startToSchedule('34');
    fireEvent.click(tapeButton(4)!);
    expect(phase()).toBe('tape');
    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    expect(phase()).toBe('schedule');
    settle();
    fireEvent.click(tapeButton(4)!);
    tapStoryThrough();
    settle();
    fireEvent.click(btn(COPY.edit.keep));
    tick(520);
    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    expect(phase()).toBe('edit');
    expect(progressLabel()).toBe(COPY.edit.progress(2, 8));
  });
});

/* ───────────────────────── 엔딩 갈래 ───────────────────────── */

describe('엔딩 갈래', () => {
  it('26세: 상영이 "미방송분"(10대·20대) → "아직 오지 않은 장면"(30~59세) 두 부, 골라 넣기는 앞의 10장 + "아직 오지 않은 장면 5장"', () => {
    boot();
    threeEpisodes('26', [3, 2, 4]);
    tapFinaleThrough();
    expect(phase()).toBe('screening');
    const plan = planEnding(saved() as Season, CONTENT.scenes);
    expect(plan.branch).toBe('unaired');
    const { captions, titles } = watchScreening();
    expect(captions).toEqual([COPY.screening.captionUnaired, COPY.screening.captionUpcoming]);
    expect(titles).toEqual(titlesOf([...plan.screening, ...plan.upcoming]));
    expect(titles.slice(0, 10)).toEqual(titlesOf([...dayOf(2), ...dayOf(3)].filter((s) => plan.screening.includes(s.id)).map((s) => s.id)));
    expect(titles).toHaveLength(15);
    tick(4200);
    fireEvent.click(btn(COPY.prompt.button));
    const names = Array.from(document.querySelectorAll('.oap-pick-card .oap-pick-name')).map((e) => e.textContent);
    expect(names).toEqual(titlesOf(plan.screening));
    expect(names).toHaveLength(10);
    expect(screen.getByText(COPY.pick.upcoming(5))).toBeInTheDocument();
  });

  it('17세가 작은 장면만 방송(국장 무시) → 방송분 갈래: 국장 말풍선 먼저, 방송분 문구·버튼, "방송분" 고르기, "17세의 방송분" 크레딧', () => {
    boot();
    threeEpisodes('17', [2, 3, 4], { 2: smallOnlyPlan(2) });
    const s = saved() as Season;
    expect(s.episodes[0].aired.every((id) => sceneById(id).kind === 'small')).toBe(true);
    const plan = planEnding(s, CONTENT.scenes);
    expect(plan.branch).toBe('aired');
    tapFinaleThrough();
    watchScreening();
    expect(phase()).toBe('prompt');

    // 말풍선이 먼저, 한 줄은 그 뒤
    tick(800);
    expect(screen.getByText(CONTENT.chief.branchAired)).toBeInTheDocument();
    expect(screen.queryByText(COPY.prompt.lineAired)).toBeNull();
    tick(3200);
    expect(screen.getByText(COPY.prompt.lineAired)).toBeInTheDocument();
    expect(screen.queryByText(COPY.prompt.line)).toBeNull();
    expect(qbtn(COPY.prompt.buttonAired)).toBeNull();
    tick(2200);
    fireEvent.click(btn(COPY.prompt.buttonAired));
    expect(phase()).toBe('pick');
    expect(screen.getByRole('heading', { name: COPY.pick.titleAired })).toBeInTheDocument();
    const names = Array.from(document.querySelectorAll('.oap-pick-card .oap-pick-name')).map((e) => e.textContent);
    expect(names).toEqual(titlesOf(plan.selectable));
    expect(screen.queryByText(/아직 오지 않은 장면/)).toBeNull();
    fireEvent.click(document.querySelector('.oap-pick-card')!);
    settle();
    fireEvent.click(btn(COPY.pick.make));
    expect(screen.getByText('17세의 방송분')).toBeInTheDocument();
  });

  it('?host=1 일 때만 크레딧에 진행자 기록 줄', () => {
    window.history.replaceState({}, '', '/onair?host=1');
    const s = playSeason(34, 3, STRATEGIES.firstThree, 3);
    window.localStorage.setItem(STORAGE_KEYS.season, JSON.stringify({ ...s, screeningSeen: true, picks: [] }));
    boot();
    settle();
    fireEvent.click(btn(COPY.title.resume));
    expect(phase()).toBe('credits');
    expect(screen.getByText(/^작은 장면 남음 \d+ \/ 15 · 국장 수락 0 \/ 3 · 갈래 미방송분$/)).toBeInTheDocument();
  });
});

/* ───────────────────────── 장면 종류가 드러나지 않음 ───────────────────────── */

/** 문서 안 어떤 속성 값에도 종류 낱말이 없다 */
function attrLeak(): string[] {
  const hits: string[] = [];
  document.querySelectorAll('*').forEach((el) => {
    for (const a of Array.from(el.attributes)) {
      if (/\b(stim|small|kind)\b/i.test(a.name) || /\b(stim|small)\b/i.test(a.value)) hits.push(`${el.tagName}[${a.name}=${a.value}]`);
    }
  });
  return hits;
}

describe('화면 어디에도 장면의 종류가 드러나지 않는다', () => {
  it('편집 카드·칸 / 상영 장면 / 골라 넣기 카드의 DOM 모양이 자극·작은 장면에서 같다', () => {
    boot();
    const day = dayOf(4);
    expect(day[1].kind).toBe('stim');
    expect(day[3].kind).toBe('small');
    startToSchedule('34');
    fireEvent.click(tapeButton(4)!);
    tapStoryThrough();
    settle();
    const card = () => document.querySelector('.oap-stage .oap-card:not(.oap-card--exit)')!;
    fireEvent.click(btn(COPY.edit.keep)); // 1(작은) → 2(자극)
    tick(520);
    const stimCard = skeleton(card());
    expect(attrLeak()).toEqual([]);
    fireEvent.click(btn(COPY.edit.keep));
    tick(520);
    fireEvent.click(btn(COPY.edit.keep)); // → 4(작은)
    tick(520);
    expect(card().querySelector('h2')?.textContent).toBe(day[3].title);
    expect(skeleton(card())).toBe(stimCard);
    const slots = Array.from(document.querySelectorAll('.oap-slot'));
    expect(skeleton(slots[0])).toBe(skeleton(slots[1])); // 칸 1 = 작은, 칸 2 = 자극
    expect(attrLeak()).toEqual([]);
    for (let i = 3; i < 8; i++) {
      if (i === 4) {
        fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: COPY.edit.memoIgnore }));
        tick(520);
      }
      fireEvent.click(btn(COPY.edit.pass));
      tick(520);
    }
    tick(1000 + 9600);
    settle();
    fireEvent.click(btn(COPY.result.leave));
    tick(800);
    settle();
    playEpisode(2);
    settle();
    playEpisode(3, FIRST_THREE, 'ignore', true);
    tapFinaleThrough();

    // 상영: 같은 부 안의 자극·작은 장면 모양 비교
    const byKind: Record<string, string> = {};
    for (let t = 0; t < 80000 && phase() === 'screening'; t += 100) {
      tick(100, 50);
      const layer = document.querySelector('.oap-scr-scene.is-in');
      const title = layer?.querySelector('h2')?.textContent;
      if (!layer || !title) continue;
      const sc = CONTENT.scenes.find((x) => x.title === title)!;
      if (sc.band !== 4 || document.querySelector('.oap-scr-scene.is-out')) continue;
      const sk = skeleton(layer);
      byKind[sc.kind] = byKind[sc.kind] ?? sk;
      expect(attrLeak()).toEqual([]);
    }
    expect(byKind.stim).toBeDefined();
    expect(byKind.small).toBeDefined();
    expect(byKind.small).toBe(byKind.stim);

    // 골라 넣기 카드
    tick(4200);
    fireEvent.click(btn(COPY.prompt.button));
    const cards = Array.from(document.querySelectorAll('.oap-pick-card'));
    const kindOf = (el: Element) => CONTENT.scenes.find((x) => x.title === el.querySelector('.oap-pick-name')?.textContent)!.kind;
    const stimEl = cards.find((c) => kindOf(c) === 'stim')!;
    const smallEl = cards.find((c) => kindOf(c) === 'small')!;
    expect(skeleton(smallEl)).toBe(skeleton(stimEl));
    expect(attrLeak()).toEqual([]);
  });
});

/* ───────────────────────── 소리 · StrictMode · 깨진 저장 ───────────────────────── */

describe('소리 버튼', () => {
  it('누르면 aria-pressed·aria-label 이 바뀌고 설정이 저장되며, 다시 그려도 그대로', () => {
    const first = boot();
    const on = btn(COPY.sound.on);
    expect(on).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(on);
    const off = btn(COPY.sound.off);
    expect(off).toHaveAttribute('aria-pressed', 'false');
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEYS.prefs)!)).toEqual({ sound: false });
    expect(phase()).toBe('title'); // 소리 버튼은 화면을 넘기지 않는다
    first.unmount();
    boot();
    expect(btn(COPY.sound.off)).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(btn(COPY.sound.off));
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEYS.prefs)!)).toEqual({ sound: true });
  });

  it('이야기 컷·상영 화면에서 소리 버튼을 눌러도 컷이 넘어가지 않는다', () => {
    boot();
    settle();
    fireEvent.click(btn(COPY.title.start));
    tick(500);
    const before = screenEl('Story')!.querySelectorAll('.oap-line').length;
    fireEvent.click(btn(COPY.sound.on));
    expect(screenEl('Story')!.querySelectorAll('.oap-line').length).toBe(before);
    expect(phase()).toBe('arrive');
  });
});

describe('StrictMode 로 감싸도 onDone 류가 두 번 불려 두 칸 건너뛰지 않는다', () => {
  it('방송 → 결과, 마지막 밤 → 상영, 상영 → 한 줄 (34세 한 바퀴)', () => {
    boot(true);
    startToSchedule('34');
    playEpisode(4);
    expect(phase()).toBe('schedule');
    expect(saved().episodes).toHaveLength(1);
    settle();
    playEpisode(2);
    settle();
    // 마지막 편: 방송이 끝나면 결과(마지막 밤이 아니라)
    fireEvent.click(tapeButton(3)!);
    tapStoryThrough();
    settle();
    editDay(FIRST_THREE, 'ignore');
    tick(1000);
    expect(phase()).toBe('air');
    tick(9600);
    expect(phase()).toBe('result');
    expect(saved().episodes).toHaveLength(3);
    settle();
    fireEvent.click(btn(COPY.result.leave));
    tick(3300);
    expect(phase()).toBe('finale');
    tapFinaleThrough();
    expect(phase()).toBe('screening');
    tick(1000); // 상영이 시작됐는데 한 줄로 건너뛰지 않았다
    expect(phase()).toBe('screening');
    watchScreening();
    expect(phase()).toBe('prompt');
    tick(3000);
    expect(phase()).toBe('prompt');
  });

  it('StrictMode 에서도 "새로 시작"·사원증·편성표가 한 칸씩', () => {
    boot(true);
    settle();
    fireEvent.click(btn(COPY.title.start));
    expect(phase()).toBe('arrive');
    tapStoryThrough();
    expect(phase()).toBe('idcard');
    settle();
    issueCard('34');
    expect(screenEl('IdCard')).toHaveAttribute('data-mode', 'issued');
    settle();
    fireEvent.click(btn(COPY.idcard.go));
    expect(phase()).toBe('brief');
  });
});

describe('깨진 저장', () => {
  it('잘못된 JSON → 타이틀에 안내, 이어 하기 없음, 저장은 지워지고 새로 시작할 수 있다', () => {
    window.localStorage.setItem(STORAGE_KEYS.season, '{not json');
    boot();
    expect(screen.getByText(COPY.title.corrupt)).toBeInTheDocument();
    expect(qbtn(COPY.title.resume)).toBeNull();
    expect(savedRaw()).toBeNull();
    settle();
    fireEvent.click(btn(COPY.title.start));
    expect(phase()).toBe('arrive');
  });

  it('1판 모양의 시즌이 v2 키에 있으면 → 안내 + 읽을 수 있던 나이·별명이 사원증에 미리 채워진다', () => {
    window.localStorage.setItem(
      STORAGE_KEYS.season,
      JSON.stringify({ v: 1, seed: 1, age: 34, nickname: '옛PD', band: 4, issuedOn: '2026-12-01', episodes: [{ band: 4, picked: ['b4-s01'], rating: 120 }], ended: false }),
    );
    boot();
    expect(screen.getByText(COPY.title.corrupt)).toBeInTheDocument();
    settle();
    fireEvent.click(btn(COPY.title.start));
    tapStoryThrough();
    expect(screen.getByLabelText(COPY.idcard.ageLabel)).toHaveValue('34');
    expect(screen.getByLabelText(COPY.idcard.nickLabel)).toHaveValue('옛PD');
  });

  it('1판 키(air:season:v1)가 남아 있어도 무시: 안내도 이어 하기도 없다', () => {
    window.localStorage.setItem('air:season:v1', JSON.stringify({ v: 1, age: 34, nickname: '옛PD', episodes: [] }));
    boot();
    expect(screen.queryByText(COPY.title.corrupt)).toBeNull();
    expect(qbtn(COPY.title.resume)).toBeNull();
    expect(btn(COPY.title.start)).toBeInTheDocument();
  });

  it('안내는 한 번뿐 — 새로 시작해 사원증을 받은 뒤 다시 그리면 안내 없이 이어 하기', () => {
    window.localStorage.setItem(STORAGE_KEYS.season, '[]');
    const first = boot();
    expect(screen.getByText(COPY.title.corrupt)).toBeInTheDocument();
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

describe('저장 시점', () => {
  it('편이 끝날 때마다(방송이 끝나 결과가 뜰 때) 저장되고, 테이프·편집·방송 도중에는 바뀌지 않는다', () => {
    boot();
    startToSchedule('34');
    const atSchedule = savedRaw();
    fireEvent.click(tapeButton(4)!);
    expect(savedRaw()).toBe(atSchedule);
    tapStoryThrough();
    settle();
    editDay(FIRST_THREE, 'ignore');
    expect(savedRaw()).toBe(atSchedule);
    tick(1000 + 4000);
    expect(phase()).toBe('air');
    expect(savedRaw()).toBe(atSchedule);
    tick(5600);
    expect(phase()).toBe('result');
    expect(saved().episodes).toHaveLength(1);
    const afterOne = savedRaw();
    settle();
    fireEvent.click(btn(COPY.result.leave));
    tick(800);
    expect(savedRaw()).toBe(afterOne);
  });

  it('저장소 쓰기가 실패하면 편성표에 "나갔다 오면 처음부터" 안내(닫을 수 있음)', () => {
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
