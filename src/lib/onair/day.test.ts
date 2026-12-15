/** 편집 규칙(day.ts) — 진짜 콘텐츠의 세 하루로 돌린다. */
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { CONTENT } from './content';
import { MEMO_AT, SCENES_PER_DAY } from './constants';
import {
  acceptChief,
  airOrder,
  canPass,
  currentSceneId,
  dayScenes,
  emptyCount,
  ignoreChief,
  isDone,
  isReady,
  keepScene,
  lowestSlot,
  newDraft,
  passScene,
  remainingCount,
  swapInto,
  unairedOf,
} from './day';
import { apply, type Move } from './play.testkit';
import type { EditDraft, PlayBand, SlotIndex } from './types';

const scenes = CONTENT.scenes;
const BANDS: PlayBand[] = [2, 3, 4];
const pts = (id: string) => scenes.find((s) => s.id === id)!.points;

/** 깊은 동결: 입력을 바꾸면 strict 모드에서 throw 한다 */
function deepFreeze<T>(o: T): T {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) {
    Object.freeze(o);
    for (const v of Object.values(o as object)) deepFreeze(v);
  }
  return o;
}

const run = (d: EditDraft, moves: Move[]) => moves.reduce((x, m) => apply(x, m, scenes).draft, d);
const K: Move = { t: 'keep' };
const P: Move = { t: 'pass' };
const S = (slot: number): Move => ({ t: 'swap', slot: slot as SlotIndex });
const A: Move = { t: 'accept' };
const I: Move = { t: 'ignore' };

const weirdSlots = [3, -1, 1.5, 0.5, NaN, Infinity, -Infinity, 2.0000001] as unknown as SlotIndex[];
const moveArb: fc.Arbitrary<Move> = fc.oneof(
  { weight: 4, arbitrary: fc.constant(K) },
  { weight: 4, arbitrary: fc.constant(P) },
  { weight: 3, arbitrary: fc.integer({ min: 0, max: 2 }).map((s) => S(s)) },
  { weight: 1, arbitrary: fc.constantFrom(...weirdSlots).map((s) => ({ t: 'swap', slot: s }) as Move) },
  { weight: 2, arbitrary: fc.constant(A) },
  { weight: 2, arbitrary: fc.constant(I) },
);

/** 끝까지 마무리: 카톡은 무시, 넣고, 꽉 차면 넘긴다 */
function finish(d: EditDraft, each: (x: EditDraft) => void = () => {}): EditDraft {
  for (let g = 0; g < 50 && !isDone(d); g++) {
    if (d.chief === 'showing') d = ignoreChief(d).draft;
    else {
      const k = keepScene(d);
      d = k.event.type === 'full' ? passScene(d).draft : k.draft;
    }
    each(d);
  }
  return d;
}

describe('newDraft', () => {
  it('그 나이대의 8장을 하루 순서로, 빈칸 3개, cursor 0, 국장 pending', () => {
    for (const b of BANDS) {
      const d = newDraft(scenes, b, 1);
      expect(d.scenes).toEqual(dayScenes(scenes, b).map((s) => s.id));
      expect(d.scenes).toHaveLength(SCENES_PER_DAY);
      expect(d.scenes.every((id) => id.startsWith(`b${b}-`))).toBe(true);
      expect(d).toMatchObject({ band: b, ordinal: 1, cursor: 0, slots: [null, null, null], chief: 'pending' });
    }
  });
});

