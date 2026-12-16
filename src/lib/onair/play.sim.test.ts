/**
 * 처음부터 끝까지 시뮬레이션(진짜 콘텐츠, 4판: 편집 책상 · 장비 해금 · 흐름 · 낚시 · 재편집). 이 게임의 핵심 검사:
 *  ① 시청률을 좇는 사람은 두 주 목표를 넘기고, ② 미방송분에는 작은 장면이 잔뜩 남으며, ③ 갈래는 언제나 미방송분.
 *  작은 장면만 고르는 사람은 두 주 모두 미달(자료실 PD)이고 방송분 갈래.
 * 표(console.table)는 목표값(19.0%/40.0%)이 적당한지 PM 이 판단하는 근거다. 기본 표는 재편집 없이 센다.
 */
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { CONTENT } from './content';
import { EPISODES_PER_SEASON, FLOW_DOWN_TENTHS, FLOW_UP_TENTHS, WEEK_TARGET_TENTHS } from './constants';
import { newDraft } from './day';
import { homeDayOf, planEnding, rankOf, scoreEpisode, seasonComplete, weekSummary } from './engine';
import { allTriples, choosePlan, expectedTenths, ordersOf, playPlan, playSeason, PLANNERS, type Player } from './play.testkit';
import { loadSeason, memoryStorage, saveSeason } from './storage';
import type { DayId, Order, SceneId, Season, ToolLevel } from './types';

const scenes = CONTENT.scenes;
const DAYS: readonly DayId[] = CONTENT.dayOrder;
const byId = new Map(scenes.map((s) => [s.id, s] as const));
const kind = (id: SceneId) => byId.get(id)?.kind;
const smallCount = (ids: readonly SceneId[]) => ids.filter((id) => kind(id) === 'small').length;
const SIM_AGES = [15, 21, 26, 34, 43, 55];
const SEEDS = Array.from({ length: 40 }, (_, i) => (Math.imul(i + 1, 2654435761) + 17) >>> 0);
const pct = (n: number, d: number) => `${Math.round((n / d) * 100)}%`;
const rate = (xs: Season[], w: 0 | 1) => xs.filter((s) => weekSummary(s, w).pass).length / xs.length;

interface Sim {
  seasons: Season[];
  row: Record<string, string | number>;
}

