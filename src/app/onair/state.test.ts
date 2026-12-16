/** 상태 기계(state.ts) — 4판: 편집 책상 · 장비 해금 · 재편집. 진짜 콘텐츠로 reducer 를 만들어 한 바퀴 돌린다. */
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { CONTENT } from '@/lib/onair/content';
import { canOpenProgram, isReady, newSeason, orderFor, planEnding, retryTarget, reviewDue, scoreEpisode, toolLevelOf, weekSummary } from '@/lib/onair';
import { playSeason, PLANNERS, seasonAt } from '@/lib/onair/play.testkit';
import type { DayId, LoadResult, SceneId, Season, SlotIndex } from '@/lib/onair/types';
import { makeRng } from '@/lib/onair/rng';
import { createReducer, initialState, type Action, type AppState, type PhaseName } from './state';

const reduce = createReducer(CONTENT);
const run = (s: AppState, ...as: Action[]): AppState => as.reduce(reduce, s);
const DAYS: readonly DayId[] = CONTENT.dayOrder;

const booted = (load: LoadResult = { kind: 'none' }) => reduce(initialState, { type: 'BOOT', load, persistent: true, sound: true, host: false });
const ISSUE = (age = 34): Action => ({ type: 'ISSUE', age, nickname: '새벽PD', seed: 123, issuedOn: '2026-12-16' });
const atSchedule = (age = 34) => run(booted(), { type: 'START_NEW' }, { type: 'ARRIVE_DONE' }, ISSUE(age), { type: 'IDCARD_DONE' }, { type: 'BRIEF_DONE' });
const loadOk = (season: Season): LoadResult => ({ kind: 'ok', season, resumeAt: 'schedule' });

/** 편집: 앞에서부터 올려 세 칸을 채운다(chief = 국장 장면을 먼저 올림) */
function editToEnd(s: AppState, chief = false): AppState {
  if (chief && s.edit) s = reduce(s, { type: 'PLACE', id: s.edit.chiefScene });
  for (let i = 0; s.edit && !isReady(s.edit) && i < 8; i++) s = reduce(s, { type: 'PLACE', id: s.edit.scenes[i] });
  return s;
}
/** 편성표 → 결과까지 한 편 */
function episode(s: AppState, day: DayId): AppState {
  s = run(s, { type: 'OPEN_PROGRAM', day });
  expect(s.phase.name, `OPEN_PROGRAM ${day}`).toBe('tape');
  s = run(s, { type: 'TAPE_DONE' });
  expect(s.phase.name).toBe('edit');
  s = editToEnd(s, true);
  s = run(s, { type: 'START_AIR' });
  expect(s.phase.name).toBe('air');
  s = run(s, { type: 'AIR_DONE' });
  expect(s.phase.name).toBe('result');
  return s;
}
const nextOpen = (s: AppState): DayId => DAYS.find((d) => canOpenProgram(s.season!, d))!;

const ALL_ACTIONS: Action[] = [
  { type: 'START_NEW' },
  { type: 'RESUME' },
  { type: 'ARRIVE_DONE' },
  ISSUE(),
  { type: 'IDCARD_DONE' },
  { type: 'BRIEF_DONE' },
  ...DAYS.map((day): Action => ({ type: 'OPEN_PROGRAM', day })),
  { type: 'TAPE_DONE' },
  { type: 'BACK_TO_SCHEDULE' },
  { type: 'PLACE', id: 'b4-s02' },
  { type: 'REMOVE', id: 'b4-s02' },
  { type: 'REPLACE', slot: 0, id: 'b4-s03' },
  { type: 'SWAP', a: 0, b: 1 },
  { type: 'BAIT', slot: 0, on: true },
  { type: 'START_AIR' },
  { type: 'RETRY_WEEK' },
  { type: 'AIR_DONE' },
  { type: 'RESULT_DONE' },
  { type: 'REVIEW_DONE' },
  { type: 'FINALE_DONE' },
  { type: 'SCREENING_DONE' },
  { type: 'PROMPT_DONE' },
  { type: 'TOGGLE_PICK', sceneId: 'b4-s01' },
  { type: 'MAKE_CREDITS' },
  { type: 'NEW_SEASON' },
];
/** phase 마다 말이 되는 액션(나머지는 같은 참조여야 함) */
const ALLOWED: Record<PhaseName, string[]> = {
  boot: [],
  title: ['START_NEW', 'RESUME'],
  arrive: ['ARRIVE_DONE'],
  idcard: ['ISSUE', 'IDCARD_DONE'],
  brief: ['BRIEF_DONE'],
  schedule: ['OPEN_PROGRAM'],
  tape: ['TAPE_DONE', 'BACK_TO_SCHEDULE'],
  edit: ['BACK_TO_SCHEDULE', 'PLACE', 'REMOVE', 'REPLACE', 'SWAP', 'BAIT', 'START_AIR'],
  air: ['AIR_DONE'],
  result: ['RESULT_DONE'],
  review: ['REVIEW_DONE', 'RETRY_WEEK'],
  finale: ['FINALE_DONE'],
  screening: ['SCREENING_DONE'],
  prompt: ['PROMPT_DONE'],
  pick: ['TOGGLE_PICK', 'MAKE_CREDITS'],
  credits: ['NEW_SEASON'],
};
function expectOthersNoop(s: AppState) {
  for (const a of ALL_ACTIONS) if (!ALLOWED[s.phase.name].includes(a.type)) expect(reduce(s, a), `${s.phase.name} + ${a.type}`).toBe(s);
}