describe('기본 조작', () => {
  it('넣는다: 가장 앞 빈칸에 넣고 다음 장면으로', () => {
    const d0 = newDraft(scenes, 4, 0);
    const s1 = keepScene(d0);
    expect(s1.event).toEqual({ type: 'kept', slot: 0, sceneId: 'b4-s01' });
    expect(s1.draft.cursor).toBe(1);
    const s2 = passScene(s1.draft);
    expect(s2.event).toEqual({ type: 'passed', sceneId: 'b4-s02' });
    const s3 = keepScene(s2.draft);
    expect(s3.event).toEqual({ type: 'kept', slot: 1, sceneId: 'b4-s03' });
  });

  it('빈칸이 중간에 생긴 적은 없지만, swapInto 로 뒤 칸부터 넣어도 keep 은 가장 앞 빈칸으로', () => {
    let d = newDraft(scenes, 4, 0);
    d = swapInto(d, 2).draft; // 빈 칸 2에 넣기
    expect(d.slots[2]?.sceneId).toBe('b4-s01');
    const k = keepScene(d);
    expect(k.event).toEqual({ type: 'kept', slot: 0, sceneId: 'b4-s02' });
  });

  it('꽉 차면 keep 은 full 이고 draft 는 같은 참조', () => {
    const d = run(newDraft(scenes, 4, 0), [K, K, K]);
    const s = keepScene(d);
    expect(s.event).toEqual({ type: 'full' });
    expect(s.draft).toBe(d);
  });

  it('꽉 찬 상태에서 swapInto: 빠진 장면을 out 으로', () => {
    const d = run(newDraft(scenes, 4, 0), [K, K, K]);
    const s = swapInto(d, 1);
    expect(s.event).toEqual({ type: 'swapped', slot: 1, sceneId: 'b4-s04', out: 'b4-s02' });
    expect(s.draft.slots[1]).toEqual({ sceneId: 'b4-s04', byChief: false });
    expect(s.draft.cursor).toBe(4);
  });

  it('넘길 수 없으면 mustKeep, draft 그대로', () => {
    // 앞 5장을 모두 넘기면(카톡 무시) 남은 3장 = 빈칸 3
    const d = run(newDraft(scenes, 4, 0), [P, P, P, P, I, P]);
    expect(d.cursor).toBe(5);
    expect(remainingCount(d)).toBe(3);
    expect(canPass(d)).toBe(false);
    const s = passScene(d);
    expect(s.event).toEqual({ type: 'mustKeep' });
    expect(s.draft).toBe(d);
  });
});

describe('국장 카톡', () => {
  it('cursor 가 MEMO_AT 에 처음 닿을 때 showing, 떠 있는 동안 keep/pass/swap 은 noop(같은 참조)', () => {
    const d = run(newDraft(scenes, 3, 0), [K, P, P, K]);
    expect(d.cursor).toBe(MEMO_AT);
    expect(d.chief).toBe('showing');
    expect(canPass(d)).toBe(false);
    for (const m of [K, P, S(0), S(1), S(2)]) {
      const s = apply(d, m, scenes);
      expect(s.event).toEqual({ type: 'noop' });
      expect(s.draft).toBe(d);
    }
  });

  it('MEMO_AT 전에는 accept/ignore 가 noop', () => {
    const d = run(newDraft(scenes, 3, 0), [K, P]);
    expect(acceptChief(d, scenes)).toEqual({ draft: d, event: { type: 'noop' } });
    expect(ignoreChief(d)).toEqual({ draft: d, event: { type: 'noop' } });
  });

  it('수락: 빈칸이 있으면 가장 앞 빈칸에 byChief 로, 다음 장면으로', () => {
    const d = run(newDraft(scenes, 2, 0), [K, P, P, P]);
    const s = acceptChief(d, scenes);
    expect(s.event).toEqual({ type: 'chiefApplied', slot: 1, sceneId: 'b2-s05', out: null });
    expect(s.draft.slots[1]).toEqual({ sceneId: 'b2-s05', byChief: true });
    expect(s.draft.chief).toBe('accepted');
    expect(s.draft.cursor).toBe(MEMO_AT + 1);
  });

  it('수락: 꽉 찼으면 점수가 가장 낮은 칸과 바꾼다', () => {
    // b4: s01(1) s02(10) s03(11) → 가장 낮은 칸 0
    const d = run(newDraft(scenes, 4, 0), [K, K, K, P]);
    const s = acceptChief(d, scenes);
    expect(s.event).toEqual({ type: 'chiefApplied', slot: 0, sceneId: 'b4-s05', out: 'b4-s01' });
  });

  it('수락: 가장 낮은 점수가 같으면 앞 칸', () => {
    // b2: s01(1) s02(9) s03(1) → 칸 0 과 2 가 1점 → 칸 0
    const d = run(newDraft(scenes, 2, 0), [K, K, K, P]);
    expect(pts('b2-s01')).toBe(pts('b2-s03'));
    const s = acceptChief(d, scenes);
    expect(s.event).toMatchObject({ type: 'chiefApplied', slot: 0, out: 'b2-s01' });
    expect(lowestSlot(d, scenes)).toBe(0);
  });

  it('무시: 장면은 그대로, chief ignored, 그 장면을 직접 정한다', () => {
    const d = run(newDraft(scenes, 4, 0), [K, P, P, P]);
    const s = ignoreChief(d);
    expect(s.event).toEqual({ type: 'chiefIgnored' });
    expect(s.draft.cursor).toBe(MEMO_AT);
    expect(currentSceneId(s.draft)).toBe('b4-s05');
    const k = keepScene(s.draft);
    expect(k.event).toEqual({ type: 'kept', slot: 1, sceneId: 'b4-s05' });
    expect(k.draft.slots[1]?.byChief).toBe(false);
  });

  it('두 번 뜨지 않는다(수락·무시 뒤 다시 pending 으로 가지 않음)', () => {
    const d = finish(run(newDraft(scenes, 4, 0), [K, P, P, P, A]));
    expect(d.chief).toBe('accepted');
  });
});

