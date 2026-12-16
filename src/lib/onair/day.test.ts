/** 편집 규칙(day.ts) — 4판 편집 책상: 올리기·빼기·바꿔 넣기·순서 바꾸기·낚시 자막, 장비 단계, 주문 상태. 진짜 콘텐츠의 여섯 하루. */
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { CONTENT } from './content';
import { MEMO_AT, SCANDAL_RISK, SCENES_PER_DAY, TOOL_UNLOCK_AT } from './constants';
import {
  airOrder,
  baitCount,
  chiefKept,
  dayScenes,
  emptyCount,
  isReady,
  newDraft,
  orderFor,
  orderMet,
  orderState,
  placeClip,
  removeClip,
  replaceClip,
  scandalRisk,
  setBait,
  swapSlots,
  toolLevelFor,
  unairedOf,
} from './day';
import { apply, type Move } from './play.testkit';
import type { DayId, EditDraft, Order, SceneId, SlotIndex, TimelineEntry, ToolLevel } from './types';

const scenes = CONTENT.scenes;
const DAYS: readonly DayId[] = CONTENT.dayOrder;
const ids = (day: DayId) => dayScenes(scenes, day).map((s) => s.id);
const draft = (day: DayId, tools: ToolLevel = 0, seed = 1) => newDraft(CONTENT, day, 0, seed, { tools });
const tl = (d: EditDraft) => d.timeline.map((e) => (e ? e.sceneId : null));

/** 깊은 동결: 입력을 바꾸면 strict 모드에서 throw 한다 */
function deepFreeze<T>(o: T): T {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) {
    Object.freeze(o);
    for (const v of Object.values(o as object)) deepFreeze(v);
  }
  return o;
}

const run = (d: EditDraft, moves: Move[]) => moves.reduce((x, m) => apply(x, m).draft, d);
const P = (id: string): Move => ({ t: 'place', id: id as SceneId });

const weirdSlots = [3, -1, 1.5, NaN, Infinity, '1', null] as unknown as SlotIndex[];
const slotArb = fc.oneof({ weight: 8, arbitrary: fc.constantFrom<SlotIndex>(0, 1, 2) }, { weight: 1, arbitrary: fc.constantFrom(...weirdSlots) });
const moveArb = (day: DayId): fc.Arbitrary<Move> => {
  const id = fc.oneof({ weight: 9, arbitrary: fc.constantFrom(...ids(day)) }, { weight: 1, arbitrary: fc.constantFrom<SceneId>('b9-s99' as SceneId, ids(day === 'kim' ? 'jung' : 'kim')[0]) });
  return fc.oneof(
    { weight: 4, arbitrary: id.map((x): Move => ({ t: 'place', id: x })) },
    { weight: 2, arbitrary: id.map((x): Move => ({ t: 'remove', id: x })) },
    { weight: 2, arbitrary: fc.tuple(slotArb, id).map(([slot, x]): Move => ({ t: 'replace', slot, id: x })) },
    { weight: 2, arbitrary: fc.tuple(slotArb, slotArb).map(([a, b]): Move => ({ t: 'swap', a, b })) },
    { weight: 2, arbitrary: fc.tuple(slotArb, fc.boolean()).map(([slot, on]): Move => ({ t: 'bait', slot, on })) },
  );
};

describe('toolLevelFor — 장비 단계', () => {
  it('끝낸 편 0·1 → 0, 2·3 → 1, 4~6 → 2 (TOOL_UNLOCK_AT = [2, 4])', () => {
    expect(TOOL_UNLOCK_AT).toEqual([2, 4]);
    expect([0, 1, 2, 3, 4, 5, 6].map(toolLevelFor)).toEqual([0, 0, 1, 1, 2, 2, 2]);
    for (const x of [-1, NaN, 1.5]) expect(toolLevelFor(x)).toBe(0);
  });
});

describe('newDraft', () => {
  it.each(DAYS)('%s: 그 하루의 8장(하루 순서), 빈 타임라인, 국장 장면 = 다섯 번째, 주문은 orderFor, tools·retry', (day) => {
    const d = newDraft(CONTENT, day, 4, 99, { tools: 2, retry: true });
    expect(d.scenes).toEqual(ids(day));
    expect(d.scenes).toHaveLength(SCENES_PER_DAY);
    expect(d).toMatchObject({ day, ordinal: 4, timeline: [null, null, null], tools: 2, retry: true, chiefScene: ids(day)[MEMO_AT] });
    expect(d.order).toBe(orderFor(CONTENT, day, 99));
    expect(newDraft(CONTENT, day, 0, 1)).toMatchObject({ tools: 0, retry: false });
  });
});

