/** 상태 기계(state.ts) — 진짜 콘텐츠로 reducer 를 만들어 한 바퀴 돌린다. */
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { CONTENT } from '@/lib/onair/content';
import { isReady, planEnding, newSeason } from '@/lib/onair';
import { playSeason, STRATEGIES } from '@/lib/onair/play.testkit';
import type { LoadResult, PlayBand, SceneId, Season } from '@/lib/onair/types';
import { makeRng } from '@/lib/onair/rng';
import { createReducer, initialState, type Action, type AppState, type PhaseName } from './state';

const reduce = createReducer(CONTENT);
const run = (s: AppState, ...as: Action[]): AppState => as.reduce(reduce, s);

const booted = (load: LoadResult = { kind: 'none' }) => reduce(initialState, { type: 'BOOT', load, persistent: true, sound: true, host: false });
const ISSUE = (age = 34): Action => ({ type: 'ISSUE', age, nickname: '새벽PD', seed: 123, issuedOn: '2026-12-15' });
const atSchedule = (age = 34) => run(booted(), { type: 'START_NEW' }, { type: 'ARRIVE_DONE' }, ISSUE(age), { type: 'IDCARD_DONE' }, { type: 'BRIEF_DONE' });

/** 편집: 국장 카톡은 무시하고, 넣을 수 있으면 넣고 꽉 차면 넘긴다 */
function editToEnd(s: AppState, accept = false): AppState {
  for (let g = 0; g < 40 && s.edit && !isReady(s.edit); g++) {
    if (s.edit.chief === 'showing') s = reduce(s, { type: accept ? 'CHIEF_ACCEPT' : 'CHIEF_IGNORE' });
    else {
      const n = reduce(s, { type: 'KEEP' });
      s = n.feedback?.event.type === 'full' ? reduce(s, { type: 'PASS' }) : n;
    }
  }
  return s;
}
function episode(s: AppState, band: PlayBand): AppState {
  s = run(s, { type: 'OPEN_PROGRAM', band });
  expect(s.phase.name).toBe('tape');
  s = run(s, { type: 'TAPE_DONE' });
  expect(s.phase.name).toBe('edit');
  s = editToEnd(s);
  s = run(s, { type: 'START_AIR' });
  expect(s.phase.name).toBe('air');
  s = run(s, { type: 'AIR_DONE' });
  expect(s.phase.name).toBe('result');
  return s;
}

