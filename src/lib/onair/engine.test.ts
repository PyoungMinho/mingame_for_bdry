/** 게임 규칙(engine.ts) — 진짜 콘텐츠 기준. */
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { CONTENT } from './content';
import { CHIEF_BONUS, JITTER_TENTHS, MEMO_AT, SMALL_RATIO_THRESHOLD } from './constants';
import { airOrder, dayScenes, isReady, newDraft, unairedOf } from './day';
import {
  bandOfAge,
  buildAirCuts,
  buildCredits,
  canOpenProgram,
  checkAge,
  checkNickname,
  chiefMemo,
  finishEpisode,
  hostLine,
  newSeason,
  nextOrdinal,
  planEnding,
  programRows,
  reasonFor,
  resultChiefLine,
  scoreEpisode,
  seasonComplete,
  togglePick,
} from './engine';
import { apply, playDay, playSeason, STRATEGIES, type Move } from './play.testkit';
import type { EditDraft, EpisodeRecord, PlayBand, SceneId, Season, SlotEntry } from './types';

const scenes = CONTENT.scenes;
const byId = new Map(scenes.map((s) => [s.id, s] as const));
const kindOf = (id: SceneId) => byId.get(id)!.kind;
const day = (b: PlayBand) => dayScenes(scenes, b).map((s) => s.id);
const smallsOf = (b: PlayBand) => day(b).filter((id) => kindOf(id) === 'small');
const stimsOf = (b: PlayBand) => day(b).filter((id) => kindOf(id) === 'stim');

const season0 = (age: number, seed = 7): Season => newSeason({ age, nickname: '새벽', seed, issuedOn: '2026-12-15', version: CONTENT.version });

/** 방송 장면을 직접 정한 기록 */
function rec(band: PlayBand, ordinal: 0 | 1 | 2, aired: SceneId[], chief: 'accepted' | 'ignored' = 'ignored'): EpisodeRecord {
  const order = day(band);
  const a = [...aired].sort((x, y) => order.indexOf(x) - order.indexOf(y));
  return { band, ordinal, aired: a as unknown as EpisodeRecord['aired'], unaired: order.filter((id) => !aired.includes(id)), chief, ratingTenths: 100 };
}
/** 작은 장면 n개 + 자극 (3-n)개를 방송한 기록 */
const recSmall = (band: PlayBand, ordinal: 0 | 1 | 2, n: number) => rec(band, ordinal, [...smallsOf(band).slice(0, n), ...stimsOf(band).slice(0, 3 - n)]);

/** 칸을 직접 만든 완성 draft */
function readyDraft(band: PlayBand, slots: SlotEntry[], chief: EditDraft['chief'] = 'ignored', ordinal: 0 | 1 | 2 = 0): EditDraft {
  return { ...newDraft(scenes, band, ordinal), cursor: 8, slots: [slots[0], slots[1], slots[2]], chief };
}
const E = (sceneId: string, byChief = false): SlotEntry => ({ sceneId: sceneId as SceneId, byChief });