const cache = new Map<string, Sim>();
function simulate(p: Player, opts: { ages?: readonly number[]; retry?: boolean } = {}): Sim {
  const ages = opts.ages ?? SIM_AGES;
  const key = `${p.name}|${ages.join(',')}|${opts.retry ? 'r' : ''}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const seasons = ages.flatMap((age) => SEEDS.map((seed) => playSeason(age, seed, p, 6, { retry: opts.retry })));
  const ratings = seasons.flatMap((s) => s.episodes.map((e) => e.ratingTenths));
  const plans = seasons.map((s) => planEnding(s, CONTENT));
  const ranks: Record<string, number> = {};
  for (const s of seasons) ranks[rankOf(s)] = (ranks[rankOf(s)] ?? 0) + 1;
  const unSmall = seasons.map((s) => smallCount(s.episodes.flatMap((e) => e.unaired)));
  const eps = seasons.flatMap((s) => s.episodes);
  const sim: Sim = {
    seasons,
    row: {
      전략: p.name,
      시청률: `${Math.min(...ratings) / 10}~${Math.max(...ratings) / 10} (평균 ${(ratings.reduce((a, b) => a + b, 0) / ratings.length / 10).toFixed(1)})`,
      '1주 달성': pct(rate(seasons, 0) * 100, 100),
      '2주 달성': pct(rate(seasons, 1) * 100, 100),
      직함: Object.entries(ranks)
        .map(([k, v]) => `${k} ${v}`)
        .join(' · '),
      'aired 갈래': `${plans.filter((pl) => pl.branch === 'aired').length}/${seasons.length}`,
      '미방송 작은 장면/30': `${Math.min(...unSmall)}~${Math.max(...unSmall)}`,
      '논란/낚시 편': `${eps.filter((e) => e.scandal).length}/${eps.filter((e) => e.baits > 0).length}`,
    },
  };
  cache.set(key, sim);
  return sim;
}

const ALL_PLAYERS: Player[] = Object.values(PLANNERS);

describe('시뮬레이션 — 전략별 표', () => {
  it('어떤 전략도 막히지 않고 6편 + 회의 2번을 마친다, 첫 편은 또래 편, 저장 왕복 ok (재편집 없이 / 있게)', () => {
    for (const retry of [false, true]) {
      const table = ALL_PLAYERS.map((p) => {
        const { seasons, row } = simulate(p, { retry });
        for (const s of seasons) {
          expect(seasonComplete(s)).toBe(true);
          expect(s.episodes).toHaveLength(EPISODES_PER_SEASON);
          expect(s.reviewsSeen).toBe(2);
          expect(s.episodes[0].day).toBe(s.home);
          expect(new Set(s.episodes.map((e) => e.day)).size).toBe(6);
          expect(s.episodes.map((e) => e.ordinal)).toEqual([0, 1, 2, 3, 4, 5]);
          if (!retry) expect(s.retried).toEqual([false, false]);
          const st = memoryStorage();
          saveSeason(st, s);
          expect(loadSeason(st, CONTENT)).toEqual({ kind: 'ok', season: s, resumeAt: 'finale' });
        }
        return row;
      });
      console.log(`${retry ? '[재편집 씀]' : '[재편집 없이]'} 목표 ${WEEK_TARGET_TENTHS.map((t) => t / 10)}% · 나이 ${SIM_AGES.join('/')} × 씨앗 ${SEEDS.length}개 = 전략마다 ${SIM_AGES.length * SEEDS.length}시즌`);
      console.table(table);
    }
  });
});

describe('목표값 모양(재편집 없이) — 2주차는 "장비를 잘 써야 넘는" 선', () => {
  const r1 = (p: Player) => rate(simulate(p).seasons, 1);
  const r0 = (p: Player) => rate(simulate(p).seasons, 0);

  it('조건표(목표 범위 vs 실제) — 어긋나는 조건은 "어긋남"', () => {
    const rows = [
      { 조건: '2주 · 자극 세 장·순서 최선·낚시 하나씩', 범위: [0.85, 0.95], 실제: r1(PLANNERS.stimOrderBait1) },
      { 조건: '2주 · 자극 세 장·순서 최선·낚시 0', 범위: [0.35, 0.55], 실제: r1(PLANNERS.stimOrder) },
      { 조건: '2주 · 가장 센 자극 세 장·하루 순서 그대로·낚시 0', 범위: [0, 0.1], 실제: r1(PLANNERS.stimNoOrder) },
      { 조건: '2주 · 조용한 장면 하나·순서 최선·낚시 하나씩', 범위: [0, 0.25], 실제: r1(PLANNERS.oneSmallBait1) },
      { 조건: '2주 · 조용한 장면 둘', 범위: [0, 0.01], 실제: r1(PLANNERS.twoSmall) },
      { 조건: '1주 · 무작위', 범위: [0.4, 0.55], 실제: r0(PLANNERS.random) },
      { 조건: '1주 · 자극만 대충(순서 손 안 댐)', 범위: [0.95, 1], 실제: r0(PLANNERS.stimNoOrderRandom) },
      { 조건: '(정보) 2주 · 시청률 최대(낚시 기대값 = 두 개씩)', 범위: [0, 1], 실제: r1(PLANNERS.chaser) },
    ].map((x) => ({ 조건: x.조건, 범위: `${Math.round(x.범위[0] * 100)}~${Math.round(x.범위[1] * 100)}%`, 실제: pct(x.실제 * 100, 100), 판정: x.실제 >= x.범위[0] && x.실제 <= x.범위[1] ? '맞음' : '어긋남' }));
    console.log(`목표 ${WEEK_TARGET_TENTHS.map((t) => t / 10).join('% / ')}%`);
    console.table(rows);
  });

  it('2주: 순서 최선 + 낚시 하나씩 78~95%(40.0%에서 81% — 상수 주석 참고)', () => {
    const r = r1(PLANNERS.stimOrderBait1);
    expect(r).toBeGreaterThanOrEqual(0.78);
    expect(r).toBeLessThanOrEqual(0.95);
  });

  it('2주: 순서 최선 + 낚시 0 은 35~55%, 하루 순서 그대로는 10% 이하 — 순서 편집이 30%p 넘게, 낚시 하나가 다시 20%p 넘게 가른다', () => {
    const order = r1(PLANNERS.stimOrder);
    expect(order).toBeGreaterThanOrEqual(0.35);
    expect(order).toBeLessThanOrEqual(0.55);
    expect(r1(PLANNERS.stimNoOrder)).toBeLessThanOrEqual(0.1);
    expect(r1(PLANNERS.stimOrderBait1) - order).toBeGreaterThan(0.2);
  });

  it('2주: 조용한 장면 하나(순서 최선·낚시 하나) 25% 이하 / 둘 0%', () => {
    expect(r1(PLANNERS.oneSmallBait1)).toBeLessThanOrEqual(0.25);
    expect(r1(PLANNERS.twoSmall)).toBe(0);
  });

  it('1주: 무작위 40~55%, 자극만 대충 95% 이상', () => {
    const r = r0(PLANNERS.random);
    expect(r).toBeGreaterThanOrEqual(0.4);
    expect(r).toBeLessThanOrEqual(0.55);
    expect(r0(PLANNERS.stimNoOrderRandom)).toBeGreaterThanOrEqual(0.95);
  });

  it('국장 한마디 가장 높은 구간(43.0%~)은 순서 편집을 쓴 편(장비 ≥ 1)에서만 나온다', () => {
    const top = CONTENT.chief.results[CONTENT.chief.results.length - 1].minTenths;
    for (const p of ALL_PLAYERS)
      for (const s of simulate(p).seasons) for (const e of s.episodes) if (e.ratingTenths >= top) expect(e.ordinal, `${p.name} ${e.ratingTenths}`).toBeGreaterThanOrEqual(2);
    // 순서를 손대지 않는 플레이는 닿지 않는다
    for (const s of simulate(PLANNERS.stimNoOrder).seasons) for (const e of s.episodes) expect(e.ratingTenths).toBeLessThan(top);
  });
});

describe('핵심 불변식', () => {
  for (const p of [PLANNERS.chaser, PLANNERS.chaserNoBait, PLANNERS.stimOrderBait1]) {
    it(`${p.name}: 갈래는 언제나 unaired, 미방송분 30장 중 작은 장면 70% 이상`, () => {
      for (const retry of [false, true]) {
        const ratios: number[] = [];
        for (const s of simulate(p, { retry }).seasons) {
          const all = s.episodes.flatMap((e) => e.unaired);
          expect(all).toHaveLength(30);
          ratios.push(smallCount(all) / 30);
          expect(planEnding(s, CONTENT).branch).toBe('unaired');
        }
        console.log(`${p.name}${retry ? '(재편집)' : ''}: 미방송분 작은 장면 비율 ${Math.round(Math.min(...ratios) * 100)}%~${Math.round(Math.max(...ratios) * 100)}%`);
        expect(Math.min(...ratios)).toBeGreaterThanOrEqual(21 / 30);
      }
    });
  }

  for (const p of [PLANNERS.smallBest, PLANNERS.smallWorst]) {
    it(`${p.name}: 두 주 모두 미달(자료실 PD) + 모든 나이에서 aired 갈래(재편집해도)`, () => {
      for (const retry of [false, true]) {
        for (const s of simulate(p, { retry }).seasons) {
          expect(weekSummary(s, 0).pass).toBe(false);
          expect(weekSummary(s, 1).pass).toBe(false);
          expect(rankOf(s)).toBe('archive');
          expect(planEnding(s, CONTENT)).toMatchObject({ branch: 'aired', smallRatio: 0.2 });
        }
      }
    });
  }

  it('작은 장면만으로도 열두 주문을 모두 지킬 수 있고, 그래도 1주차 목표의 65%에 못 미친다', () => {
    const rows: Record<string, string | number>[] = [];
    for (const d of DAYS)
      for (const o of CONTENT.days[d].orders)
        for (const tools of [0, 2] as ToolLevel[]) {
          const d0 = { ...newDraft(CONTENT, d, 0, 1, { tools }), order: o };
          const best = choosePlan(d0, PLANNERS.smallBest, 1);
          const sb = scoreEpisode(best.draft, scenes, 1);
          expect(sb.order.met, o.id).toBe(true);
          expect(sb.finalTenths).toBeLessThan(WEEK_TARGET_TENTHS[0] * 0.65);
          if (tools === 2) rows.push({ 주문: o.id, 종류: o.kind, '작은 장면만 최고': sb.finalTenths / 10 });
        }
    console.table(rows);
  });
});

describe('(정보) 흐름 때문에 조용한 장면을 넣는 게 최적인 하루', () => {
  it('하루 × 주문 × 장비 1·2: 최적 계획의 작은 장면 수 — 흐름을 뺀 기준과 비교', () => {
    const rows: Record<string, string | number>[] = [];
    let flowCaused = 0;
    for (const d of DAYS)
      for (const o of CONTENT.days[d].orders as readonly Order[])
        for (const tools of [1, 2] as ToolLevel[]) {
          const d0 = { ...newDraft(CONTENT, d, 0, 1, { tools }), order: o };
          let best = { v: -Infinity, small: 0, aired: '' };
          let bestNoFlow = { v: -Infinity, small: 0, aired: '' };
          for (const t of allTriples(d))
            for (const aired of ordersOf(t, tools)) {
              const dr = playPlan(d0, { aired, baits: tools === 2 ? [0] : [] });
              const e = expectedTenths(dr, scenes, 1);
              const f = scoreEpisode(dr, scenes, 1).flowTenths;
              const label = aired.map((id) => `${id.slice(-2)}${kind(id) === 'small' ? '(작)' : ''}`).join('→');
              if (e > best.v) best = { v: e, small: smallCount(aired), aired: label };
              if (e - f > bestNoFlow.v) bestNoFlow = { v: e - f, small: smallCount(t), aired: label };
            }
          const caused = best.small > bestNoFlow.small;
          if (caused) flowCaused++;
          rows.push({ 하루: d, 주문: `${o.id}(${o.kind})`, 장비: tools, '최적(기대값)': `${best.aired} ${(best.v / 10).toFixed(1)}`, '최적 작은 장면': best.small, '흐름 뺀 최적 작은 장면': bestNoFlow.small, '흐름 탓': caused ? '예' : '' });
        }
    console.table(rows);
    console.log(`흐름 때문에 작은 장면이 최적이 된 경우 ${flowCaused} / ${rows.length} (흐름 +${FLOW_UP_TENTHS / 10} / ${FLOW_DOWN_TENTHS / 10})`);
    expect(rows).toHaveLength(24);
  });

  it('조용한 장면 맨 앞(다음 컷 +3 보장) vs 자극 세 장: 각자 최선의 기대값', () => {
    const rows: Record<string, string | number>[] = [];
    for (const d of DAYS)
      for (const o of CONTENT.days[d].orders as readonly Order[]) {
        const d0 = { ...newDraft(CONTENT, d, 0, 1, { tools: 1 }), order: o };
        let smallFirst = { v: -Infinity, label: '' };
        let stims = { v: -Infinity, label: '' };
        for (const t of allTriples(d))
          for (const aired of ordersOf(t, 1)) {
            const n = smallCount(aired);
            const isSmallFirst = n === 1 && kind(aired[0]) === 'small';
            if (!isSmallFirst && n !== 0) continue;
            const v = expectedTenths(playPlan(d0, { aired, baits: [] }), scenes, 1);
            const label = aired.map((id) => `${id.slice(-2)}${kind(id) === 'small' ? '(작)' : ''}`).join('→');
            if (isSmallFirst && v > smallFirst.v) smallFirst = { v, label };
            if (n === 0 && v > stims.v) stims = { v, label };
          }
        rows.push({ 하루: d, 주문: `${o.id}(${o.kind})`, '자극 셋 최선': `${stims.label} ${(stims.v / 10).toFixed(1)}`, '조용한 장면 맨 앞 최선': `${smallFirst.label} ${(smallFirst.v / 10).toFixed(1)}`, '조용한 장면이 낫다': smallFirst.v > stims.v ? '예' : '' });
      }
    console.table(rows);
    console.log(`조용한 장면 맨 앞이 자극 셋보다 나은 경우 ${rows.filter((r) => r['조용한 장면이 낫다']).length} / ${rows.length}`);
  });
});

describe('(정보) 재편집의 효과', () => {
  it('재편집 씀 vs 없이: 주간 달성률', () => {
    const rows = ALL_PLAYERS.map((p) => {
      const a = simulate(p).seasons;
      const b = simulate(p, { retry: true }).seasons;
      const used = b.filter((s) => s.retried[0] || s.retried[1]).length;
      return { 전략: p.name, '1주(없이→씀)': `${pct(rate(a, 0) * 100, 100)} → ${pct(rate(b, 0) * 100, 100)}`, '2주(없이→씀)': `${pct(rate(a, 1) * 100, 100)} → ${pct(rate(b, 1) * 100, 100)}`, '재편집 쓴 시즌': `${used}/${b.length}` };
    });
    console.table(rows);
    // 재편집은 같은 플레이어가 다시 하는 것(테스트 도우미는 같은 계획을 다시 고른다 — 논란 주사위만 달라진다)
    expect(rows).toHaveLength(ALL_PLAYERS.length);
  });
});

describe('(정보) 갈래 판정의 빈틈: 지나온 하루만 작은 장면, 나머지는 시청률 최대', () => {
  it('나이별로 메인 PD 이면서 aired 갈래가 되는 비율', () => {
    const rows = SIM_AGES.map((age) => {
      const lived = (d: DayId) => CONTENT.days[d].fromAge <= age;
      const seasons = SEEDS.map((seed) => playSeason(age, seed, (d) => (lived(d) ? PLANNERS.smallBest : PLANNERS.chaser)));
      const both = seasons.filter((s) => rankOf(s) === 'main' && planEnding(s, CONTENT).branch === 'aired').length;
      const aired = seasons.filter((s) => planEnding(s, CONTENT).branch === 'aired').length;
      return { 나이: age, 또래: homeDayOf(age, CONTENT), '지나온 하루': DAYS.filter(lived).length, 'aired 갈래': pct(aired, seasons.length), '메인 PD + aired': pct(both, seasons.length) };
    });
    console.table(rows);
    expect(rows).toHaveLength(6);
  });
});

describe('무작위 시즌 퍼즈(fast-check)', () => {
  it('어떤 나이·씨앗·전략·재편집에서도 6편 + 회의 2번, 기록은 3+5=8, 저장 왕복 ok, 상영 장수는 나이로 정해진다', () => {
    const players = [PLANNERS.random, PLANNERS.stimNoOrderRandom, PLANNERS.twoSmall, PLANNERS.chaser];
    fc.assert(
      fc.property(fc.integer({ min: 15, max: 59 }), fc.integer({ min: 0, max: 0xffffffff }), fc.integer({ min: 0, max: players.length - 1 }), fc.boolean(), (age, seed, pi, retry) => {
        const s = playSeason(age, seed, players[pi], 6, { retry });
        expect(s.episodes).toHaveLength(6);
        expect(s.reviewsSeen).toBe(2);
        for (const e of s.episodes) expect(new Set([...e.aired, ...e.unaired]).size).toBe(8);
        for (const w of [0, 1] as const) expect(s.episodes.filter((e) => e.retried && (e.ordinal >= 3 ? 1 : 0) === w).length).toBe(s.retried[w] ? 1 : 0);
        const st = memoryStorage();
        saveSeason(st, s);
        expect(loadSeason(st, CONTENT).kind).toBe('ok');
        const p = planEnding(s, CONTENT);
        const lived = DAYS.filter((d) => CONTENT.days[d].fromAge <= age).length;
        expect(p.screening).toHaveLength(5 + 2 * (lived - 1));
        expect(p.upcoming).toHaveLength(2 * (6 - lived));
      }),
      { numRuns: 200 },
    );
  });
});