describe('온전한 한 바퀴', () => {
  it('타이틀 → … → 6편(월·수·금 × 2주, 금요일마다 주간 회의) → 마지막 밤 → 상영 → 한 줄 → 골라 넣기 → 크레딧 → 새 시즌', () => {
    let s = reduce(initialState, { type: 'PLACE', id: 'b4-s01' });
    expect(s).toBe(initialState);
    s = booted();
    expect(s.phase.name).toBe('title');
    expectOthersNoop(s);
    s = run(s, { type: 'START_NEW' });
    expect(s.phase.name).toBe('arrive');
    expectOthersNoop(s);
    s = run(s, { type: 'ARRIVE_DONE' });
    expect(s.phase).toEqual({ name: 'idcard', mode: 'form' });
    expect(run(s, { type: 'IDCARD_DONE' })).toBe(s);
    expectOthersNoop(s);
    expect(run(s, { ...ISSUE(), age: 14 } as Action)).toBe(s);
    expect(run(s, { ...ISSUE(), nickname: '가나다라마바사아자' } as Action)).toBe(s);
    s = run(s, ISSUE(34));
    expect(s.phase).toEqual({ name: 'idcard', mode: 'issued' });
    expect(s.season).toMatchObject({ age: 34, home: 'kim', nickname: '새벽PD', seed: 123, issuedOn: '2026-12-16', v: CONTENT.version, episodes: [], reviewsSeen: 0 });
    expect(run(s, ISSUE(20))).toBe(s);
    s = run(s, { type: 'IDCARD_DONE' });
    expect(s.phase.name).toBe('brief');
    expectOthersNoop(s);
    s = run(s, { type: 'BRIEF_DONE' });
    expect(s.phase.name).toBe('schedule');
    expectOthersNoop(s);

    // 첫 편은 또래 편만
    for (const d of DAYS.filter((x) => x !== 'kim')) expect(run(s, { type: 'OPEN_PROGRAM', day: d })).toBe(s);
    s = run(s, { type: 'OPEN_PROGRAM', day: 'kim' });
    expect(s.phase.name).toBe('tape');
    expect(s.edit).toMatchObject({ day: 'kim', ordinal: 0, tools: 0, retry: false, timeline: [null, null, null] });
    expect(s.edit!.order).toBe(orderFor(CONTENT, 'kim', 123));
    expectOthersNoop(s);
    s = run(s, { type: 'TAPE_DONE' });
    expectOthersNoop(s);
    expect(run(s, { type: 'START_AIR' })).toBe(s); // 세 칸이 안 참
    s = editToEnd(s);
    expect(isReady(s.edit!)).toBe(true);
    s = run(s, { type: 'START_AIR' });
    expect(s.phase.name).toBe('air');
    expect(s.score?.cuts).toHaveLength(3);
    expectOthersNoop(s);
    s = run(s, { type: 'AIR_DONE' });
    expect(s.phase.name).toBe('result');
    expect(s.season!.episodes).toHaveLength(1);
    expect(s.season!.episodes[0].order.id).toBe(orderFor(CONTENT, 'kim', 123).id);
    expect(s.lastAired).toBe(0);
    expect(s.edit).toBeNull();
    expect(s.score).toBeNull();
    expect(run(s, { type: 'AIR_DONE' })).toBe(s);
    expectOthersNoop(s);
    // 월요일 → 편성표
    s = run(s, { type: 'RESULT_DONE' });
    expect(s.phase.name).toBe('schedule');
    expect(run(s, { type: 'OPEN_PROGRAM', day: 'kim' })).toBe(s); // 끝난 편
    // 수요일 → 편성표
    s = run(episode(s, 'lee'), { type: 'RESULT_DONE' });
    expect(s.phase.name).toBe('schedule');
    // 금요일 → 주간 회의
    s = episode(s, 'haneul');
    expect(reviewDue(s.season!)).toBe(0);
    s = run(s, { type: 'RESULT_DONE' });
    expect(s.phase.name).toBe('review');
    expectOthersNoop(s);
    s = run(s, { type: 'REVIEW_DONE' });
    expect(s.season!.reviewsSeen).toBe(1);
    expect(s.phase.name).toBe('schedule'); // 1주차 회의 뒤 편성표
    expect(run(s, { type: 'REVIEW_DONE' })).toBe(s);
    // 2주차
    for (const d of ['jung', 'daeun'] as DayId[]) {
      s = run(episode(s, d), { type: 'RESULT_DONE' });
      expect(s.phase.name).toBe('schedule');
    }
    s = episode(s, 'hansol');
    expect(s.season!.episodes.map((e) => [e.day, e.ordinal])).toEqual([['kim', 0], ['lee', 1], ['haneul', 2], ['jung', 3], ['daeun', 4], ['hansol', 5]]);
    expect(DAYS.some((d) => canOpenProgram(s.season!, d))).toBe(false);
    s = run(s, { type: 'RESULT_DONE' });
    expect(s.phase.name).toBe('review');
    s = run(s, { type: 'REVIEW_DONE' });
    expect(s.season!.reviewsSeen).toBe(2);
    expect(s.phase.name).toBe('finale'); // 2주차 회의 뒤 마지막 밤
    expectOthersNoop(s);
    s = run(s, { type: 'FINALE_DONE' });
    expect(s.phase.name).toBe('screening');
    expectOthersNoop(s);
    s = run(s, { type: 'SCREENING_DONE' });
    expect(s.phase.name).toBe('prompt');
    expect(s.season!.screeningSeen).toBe(true);
    expectOthersNoop(s);
    s = run(s, { type: 'PROMPT_DONE' });
    expect(s.phase.name).toBe('pick');
    const plan = planEnding(s.season!, CONTENT);
    expect(plan.selectable.length).toBeGreaterThan(0);
    expect(run(s, { type: 'MAKE_CREDITS' })).toBe(s); // 0장이면 안 됨
    s = run(s, { type: 'TOGGLE_PICK', sceneId: plan.selectable[0] });
    expect(s.picks).toEqual([plan.selectable[0]]);
    s = run(s, { type: 'MAKE_CREDITS' });
    expect(s.phase.name).toBe('credits');
    expect(s.season!.picks).toEqual([plan.selectable[0]]);
    expectOthersNoop(s);
    s = run(s, { type: 'NEW_SEASON' });
    expect(s.phase.name).toBe('title');
    expect(s.season).toBeNull();
    expect(s.prefill).toEqual({ age: 34, nickname: '새벽PD' });
    expect(s.picks).toEqual([]);
    s = run(s, { type: 'START_NEW' });
    expect(s.phase.name).toBe('arrive');
  });

  it('BOOT 은 boot 에서 한 번만', () => {
    const s = booted();
    expect(reduce(s, { type: 'BOOT', load: { kind: 'none' }, persistent: false, sound: false, host: true })).toBe(s);
  });
});