describe('불변식(fast-check, 임의의 조작 순서)', () => {
  it('하루가 끝나면 언제나 칸 3개가 모두 찬다 / 방송 3 + 미방송 5 = 하루 8 / airOrder 는 하루 순서 / 카톡은 한 번', () => {
    fc.assert(
      fc.property(fc.constantFrom(...BANDS), fc.array(moveArb, { maxLength: 40, size: 'max' }), (band, moves) => {
        let d = newDraft(scenes, band, 0);
        let shown = 0;
        let prevChief = d.chief;
        const check = (x: EditDraft) => {
          if (x.chief === 'showing' && prevChief !== 'showing') {
            shown++;
            expect(x.cursor).toBe(MEMO_AT);
          }
          prevChief = x.chief;
          // 칸은 언제나 3개, 장면은 그 하루의 것, 칸끼리 겹치지 않음
          expect(x.slots).toHaveLength(3);
          expect(Object.keys(x.slots)).toEqual(['0', '1', '2']);
          const ids = x.slots.filter((e) => e).map((e) => e!.sceneId);
          expect(new Set(ids).size).toBe(ids.length);
          ids.forEach((id) => expect(x.scenes.slice(0, x.cursor)).toContain(id));
          // 넘길 수 있는 여유: 남은 장면 >= 빈칸
          expect(remainingCount(x)).toBeGreaterThanOrEqual(emptyCount(x));
          if (isDone(x)) expect(isReady(x)).toBe(true);
        };
        for (const m of moves) {
          const before = d;
          const step = apply(d, m, scenes);
          if (step.event.type === 'mustKeep' || step.event.type === 'full' || step.event.type === 'noop') expect(step.draft).toBe(before);
          d = step.draft;
          check(d);
        }
        d = finish(d, check);
        check(d);
        expect(isReady(d)).toBe(true);
        expect(shown).toBe(1);
        const aired = airOrder(d).map((e) => e.sceneId);
        const unaired = unairedOf(d);
        expect(aired).toHaveLength(3);
        expect(unaired).toHaveLength(5);
        expect(new Set([...aired, ...unaired]).size).toBe(8);
        expect([...aired, ...unaired].sort()).toEqual([...d.scenes].sort());
        const idx = (id: string) => d.scenes.indexOf(id as never);
        expect(aired.map(idx)).toEqual([...aired.map(idx)].sort((a, b) => a - b));
        expect(unaired.map(idx)).toEqual([...unaired.map(idx)].sort((a, b) => a - b));
        // byChief 는 수락한 편에서 MEMO_AT 장면에만(밀려났으면 없음)
        for (const e of d.slots) if (e?.byChief) expect(e.sceneId).toBe(d.scenes[MEMO_AT]);
        if (d.chief !== 'accepted') expect(d.slots.some((e) => e?.byChief)).toBe(false);
      }),
      { numRuns: 2000 },
    );
  });

  it('입력 draft 를 바꾸지 않고 throw 하지 않는다(끝난 뒤의 조작 포함)', () => {
    fc.assert(
      fc.property(fc.constantFrom(...BANDS), fc.array(moveArb, { maxLength: 60, size: 'max' }), (band, moves) => {
        let d = deepFreeze(newDraft(scenes, band, 0));
        for (const m of moves) {
          const snap = JSON.stringify(d);
          const step = apply(d, m, scenes);
          expect(JSON.stringify(d)).toBe(snap);
          d = deepFreeze(step.draft);
        }
      }),
      { numRuns: 1000 },
    );
  });

  it('끝난 뒤의 조작은 모두 noop(같은 참조)', () => {
    const done = finish(newDraft(scenes, 2, 0));
    expect(isDone(done)).toBe(true);
    for (const m of [K, P, S(0), S(2), A, I]) expect(apply(done, m, scenes)).toEqual({ draft: done, event: { type: 'noop' } });
    expect(currentSceneId(done)).toBeNull();
    expect(canPass(done)).toBe(false);
  });
});