describe('orderFor — 결정론', () => {
  it('같은 seed·day → 같은 주문(같은 객체)', () => {
    fc.assert(
      fc.property(fc.constantFrom(...DAYS), fc.integer({ min: 0, max: 0xffffffff }), (day, seed) => {
        expect(orderFor(CONTENT, day, seed)).toBe(orderFor(CONTENT, day, seed));
        expect(CONTENT.days[day].orders).toContain(orderFor(CONTENT, day, seed));
      }),
      { numRuns: 300 },
    );
  });

  it('여러 seed 에서 하루마다 두 후보가 모두 나오고 크게 치우치지 않는다', () => {
    for (const day of DAYS) {
      const count = new Map<string, number>();
      for (let i = 0; i < 400; i++) {
        const o = orderFor(CONTENT, day, Math.imul(i + 1, 2654435761) >>> 0);
        count.set(o.id, (count.get(o.id) ?? 0) + 1);
      }
      expect([...count.keys()].sort(), day).toEqual(CONTENT.days[day].orders.map((o) => o.id).sort());
      for (const n of count.values()) expect(n).toBeGreaterThan(120);
    }
  });

  it('음수·소수 씨앗에도 throw 없이 두 후보 중 하나', () => {
    for (const seed of [-1, -0, 1.5, NaN, 2 ** 40]) expect(CONTENT.days.kim.orders).toContain(orderFor(CONTENT, 'kim', seed));
  });
});

describe('orderMet', () => {
  const need: Order = { ...CONTENT.days.daeun.orders[0] };
  const forbid: Order = { ...CONTENT.days.hansol.orders[1] };
  it('need: 하나라도 있으면 지킴 / forbid: 하나라도 있으면 어김', () => {
    expect(need.kind).toBe('need');
    expect(orderMet(need, [need.scenes[0]])).toBe(true);
    expect(orderMet(need, ['b3-s10', 'b3-s11', 'b3-s12'])).toBe(false);
    expect(orderMet(need, [])).toBe(false);
    expect(forbid.kind).toBe('forbid');
    expect(orderMet(forbid, ['b3-s01', 'b3-s02', 'b3-s03'])).toBe(true);
    expect(orderMet(forbid, ['b3-s01', forbid.scenes[1]])).toBe(false);
    expect(orderMet(forbid, [])).toBe(true);
  });
});

describe('orderState', () => {
  const withOrder = (day: DayId, kind: 'need' | 'forbid', tools: ToolLevel = 0): EditDraft => ({ ...draft(day, tools), order: CONTENT.days[day].orders.find((x) => x.kind === kind)! });

  it('need(김대리 커피 = s01): 올리면 met, 빼면 open, 세 칸이 차도 없으면 open', () => {
    const d = withOrder('kim', 'need');
    expect(orderState(d)).toBe('open');
    const on = placeClip(d, 'b4-s01').draft;
    expect(orderState(on)).toBe('met');
    expect(orderState(removeClip(on, 'b4-s01').draft)).toBe('open');
    expect(orderState(run(d, [P('b4-s02'), P('b4-s03'), P('b4-s05')]))).toBe('open');
  });

  it('forbid(김대리 대출 = s05): 올라가 있으면 broken, 아니면 세 칸이 찼을 때만 met', () => {
    const d = withOrder('kim', 'forbid');
    expect(orderState(d)).toBe('open');
    expect(orderState(placeClip(d, 'b4-s05').draft)).toBe('broken');
    const two = run(d, [P('b4-s02'), P('b4-s03')]);
    expect(orderState(two)).toBe('open');
    expect(orderState(placeClip(two, 'b4-s06').draft)).toBe('met');
    expect(orderState(placeClip(two, 'b4-s05').draft)).toBe('broken');
  });

  it('퍼즈: 상태는 orderMet·isReady 와 언제나 맞다', () => {
    fc.assert(
      fc.property(fc.constantFrom(...DAYS), fc.constantFrom<'need' | 'forbid'>('need', 'forbid'), fc.constantFrom<ToolLevel>(0, 1, 2), fc.integer({ min: 0, max: 30 }), (day, kind, tools, n) => {
        return fc.assert(
          fc.property(fc.array(moveArb(day), { maxLength: n }), (moves) => {
            const d = run(withOrder(day, kind, tools), moves);
            const met = orderMet(d.order, airOrder(d).map((e) => e.sceneId));
            const st = orderState(d);
            if (kind === 'need') expect(st).toBe(met ? 'met' : 'open');
            else expect(st).toBe(!met ? 'broken' : isReady(d) ? 'met' : 'open');
          }),
          { numRuns: 3 },
        );
      }),
      { numRuns: 200 },
    );
  });
});