describe('주간 회의', () => {
  it('회의를 봐야 하는 동안 OPEN_PROGRAM 은 무시(편성표에 와 있어도)', () => {
    const pending = seasonAt(3, { reviewPending: true });
    expect(reviewDue(pending)).toBe(0);
    const s: AppState = { ...booted(loadOk(pending)), phase: { name: 'schedule' } };
    for (const d of DAYS) expect(reduce(s, { type: 'OPEN_PROGRAM', day: d })).toBe(s);
    // 회의를 보면 열린다
    const after: AppState = { ...s, season: { ...pending, reviewsSeen: 1 } };
    const opened = reduce(after, { type: 'OPEN_PROGRAM', day: nextOpen(after) });
    expect(opened.phase.name).toBe('tape');
    expect(opened.edit!.ordinal).toBe(3);
  });

  it('REVIEW_DONE 은 reviewsSeen 을 1 올리고 한 번만 먹는다', () => {
    const pending = seasonAt(3, { reviewPending: true });
    let s = run(booted(loadOk(pending)), { type: 'RESUME' });
    expect(s.phase.name).toBe('review');
    s = run(s, { type: 'REVIEW_DONE' });
    expect(s.season!.reviewsSeen).toBe(1);
    expect(s.phase.name).toBe('schedule');
    expect(run(s, { type: 'REVIEW_DONE' })).toBe(s);
    // review 화면인데 볼 회의가 없으면(이미 봄) 무시
    const stale: AppState = { ...s, phase: { name: 'review' } };
    expect(reduce(stale, { type: 'REVIEW_DONE' })).toBe(stale);
  });

  it('2주차 회의 대기에서 이어 하면 회의 → 마지막 밤', () => {
    let s = run(booted(loadOk(seasonAt(6, { reviewPending: true }))), { type: 'RESUME' });
    expect(s.phase.name).toBe('review');
    s = run(s, { type: 'REVIEW_DONE' });
    expect(s).toMatchObject({ phase: { name: 'finale' }, season: { reviewsSeen: 2 } });
  });

  it('RESULT_DONE: 회의를 이미 봤으면 6편 뒤 바로 마지막 밤(방어)', () => {
    const s: AppState = { ...booted(loadOk(seasonAt(6))), phase: { name: 'result' } };
    expect(reduce(s, { type: 'RESULT_DONE' }).phase.name).toBe('finale');
  });
});

