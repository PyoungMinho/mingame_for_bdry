/**
 * /onair/slot 규칙 검사 + 모의 플레이(2026-12-17, 시제품).
 * 뼈대가 노리는 것: 섭외와 편성을 스스로 정하고, 지난 개편의 선택이 뒤에 돌아온다.
 */
import { describe, expect, it } from 'vitest';
import { ENDING_TEXT, PROG_TEXT, STAR_TEXT } from './content';
import {
  HIRE_CAP,
  PROGS,
  SEASONS,
  SLOTS,
  SLOT_MULT,
  STARS,
  advance,
  airSeason,
  appealParts,
  canHire,
  carryPlan,
  emptyPlan,
  feeOf,
  forecast,
  libraryOf,
  marketOf,
  mirrorOf,
  newRun,
  powerOf,
  progDef,
  signatureOf,
  validPlan,
  type Plan,
  type ProgId,
  type Run,
  type SlotId,
  type StarId,
} from './rules';

type Fixed = Partial<Record<SlotId, ProgId>>;
const REAL: readonly SlotId[] = ['prime', 'late', 'morning', 'noon'];

/** 힘 센 순서로 살 수 있는 만큼 섭외 */
function hireBest(run: Run, use: boolean): StarId[] {
  if (!use) return [];
  const out: StarId[] = [];
  for (const id of [...marketOf(run)].sort((a, b) => powerOf(run, b) - powerOf(run, a))) {
    if (out.length < HIRE_CAP[run.level] && canHire(run, [...out, id])) out.push(id);
  }
  return out;
}

/** 시간대마다 지금 제일 잘 나올 프로를 넣는다(고정한 자리는 그대로) */
function planFor(run: Run, hired: StarId[], fixed: Fixed): Plan {
  const plan = emptyPlan();
  const used = new Set<ProgId>(Object.values(fixed) as ProgId[]);
  for (const slot of REAL) {
    let pick = fixed[slot];
    if (!pick) {
      const rest = libraryOf(run).filter((p) => !used.has(p.id));
      const score = (id: ProgId) => {
        const a = appealParts(run, id, slot);
        return a.base + a.wear + a.loyal + a.fit + a.event + a.rival;
      };
      pick = rest.sort((a, b) => score(b.id) - score(a.id))[0].id;
    }
    used.add(pick);
    plan[slot] = { prog: pick, star: null };
  }
  const left = libraryOf(run).filter((p) => !used.has(p.id));
  plan.dawn = { prog: (left.find((p) => p.kind === 'stim') ?? left[0]).id, star: null };
  hired.slice(0, 3).forEach((id, i) => (plan[REAL[i]].star = id));
  return plan;
}

function play(seed: number, fixed: Fixed = {}, stars = true): Run {
  let run = newRun(seed);
  for (let guard = 0; guard < 10 && !run.ending; guard++) {
    const hired = hireBest(run, stars);
    const next = airSeason(run, planFor(run, hired, fixed), hired);
    expect(next).not.toBe(run);
    run = advance(next);
  }
  return run;
}

const SEEDS = Array.from({ length: 120 }, (_, i) => (i + 1) * 7919);
const share = (test: (run: Run) => boolean, fixed?: Fixed, stars?: boolean) => SEEDS.filter((s) => test(play(s, fixed, stars))).length / SEEDS.length;
const ANCHOR: Fixed = { late: 'walk', morning: 'garden' };