describe('checkAge', () => {
  it.each([
    ['14', { ok: false, reason: 'range' }],
    ['15', { ok: true, age: 15, band: 2 }],
    ['19', { ok: true, age: 19, band: 2 }],
    ['20', { ok: true, age: 20, band: 3 }],
    ['29', { ok: true, age: 29, band: 3 }],
    ['30', { ok: true, age: 30, band: 4 }],
    ['59', { ok: true, age: 59, band: 4 }],
    ['60', { ok: false, reason: 'range' }],
    ['0', { ok: false, reason: 'range' }],
    ['  34  ', { ok: true, age: 34, band: 4 }],
    ['\t34\n', { ok: true, age: 34, band: 4 }],
    ['034', { ok: true, age: 34, band: 4 }],
    ['', { ok: false, reason: 'empty' }],
    ['   ', { ok: false, reason: 'empty' }],
    ['３４', { ok: false, reason: 'notNumber' }],
    ['34.0', { ok: false, reason: 'notNumber' }],
    ['34.5', { ok: false, reason: 'notNumber' }],
    ['+34', { ok: false, reason: 'notNumber' }],
    ['-34', { ok: false, reason: 'notNumber' }],
    ['3 4', { ok: false, reason: 'notNumber' }],
    ['1e1', { ok: false, reason: 'notNumber' }],
    ['0x20', { ok: false, reason: 'notNumber' }],
    ['34세', { ok: false, reason: 'notNumber' }],
    ['9'.repeat(400), { ok: false, reason: 'range' }],
    ['0000034', { ok: false, reason: 'range' }], // 7자리 이상은 숫자로 보지 않고 범위 밖 처리(아래 '이상한 점' 참고)
  ])('%j → %j', (raw, want) => {
    expect(checkAge(raw)).toEqual(want);
  });

  it('문자열이 아닌 값에도 throw 하지 않음', () => {
    expect(checkAge(undefined as unknown as string)).toEqual({ ok: false, reason: 'empty' });
    expect(checkAge(34 as unknown as string)).toEqual({ ok: false, reason: 'empty' });
  });

  it('bandOfAge 경계', () => {
    expect([0, 9, 10, 19, 20, 29, 30, 59, 60, -3, 9.9, NaN].map(bandOfAge)).toEqual([1, 1, 2, 2, 3, 3, 4, 4, 5, 1, 1, 1]);
  });

  it('별명 8자(서로게이트 한 글자)', () => {
    expect(checkNickname('  새벽PD  ')).toEqual({ ok: true, nickname: '새벽PD' });
    expect(checkNickname('가나다라마바사아')).toEqual({ ok: true, nickname: '가나다라마바사아' });
    expect(checkNickname('가나다라마바사아자')).toEqual({ ok: false, reason: 'tooLong' });
    expect(checkNickname('😀'.repeat(8)).ok).toBe(true);
    expect(checkNickname('')).toEqual({ ok: true, nickname: '' });
  });
});

describe('newSeason', () => {
  it('나이대·씨앗(uint32)·빈 기록', () => {
    const s = newSeason({ age: 26, nickname: 'a', seed: -1, issuedOn: '2026-12-15', version: 3 });
    expect(s).toEqual({ v: 3, seed: 4294967295, age: 26, nickname: 'a', band: 3, issuedOn: '2026-12-15', episodes: [], screeningSeen: false, picks: null });
  });
});

describe('편성표', () => {
  it('첫 편은 내 나이대만 열림 → 마친 뒤 나머지 열림 → 끝난 편은 done', () => {
    let s = season0(26);
    expect(programRows(s, CONTENT).map((r) => r.status)).toEqual(['locked', 'open', 'locked']);
    expect([2, 3, 4].map((b) => canOpenProgram(s, b as PlayBand))).toEqual([false, true, false]);
    s = { ...s, episodes: [{ ...recSmall(3, 0, 0), ratingTenths: 287 }] };
    const rows = programRows(s, CONTENT);
    expect(rows.map((r) => r.status)).toEqual(['open', 'done', 'open']);
    expect(rows.map((r) => r.ratingTenths)).toEqual([null, 287, null]);
    s = { ...s, episodes: [...s.episodes, recSmall(4, 1, 0)] };
    expect(programRows(s, CONTENT).map((r) => r.status)).toEqual(['open', 'done', 'done']);
    s = { ...s, episodes: [...s.episodes, recSmall(2, 2, 0)] };
    expect(programRows(s, CONTENT).map((r) => r.status)).toEqual(['done', 'done', 'done']);
    expect(seasonComplete(s)).toBe(true);
    expect(nextOrdinal(s)).toBeNull();
  });

  it('행 모양: 라벨·제목·테이프 이름표·표지(그 하루 첫 장면)', () => {
    const rows = programRows(season0(34), CONTENT);
    expect(rows.map((r) => r.band)).toEqual([2, 3, 4]);
    expect(rows.map((r) => r.label)).toEqual(['10~19세 편', '20~29세 편', '30~59세 편']);
    expect(rows.map((r) => r.tapeLabel)).toEqual(['하늘이의 하루', '한솔 씨의 하루', '김대리의 하루']);
    expect(rows.map((r) => r.coverSceneId)).toEqual(['b2-s01', 'b3-s01', 'b4-s01']);
    expect(rows.map((r) => r.title)).toEqual([CONTENT.programs[2], CONTENT.programs[3], CONTENT.programs[4]]);
  });

  it('편성되지 않는 나이대(1·5)는 열 수 없음', () => {
    expect(canOpenProgram(season0(34), 1 as PlayBand)).toBe(false);
    expect(canOpenProgram(season0(34), 5 as PlayBand)).toBe(false);
  });

  it('nextOrdinal 0 → 1 → 2 → null', () => {
    let s = season0(17);
    const got: (number | null)[] = [nextOrdinal(s)];
    for (const [b, o] of [[2, 0], [3, 1], [4, 2]] as const) {
      s = { ...s, episodes: [...s.episodes, recSmall(b, o, 0)] };
      got.push(nextOrdinal(s));
    }
    expect(got).toEqual([0, 1, 2, null]);
  });
});