describe('BOOT · 이어 하기', () => {
  it('깨진 저장 → 타이틀 + 안내 + prefill', () => {
    const s = booted({ kind: 'corrupt', prefill: { age: 40, nickname: 'x' } });
    expect(s).toMatchObject({ phase: { name: 'title' }, corruptNotice: true, prefill: { age: 40, nickname: 'x' }, season: null });
    expect(run(s, { type: 'RESUME' })).toBe(s);
  });

  it('RESUME 다섯 갈래', () => {
    expect(run(booted(loadOk(seasonAt(2))), { type: 'RESUME' }).phase.name).toBe('schedule');
    expect(run(booted(loadOk(seasonAt(3, { reviewPending: true }))), { type: 'RESUME' }).phase.name).toBe('review');
    expect(run(booted(loadOk(seasonAt(6))), { type: 'RESUME' }).phase.name).toBe('finale');
    const p = run(booted(loadOk({ ...seasonAt(6), screeningSeen: true })), { type: 'RESUME' });
    expect(p.phase.name).toBe('prompt');
    expect(p.picks).toEqual([]);
    const picks = ['b4-s01'] as SceneId[];
    const c = run(booted(loadOk({ ...seasonAt(6), screeningSeen: true, picks })), { type: 'RESUME' });
    expect(c.phase.name).toBe('credits');
    expect(c.picks).toEqual(picks);
  });

  it('START_NEW: 시즌을 지우고 나이·별명을 prefill 로', () => {
    const s = run(booted(loadOk(seasonAt(6))), { type: 'START_NEW' });
    expect(s.season).toBeNull();
    expect(s.phase.name).toBe('arrive');
    expect(s.prefill).toEqual({ age: 34, nickname: '테스트' });
  });

  it('START_NEW 저장 없이: prefill 은 깨진 저장에서 읽은 값을 유지, 안내는 끔', () => {
    const s = run(booted({ kind: 'corrupt', prefill: { age: 40, nickname: 'x' } }), { type: 'START_NEW' });
    expect(s).toMatchObject({ prefill: { age: 40, nickname: 'x' }, corruptNotice: false });
  });
});