describe('이상한 slot 값', () => {
  it.each(weirdSlots.map((s) => [String(s), s]))('swapInto(%s) 는 noop, 칸 모양이 망가지지 않음', (_l, slot) => {
    const d = run(newDraft(scenes, 4, 0), [K, K, K]);
    const s = swapInto(d, slot as SlotIndex);
    expect(s.event).toEqual({ type: 'noop' });
    expect(s.draft).toBe(d);
  });

  it('빈칸이 남았을 때 소수 slot(1.5)으로 장면이 사라지지 않는다', () => {
    const d = newDraft(scenes, 4, 0);
    const s = swapInto(d, 1.5 as SlotIndex);
    expect(s.draft).toBe(d);
    expect(s.event.type).toBe('noop');
  });
});

describe('버그 회귀: 빈칸이 남은 채 찬 칸과 바꾸기', () => {
  it('남은 장면 = 빈칸 수일 때 찬 칸과 바꾸면 하루 끝에 칸이 비게 된다 → 막아야 한다', () => {
    // b4: s01 넣고 s02~s04 넘김, 카톡 무시, s05·s06 넘김 → cursor 6, 칸 [s01, -, -], 남은 2 = 빈칸 2
    const d = run(newDraft(scenes, 4, 0), [K, P, P, P, I, P, P]);
    expect(d.cursor).toBe(6);
    expect(emptyCount(d)).toBe(2);
    expect(canPass(d)).toBe(false);
    const s = swapInto(d, 0);
    expect(s.event).toEqual({ type: 'mustKeep' });
    expect(s.draft).toBe(d);
    // 빈칸으로의 swapInto 는 그냥 넣기라 된다
    expect(swapInto(d, 1).event).toEqual({ type: 'kept', slot: 1, sceneId: 'b4-s07' });
  });

  it('여유가 있으면 빈칸이 남아도 찬 칸과 바꿀 수 있다(빠진 장면은 미방송분)', () => {
    const d = run(newDraft(scenes, 4, 0), [K]);
    const s = swapInto(d, 0);
    expect(s.event).toEqual({ type: 'swapped', slot: 0, sceneId: 'b4-s02', out: 'b4-s01' });
  });
});