describe('국장 문장', () => {
  it('chiefMemo: 편 번호로', () => {
    expect([0, 1, 2].map((o) => chiefMemo(CONTENT.chief, o as 0))).toEqual([...CONTENT.chief.memos]);
  });

  it('resultChiefLine 구간 경계', () => {
    const tierOf = (t: number) => CONTENT.chief.results.findIndex((tier) => tier.lines.includes(resultChiefLine(CONTENT.chief, t, 99, 4)));
    expect([0, 149, 150, 249, 250, 329, 330, 9999].map(tierOf)).toEqual([0, 0, 1, 1, 2, 2, 3, 3]);
    expect(resultChiefLine(CONTENT.chief, -1, 99, 4)).toBe(CONTENT.chief.resultFallback);
    expect(resultChiefLine(CONTENT.chief, NaN, 99, 4)).toBe(CONTENT.chief.resultFallback);
    expect(resultChiefLine({ ...CONTENT.chief, results: [] }, 200, 1, 2)).toBe(CONTENT.chief.resultFallback);
  });

  it('resultChiefLine 결정론, 씨앗마다 문장이 고루 나옴', () => {
    expect(resultChiefLine(CONTENT.chief, 200, 5, 3)).toBe(resultChiefLine(CONTENT.chief, 200, 5, 3));
    const seen = new Set(Array.from({ length: 200 }, (_, i) => resultChiefLine(CONTENT.chief, 200, i, 3)));
    expect(seen.size).toBe(CONTENT.chief.results[1].lines.length);
  });
});