describe('편집 중', () => {
  const editing = () => run(atSchedule(26), { type: 'OPEN_PROGRAM', day: 'hansol' }, { type: 'TAPE_DONE' });

  it('PLACE·REMOVE·REPLACE 가 초안에 반영되고, 첫 편은 장비 0(SWAP·BAIT 는 locked 신호만)', () => {
    let s = editing();
    expect(s.edit!.tools).toBe(0);
    s = run(s, { type: 'PLACE', id: 'b3-s05' }, { type: 'PLACE', id: 'b3-s02' });
    expect(s.edit!.timeline.map((e) => e?.sceneId ?? null)).toEqual(['b3-s02', 'b3-s05', null]);
    expect(s.feedback!.event).toEqual({ type: 'placed', slot: 0, sceneId: 'b3-s02' });
    const locked = run(s, { type: 'SWAP', a: 0, b: 1 });
    expect(locked.edit).toBe(s.edit);
    expect(locked.feedback!.event).toEqual({ type: 'locked' });
    expect(run(s, { type: 'BAIT', slot: 0, on: true }).feedback!.event).toEqual({ type: 'locked' });
    s = run(s, { type: 'REPLACE', slot: 1, id: 'b3-s07' });
    expect(s.feedback!.event).toMatchObject({ type: 'replaced', out: 'b3-s05' });
    s = run(s, { type: 'REMOVE', id: 'b3-s02' });
    expect(s.edit!.timeline.map((e) => e?.sceneId ?? null)).toEqual(['b3-s07', null, null]);
  });

  it('BACK_TO_SCHEDULE 은 초안을 버린다(다시 열면 빈 책상, 같은 주문) — 세 칸이 다 찬 뒤에도 나갈 수 있다', () => {
    let s = editToEnd(editing());
    const order = s.edit!.order;
    expect(isReady(s.edit!)).toBe(true);
    s = run(s, { type: 'BACK_TO_SCHEDULE' });
    expect(s).toMatchObject({ phase: { name: 'schedule' }, edit: null, score: null });
    expect(s.season!.episodes).toEqual([]);
    s = run(s, { type: 'OPEN_PROGRAM', day: 'hansol' });
    expect(s.edit).toMatchObject({ timeline: [null, null, null] });
    expect(s.edit!.order).toBe(order);
  });

  it('장비 단계는 끝낸 편 수로: 2편 뒤 1, 4편 뒤 2', () => {
    for (const [n, tools] of [[2, 1], [3, 1], [4, 2], [5, 2]] as const) {
      const season = seasonAt(n);
      const s: AppState = { ...booted(loadOk(season)), phase: { name: 'schedule' } };
      const opened = reduce(s, { type: 'OPEN_PROGRAM', day: DAYS.find((d) => canOpenProgram(season, d))! });
      expect(opened.edit!.tools, `${n}편 뒤`).toBe(tools);
    }
  });

  it('feedback.seq 는 늘어나기만, noop 은 같은 참조', () => {
    let s = editing();
    let last = s.feedback?.seq ?? 0;
    const acts: Action[] = [
      { type: 'PLACE', id: 'b3-s01' },
      { type: 'PLACE', id: 'b3-s01' },
      { type: 'PLACE', id: 'b3-s02' },
      { type: 'PLACE', id: 'b3-s03' },
      { type: 'PLACE', id: 'b3-s04' },
      { type: 'REMOVE', id: 'b3-s08' },
      { type: 'REPLACE', slot: 0, id: 'b3-s05' },
      { type: 'SWAP', a: 0, b: 1 },
    ];
    let changed = 0;
    for (const a of acts) {
      const n = reduce(s, a);
      if (n !== s) {
        changed++;
        expect(n.feedback!.seq).toBe(last + 1);
        last = n.feedback!.seq;
      }
      s = n;
    }
    expect(changed).toBe(6); // 두 번째 PLACE·REMOVE(안 올라간 장면)는 noop, PLACE 4번째는 full, SWAP 은 locked
  });

  it('START_AIR 는 세 칸이 찼을 때만, 재편집 아닌 편은 attempt 0 으로 점수', () => {
    const s = editToEnd(editing());
    const a = run(s, { type: 'START_AIR' });
    expect(a.phase.name).toBe('air');
    expect(a.score).toEqual(scoreEpisode(s.edit!, CONTENT.scenes, s.season!.seed, 0));
  });

  it('AIR_DONE 두 번은 한 번만 기록', () => {
    let s = run(editToEnd(editing()), { type: 'START_AIR' });
    s = run(s, { type: 'AIR_DONE' });
    expect(run(s, { type: 'AIR_DONE' })).toBe(s);
    expect(s.season!.episodes).toHaveLength(1);
  });
});

