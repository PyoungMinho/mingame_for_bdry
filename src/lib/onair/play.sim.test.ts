/**
 * 처음부터 끝까지 시뮬레이션(진짜 콘텐츠). 이 게임의 핵심 검사:
 * "치열한 장면만 고른 사람이 마지막에 조용한 장면들을 보게 되는가".
 */
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { CONTENT } from './content';
import { EPISODES_PER_SEASON } from './constants';
import { isReady, newDraft } from './day';
import { planEnding, seasonComplete } from './engine';
import { AGE_OF, playDay, playSeason, STRATEGIES, type Strategy } from './play.testkit';
import { loadSeason, memoryStorage, saveSeason } from './storage';
import type { PlayBand, SceneId, Season } from './types';

const scenes = CONTENT.scenes;
const kind = new Map(scenes.map((s) => [s.id, s.kind] as const));
const smallCount = (ids: readonly SceneId[]) => ids.filter((id) => kind.get(id) === 'small').length;
const AGES = [AGE_OF[2], AGE_OF[3], AGE_OF[4]];
const SEEDS = Array.from({ length: 60 }, (_, i) => (i * 2654435761) >>> 0);

interface Row {
  strategy: string;
  age: number;
  minRating: number;
  maxRating: number;
  aired: number;
  runs: number;
  screeningSmall: string;
}

function simulate(st: Strategy, age: number): { row: Row; seasons: Season[] } {
  const seasons = SEEDS.map((seed) => playSeason(age, seed, st));
  const ratings = seasons.flatMap((s) => s.episodes.map((e) => e.ratingTenths));
  const plans = seasons.map((s) => planEnding(s, scenes));
  const smalls = plans.map((p) => `${smallCount(p.screening)}/${p.screening.length}`);
  const uniq = [...new Set(smalls)].sort();
  return {
    seasons,
    row: {
      strategy: st.name,
      age,
      minRating: Math.min(...ratings) / 10,
      maxRating: Math.max(...ratings) / 10,
      aired: plans.filter((p) => p.branch === 'aired').length,
      runs: plans.length,
      screeningSmall: uniq.join(' '),
    },
  };
}

describe('시뮬레이션', () => {
  const table: Row[] = [];

  it('어떤 전략도 막히지 않고 세 편을 마친다 + 저장 왕복', () => {
    for (const st of Object.values(STRATEGIES))
      for (const age of AGES) {
        const { seasons, row } = simulate(st, age);
        table.push(row);
        for (const s of seasons) {
          expect(seasonComplete(s)).toBe(true);
          expect(s.episodes).toHaveLength(EPISODES_PER_SEASON);
          expect(s.episodes[0].band).toBe(s.band);
          expect(s.episodes.map((e) => e.ordinal)).toEqual([0, 1, 2]);
          const st2 = memoryStorage();
          saveSeason(st2, s);
          expect(loadSeason(st2, scenes)).toMatchObject({ kind: 'ok', season: s, resumeAt: 'finale' });
        }
      }
    // 사람이 읽을 표(보고용)
    console.table(table);
  });

  it('시청률 범위: 한 편 1.8% ~ 37.2% 안(이론 한계), 실제 플레이는 대략 3%~37%', () => {
    for (const st of Object.values(STRATEGIES))
      for (const age of AGES)
        for (const s of simulate(st, age).seasons)
          for (const e of s.episodes) {
            expect(e.ratingTenths).toBeGreaterThanOrEqual(18);
            expect(e.ratingTenths).toBeLessThanOrEqual(372);
          }
  });

  it('자극만 고르면(국장 무시·수락 모두): 미방송분에 작은 장면 12장(세 편 모두) → 갈래 unaired', () => {
    for (const st of [STRATEGIES.stimIgnore, STRATEGIES.stimAccept])
      for (const age of AGES)
        for (const s of simulate(st, age).seasons) {
          const all = s.episodes.flatMap((e) => e.unaired);
          expect(smallCount(all)).toBe(12);
          const p = planEnding(s, scenes);
          expect(p.branch).toBe('unaired');
          // 상영 1부는 작은 장면 위주(편마다 5장 중 4장)
          expect(smallCount(p.screening) / p.screening.length).toBeCloseTo(0.8);
        }
  });

  it('작은 장면만 고르면(국장 무시) 세 나이대 모두 aired', () => {
    for (const age of AGES) for (const s of simulate(STRATEGIES.smallIgnore, age).seasons) expect(planEnding(s, scenes).branch).toBe('aired');
  });

  it('작은 장면만 고르되 국장은 수락하고 국장 장면을 끝까지 남기는 사람: 10대·20대는 unaired', () => {
    // smallAccept 전략은 작은 장면이 오면 국장 장면을 교체해 빼므로(보호 없음) 아래는 국장 장면을 지키는 변형
    const keepChief: Strategy = {
      ...STRATEGIES.smallAccept,
      name: '작은 장면만 + 국장 수락 후 보존',
      decide: (d, scene, byId, rng) => {
        const m = STRATEGIES.smallIgnore.decide(d, scene, byId, rng);
        if (m.t === 'swap' && d.slots[m.slot]?.byChief) {
          const other = d.slots.findIndex((e) => e && !e.byChief && byId.get(e.sceneId)?.kind !== 'small');
          return other >= 0 ? { t: 'swap', slot: other as 0 | 1 | 2 } : { t: 'pass' };
        }
        return m;
      },
    };
    const got = AGES.map((age) => simulate(keepChief, age).row);
    table.push(...got);
    expect(got.map((r) => r.aired)).toEqual([0, 0, 0]);
  });

  it('핵심: 시청률을 좇는 흔한 플레이(점수 아는 욕심쟁이 + 국장 수락)는 unaired, 상영은 작은 장면 위주', () => {
    for (const age of AGES)
      for (const s of simulate(STRATEGIES.greedyAccept, age).seasons) {
        const p = planEnding(s, scenes);
        expect(p.branch).toBe('unaired');
        expect(smallCount(p.screening) / p.screening.length).toBeGreaterThanOrEqual(0.8);
        expect(s.episodes.every((e) => e.chief === 'accepted')).toBe(true);
      }
  });

  it('무작위 플레이(fast-check): 막히지 않음, 기록은 언제나 3+5=8, 저장 왕복 ok', () => {
    fc.assert(
      fc.property(fc.constantFrom(...AGES), fc.integer({ min: 0, max: 0xffffffff }), fc.boolean(), (age, seed, always) => {
        const s = playSeason(age, seed, always ? STRATEGIES.chiefRandom : STRATEGIES.random);
        expect(s.episodes).toHaveLength(3);
        for (const e of s.episodes) expect(new Set([...e.aired, ...e.unaired]).size).toBe(8);
        const st = memoryStorage();
        saveSeason(st, s);
        expect(loadSeason(st, scenes).kind).toBe('ok');
      }),
      { numRuns: 300 },
    );
  });

  it('(정보) 하루 한 편: 모든 전략 × 모든 나이대에서 playDay 가 isReady', () => {
    for (const st of Object.values(STRATEGIES)) for (const b of [2, 3, 4] as PlayBand[]) expect(isReady(playDay(newDraft(scenes, b, 0), st, 3))).toBe(true);
  });
});