describe('scoreEpisode', () => {
  it('하루 순서로 더한다(넣은 순서와 무관), byChief +3, 흔들림 ±0.4', () => {
    fc.assert(
      fc.property(fc.constantFrom<PlayBand>(2, 3, 4), fc.integer({ min: 0, max: 0xffffffff }), fc.shuffledSubarray([0, 1, 2, 3, 4, 5, 6, 7], { minLength: 3, maxLength: 3 }), fc.boolean(), (band, seed, picks, chiefOnMemo) => {
        const ids = day(band);
        const slots = picks.map((i) => E(ids[i], chiefOnMemo && i === MEMO_AT));
        const sc = scoreEpisode(readyDraft(band, slots), scenes, seed);
        const order = [...picks].sort((a, b) => a - b).map((i) => ids[i]);
        expect(sc.cuts.map((c) => c.sceneId)).toEqual(order);
        let total = 0;
        sc.cuts.forEach((c) => {
          const s = byId.get(c.sceneId)!;
          const base = s.points * 10 + (c.byChief ? CHIEF_BONUS * 10 : 0);
          expect(c.deltaTenths - base).toBeGreaterThanOrEqual(JITTER_TENTHS.min);
          expect(c.deltaTenths - base).toBeLessThanOrEqual(JITTER_TENTHS.max);
          expect(Number.isInteger(c.deltaTenths)).toBe(true);
          expect(c.deltaTenths).toBeGreaterThan(0);
          total += c.deltaTenths;
          expect(c.ratingTenths).toBe(total);
          expect(c.reason?.tone).toBe('up');
          expect(c.reason?.text).toBe(`+${Math.round(c.deltaTenths / 10)} ${c.byChief ? '국장 지시' : s.cue}`);
        });
        expect(sc.finalTenths).toBe(total);
        // 같은 씨앗 = 같은 값, 슬롯 순서를 섞어도 같은 값
        expect(scoreEpisode(readyDraft(band, [...slots].reverse()), scenes, seed)).toEqual(sc);
      }),
      { numRuns: 500 },
    );
  });

  it('흔들림은 범위 전체(-4~+4)를 쓴다', () => {
    const jit = new Set<number>();
    for (let seed = 0; seed < 300; seed++) {
      const sc = scoreEpisode(readyDraft(4, [E('b4-s01'), E('b4-s02'), E('b4-s03')]), scenes, seed);
      sc.cuts.forEach((c) => jit.add(c.deltaTenths - byId.get(c.sceneId)!.points * 10));
    }
    expect([...jit].sort((a, b) => a - b)).toEqual([-4, -3, -2, -1, 0, 1, 2, 3, 4]);
  });

  it('국장 보너스 +30', () => {
    const a = scoreEpisode(readyDraft(4, [E('b4-s02'), E('b4-s03'), E('b4-s05', true)], 'accepted'), scenes, 11);
    const b = scoreEpisode(readyDraft(4, [E('b4-s02'), E('b4-s03'), E('b4-s05')]), scenes, 11);
    expect(a.finalTenths - b.finalTenths).toBe(30);
    expect(a.cuts[2].reason?.text).toMatch(/국장 지시$/);
  });

  it('덜 찬 draft·빈 draft·모르는 장면도 throw 없음(빈 컷은 변화 0, 풍선 없음)', () => {
    const d0 = newDraft(scenes, 3, 0);
    const s0 = scoreEpisode(d0, scenes, 1);
    expect(s0.finalTenths).toBe(0);
    expect(s0.cuts.every((c) => c.deltaTenths === 0 && c.reason === null)).toBe(true);
    const d1 = { ...d0, cursor: 2, slots: [E('b3-s02'), null, null] as EditDraft['slots'] };
    const s1 = scoreEpisode(d1, scenes, 1);
    expect(s1.cuts[0].sceneId).toBe('b3-s02');
    expect(s1.cuts[1].deltaTenths).toBe(0);
    expect(s1.cuts[2].ratingTenths).toBe(s1.finalTenths);
    const d2 = { ...d0, slots: [E('b9-s99'), null, null] as EditDraft['slots'] };
    expect(() => scoreEpisode(d2, scenes, 1)).not.toThrow();
  });

  it('reasonFor', () => {
    const s = byId.get('b4-s02')!;
    expect(reasonFor(s, 0, false)).toBeNull();
    expect(reasonFor(s, 96, false)).toEqual({ tone: 'up', text: `+10 ${s.cue}` });
    expect(reasonFor(s, 3, false)).toEqual({ tone: 'up', text: `+1 ${s.cue}` });
    expect(reasonFor(s, -25, true)).toEqual({ tone: 'down', text: '-3 국장 지시' });
  });
});

describe('buildAirCuts', () => {
  it('컷 3개 + 시각·제목·자막·댓글 2개, 모르는 장면은 뺀다', () => {
    const sc = scoreEpisode(readyDraft(2, [E('b2-s08'), E('b2-s01'), E('b2-s05')]), scenes, 3);
    const cuts = buildAirCuts(sc, CONTENT);
    expect(cuts.map((c) => c.sceneId)).toEqual(['b2-s01', 'b2-s05', 'b2-s08']);
    for (const c of cuts) {
      const s = byId.get(c.sceneId)!;
      expect(c).toMatchObject({ time: s.time, title: s.title, caption: s.caption });
      expect(c.comments).toEqual(CONTENT.sceneComments[s.id]);
    }
    const partial = scoreEpisode({ ...newDraft(scenes, 2, 0), slots: [E('b2-s02'), null, null] }, scenes, 3);
    expect(buildAirCuts(partial, CONTENT).map((c) => c.sceneId)).toEqual(['b2-s02']);
    expect(buildAirCuts(sc, { scenes, sceneComments: {} })[0].comments).toEqual([]);
  });
});