describe('재편집', () => {
  /** 1주차 세 편을 작은 장면만으로 마치고 회의에 온 상태(미달) */
  function failedReview(): AppState {
    const season = { ...playSeason(34, 7, PLANNERS.smallBest, 3), reviewsSeen: 0 };
    expect(weekSummary(season, 0).pass).toBe(false);
    return run(booted(loadOk(season)), { type: 'RESUME' });
  }

  it('RETRY_WEEK → 가장 낮은 편의 재편집 초안(원래 ordinal, 지금 장비) → tape → edit → air → result → 같은 주 회의(새 숫자)', () => {
    let s = failedReview();
    expect(s.phase.name).toBe('review');
    const target = retryTarget(s.season!, 0)!;
    s = run(s, { type: 'RETRY_WEEK' });
    expect(s.phase.name).toBe('tape');
    expect(s.edit).toMatchObject({ day: target.day, ordinal: target.ordinal, retry: true, tools: toolLevelOf(s.season!) });
    expect(s.edit!.tools).toBe(1);
    s = run(s, { type: 'TAPE_DONE' });
    // 자극 장면 셋을 순서 편집으로
    const stims = CONTENT.scenes.filter((x) => x.day === target.day && x.kind === 'stim').map((x) => x.id);
    for (const id of stims.slice(0, 3)) s = run(s, { type: 'PLACE', id });
    s = run(s, { type: 'SWAP', a: 0, b: 2 });
    expect(s.feedback!.event).toEqual({ type: 'swapped', a: 0, b: 2 });
    const draft = s.edit!;
    s = run(s, { type: 'START_AIR' });
    expect(s.score).toEqual(scoreEpisode(draft, CONTENT.scenes, s.season!.seed, 1));
    s = run(s, { type: 'AIR_DONE' });
    expect(s.phase.name).toBe('result');
    expect(s.lastAired).toBe(target.ordinal);
    expect(s.season!.retried).toEqual([true, false]);
    expect(s.season!.episodes[target.ordinal]).toMatchObject({ day: target.day, retried: true, aired: draft.timeline.map((e) => e!.sceneId) });
    expect(s.season!.episodes).toHaveLength(3);
    s = run(s, { type: 'RESULT_DONE' });
    expect(s.phase.name).toBe('review');
    expect(reviewDue(s.season!)).toBe(0);
    // 이번엔 재편집 불가
    expect(retryTarget(s.season!, 0)).toBeNull();
    expect(run(s, { type: 'RETRY_WEEK' })).toBe(s);
    s = run(s, { type: 'REVIEW_DONE' });
    expect(s).toMatchObject({ phase: { name: 'schedule' }, season: { reviewsSeen: 1 } });
  });

  it('달성한 주·이미 쓴 주에서는 RETRY_WEEK 무시', () => {
    const pass = run(booted(loadOk(seasonAt(3, { reviewPending: true }))), { type: 'RESUME' });
    expect(pass.phase.name).toBe('review');
    expect(weekSummary(pass.season!, 0).pass).toBe(true);
    expect(reduce(pass, { type: 'RETRY_WEEK' })).toBe(pass);
    const used: AppState = { ...failedReview() };
    const s2: AppState = { ...used, season: { ...used.season!, retried: [true, false] } };
    expect(reduce(s2, { type: 'RETRY_WEEK' })).toBe(s2);
  });

  it('재편집 중 ← 는 회의로 돌아가고 시즌은 그대로(재편집 안 쓴 상태)', () => {
    const r = failedReview();
    for (const at of ['tape', 'edit'] as const) {
      let s = run(r, { type: 'RETRY_WEEK' });
      if (at === 'edit') s = run(s, { type: 'TAPE_DONE' }, { type: 'PLACE', id: s.edit!.scenes[0] });
      s = run(s, { type: 'BACK_TO_SCHEDULE' });
      expect(s).toMatchObject({ phase: { name: 'review' }, edit: null });
      expect(s.season).toBe(r.season);
      expect(retryTarget(s.season!, 0)).not.toBeNull();
    }
  });

  it('2주차 재편집은 장비 2(자막기)', () => {
    const season = { ...playSeason(34, 7, PLANNERS.smallBest, 6), reviewsSeen: 1 };
    let s = run(booted(loadOk(season)), { type: 'RESUME' });
    expect(s.phase.name).toBe('review');
    s = run(s, { type: 'RETRY_WEEK' });
    expect(s.edit).toMatchObject({ tools: 2, retry: true });
    expect(s.edit!.ordinal).toBeGreaterThanOrEqual(3);
  });
});