describe('placeClip', () => {
  it('빈 칸 앞에서부터, 이미 올라가 있으면 noop(같은 참조), 꽉 차면 full(같은 참조)', () => {
    const d0 = draft('kim', 1);
    const s1 = placeClip(d0, 'b4-s05');
    expect(s1.event).toEqual({ type: 'placed', slot: 0, sceneId: 'b4-s05' });
    expect(placeClip(s1.draft, 'b4-s05')).toEqual({ draft: s1.draft, event: { type: 'noop' } });
    const full = run(s1.draft, [P('b4-s02'), P('b4-s03')]);
    expect(tl(full)).toEqual(['b4-s05', 'b4-s02', 'b4-s03']);
    const f = placeClip(full, 'b4-s06');
    expect(f.event).toEqual({ type: 'full' });
    expect(f.draft).toBe(full);
  });

  it('모르는 장면·다른 하루의 장면은 noop', () => {
    const d = draft('kim');
    expect(placeClip(d, 'b9-s99' as SceneId).draft).toBe(d);
    expect(placeClip(d, 'b4-s09').event).toEqual({ type: 'noop' });
  });

  it('tools 0: 올린 순서와 상관없이 하루 순서로 붙는다(event.slot = 실제 칸)', () => {
    let d = draft('kim', 0);
    let s = placeClip(d, 'b4-s06');
    expect(s.event).toEqual({ type: 'placed', slot: 0, sceneId: 'b4-s06' });
    s = placeClip(s.draft, 'b4-s02');
    expect(s.event).toEqual({ type: 'placed', slot: 0, sceneId: 'b4-s02' });
    expect(tl(s.draft)).toEqual(['b4-s02', 'b4-s06', null]);
    d = placeClip(s.draft, 'b4-s04').draft;
    expect(tl(d)).toEqual(['b4-s02', 'b4-s04', 'b4-s06']);
  });

  it('tools ≥ 1: 빈 칸에 그대로(빼서 생긴 가운데 구멍도 그 자리에 채움)', () => {
    let d = run(draft('kim', 1), [P('b4-s06'), P('b4-s02'), P('b4-s04')]);
    expect(tl(d)).toEqual(['b4-s06', 'b4-s02', 'b4-s04']);
    d = removeClip(d, 'b4-s02').draft;
    expect(tl(d)).toEqual(['b4-s06', null, 'b4-s04']);
    const s = placeClip(d, 'b4-s01');
    expect(s.event).toEqual({ type: 'placed', slot: 1, sceneId: 'b4-s01' });
    expect(tl(s.draft)).toEqual(['b4-s06', 'b4-s01', 'b4-s04']);
  });
});

describe('removeClip · replaceClip', () => {
  it('removed: 빼기 전 칸, tools 0 이면 앞으로 붙음 / 안 올라간 장면은 noop', () => {
    const d = run(draft('jung', 0), [P('b4-s09'), P('b4-s11'), P('b4-s13')]);
    const r = removeClip(d, 'b4-s09');
    expect(r.event).toEqual({ type: 'removed', slot: 0, sceneId: 'b4-s09' });
    expect(tl(r.draft)).toEqual(['b4-s11', 'b4-s13', null]);
    expect(removeClip(d, 'b4-s10')).toEqual({ draft: d, event: { type: 'noop' } });
  });

  it('replaced: 그 칸을 빼고 올림, 낚시 표시는 꺼짐, out = 빠진 장면', () => {
    let d = run(draft('lee', 2), [P('b4-s18'), P('b4-s19'), P('b4-s21')]);
    d = setBait(d, 1, true).draft;
    const r = replaceClip(d, 1, 'b4-s22');
    expect(r.event).toEqual({ type: 'replaced', slot: 1, sceneId: 'b4-s22', out: 'b4-s19' });
    expect(r.draft.timeline[1]).toEqual({ sceneId: 'b4-s22', bait: false });
  });

  it('tools 0 의 바꿔 넣기도 하루 순서로 정렬, slot 은 새 장면이 놓인 칸', () => {
    const d = run(draft('kim', 0), [P('b4-s02'), P('b4-s03'), P('b4-s05')]);
    const r = replaceClip(d, 2, 'b4-s01');
    expect(r.event).toEqual({ type: 'replaced', slot: 0, sceneId: 'b4-s01', out: 'b4-s05' });
    expect(tl(r.draft)).toEqual(['b4-s01', 'b4-s02', 'b4-s03']);
  });

  it('빈 칸에 바꿔 넣기 = placed / 이미 올라간 장면·이상한 칸·모르는 장면은 noop', () => {
    const d = placeClip(draft('kim', 1), 'b4-s02').draft;
    expect(replaceClip(d, 2, 'b4-s03').event).toEqual({ type: 'placed', slot: 2, sceneId: 'b4-s03' });
    expect(replaceClip(d, 0, 'b4-s02').draft).toBe(d);
    for (const w of weirdSlots) expect(replaceClip(d, w, 'b4-s03')).toEqual({ draft: d, event: { type: 'noop' } });
    expect(replaceClip(d, 0, 'b9-s01' as SceneId).draft).toBe(d);
  });
});