describe('finishEpisode', () => {
  const ready = readyDraft(4, [E('b4-s05', true), E('b4-s02'), E('b4-s08')], 'accepted');

  it('기록: 방송 3장(하루 순서) + 미방송 5장(하루 순서) + 국장 + 시청률', () => {
    const s0 = season0(34);
    const sc = scoreEpisode(ready, scenes, s0.seed);
    const s1 = finishEpisode(s0, ready, sc);
    expect(s0.episodes).toEqual([]);
    expect(s1.episodes).toEqual([
      { band: 4, ordinal: 0, aired: ['b4-s02', 'b4-s05', 'b4-s08'], unaired: ['b4-s01', 'b4-s03', 'b4-s04', 'b4-s06', 'b4-s07'], chief: 'accepted', ratingTenths: sc.finalTenths },
    ]);
  });

  it('국장 기록은 국장 지시로 들어온 장면이 끝까지 방송에 남았는가로 정한다(draft.chief 값이 아니라)', () => {
    // 남아 있으면 accepted
    expect(finishEpisode(season0(34), ready, scoreEpisode(ready, scenes, 1)).episodes[0].chief).toBe('accepted');
    // 국장 지시 장면이 칸에 없으면(무시했거나, 수락한 뒤 바꿔 빼냈거나) ignored
    for (const c of ['ignored', 'accepted', 'pending', 'showing'] as const) {
      const d = readyDraft(4, [E('b4-s05'), E('b4-s02'), E('b4-s08')], c);
      expect(finishEpisode(season0(34), d, scoreEpisode(d, scenes, 1)).episodes[0].chief).toBe('ignored');
    }
  });

  it('준비 안 된 draft·같은 band 두 번·4번째 편은 같은 시즌을 돌려준다', () => {
    const s0 = season0(34);
    const notDone = { ...ready, cursor: 7 };
    expect(finishEpisode(s0, notDone, scoreEpisode(notDone, scenes, 1))).toBe(s0);
    const notFull = { ...ready, slots: [E('b4-s02'), null, E('b4-s08')] as EditDraft['slots'] };
    expect(finishEpisode(s0, notFull, scoreEpisode(notFull, scenes, 1))).toBe(s0);
    const s1 = finishEpisode(s0, ready, scoreEpisode(ready, scenes, 1));
    expect(finishEpisode(s1, ready, scoreEpisode(ready, scenes, 1))).toBe(s1);
    const full: Season = { ...s0, episodes: [recSmall(4, 0, 0), recSmall(2, 1, 0), recSmall(3, 2, 0)] };
    const d = readyDraft(2, [E('b2-s01'), E('b2-s02'), E('b2-s03')]);
    expect(finishEpisode(full, d, scoreEpisode(d, scenes, 1))).toBe(full);
  });

  it('시청률은 0 아래로 내려가지 않음', () => {
    const s = finishEpisode(season0(34), ready, { ...scoreEpisode(ready, scenes, 1), finalTenths: -5 });
    expect(s.episodes[0].ratingTenths).toBe(0);
  });
});