describe('규칙', () => {
  it('같은 씨앗·같은 선택이면 같은 결과이고, 한 판은 개편 6번 안에 끝난다', () => {
    expect(play(42)).toEqual(play(42));
    for (const s of SEEDS.slice(0, 30)) {
      const run = play(s);
      expect(run.ending).not.toBeNull();
      expect(run.history.length).toBeLessThanOrEqual(SEASONS);
    }
  });

  it('편성표는 다섯 시간대를 서로 다른 프로로 채워야 하고, 섭외는 예산과 인원 안에서만 된다', () => {
    const run = newRun(1);
    expect(validPlan(run, emptyPlan(), [])).toBe(false);
    const plan = planFor(run, [], {});
    expect(validPlan(run, plan, [])).toBe(true);
    expect(validPlan(run, { ...plan, dawn: { prog: plan.prime.prog, star: null } }, [])).toBe(false);
    const market = marketOf(run);
    expect(market.length).toBe(3);
    expect(canHire(run, market)).toBe(false);
    expect(market.every((id) => feeOf(run, id) <= run.budget)).toBe(true);
  });

  it('센 프로는 틀수록 식상해지고, 한 개편 쉬면 한 칸 풀린다', () => {
    let run = newRun(2);
    const plan = planFor(run, [], { prime: 'audition' });
    run = advance(airSeason(run, plan, []));
    expect(appealParts(run, 'audition', 'prime').wear).toBe(-2);
    const rest = planFor(run, [], { prime: 'expose' });
    rest.dawn = { prog: 'audition', star: null };
    for (const s of ['late', 'morning', 'noon'] as const) if (rest[s].prog === 'audition') rest[s] = { prog: 'table', star: null };
    const used = new Set(SLOTS.map((s) => rest[s].prog));
    expect(used.size).toBe(SLOTS.length);
    run = advance(airSeason(run, rest, []));
    expect(appealParts(run, 'audition', 'prime').wear).toBe(0);
  });

  it('조용한 프로는 같은 시간대에 둘수록 고정 시청자가 붙고, 옮기면 흩어진다', () => {
    let run = newRun(3);
    for (let i = 0; i < 3; i++) run = advance(airSeason(run, planFor(run, [], ANCHOR), []));
    expect(appealParts(run, 'walk', 'late').loyal).toBe(6);
    expect(appealParts(run, 'walk', 'prime').loyal).toBe(0);
    expect(run.progs.walk.streak).toBe(3);
  });

  it('새벽 3시는 거의 아무도 안 본다', () => {
    const run = newRun(4);
    const plan = planFor(run, [], {});
    const f = forecast(run, plan);
    expect(f.slots.find((s) => s.slot === 'dawn')!.rating).toBeLessThanOrEqual(2);
    expect(SLOT_MULT.prime).toBeGreaterThan(SLOT_MULT.late);
    expect(SLOT_MULT.dawn).toBeLessThan(0.2);
  });

  it('지난 개편 편성을 이어받고, 다시 섭외하지 않은 사람은 빠진다', () => {
    let run = newRun(5);
    const hired = hireBest(run, true);
    const plan = planFor(run, hired, {});
    run = advance(airSeason(run, plan, hired));
    const carried = carryPlan(run, [hired[0]]);
    for (const s of SLOTS) expect(carried[s].prog).toBe(plan[s].prog);
    expect(SLOTS.map((s) => carried[s].star).filter(Boolean)).toEqual([hired[0]]);
  });

  it('잘된 프로에 나온 사람은 자라고, 시청률은 예산과 채널 등급이 된다', () => {
    const run = play(6);
    expect(STARS.some((s) => run.stars[s.id].grown > 0)).toBe(true);
    expect(run.fame).toBe(run.history.reduce((sum, h) => sum + h.total, 0));
    expect(run.level).toBeGreaterThanOrEqual(2);
  });
});

describe('모의 플레이 — 하는 방식마다 다른 판이 된다', () => {
  it('연예인 없이 하면 해임된다', () => {
    expect(share((r) => r.ending === 'fired', {}, false)).toBeGreaterThan(0.9);
  });

  it('눈앞의 시청률만 좇으면 3년은 버티지만 간판은 없다', () => {
    expect(share((r) => r.ending === 'fired')).toBeLessThan(0.25);
    expect(share((r) => signatureOf(r) !== null)).toBeLessThan(0.1);
  });

  it('조용한 프로를 밤 11시에 꾸준히 두면 간판 프로그램이 된다', () => {
    expect(share((r) => r.ending === 'signature' || r.ending === 'legend', ANCHOR)).toBeGreaterThan(0.8);
    expect(share((r) => signatureOf(r)?.id === 'walk', ANCHOR)).toBeGreaterThan(0.9);
  });

  it('조용한 프로를 꾸준히 둔 쪽이 마지막 해에 더 높다', () => {
    const lastYear = (fixed: Fixed) => SEEDS.reduce((sum, s) => sum + (play(s, fixed).reviews.find((r) => r.year === 3)?.avg ?? 0), 0) / SEEDS.length;
    expect(lastYear(ANCHOR)).toBeGreaterThan(lastYear({}));
  });

  it('끝에 나란히 보여 줄 것이 있다: 저녁 8시에 나간 것과 밀리거나 빠진 것', () => {
    const m = mirrorOf(play(7));
    expect(m.prime.length).toBeGreaterThan(0);
    expect(m.pushed.length).toBeGreaterThan(0);
    expect(m.pushed.some((x) => progDef(x.id).kind === 'quiet')).toBe(true);
  });
});

describe('글', () => {
  it('프로그램·연예인·엔딩 글이 빠짐없이 있다', () => {
    for (const p of PROGS) expect(PROG_TEXT[p.id].name.length, p.id).toBeGreaterThan(0);
    for (const s of STARS) expect(STAR_TEXT[s.id].subj.startsWith(STAR_TEXT[s.id].name), s.id).toBe(true);
    expect(Object.keys(ENDING_TEXT).length).toBe(6);
  });
});