const ALL_ACTIONS: Action[] = [
  { type: 'START_NEW' },
  { type: 'RESUME' },
  { type: 'ARRIVE_DONE' },
  ISSUE(),
  { type: 'IDCARD_DONE' },
  { type: 'BRIEF_DONE' },
  { type: 'OPEN_PROGRAM', band: 2 },
  { type: 'OPEN_PROGRAM', band: 3 },
  { type: 'OPEN_PROGRAM', band: 4 },
  { type: 'TAPE_DONE' },
  { type: 'BACK_TO_SCHEDULE' },
  { type: 'KEEP' },
  { type: 'PASS' },
  { type: 'SWAP_INTO', slot: 0 },
  { type: 'CHIEF_ACCEPT' },
  { type: 'CHIEF_IGNORE' },
  { type: 'START_AIR' },
  { type: 'AIR_DONE' },
  { type: 'RESULT_DONE' },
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
  edit: ['BACK_TO_SCHEDULE', 'KEEP', 'PASS', 'SWAP_INTO', 'CHIEF_ACCEPT', 'CHIEF_IGNORE', 'START_AIR'],
  air: ['AIR_DONE'],
  result: ['RESULT_DONE'],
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
  it('타이틀 → … → 크레딧 → 새 시즌, 각 phase 에서 말이 안 되는 액션은 같은 참조', () => {
    let s = reduce(initialState, { type: 'KEEP' });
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
    expect(s.season).toMatchObject({ age: 34, band: 4, nickname: '새벽PD', seed: 123, issuedOn: '2026-12-15', v: CONTENT.version, episodes: [] });
    expect(run(s, ISSUE(20))).toBe(s);
    s = run(s, { type: 'IDCARD_DONE' });
    expect(s.phase.name).toBe('brief');
    expectOthersNoop(s);
    s = run(s, { type: 'BRIEF_DONE' });
    expect(s.phase.name).toBe('schedule');
    expectOthersNoop(s);
    // 첫 편은 내 나이대만
    expect(run(s, { type: 'OPEN_PROGRAM', band: 2 })).toBe(s);
    s = run(s, { type: 'OPEN_PROGRAM', band: 4 });
    expect(s.phase.name).toBe('tape');
    expect(s.edit).toMatchObject({ band: 4, ordinal: 0, cursor: 0 });
    expectOthersNoop(s);
    s = run(s, { type: 'TAPE_DONE' });
    expectOthersNoop(s);
    expect(run(s, { type: 'START_AIR' })).toBe(s); // 편집이 안 끝남
    s = editToEnd(s);
    expect(isReady(s.edit!)).toBe(true);
    s = run(s, { type: 'START_AIR' });
    expect(s.phase.name).toBe('air');
    expect(s.score?.cuts).toHaveLength(3);
    expectOthersNoop(s);
    s = run(s, { type: 'AIR_DONE' });
    expect(s.phase.name).toBe('result');
    expect(s.season!.episodes).toHaveLength(1);
    expect(s.edit).toBeNull();
    expect(s.score).toBeNull();
    expect(run(s, { type: 'AIR_DONE' })).toBe(s);
    expectOthersNoop(s);
    s = run(s, { type: 'RESULT_DONE' });
    expect(s.phase.name).toBe('schedule');
    expect(run(s, { type: 'OPEN_PROGRAM', band: 4 })).toBe(s); // 끝난 편
    s = run(episode(s, 2), { type: 'RESULT_DONE' });
    expect(s.phase.name).toBe('schedule');
    s = episode(s, 3);
    expect(s.season!.episodes.map((e) => [e.band, e.ordinal])).toEqual([[4, 0], [2, 1], [3, 2]]);
    s = run(s, { type: 'RESULT_DONE' });
    expect(s.phase.name).toBe('finale');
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
    const plan = planEnding(s.season!, CONTENT.scenes);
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

describe('BOOT · 이어 하기', () => {
  const s3 = (): Season => playSeason(34, 9, STRATEGIES.stimIgnore);
  const load = (season: Season): LoadResult => ({ kind: 'ok', season, resumeAt: 'schedule' });

  it('깨진 저장 → 타이틀 + 안내 + prefill', () => {
    const s = booted({ kind: 'corrupt', prefill: { age: 40, nickname: 'x' } });
    expect(s).toMatchObject({ phase: { name: 'title' }, corruptNotice: true, prefill: { age: 40, nickname: 'x' }, season: null });
    expect(run(s, { type: 'RESUME' })).toBe(s);
  });

  it('RESUME 네 갈래', () => {
    const one = playSeason(34, 9, STRATEGIES.stimIgnore, 1);
    expect(run(booted(load(one)), { type: 'RESUME' }).phase.name).toBe('schedule');
    expect(run(booted(load(s3())), { type: 'RESUME' }).phase.name).toBe('finale');
    const p = run(booted(load({ ...s3(), screeningSeen: true })), { type: 'RESUME' });
    expect(p.phase.name).toBe('prompt');
    expect(p.picks).toEqual([]);
    const picks = ['b4-s01'] as SceneId[];
    const c = run(booted(load({ ...s3(), screeningSeen: true, picks })), { type: 'RESUME' });
    expect(c.phase.name).toBe('credits');
    expect(c.picks).toEqual(picks);
  });

  it('START_NEW: 시즌을 지우고 나이·별명을 prefill 로', () => {
    const s = run(booted(load(s3())), { type: 'START_NEW' });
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
  const editing = () => run(atSchedule(26), { type: 'OPEN_PROGRAM', band: 3 }, { type: 'TAPE_DONE' });

  it('BACK_TO_SCHEDULE 은 초안을 버린다(다시 열면 처음부터)', () => {
    let s = run(editing(), { type: 'KEEP' }, { type: 'KEEP' });
    expect(s.edit!.cursor).toBe(2);
    s = run(s, { type: 'BACK_TO_SCHEDULE' });
    expect(s).toMatchObject({ phase: { name: 'schedule' }, edit: null, score: null });
    expect(s.season!.episodes).toEqual([]);
    s = run(s, { type: 'OPEN_PROGRAM', band: 3 });
    expect(s.edit).toMatchObject({ cursor: 0, slots: [null, null, null], chief: 'pending' });
    // 테이프에서도
    expect(run(s, { type: 'BACK_TO_SCHEDULE' })).toMatchObject({ phase: { name: 'schedule' }, edit: null });
  });

  it('feedback.seq 는 늘어나기만, noop 은 같은 참조', () => {
    let s = editing();
    let last = s.feedback?.seq ?? 0;
    const acts: Action[] = [{ type: 'KEEP' }, { type: 'KEEP' }, { type: 'KEEP' }, { type: 'KEEP' }, { type: 'PASS' }, { type: 'CHIEF_ACCEPT' }, { type: 'SWAP_INTO', slot: 1 }, { type: 'PASS' }, { type: 'PASS' }];
    for (const a of acts) {
      const n = reduce(s, a);
      if (n !== s) {
        expect(n.feedback!.seq).toBe(last + 1);
        last = n.feedback!.seq;
      }
      s = n;
    }
    // 국장 카톡이 떠 있지 않을 때 수락은 noop → 같은 참조
    expect(reduce(s, { type: 'CHIEF_ACCEPT' })).toBe(s);
  });

  it('fast-check: 임의의 액션 열(대부분 그 phase 에서 말이 되는 것)에서 throw 없음, seq 단조 증가, 편은 band 마다 한 번', () => {
    const POOL: Action[] = [...ALL_ACTIONS, { type: 'SWAP_INTO', slot: 1 }, { type: 'SWAP_INTO', slot: 2 }, { type: 'SWAP_INTO', slot: 1.5 as 1 }];
    const pick = (s: AppState, r: number, r2: number): Action => {
      // 되돌리기(BACK_TO_SCHEDULE)는 아무 액션 쪽(15%)에서만 — 그래야 퍼즈가 편 끝까지 간다
      const ok = POOL.filter((a) => ALLOWED[s.phase.name].includes(a.type) && a.type !== 'BACK_TO_SCHEDULE');
      // 골라 넣기에서는 실제 고를 수 있는 장면도 섞는다
      if (s.phase.name === 'pick' && s.season) {
        const sel = planEnding(s.season, CONTENT.scenes).selectable;
        if (sel.length) ok.push({ type: 'TOGGLE_PICK', sceneId: sel[Math.floor(r2 * sel.length)] });
      }
      const from = r < 0.85 && ok.length ? ok : POOL;
      return from[Math.floor(r2 * from.length)];
    };
    const reached = [0, 0, 0, 0];
    const phases = new Map<string, number>();
    let credits = 0;
    fc.assert(
      // fast-check 의 수는 작은 값 쪽으로 치우치므로, 씨앗 하나로 고른 난수열을 쓴다
      fc.property(fc.integer({ min: 0, max: 0xffffffff }), fc.integer({ min: 100, max: 400 }), (seed, steps) => {
        const rng = makeRng(seed);
        let s = booted();
        let seq = 0;
        let mx = 0;
        for (let i = 0; i < steps; i++) {
          const a = pick(s, rng(), rng());
          s = reduce(s, a);
          mx = Math.max(mx, s.season?.episodes.length ?? 0);
          if (s.phase.name === 'credits') credits++;
          phases.set(s.phase.name, (phases.get(s.phase.name) ?? 0) + 1);
          const q = s.feedback?.seq ?? 0;
          expect(q).toBeGreaterThanOrEqual(seq);
          seq = q;
          if (s.season) {
            const bands = s.season.episodes.map((e) => e.band);
            expect(new Set(bands).size).toBe(bands.length);
            expect(s.season.episodes.map((e) => e.ordinal)).toEqual(s.season.episodes.map((_, i) => i));
            if (s.season.episodes.length) expect(s.season.episodes[0].band).toBe(s.season.band);
          }
          if (['tape', 'edit', 'air'].includes(s.phase.name)) expect(s.edit).not.toBeNull();
          if (s.phase.name === 'air') expect(s.score).not.toBeNull();
          if (s.phase.name === 'credits') expect(s.season?.picks).not.toBeNull();
        }
        reached[mx]++;
      }),
      { numRuns: 400 },
    );
    // 퍼즈가 실제로 편 기록·엔딩까지 가는지(가지 못하면 이 검사는 의미가 없다)
    console.log('퍼즈가 닿은 최대 편 수(0~3) 분포', reached, '크레딧 도달 스텝', credits, JSON.stringify([...phases]));
    expect(reached[3]).toBeGreaterThan(20);
    expect(credits).toBeGreaterThan(0);
  });
});

describe('골라 넣기', () => {
  it('고를 장면이 없으면 0장으로 크레딧 허용', () => {
    // 편이 하나도 없는 시즌은 실제로는 오지 않지만, selectable 이 비는 경우를 직접 만든다
    const empty: Season = { ...newSeason({ age: 34, nickname: '', seed: 1, issuedOn: '2026-12-15', version: 3 }), screeningSeen: true };
    const s: AppState = { ...booted(), season: empty, phase: { name: 'pick' } };
    expect(planEnding(empty, CONTENT.scenes).selectable).toEqual([]);
    const n = reduce(s, { type: 'MAKE_CREDITS' });
    expect(n.phase.name).toBe('credits');
    expect(n.season!.picks).toEqual([]);
  });

  it('TOGGLE_PICK: 고를 수 없는 장면은 limit, 4번째는 limit', () => {
    const season = { ...playSeason(34, 2, STRATEGIES.stimIgnore), screeningSeen: true };
    let s: AppState = { ...booted(), season, phase: { name: 'pick' } };
    const sel = planEnding(season, CONTENT.scenes).selectable;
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