describe('퍼즈', () => {
  it('fast-check: 임의의 액션 열에서 throw 없음, seq 단조 증가, 편은 하루마다 한 번, 회의 없이 다음 주 편 없음 — 그리고 실제로 엔딩까지 간다', () => {
    const POOL: Action[] = [...ALL_ACTIONS, { type: 'SWAP', a: 1, b: 2 }, { type: 'SWAP', a: 1.5 as 1, b: 0 }, { type: 'BAIT', slot: 2, on: false }];
    /** 지금 초안에서 해 볼 수 있는 편집 조작 전부 */
    const deskActions = (s: AppState): Action[] => {
      if (!s.edit) return [];
      const out: Action[] = [];
      for (const id of s.edit.scenes) out.push({ type: 'PLACE', id }, { type: 'REMOVE', id }, { type: 'REPLACE', slot: (s.edit.scenes.indexOf(id) % 3) as SlotIndex, id });
      for (const [a, b] of [[0, 1], [1, 2], [0, 2]] as [SlotIndex, SlotIndex][]) out.push({ type: 'SWAP', a, b });
      for (const slot of [0, 1, 2] as SlotIndex[]) out.push({ type: 'BAIT', slot, on: true }, { type: 'BAIT', slot, on: false });
      return out;
    };
    const pickAction = (s: AppState, r: number, r2: number): Action => {
      // 85%: 지금 상태를 실제로 바꾸는 액션 중 하나(되돌리기 제외) — 그래야 퍼즈가 6편·엔딩까지 간다. 15%: 아무 액션
      if (r < 0.85) {
        const ok = [...POOL, ...deskActions(s)].filter((a) => a.type !== 'BACK_TO_SCHEDULE' && ALLOWED[s.phase.name].includes(a.type) && reduce(s, a) !== s);
        if (s.phase.name === 'pick' && s.season) {
          const sel = planEnding(s.season, CONTENT).selectable;
          if (sel.length) ok.push({ type: 'TOGGLE_PICK', sceneId: sel[Math.floor(r2 * sel.length)] });
        }
        if (ok.length) return ok[Math.floor(r2 * ok.length)];
      }
      const all = [...POOL, ...deskActions(s)];
      return all[Math.floor(r2 * all.length)];
    };
    const reached = [0, 0, 0, 0, 0, 0, 0];
    let credits = 0;
    let reviews = 0;
    let retries = 0;
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 0xffffffff }), fc.integer({ min: 0, max: 40 }), (seed, extra) => {
        const rng = makeRng(seed);
        let s = booted();
        let seq = 0;
        let mx = 0;
        let sawCredits = false;
        // 크레딧까지 가고(최대 4000걸음), 그 뒤로 extra 걸음 더(새 시즌 등) 돌린다
        let after = -1;
        for (let i = 0; i < 4000 && after < extra; i++) {
          if (sawCredits) after++;
          const prev = s;
          s = reduce(s, pickAction(s, rng(), rng()));
          mx = Math.max(mx, s.season?.episodes.length ?? 0);
          if (s.phase.name === 'credits') sawCredits = true;
          if (s.phase.name === 'review' && prev.phase.name !== 'review') reviews++;
          if (s.edit?.retry && !prev.edit?.retry) retries++;
          const q = s.feedback?.seq ?? 0;
          expect(q).toBeGreaterThanOrEqual(seq);
          seq = q;
          if (s.season) {
            const days = s.season.episodes.map((e) => e.day);
            expect(new Set(days).size).toBe(days.length);
            expect(s.season.episodes.map((e) => e.ordinal)).toEqual(s.season.episodes.map((_, j) => j));
            if (days.length) expect(days[0]).toBe(s.season.home);
            // 회의를 안 본 채 다음 주 편이 기록되지 않는다
            expect(s.season.episodes.length).toBeLessThanOrEqual(3 * (s.season.reviewsSeen + 1));
            expect(s.season.reviewsSeen).toBeLessThanOrEqual(Math.floor(s.season.episodes.length / 3));
            // 재편집은 주마다 한 번, 표시와 기록이 맞는다
            for (const w of [0, 1] as const) expect(s.season.episodes.filter((e) => e.retried && (e.ordinal >= 3 ? 1 : 0) === w).length).toBe(s.season.retried[w] ? 1 : 0);
          }
          if (s.edit) {
            const ids = s.edit.timeline.filter((e) => e !== null).map((e) => e!.sceneId);
            expect(new Set(ids).size).toBe(ids.length);
            if (s.edit.tools === 0) {
              const idx = s.edit.timeline.map((e) => (e ? s.edit!.scenes.indexOf(e.sceneId) : Infinity));
              expect(idx).toEqual([...idx].sort((a, b) => a - b));
            }
            if (s.edit.retry) expect(s.season!.episodes[s.edit.ordinal]?.day).toBe(s.edit.day);
          }
          if (s.phase.name === 'result') expect(s.lastAired).not.toBeNull();
          if (['tape', 'edit', 'air'].includes(s.phase.name)) expect(s.edit).not.toBeNull();
          if (s.phase.name === 'air') expect(s.score).not.toBeNull();
          if (s.phase.name === 'review') expect(reviewDue(s.season!)).not.toBeNull();
          if (['finale', 'screening', 'prompt', 'pick', 'credits'].includes(s.phase.name)) expect(s.season!.reviewsSeen).toBe(2);
          if (s.phase.name === 'credits') expect(s.season?.picks).not.toBeNull();
        }
        reached[mx]++;
        if (sawCredits) credits++;
      }),
      { numRuns: 150 },
    );
    console.log('퍼즈가 닿은 최대 편 수(0~6) 분포', reached, '크레딧까지 간 판', credits, '회의 진입 횟수', reviews, '재편집 시작', retries);
    expect(retries).toBeGreaterThan(20);
    expect(reached[6]).toBe(150);
    expect(credits).toBe(150);
    expect(reviews).toBeGreaterThan(100);
  });
});