describe('swapSlots · setBait — 장비 잠금(locked)', () => {
  it('swap: tools 0 이면 locked(같은 참조), tools ≥ 1 이면 swapped, 같은 칸·둘 다 빈 칸·이상한 칸은 noop', () => {
    const d0 = run(draft('kim', 0), [P('b4-s02'), P('b4-s05')]);
    expect(swapSlots(d0, 0, 1)).toEqual({ draft: d0, event: { type: 'locked' } });
    const d1 = run(draft('kim', 1), [P('b4-s02'), P('b4-s05')]);
    const s = swapSlots(d1, 0, 1);
    expect(s.event).toEqual({ type: 'swapped', a: 0, b: 1 });
    expect(tl(s.draft)).toEqual(['b4-s05', 'b4-s02', null]);
    // 빈 칸과도 바꿀 수 있다
    expect(tl(swapSlots(d1, 1, 2).draft)).toEqual(['b4-s02', null, 'b4-s05']);
    expect(swapSlots(d1, 1, 1).draft).toBe(d1);
    expect(swapSlots(draft('kim', 1), 0, 2).event).toEqual({ type: 'noop' });
    for (const w of weirdSlots) expect(swapSlots(d1, w, 0).event).toEqual({ type: 'noop' });
  });

  it('bait: tools 2 이고 칸이 차 있을 때만, 아니면 locked. 같은 값이면 noop', () => {
    for (const tools of [0, 1] as ToolLevel[]) {
      const d = placeClip(draft('hansol', tools), 'b3-s02').draft;
      expect(setBait(d, 0, true)).toEqual({ draft: d, event: { type: 'locked' } });
    }
    const d = placeClip(draft('hansol', 2), 'b3-s02').draft;
    expect(setBait(d, 1, true)).toEqual({ draft: d, event: { type: 'locked' } });
    const on = setBait(d, 0, true);
    expect(on.event).toEqual({ type: 'bait', slot: 0, on: true });
    expect(on.draft.timeline[0]).toEqual({ sceneId: 'b3-s02', bait: true });
    expect(setBait(on.draft, 0, true).draft).toBe(on.draft);
    expect(setBait(on.draft, 0, false).event).toEqual({ type: 'bait', slot: 0, on: false });
    for (const w of weirdSlots) expect(setBait(d, w, true).event).toEqual({ type: 'noop' });
  });

  it('낚시는 swap 을 따라가고, 빼면 사라진다', () => {
    let d = run(draft('kim', 2), [P('b4-s02'), P('b4-s03'), P('b4-s05')]);
    d = setBait(d, 0, true).draft;
    d = swapSlots(d, 0, 2).draft;
    expect(d.timeline[2]).toEqual({ sceneId: 'b4-s02', bait: true });
    d = removeClip(d, 'b4-s02').draft;
    d = placeClip(d, 'b4-s02').draft;
    expect(d.timeline[2]).toEqual({ sceneId: 'b4-s02', bait: false });
  });
});

describe('scandalRisk · baitCount · chiefKept', () => {
  it('위험표 [0, 0.1, 0.4, 0.8], 자막기가 없으면 0', () => {
    expect(SCANDAL_RISK).toEqual([0, 0.1, 0.4, 0.8]);
    let d = run(draft('kim', 2), [P('b4-s02'), P('b4-s03'), P('b4-s05')]);
    const got = [scandalRisk(d)];
    for (const s of [0, 1, 2] as SlotIndex[]) {
      d = setBait(d, s, true).draft;
      got.push(scandalRisk(d));
    }
    expect(got).toEqual([0, 0.1, 0.4, 0.8]);
    expect(baitCount(d)).toBe(3);
    // 손으로 만든 이상한 초안: tools 1 인데 낚시 표시 → 세지 않는다
    expect(scandalRisk({ ...d, tools: 1 })).toBe(0);
    expect(baitCount({ ...d, tools: 1 })).toBe(0);
  });

  it('chiefKept: 국장 장면이 어느 칸에든 있으면', () => {
    const d = draft('lee', 1);
    expect(chiefKept(d)).toBe(false);
    expect(chiefKept(placeClip(d, d.chiefScene).draft)).toBe(true);
  });
});