describe('planEnding — 갈래 판정', () => {
  it('임계값은 0.3, "미만이면 방송분"', () => {
    expect(SMALL_RATIO_THRESHOLD).toBe(0.3);
  });

  it('10대: 작은 장면 3장 방송 → 1/5 → aired, 2장 → 2/5 → unaired, 1·0장 → unaired', () => {
    const want = ['unaired', 'unaired', 'unaired', 'aired'];
    for (let n = 0; n <= 3; n++) {
      const s: Season = { ...season0(17), episodes: [recSmall(2, 0, n), recSmall(3, 1, 0), recSmall(4, 2, 0)] };
      const p = planEnding(s, scenes);
      expect(p.screening).toHaveLength(5);
      expect(p.smallRatio).toBeCloseTo((4 - n) / 5);
      expect(p.branch).toBe(want[n]);
      // 위 나이대는 upcoming(10장, 판정에 안 들어감)
      expect(p.upcoming).toEqual([...recSmall(3, 1, 0).unaired, ...recSmall(4, 2, 0).unaired]);
    }
  });

  it('20대: 두 편(10장) 합쳐 작은 장면 6장 = 전부 방송해야 aired', () => {
    const results: Record<string, string> = {};
    for (let a = 0; a <= 3; a++)
      for (let b = 0; b <= 3; b++) {
        const s: Season = { ...season0(26), episodes: [recSmall(3, 0, a), recSmall(2, 1, b), recSmall(4, 2, 3)] };
        const p = planEnding(s, scenes);
        expect(p.screening).toHaveLength(10);
        expect(p.upcoming).toHaveLength(5);
        results[`${a + b}`] = p.branch;
        expect(p.branch).toBe((8 - a - b) / 10 < 0.3 ? 'aired' : 'unaired');
      }
    expect(results['6']).toBe('aired');
    expect(results['5']).toBe('unaired');
  });

  it('30대: 세 편(15장)에서 작은 장면 8장 이상 방송해야 aired (12-8=4, 4/15≈0.27)', () => {
    for (const [a, b, c] of [[3, 3, 2], [3, 2, 3], [2, 3, 3], [3, 3, 3], [3, 3, 1], [2, 2, 3], [3, 3, 0]]) {
      const s: Season = { ...season0(34), episodes: [recSmall(4, 0, a), recSmall(2, 1, b), recSmall(3, 2, c)] };
      const p = planEnding(s, scenes);
      expect(p.screening).toHaveLength(15);
      expect(p.upcoming).toEqual([]);
      expect(p.branch).toBe(a + b + c >= 8 ? 'aired' : 'unaired');
    }
  });

  it('screening 정렬: 나이대 오름차순(기록 순서 무관) → 편 안 하루 순서', () => {
    const s: Season = { ...season0(34), episodes: [recSmall(4, 0, 0), recSmall(2, 1, 0), recSmall(3, 2, 0)] };
    const p = planEnding(s, scenes);
    expect(p.screening).toEqual([...recSmall(2, 1, 0).unaired, ...recSmall(3, 2, 0).unaired, ...recSmall(4, 0, 0).unaired]);
  });

  it('selectable: unaired 갈래 = screening / aired 갈래 = 내 나이대 이하 방송분', () => {
    const u: Season = { ...season0(17), episodes: [recSmall(2, 0, 0), recSmall(3, 1, 3), recSmall(4, 2, 3)] };
    const pu = planEnding(u, scenes);
    expect(pu.branch).toBe('unaired');
    expect(pu.selectable).toEqual(pu.screening);
    const a: Season = { ...season0(17), episodes: [recSmall(2, 0, 3), recSmall(3, 1, 0), recSmall(4, 2, 0)] };
    const pa = planEnding(a, scenes);
    expect(pa.branch).toBe('aired');
    expect(pa.selectable).toEqual([...recSmall(2, 0, 3).aired]);
  });

  it('편이 없으면 unaired·빈 목록, 모르는 ID 는 조용히 뺀다', () => {
    expect(planEnding(season0(34), scenes)).toEqual({ branch: 'unaired', screening: [], upcoming: [], selectable: [], smallRatio: 0 });
    const r = recSmall(4, 0, 0);
    const s: Season = { ...season0(34), episodes: [{ ...r, unaired: [...r.unaired, 'b4-s99' as SceneId] }] };
    expect(planEnding(s, scenes).screening).toEqual(r.unaired);
  });

  it('국장 수락(자극 1장 강제)을 지킨 편에서는 그 편에 작은 장면을 최대 2장만 넣을 수 있다 → 10대는 aired 불가', () => {
    // 국장 장면을 칸에 남긴 채로는 작은 장면 2장 + 국장 장면
    const s: Season = {
      ...season0(17),
      episodes: [rec(2, 0, [...smallsOf(2).slice(0, 2), day(2)[MEMO_AT]], 'accepted'), recSmall(3, 1, 3), recSmall(4, 2, 3)],
    };
    expect(planEnding(s, scenes)).toMatchObject({ branch: 'unaired', smallRatio: 0.4 });
  });

  it('국장을 수락한 뒤 국장 장면을 바꿔 빼면 수락 기록이 남지 않고, 작은 장면만 방송했으니 aired 로 간다 — 실제 조작으로', () => {
    // b2: 작은 장면 s01 넣고 s02~s04 넘김, 국장 수락(s05 들어감), s06(작은) 넣고 → 꽉 참, s07 넘김, s08(작은)을 국장 칸과 교체
    const moves: Move[] = [{ t: 'keep' }, { t: 'pass' }, { t: 'pass' }, { t: 'pass' }, { t: 'accept' }];
    let d = moves.reduce((x, m) => apply(x, m, scenes).draft, newDraft(scenes, 2, 0));
    d = apply(d, { t: 'keep' }, scenes).draft; // s06
    d = apply(d, { t: 'pass' }, scenes).draft; // s07
    const chiefSlot = d.slots.findIndex((e) => e?.byChief) as 0 | 1 | 2;
    d = apply(d, { t: 'swap', slot: chiefSlot }, scenes).draft; // s08 ↔ 국장 장면
    expect(isReady(d)).toBe(true);
    expect(d.chief).toBe('accepted');
    expect(airOrder(d).map((e) => e.sceneId)).toEqual(['b2-s01', 'b2-s06', 'b2-s08']);
    let s = finishEpisode(season0(17), d, scoreEpisode(d, scenes, 1));
    expect(s.episodes[0].chief).toBe('ignored'); // 국장 장면이 방송에 없으니 수락으로 기록하지 않는다(보너스도 없다)
    s = { ...s, episodes: [...s.episodes, recSmall(3, 1, 0), recSmall(4, 2, 0)] };
    expect(planEnding(s, scenes).branch).toBe('aired');
    expect(unairedOf(d)).toContain('b2-s05');
  });
});