describe('골라 넣기', () => {
  it('고를 장면이 없으면 0장으로 크레딧 허용', () => {
    const empty: Season = { ...newSeason({ age: 34, nickname: '', seed: 1, issuedOn: '2026-12-16', version: CONTENT.version }, CONTENT), screeningSeen: true };
    const s: AppState = { ...booted(), season: empty, phase: { name: 'pick' } };
    expect(planEnding(empty, CONTENT).selectable).toEqual([]);
    const n = reduce(s, { type: 'MAKE_CREDITS' });
    expect(n.phase.name).toBe('credits');
    expect(n.season!.picks).toEqual([]);
  });

  it('TOGGLE_PICK: 고를 수 없는 장면은 limit, 4번째는 limit', () => {
    const season = { ...playSeason(34, 2, PLANNERS.stimNoOrder), screeningSeen: true };
    let s: AppState = { ...booted(), season, phase: { name: 'pick' } };
    const sel = planEnding(season, CONTENT).selectable;
    expect(sel).toHaveLength(20);
    s = run(s, { type: 'TOGGLE_PICK', sceneId: 'b9-s01' as SceneId });
    expect(s.feedback!.event).toEqual({ type: 'pick', result: 'limit' });
    for (const id of sel.slice(0, 4)) s = run(s, { type: 'TOGGLE_PICK', sceneId: id });
    expect(s.picks).toEqual(sel.slice(0, 3));
    expect(s.feedback!.event).toEqual({ type: 'pick', result: 'limit' });
  });
});

describe('기타', () => {
  it('저장 실패 → persistent false + 안내 다시, 두 번째는 같은 참조', () => {
    let s = { ...atSchedule(), storageNoticeDismissed: true };
    s = run(s, { type: 'STORAGE_FAILED' });
    expect(s).toMatchObject({ persistent: false, storageNoticeDismissed: false });
    expect(run(s, { type: 'STORAGE_FAILED' })).toBe(s);
    s = run(s, { type: 'DISMISS_STORAGE_NOTICE' });
    expect(run(s, { type: 'DISMISS_STORAGE_NOTICE' })).toBe(s);
  });

  it('TOGGLE_SOUND 는 어디서나', () => {
    expect(run(booted(), { type: 'TOGGLE_SOUND' }).sound).toBe(false);
  });
});