describe('불변식(fast-check, 임의의 조작 순서, 여섯 하루 × 세 장비 단계)', () => {
  it('같은 장면 두 번 없음 / 하루의 장면만 / tools 0 이면 언제나 하루 순서로 앞에서부터 / 낚시는 tools 2 에서만 / 방송 + 미방송 = 8', () => {
    let readyRuns = 0;
    const seen = new Set<string>();
    fc.assert(
      fc.property(fc.constantFrom(...DAYS), fc.constantFrom<ToolLevel>(0, 1, 2), fc.integer({ min: 0, max: 0xffffffff }), (day, tools, seed) =>
        fc.assert(
          fc.property(fc.array(moveArb(day), { minLength: 3, maxLength: 40 }), (moves) => {
            let d = newDraft(CONTENT, day, 0, seed, { tools });
            for (const m of moves) {
              const before = d;
              const step = apply(d, m);
              seen.add(step.event.type);
              if (['noop', 'full', 'locked'].includes(step.event.type)) expect(step.draft).toBe(before);
              if (step.event.type === 'locked') expect(m.t === 'swap' ? tools < 1 : m.t === 'bait').toBe(true);
              if (step.event.type === 'swapped' || step.event.type === 'bait') expect(tools).toBeGreaterThanOrEqual(step.event.type === 'bait' ? 2 : 1);
              d = step.draft;
              expect(Object.keys(d.timeline)).toEqual(['0', '1', '2']);
              const filled = d.timeline.filter((e): e is TimelineEntry => e !== null).map((e) => e.sceneId);
              expect(new Set(filled).size).toBe(filled.length);
              for (const id of filled) expect(d.scenes).toContain(id);
              if (tools === 0) {
                const idx = d.timeline.map((e) => (e ? d.scenes.indexOf(e.sceneId) : Infinity));
                expect(idx).toEqual([...idx].sort((a, b) => a - b));
              }
              if (tools < 2) expect(d.timeline.some((e) => e?.bait)).toBe(false);
              expect(airOrder(d).length + unairedOf(d).length).toBe(8);
              expect(isReady(d)).toBe(emptyCount(d) === 0);
              expect(d.order).toBe(before.order);
              expect(d.chiefScene).toBe(before.chiefScene);
            }
            if (isReady(d)) readyRuns++;
            expect([...airOrder(d).map((e) => e.sceneId), ...unairedOf(d)].sort()).toEqual([...d.scenes].sort());
            const un = unairedOf(d).map((id) => d.scenes.indexOf(id));
            expect(un).toEqual([...un].sort((a, b) => a - b));
          }),
          { numRuns: 4 },
        ),
      ),
      { numRuns: 600 },
    );
    expect(readyRuns).toBeGreaterThan(300);
    for (const t of ['placed', 'removed', 'replaced', 'swapped', 'bait', 'full', 'locked', 'noop']) expect(seen).toContain(t);
  });

  it('입력 draft 를 바꾸지 않고 throw 하지 않는다', () => {
    fc.assert(
      fc.property(fc.constantFrom(...DAYS), fc.constantFrom<ToolLevel>(0, 1, 2), (day, tools) =>
        fc.assert(
          fc.property(fc.array(moveArb(day), { minLength: 5, maxLength: 40 }), (moves) => {
            let d = deepFreeze(draft(day, tools));
            for (const m of moves) {
              const snap = JSON.stringify(d);
              const step = apply(d, m);
              expect(JSON.stringify(d)).toBe(snap);
              d = deepFreeze(step.draft);
              orderState(d);
              scandalRisk(d);
            }
          }),
          { numRuns: 3 },
        ),
      ),
      { numRuns: 300 },
    );
  });

  it('tools ≥ 1 이면 아무 순서나 만들 수 있다(세 장 × 6가지 순서)', () => {
    const base = run(draft('daeun', 1), [P('b3-s10'), P('b3-s12'), P('b3-s13')]);
    const orders = new Set<string>();
    const go = (d: EditDraft, depth: number) => {
      orders.add(tl(d).join());
      if (depth === 0) return;
      for (const [a, b] of [[0, 1], [1, 2], [0, 2]] as [SlotIndex, SlotIndex][]) go(swapSlots(d, a, b).draft, depth - 1);
    };
    go(base, 3);
    expect(orders.size).toBe(6);
  });
});