describe('togglePick', () => {
  const sel = ['b4-s01', 'b4-s04', 'b4-s07', 'b4-s08'] as SceneId[];
  it('added → removed → limit(3장) → 고를 수 없는 장면은 limit', () => {
    let r = togglePick([], sel[0], sel);
    expect(r).toEqual({ picks: [sel[0]], event: 'added' });
    r = togglePick(r.picks, sel[1], sel);
    r = togglePick(r.picks, sel[2], sel);
    expect(r.picks).toEqual(sel.slice(0, 3));
    const full = togglePick(r.picks, sel[3], sel);
    expect(full).toEqual({ picks: sel.slice(0, 3), event: 'limit' });
    expect(full.picks).not.toBe(r.picks);
    expect(togglePick(r.picks, sel[1], sel)).toEqual({ picks: [sel[0], sel[2]], event: 'removed' });
    expect(togglePick([], 'b4-s02', sel)).toEqual({ picks: [], event: 'limit' });
  });
  it('입력 배열을 바꾸지 않는다', () => {
    const p = Object.freeze([sel[0]]) as SceneId[];
    expect(() => togglePick(p, sel[1], sel)).not.toThrow();
    expect(() => togglePick(p, sel[0], sel)).not.toThrow();
  });
});

describe('buildCredits · hostLine', () => {
  it('크레딧: 제목·나이·고른 순서·역할·마지막 문장', () => {
    const s: Season = { ...season0(34), nickname: '새벽', picks: ['b4-s07', 'b4-s01', 'b9-s01' as SceneId] };
    const c = buildCredits(s, 'unaired', scenes);
    expect(c).toEqual({
      show: '오늘도 방송은 나갑니다',
      heading: '34세의 미방송분',
      scenes: [
        { id: 'b4-s07', title: byId.get('b4-s07')!.title },
        { id: 'b4-s01', title: byId.get('b4-s01')!.title },
      ],
      roles: [
        { label: '출연', value: '나' },
        { label: '연출', value: '새벽' },
        { label: '편집', value: '새벽' },
        { label: '제작', value: '34년의 하루들' },
      ],
      closing: '이 방송은 아직 끝나지 않았습니다.',
    });
    const b = buildCredits({ ...s, nickname: '  ', picks: null }, 'aired', scenes);
    expect(b.heading).toBe('34세의 방송분');
    expect(b.scenes).toEqual([]);
    expect(b.roles[1].value).toBe('신입 PD');
  });

  it('hostLine: 30대 자극만 → 작은 장면 12/15', () => {
    const s = playSeason(34, 5, STRATEGIES.stimIgnore);
    expect(hostLine(s, planEnding(s, scenes), scenes)).toBe('작은 장면 남음 12 / 15 · 국장 수락 0 / 3 · 갈래 미방송분');
    const t = playSeason(17, 5, STRATEGIES.smallIgnore);
    // 10대: screening 5 + upcoming 10 을 함께 센다
    expect(hostLine(t, planEnding(t, scenes), scenes)).toBe('작은 장면 남음 3 / 15 · 국장 수락 0 / 3 · 갈래 방송분');
  });
});

describe('전략 하루 한 편 sanity', () => {
  it('playDay 는 언제나 isReady 로 끝난다', () => {
    for (const st of Object.values(STRATEGIES)) for (const b of [2, 3, 4] as PlayBand[]) for (let seed = 0; seed < 20; seed++) expect(isReady(playDay(newDraft(scenes, b, 0), st, seed))).toBe(true);
  });
  it('작은 장면만: 세 하루 모두 작은 장면 3장을 넣을 수 있다', () => {
    for (const b of [2, 3, 4] as PlayBand[]) {
      const d = playDay(newDraft(scenes, b, 0), STRATEGIES.smallIgnore, 1);
      expect(airOrder(d).map((e) => kindOf(e.sceneId))).toEqual(['small', 'small', 'small']);
    }
  });
});
