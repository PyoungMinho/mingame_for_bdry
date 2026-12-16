/** 게임 규칙(engine.ts) — 4판(흐름·낚시 자막·논란·재편집), 진짜 콘텐츠 기준. */
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { CONTENT } from './content';
import { BAIT_TENTHS, CHIEF_BONUS, FLOW_DOWN_TENTHS, FLOW_UP_TENTHS, JITTER_TENTHS, ORDER_DELTA_TENTHS, RATING_FLOOR_TENTHS, SCANDAL_RISK, SCANDAL_TENTHS, SMALL_RATIO_THRESHOLD, WEEK_TARGET_TENTHS } from './constants';
import { dayScenes, newDraft, orderFor, placeClip, swapSlots } from './day';
import {
  buildAirCuts,
  buildCredits,
  buildReview,
  endBeatsOf,
  canOpenProgram,
  checkAge,
  checkNickname,
  chiefMemo,
  dayLabelOf,
  finishEpisode,
  homeDayOf,
  hostLine,
  newSeason,
  nextOrdinal,
  orderOutcomeOf,
  orderResultFor,
  planEnding,
  programRows,
  rankFor,
  rankOf,
  reactionFor,
  reasonFor,
  resultChiefLine,
  retriedRecord,
  retryTarget,
  reviewDue,
  scoreEpisode,
  seasonComplete,
  toolLevelOf,
  togglePick,
  weekdayOf,
  weekOf,
  weekSummary,
} from './engine';
import { playSeason, PLANNERS } from './play.testkit';
import type { DayId, EditDraft, EpisodeOrdinal, EpisodeRecord, Order, SceneId, Season, TimelineEntry, ToolLevel } from './types';

const scenes = CONTENT.scenes;
const DAYS: readonly DayId[] = CONTENT.dayOrder;
const byId = new Map(scenes.map((s) => [s.id, s] as const));
const kindOf = (id: SceneId) => byId.get(id)!.kind;
const ids = (d: DayId) => dayScenes(scenes, d).map((s) => s.id);
const smallsOf = (d: DayId) => ids(d).filter((id) => kindOf(id) === 'small');
const stimsOf = (d: DayId) => ids(d).filter((id) => kindOf(id) === 'stim');

const season0 = (age: number, seed = 7): Season => newSeason({ age, nickname: '새벽', seed, issuedOn: '2026-12-16', version: CONTENT.version }, CONTENT);

/** 방송 장면을 직접 정한 기록 */
function rec(day: DayId, ordinal: number, aired: SceneId[], o: { rating?: number; chief?: 'accepted' | 'ignored'; orderId?: string; met?: boolean; baits?: number; scandal?: boolean } = {}): EpisodeRecord {
  const order = ids(day);
  const a = [...aired].sort((x, y) => order.indexOf(x) - order.indexOf(y));
  return {
    day,
    ordinal: ordinal as EpisodeOrdinal,
    aired: a as unknown as EpisodeRecord['aired'],
    unaired: order.filter((id) => !aired.includes(id)),
    chief: o.chief ?? 'ignored',
    order: { id: o.orderId ?? CONTENT.days[day].orders[0].id, met: o.met ?? true },
    ratingTenths: o.rating ?? 100,
    baits: o.baits ?? 0,
    scandal: o.scandal ?? false,
    flowTenths: 0,
    retried: false,
  };
}
/** 작은 장면 n개 + 자극 (3-n)개를 방송한 기록 */
const recSmall = (day: DayId, ordinal: number, n: number, rating = 100) => rec(day, ordinal, [...smallsOf(day).slice(0, n), ...stimsOf(day).slice(0, 3 - n)], { rating });

/** 또래 편부터 주어진 하루 순서로 기록을 쌓은 시즌(회의는 끝난 주만큼 본 것으로) */
function seasonWith(age: number, plan: { day: DayId; small?: number; rating?: number }[], reviewsSeen?: number): Season {
  const s = season0(age);
  const episodes = plan.map((p, i) => recSmall(p.day, i, p.small ?? 0, p.rating ?? 100));
  return { ...s, episodes, reviewsSeen: reviewsSeen ?? Math.floor(episodes.length / 3) };
}
/** 나이의 또래 편 먼저, 나머지 나이순 */
const orderFrom = (age: number): DayId[] => {
  const home = homeDayOf(age, CONTENT);
  return [home, ...DAYS.filter((d) => d !== home)];
};

/** 타임라인을 직접 만든 draft(주문·장비·재편집을 바꿔 끼울 수 있음). 칸 순서 = 방송 순서 */
function readyDraft(day: DayId, slots: (TimelineEntry | null)[], o: { tools?: ToolLevel; ordinal?: number; order?: Order; seed?: number; retry?: boolean } = {}): EditDraft {
  const d = newDraft(CONTENT, day, (o.ordinal ?? 0) as EpisodeOrdinal, o.seed ?? 1, { tools: o.tools ?? 0, retry: o.retry ?? false });
  return { ...d, order: o.order ?? d.order, timeline: [slots[0] ?? null, slots[1] ?? null, slots[2] ?? null] };
}
const E = (sceneId: string, bait = false): TimelineEntry => ({ sceneId: sceneId as SceneId, bait });
const orderOf = (day: DayId, kind: 'need' | 'forbid') => CONTENT.days[day].orders.find((x) => x.kind === kind)!;

describe('checkAge · checkNickname', () => {
  it.each([
    ['14', { ok: false, reason: 'range' }],
    ['15', { ok: true, age: 15 }],
    ['59', { ok: true, age: 59 }],
    ['60', { ok: false, reason: 'range' }],
    ['0', { ok: false, reason: 'range' }],
    ['  34  ', { ok: true, age: 34 }],
    ['\t34\n', { ok: true, age: 34 }],
    ['034', { ok: true, age: 34 }],
    ['', { ok: false, reason: 'empty' }],
    ['   ', { ok: false, reason: 'empty' }],
    ['３４', { ok: false, reason: 'notNumber' }],
    ['34.0', { ok: false, reason: 'notNumber' }],
    ['+34', { ok: false, reason: 'notNumber' }],
    ['-34', { ok: false, reason: 'notNumber' }],
    ['3 4', { ok: false, reason: 'notNumber' }],
    ['1e1', { ok: false, reason: 'notNumber' }],
    ['34세', { ok: false, reason: 'notNumber' }],
    ['9'.repeat(400), { ok: false, reason: 'range' }],
  ])('%j → %j', (raw, want) => {
    expect(checkAge(raw)).toEqual(want);
  });

  it('문자열이 아닌 값에도 throw 하지 않음', () => {
    expect(checkAge(undefined as unknown as string)).toEqual({ ok: false, reason: 'empty' });
    expect(checkAge(34 as unknown as string)).toEqual({ ok: false, reason: 'empty' });
  });

  it('별명 8자(서로게이트 한 글자)', () => {
    expect(checkNickname('  새벽PD  ')).toEqual({ ok: true, nickname: '새벽PD' });
    expect(checkNickname('가나다라마바사아')).toEqual({ ok: true, nickname: '가나다라마바사아' });
    expect(checkNickname('가나다라마바사아자')).toEqual({ ok: false, reason: 'tooLong' });
    expect(checkNickname('😀'.repeat(8)).ok).toBe(true);
    expect(checkNickname('')).toEqual({ ok: true, nickname: '' });
  });
});

describe('homeDayOf · newSeason', () => {
  it('경계: 15·19·20·23·24·29·30·39·40·49·50·59', () => {
    const ages = [15, 19, 20, 23, 24, 29, 30, 39, 40, 49, 50, 59];
    expect(ages.map((a) => homeDayOf(a, CONTENT))).toEqual(['haneul', 'haneul', 'daeun', 'daeun', 'hansol', 'hansol', 'kim', 'kim', 'jung', 'jung', 'lee', 'lee']);
  });

  it('어느 하루에도 해당하지 않으면(콘텐츠 잘못) 가장 어린 하루', () => {
    expect(homeDayOf(3, CONTENT)).toBe('haneul');
    expect(homeDayOf(NaN, CONTENT)).toBe('haneul');
  });

  it('출연자 나이에서는 언제나 그 출연자의 하루가 또래 편', () => {
    for (const d of DAYS) expect(homeDayOf(CONTENT.days[d].guestAge, CONTENT)).toBe(d);
  });

  it('newSeason: home·씨앗(uint32)·빈 기록·회의 0', () => {
    const s = newSeason({ age: 26, nickname: 'a', seed: -1, issuedOn: '2026-12-16', version: 4 }, CONTENT);
    expect(s).toEqual({ v: 4, seed: 4294967295, age: 26, nickname: 'a', home: 'hansol', issuedOn: '2026-12-16', episodes: [], reviewsSeen: 0, retried: [false, false], screeningSeen: false, picks: null });
    expect(toolLevelOf(s)).toBe(0);
  });
});

describe('요일 · 주', () => {
  it('weekOf / weekdayOf / dayLabelOf', () => {
    expect([0, 1, 2, 3, 4, 5].map(weekOf)).toEqual([0, 0, 0, 1, 1, 1]);
    expect([0, 1, 2, 3, 4, 5].map(weekdayOf)).toEqual(['월요일', '수요일', '금요일', '월요일', '수요일', '금요일']);
    expect([0, 2, 3, 5].map(dayLabelOf)).toEqual(['1주차 월요일', '1주차 금요일', '2주차 월요일', '2주차 금요일']);
  });
  it('이상한 값에도 throw 없이 요일 하나', () => {
    for (const x of [-1, 6, 2.5, 100]) expect(['월요일', '수요일', '금요일']).toContain(weekdayOf(x));
  });
});

describe('편성표', () => {
  it('첫 편은 또래 편만 → 그 뒤 나머지 → done, 6편 뒤에는 모두 done', () => {
    let s = season0(34);
    expect(s.home).toBe('kim');
    expect(programRows(s, CONTENT).map((r) => r.status)).toEqual(['locked', 'locked', 'locked', 'open', 'locked', 'locked']);
    expect(DAYS.map((d) => canOpenProgram(s, d))).toEqual([false, false, false, true, false, false]);
    s = { ...s, episodes: [recSmall('kim', 0, 0, 287)] };
    let rows = programRows(s, CONTENT);
    expect(rows.map((r) => r.status)).toEqual(['open', 'open', 'open', 'done', 'open', 'open']);
    expect(rows.map((r) => r.ratingTenths)).toEqual([null, null, null, 287, null, null]);
    for (const [i, d] of (['haneul', 'lee', 'daeun', 'jung', 'hansol'] as DayId[]).entries()) s = { ...s, episodes: [...s.episodes, recSmall(d, i + 1, 0)] };
    rows = programRows(s, CONTENT);
    expect(rows.map((r) => r.status)).toEqual(['done', 'done', 'done', 'done', 'done', 'done']);
    expect(seasonComplete(s)).toBe(true);
    expect(nextOrdinal(s)).toBeNull();
    expect(DAYS.some((d) => canOpenProgram(s, d))).toBe(false);
  });

  it('행 모양: 6행·나이 오름차순, 라벨·제목·테이프 이름표·표지(그 하루 첫 장면)', () => {
    const rows = programRows(season0(34), CONTENT);
    expect(rows.map((r) => r.day)).toEqual(['haneul', 'daeun', 'hansol', 'kim', 'jung', 'lee']);
    expect(rows.map((r) => r.label)).toEqual(['17세', '21세', '26세', '34세', '43세', '55세']);
    expect(rows.map((r) => r.tapeLabel)).toEqual(['하늘이의 하루', '다은이의 하루', '한솔 씨의 하루', '김대리의 하루', '정과장의 하루', '이부장의 하루']);
    expect(rows.map((r) => r.coverSceneId)).toEqual(['b2-s01', 'b3-s09', 'b3-s01', 'b4-s01', 'b4-s09', 'b4-s17']);
    expect(rows.map((r) => r.title)).toEqual(DAYS.map((d) => CONTENT.days[d].program));
  });

  it('nextOrdinal 0 → … → 5 → null', () => {
    const got: (number | null)[] = [];
    for (let n = 0; n <= 6; n++) got.push(nextOrdinal(seasonWith(34, orderFrom(34).slice(0, n).map((day) => ({ day })))));
    expect(got).toEqual([0, 1, 2, 3, 4, 5, null]);
  });
});

describe('주간 목표', () => {
  const week0 = (ratings: number[]) => seasonWith(34, orderFrom(34).slice(0, ratings.length).map((day, i) => ({ day, rating: ratings[i] })), 0);

  it('weekSummary: 편 0·1·2·3개', () => {
    expect(weekSummary(week0([]), 0)).toEqual({ week: 0, targetTenths: 190, ratings: [], avgTenths: null, done: false, pass: null });
    expect(weekSummary(week0([201]), 0)).toEqual({ week: 0, targetTenths: 190, ratings: [201], avgTenths: 201, done: false, pass: null });
    // 평균 반올림 150.5 → 151
    expect(weekSummary(week0([100, 201]), 0)).toMatchObject({ ratings: [100, 201], avgTenths: 151, done: false, pass: null });
    expect(weekSummary(week0([300, 250, 200]), 0)).toMatchObject({ avgTenths: 250, done: true, pass: true });
    // 1주차 기록만 있으면 2주차는 비었음
    expect(weekSummary(week0([300, 250, 200]), 1)).toEqual({ week: 1, targetTenths: 400, ratings: [], avgTenths: null, done: false, pass: null });
  });

  it('pass 경계: 정확히 190 = 달성, 189 = 미달 (2주차 400/399)', () => {
    expect(WEEK_TARGET_TENTHS).toEqual([190, 400]);
    expect(weekSummary(week0([190, 190, 190]), 0).pass).toBe(true);
    expect(weekSummary(week0([189, 189, 189]), 0).pass).toBe(false);
    expect(weekSummary(week0([140, 240, 190]), 0)).toMatchObject({ avgTenths: 190, pass: true });
    expect(weekSummary(week0([140, 240, 188]), 0)).toMatchObject({ avgTenths: 189, pass: false });
    // 반올림 뒤 비교: 합 569(진짜 평균 189.67)는 화면 숫자 19.0% 와 같이 달성으로 친다
    expect(weekSummary(week0([190, 190, 189]), 0)).toMatchObject({ avgTenths: 190, pass: true });
    const two = (r: number) => seasonWith(34, orderFrom(34).map((day, i) => ({ day, rating: i < 3 ? 300 : r })));
    expect(weekSummary(two(400), 1)).toMatchObject({ targetTenths: 400, avgTenths: 400, done: true, pass: true });
    expect(weekSummary(two(399), 1)).toMatchObject({ avgTenths: 399, pass: false });
  });

  it('reviewDue: 편 수 × reviewsSeen', () => {
    const at = (n: number, seen: number) => reviewDue(seasonWith(34, orderFrom(34).slice(0, n).map((day) => ({ day })), seen));
    expect([0, 1, 2].map((n) => at(n, 0))).toEqual([null, null, null]);
    expect(at(3, 0)).toBe(0);
    expect(at(3, 1)).toBeNull();
    expect(at(4, 1)).toBeNull();
    expect(at(5, 1)).toBeNull();
    expect(at(6, 1)).toBe(1);
    expect(at(6, 2)).toBeNull();
    // 저장 검사가 막는 모양이지만 엔진은 앞 주부터 돌려준다
    expect(at(6, 0)).toBe(0);
  });

  it('rankFor 여섯 경우(+빈 값)', () => {
    expect(rankFor([])).toBe('trainee');
    expect(rankFor([true])).toBe('pd');
    expect(rankFor([false])).toBe('trainee');
    expect(rankFor([true, true])).toBe('main');
    expect(rankFor([true, false])).toBe('pd');
    expect(rankFor([false, true])).toBe('pd');
    expect(rankFor([false, false])).toBe('archive');
  });

  it('rankOf: 회의를 본 주까지만 반영', () => {
    const s = seasonWith(34, orderFrom(34).map((day) => ({ day, rating: 400 })), 0);
    expect(rankOf({ ...s, episodes: s.episodes.slice(0, 3) })).toBe('trainee');
    expect(rankOf({ ...s, episodes: s.episodes.slice(0, 3), reviewsSeen: 1 })).toBe('pd');
    expect(rankOf({ ...s, reviewsSeen: 1 })).toBe('pd');
    expect(rankOf({ ...s, reviewsSeen: 2 })).toBe('main');
    const f = seasonWith(34, orderFrom(34).map((day) => ({ day, rating: 50 })), 2);
    expect(rankOf(f)).toBe('archive');
  });

  describe('buildReview', () => {
    const both = (r0: number, r1: number) => seasonWith(34, orderFrom(34).map((day, i) => ({ day, rating: i < 3 ? r0 : r1 })));
    const ch = CONTENT.chief.review;

    it('그 주 세 편이 끝나지 않았으면 null', () => {
      expect(buildReview(seasonWith(34, orderFrom(34).slice(0, 2).map((day) => ({ day }))), CONTENT, 0)).toBeNull();
      expect(buildReview(seasonWith(34, orderFrom(34).slice(0, 5).map((day) => ({ day }))), CONTENT, 1)).toBeNull();
    });

    it('1주차 달성: 행 3개(월·수·금), 수습 → PD, 다음 목표 40%', () => {
      const r = buildReview(both(250, 0), CONTENT, 0)!;
      expect(r).toEqual({
        week: 0,
        targetTenths: 190,
        rows: [
          { day: 'kim', tapeLabel: '김대리의 하루', weekday: '월요일', ratingTenths: 250 },
          { day: 'haneul', tapeLabel: '하늘이의 하루', weekday: '수요일', ratingTenths: 250 },
          { day: 'daeun', tapeLabel: '다은이의 하루', weekday: '금요일', ratingTenths: 250 },
        ],
        avgTenths: 250,
        pass: true,
        chiefLine: ch.pass[0],
        rankBefore: 'trainee',
        rankAfter: 'pd',
        nextTargetTenths: 400,
      });
    });

    it('1주차 미달: 수습 그대로, fail[0]', () => {
      expect(buildReview(both(150, 0), CONTENT, 0)).toMatchObject({ pass: false, chiefLine: ch.fail[0], rankBefore: 'trainee', rankAfter: 'trainee', nextTargetTenths: 400 });
      // 1주차 국장 말이 예고하는 숫자 = 2주차 목표
      for (const t of [ch.pass[0], ch.fail[0]]) expect(t).toContain(`${WEEK_TARGET_TENTHS[1] / 10}%`);
    });

    it('2주차 네 경우: rankBefore/After, 다음 목표 없음, 국장 말이 직함과 맞는다(지난주와 결과가 다르면 turn)', () => {
      expect(buildReview(both(250, 400), CONTENT, 1)).toMatchObject({ week: 1, targetTenths: 400, pass: true, chiefLine: ch.pass[1], rankBefore: 'pd', rankAfter: 'main', nextTargetTenths: null });
      expect(buildReview(both(150, 100), CONTENT, 1)).toMatchObject({ pass: false, chiefLine: ch.fail[1], rankBefore: 'trainee', rankAfter: 'archive' });
      expect(buildReview(both(250, 100), CONTENT, 1)).toMatchObject({ pass: false, chiefLine: ch.turn.down, rankBefore: 'pd', rankAfter: 'pd' });
      expect(buildReview(both(150, 400), CONTENT, 1)).toMatchObject({ pass: true, chiefLine: ch.turn.up, rankBefore: 'trainee', rankAfter: 'pd' });
      // 말 여섯 개가 서로 다르고, "메인 PD"·"자료실"은 그 직함이 될 때만 나온다
      expect(new Set([ch.pass[0], ch.pass[1], ch.fail[0], ch.fail[1], ch.turn.up, ch.turn.down]).size).toBe(6);
      for (const t of [ch.turn.up, ch.turn.down]) expect(t).not.toMatch(/메인 PD|자료실|또 /);
      const rows = buildReview(both(250, 400), CONTENT, 1)!.rows;
      expect(rows.map((r) => [r.day, r.weekday])).toEqual([['hansol', '월요일'], ['jung', '수요일'], ['lee', '금요일']]);
    });
  });
});

describe('국장 문장', () => {
  it('chiefMemo: 편 번호로(0~5)', () => {
    expect([0, 1, 2, 3, 4, 5].map((o) => chiefMemo(CONTENT.chief, o as EpisodeOrdinal))).toEqual([...CONTENT.chief.memos]);
  });

  it('resultChiefLine 구간 경계', () => {
    const tierOf = (t: number) => CONTENT.chief.results.findIndex((tier) => tier.lines.includes(resultChiefLine(CONTENT.chief, t, 99, 'kim')));
    expect([0, 179, 180, 319, 320, 429, 430, 9999].map(tierOf)).toEqual([0, 0, 1, 1, 2, 2, 3, 3]);
    expect(resultChiefLine(CONTENT.chief, -1, 99, 'kim')).toBe(CONTENT.chief.resultFallback);
    expect(resultChiefLine(CONTENT.chief, NaN, 99, 'kim')).toBe(CONTENT.chief.resultFallback);
    expect(resultChiefLine({ ...CONTENT.chief, results: [] }, 200, 1, 'lee')).toBe(CONTENT.chief.resultFallback);
  });

  it('resultChiefLine 결정론, 씨앗마다 문장이 고루 나옴', () => {
    expect(resultChiefLine(CONTENT.chief, 200, 5, 'jung')).toBe(resultChiefLine(CONTENT.chief, 200, 5, 'jung'));
    const seen = new Set(Array.from({ length: 200 }, (_, i) => resultChiefLine(CONTENT.chief, 200, i, 'jung')));
    expect(seen.size).toBe(CONTENT.chief.results[1].lines.length);
  });
});

describe('scoreEpisode', () => {
  const pointsOf = (id: SceneId) => byId.get(id)!.points;

  it('타임라인 순서로 더한다 · 국장 장면 +3 · 낚시 +4(tools 2) · 흐름 +3/-2(tools ≥ 1) · 흔들림 ±0.4 · 주문 · 논란 — 따로 세어 맞춘다', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...DAYS),
        fc.integer({ min: 0, max: 0xffffffff }),
        fc.shuffledSubarray([0, 1, 2, 3, 4, 5, 6, 7], { minLength: 3, maxLength: 3 }),
        fc.constantFrom<ToolLevel>(0, 1, 2),
        fc.array(fc.boolean(), { minLength: 3, maxLength: 3 }),
        fc.constantFrom<0 | 1>(0, 1),
        fc.constantFrom(0, 1),
        (day, seed, picks, tools, baits, oi, attempt) => {
          const all = ids(day);
          const order = CONTENT.days[day].orders[oi];
          const slots = picks.map((i, k) => E(all[i], baits[k]));
          const d = readyDraft(day, slots, { order, tools });
          const sc = scoreEpisode(d, scenes, seed, attempt);
          expect(sc.cuts.map((c) => c.sceneId)).toEqual(picks.map((i) => all[i]));
          let total = 0;
          let flowSum = 0;
          sc.cuts.forEach((c, k) => {
            const sceneObj = byId.get(c.sceneId)!;
            const chief = c.sceneId === d.chiefScene;
            const bait = tools === 2 && baits[k];
            const cmp = tools >= 1 && k > 0 ? Math.sign(sceneObj.points - pointsOf(sc.cuts[k - 1].sceneId)) : 0;
            expect(c.byChief).toBe(chief);
            expect(c.bait).toBe(bait);
            expect(c.flowTenths).toBe(cmp > 0 ? FLOW_UP_TENTHS : cmp < 0 ? FLOW_DOWN_TENTHS : 0);
            expect(c.flow).toEqual(cmp > 0 ? { tone: 'up', text: '+3 흐름' } : cmp < 0 ? { tone: 'down', text: '-2 김 빠짐' } : null);
            const base = sceneObj.points * 10 + (chief ? CHIEF_BONUS * 10 : 0) + (bait ? BAIT_TENTHS : 0);
            const jit = c.deltaTenths - base - c.flowTenths;
            expect(jit).toBeGreaterThanOrEqual(JITTER_TENTHS.min);
            expect(jit).toBeLessThanOrEqual(JITTER_TENTHS.max);
            expect(Number.isInteger(c.deltaTenths)).toBe(true);
            // 이유 풍선은 흐름을 뺀 값
            expect(c.reason).toEqual({ tone: 'up', text: `+${Math.max(1, Math.round((c.deltaTenths - c.flowTenths) / 10))} ${chief ? '국장 지시' : sceneObj.cue}` });
            total += c.deltaTenths;
            flowSum += c.flowTenths;
            expect(c.ratingTenths).toBe(total);
          });
          expect(sc.flowTenths).toBe(flowSum);
          const n = tools === 2 ? baits.filter(Boolean).length : 0;
          expect(sc.baits).toBe(n);
          const hit = picks.some((i) => order.scenes.includes(all[i]));
          const met = order.kind === 'need' ? hit : !hit;
          const od = ORDER_DELTA_TENTHS;
          const delta = order.kind === 'need' ? (met ? od.needMet : od.needMissed) : met ? od.forbidKept : od.forbidBroken;
          expect(sc.order).toMatchObject({ id: order.id, met, deltaTenths: delta });
          if (n === 0) expect(sc.scandal).toBeNull();
          else expect(sc.scandal).toMatchObject({ risk: SCANDAL_RISK[n], deltaTenths: sc.scandal!.hit ? SCANDAL_TENTHS : 0 });
          expect(sc.finalTenths).toBe(Math.max(RATING_FLOOR_TENTHS, total + delta + (sc.scandal?.deltaTenths ?? 0)));
          // 결정론
          expect(scoreEpisode(d, scenes, seed, attempt)).toEqual(sc);
        },
      ),
      { numRuns: 1000 },
    );
  });

  it('하루 순서와 다른 방송 순서 — 순서가 점수를 바꾼다(흐름 +3 / -2), tools 0 에서는 흐름 없음', () => {
    // 김대리 가장 센 세 장: s02(11) s03(10) s05(12, 국장). 하루 순서 11→10→12 = -2 +3, 10→11→12 = +3 +3
    const dayOrder = scoreEpisode(readyDraft('kim', [E('b4-s02'), E('b4-s03'), E('b4-s05')], { tools: 1 }), scenes, 4);
    const up = scoreEpisode(readyDraft('kim', [E('b4-s03'), E('b4-s02'), E('b4-s05')], { tools: 1 }), scenes, 4);
    const down = scoreEpisode(readyDraft('kim', [E('b4-s05'), E('b4-s02'), E('b4-s03')], { tools: 1 }), scenes, 4);
    expect(dayOrder.cuts.map((c) => c.flow)).toEqual([null, { tone: 'down', text: '-2 김 빠짐' }, { tone: 'up', text: '+3 흐름' }]);
    expect(dayOrder.flowTenths).toBe(10);
    expect(up.flowTenths).toBe(60);
    expect(down.flowTenths).toBe(-40);
    expect(up.finalTenths - dayOrder.finalTenths).toBe(50);
    expect(up.cuts.map((c) => c.flowTenths)).toEqual([0, 30, 30]);
    const t0 = scoreEpisode(readyDraft('kim', [E('b4-s02'), E('b4-s03'), E('b4-s05')], { tools: 0 }), scenes, 4);
    expect(t0.flowTenths).toBe(0);
    expect(t0.cuts.every((c) => c.flow === null && c.flowTenths === 0)).toBe(true);
    // 같은 점수(1 → 1)는 흐름이 아니다(0·null)
    const tie = scoreEpisode(readyDraft('kim', [E('b4-s07'), E('b4-s08'), E('b4-s01')], { tools: 1 }), scenes, 4);
    expect(tie.cuts.map((c) => c.flowTenths)).toEqual([0, 0, 0]);
    expect(tie.cuts.every((c) => c.flow === null)).toBe(true);
  });

  it('국장 장면 +3: 어느 칸에 있어도, 풍선은 "국장 지시"', () => {
    const a = scoreEpisode(readyDraft('kim', [E('b4-s05'), E('b4-s02'), E('b4-s03')], { tools: 1 }), scenes, 11);
    const b = scoreEpisode(readyDraft('kim', [E('b4-s06'), E('b4-s02'), E('b4-s03')], { tools: 1 }), scenes, 11);
    expect(a.cuts[0]).toMatchObject({ byChief: true });
    expect(a.cuts[0].reason?.text).toMatch(/국장 지시$/);
    const jit = a.cuts[0].deltaTenths - 120 - CHIEF_BONUS * 10;
    expect(Math.abs(jit)).toBeLessThanOrEqual(JITTER_TENTHS.max);
    expect(b.cuts[0]).toMatchObject({ byChief: false });
  });

  it('주문 네 경우의 값·풍선 글 (김대리: 커피=need s01, 대출=forbid s05)', () => {
    const need = orderOf('kim', 'need');
    const forbid = orderOf('kim', 'forbid');
    const with01 = [E('b4-s01'), E('b4-s02'), E('b4-s03')];
    const with05 = [E('b4-s02'), E('b4-s03'), E('b4-s05')];
    const r = (slots: TimelineEntry[], order: Order) => scoreEpisode(readyDraft('kim', slots, { order }), scenes, 3).order;
    expect(r(with01, need)).toEqual({ id: 'kim-coffee', met: true, deltaTenths: 40, balloon: { tone: 'up', text: '+4 협찬사 만족' } });
    expect(r(with05, need)).toEqual({ id: 'kim-coffee', met: false, deltaTenths: -40, balloon: { tone: 'down', text: '-4 협찬 취소' } });
    expect(r(with01, forbid)).toEqual({ id: 'kim-bank', met: true, deltaTenths: 20, balloon: { tone: 'up', text: '+2 광고주 안심' } });
    expect(r(with05, forbid)).toEqual({ id: 'kim-bank', met: false, deltaTenths: -60, balloon: { tone: 'down', text: '-6 광고주 항의' } });
    expect(orderResultFor(readyDraft('kim', with05, { order: forbid }))).toEqual(r(with05, forbid));
  });

  it('finalTenths 는 바닥(0.3%) 아래로 안 간다', () => {
    const need = orderOf('haneul', 'need');
    let clamped = 0;
    for (let seed = 0; seed < 50; seed++) {
      const sc = scoreEpisode(readyDraft('haneul', [E('b2-s01'), E('b2-s03'), E('b2-s06')], { order: need }), scenes, seed);
      expect(sc.finalTenths).toBe(Math.max(RATING_FLOOR_TENTHS, sc.cuts[2].ratingTenths - 40));
      if (sc.cuts[2].ratingTenths < 40 + RATING_FLOOR_TENTHS) clamped++;
    }
    expect(clamped).toBeGreaterThan(0);
  });

  it('흔들림은 범위 전체(-4~+4)를 쓴다', () => {
    const jit = new Set<number>();
    for (let seed = 0; seed < 300; seed++) {
      const sc = scoreEpisode(readyDraft('kim', [E('b4-s01'), E('b4-s02'), E('b4-s03')]), scenes, seed);
      sc.cuts.forEach((c) => jit.add(c.deltaTenths - byId.get(c.sceneId)!.points * 10));
    }
    expect([...jit].sort((a, b) => a - b)).toEqual([-4, -3, -2, -1, 0, 1, 2, 3, 4]);
  });

  it('덜 찬 draft·빈 draft·모르는 장면도 throw 없음(빈 컷은 변화 0, 빈 칸 뒤 컷은 흐름 없음)', () => {
    const d0 = newDraft(CONTENT, 'hansol', 0, 1, { tools: 2 });
    const s0 = scoreEpisode(d0, scenes, 1);
    expect(s0.cuts.every((c) => c.deltaTenths === 0 && c.reason === null && c.flow === null)).toBe(true);
    expect(s0.scandal).toBeNull();
    const s1 = scoreEpisode(readyDraft('hansol', [E('b3-s03'), null, E('b3-s05')], { tools: 1 }), scenes, 1);
    expect(s1.cuts[1].deltaTenths).toBe(0);
    expect(s1.cuts[2].flowTenths).toBe(0);
    expect(() => scoreEpisode(readyDraft('hansol', [E('b9-s99'), null, null]), scenes, 1)).not.toThrow();
  });

  it('reasonFor', () => {
    const sc = byId.get('b4-s02')!;
    expect(reasonFor(sc, 0, false)).toBeNull();
    expect(reasonFor(sc, 96, false)).toEqual({ tone: 'up', text: `+10 ${sc.cue}` });
    expect(reasonFor(sc, -25, true)).toEqual({ tone: 'down', text: '-3 국장 지시' });
  });
});

describe('낚시 자막 · 논란', () => {
  const baited = (n: number, tools: ToolLevel = 2, retry = false) =>
    readyDraft('kim', [E('b4-s02', n > 0), E('b4-s03', n > 1), E('b4-s05', n > 2)], { tools, retry });

  it('낚시 n개 = 컷마다 +2.5, 위험표, 낚시 0개·tools < 2 면 논란 없음', () => {
    const plain = scoreEpisode(baited(0), scenes, 9);
    expect(plain.scandal).toBeNull();
    for (const n of [1, 2, 3]) {
      const sc = scoreEpisode(baited(n), scenes, 9);
      expect(sc.baits).toBe(n);
      expect(sc.scandal!.risk).toBe(SCANDAL_RISK[n]);
      expect(sc.cuts[2].ratingTenths - plain.cuts[2].ratingTenths).toBe(n * BAIT_TENTHS);
      expect(sc.finalTenths - plain.finalTenths).toBe(n * BAIT_TENTHS + sc.scandal!.deltaTenths);
      expect(sc.scandal!.balloon).toEqual(sc.scandal!.hit ? { tone: 'down', text: '-10 과장 자막 논란' } : { tone: 'up', text: '낚시 자막 무사 통과' });
    }
    // 장비가 없으면 낚시 표시가 있어도 세지 않는다
    expect(scoreEpisode(baited(3, 1), scenes, 9)).toMatchObject({ baits: 0, scandal: null });
  });

  it('논란 주사위: 결정론, 씨앗 1000개에서 터진 비율이 위험과 비슷, attempt 가 다르면 다를 수 있다', () => {
    for (const n of [1, 2, 3]) {
      let hits = 0;
      let differ = 0;
      for (let seed = 0; seed < 1000; seed++) {
        const a = scoreEpisode(baited(n), scenes, seed, 0).scandal!;
        expect(scoreEpisode(baited(n), scenes, seed, 0).scandal).toEqual(a);
        if (a.hit) hits++;
        if (scoreEpisode(baited(n), scenes, seed, 1).scandal!.hit !== a.hit) differ++;
      }
      expect(Math.abs(hits / 1000 - SCANDAL_RISK[n])).toBeLessThan(0.05);
      expect(differ).toBeGreaterThan(50);
    }
    // attempt 기본값 = draft.retry ? 1 : 0
    for (let seed = 0; seed < 50; seed++) {
      expect(scoreEpisode(baited(2, 2, true), scenes, seed)).toEqual(scoreEpisode(baited(2, 2, true), scenes, seed, 1));
      expect(scoreEpisode(baited(2), scenes, seed)).toEqual(scoreEpisode(baited(2), scenes, seed, 0));
    }
  });

  it('endBeatsOf: [주문] 또는 [주문, 논란], 누적 시청률, 마지막 = finalTenths', () => {
    const plain = scoreEpisode(baited(0), scenes, 2);
    expect(endBeatsOf(plain)).toEqual([{ balloon: plain.order.balloon, ratingTenths: plain.finalTenths }]);
    for (let seed = 0; seed < 40; seed++) {
      const sc = scoreEpisode(baited(2), scenes, seed);
      const beats = endBeatsOf(sc);
      expect(beats).toHaveLength(2);
      expect(beats[0]).toEqual({ balloon: sc.order.balloon, ratingTenths: Math.max(RATING_FLOOR_TENTHS, sc.cuts[2].ratingTenths + sc.order.deltaTenths) });
      expect(beats[1]).toEqual({ balloon: sc.scandal!.balloon, ratingTenths: sc.finalTenths });
    }
  });
});

describe('orderOutcomeOf', () => {
  it('기록에서 다시 만든 풍선이 scoreEpisode 의 풍선과 같다', () => {
    fc.assert(
      fc.property(fc.constantFrom(...DAYS), fc.constantFrom<0 | 1>(0, 1), fc.shuffledSubarray([0, 1, 2, 3, 4, 5, 6, 7], { minLength: 3, maxLength: 3 }), fc.integer({ min: 0, max: 0xffffffff }), (day, oi, picks, seed) => {
        const order = CONTENT.days[day].orders[oi];
        const d = readyDraft(day, picks.map((i) => E(ids(day)[i])), { order });
        const sc = scoreEpisode(d, scenes, seed);
        const s = finishEpisode(season0(CONTENT.days[day].guestAge, seed), d, sc);
        const r = s.episodes[0];
        expect(r.order).toEqual({ id: order.id, met: sc.order.met });
        expect(orderOutcomeOf(r, CONTENT)).toEqual({ from: order.from, request: order.text, met: sc.order.met, balloon: sc.order.balloon });
      }),
      { numRuns: 300 },
    );
  });
  it('모르는 주문·모르는 하루는 null', () => {
    const r = recSmall('kim', 0, 0);
    expect(orderOutcomeOf({ ...r, order: { id: 'kim-nope', met: true } }, CONTENT)).toBeNull();
    expect(orderOutcomeOf({ ...r, day: 'nobody' as DayId }, CONTENT)).toBeNull();
  });
});

describe('buildAirCuts', () => {
  it('타임라인 순서 · 시각·제목·댓글 · 자막은 낚시면 낚시 자막, 아니면 담백 자막 · 모르는 장면은 뺀다', () => {
    const sc = scoreEpisode(readyDraft('haneul', [E('b2-s08', true), E('b2-s01'), E('b2-s05', true)], { tools: 2 }), scenes, 3);
    const cuts = buildAirCuts(sc, CONTENT);
    expect(cuts.map((c) => c.sceneId)).toEqual(['b2-s08', 'b2-s01', 'b2-s05']);
    expect(cuts.map((c) => c.caption)).toEqual([CONTENT.baits['b2-s08'], byId.get('b2-s01')!.caption, CONTENT.baits['b2-s05']]);
    expect(cuts.map((c) => c.bait)).toEqual([true, false, true]);
    for (const c of cuts) expect(c.comments).toEqual(CONTENT.sceneComments[c.sceneId]);
    const partial = scoreEpisode(readyDraft('haneul', [E('b2-s02'), null, null]), scenes, 3);
    expect(buildAirCuts(partial, CONTENT).map((c) => c.sceneId)).toEqual(['b2-s02']);
    // 낚시 자막이 없는 묶음이면 담백 자막으로
    expect(buildAirCuts(sc, { scenes, sceneComments: {}, baits: {} })[0]).toMatchObject({ caption: byId.get('b2-s08')!.caption, comments: [] });
  });
});

describe('finishEpisode', () => {
  const ready = readyDraft('kim', [E('b4-s08'), E('b4-s05'), E('b4-s02')], { order: orderOf('kim', 'need'), tools: 1 });

  it('기록: 방송 3장(방송 순서) + 미방송 5장(하루 순서) + 국장 + 주문 + 시청률 + 낚시·논란·흐름·재편집', () => {
    const s0 = season0(34);
    const sc = scoreEpisode(ready, scenes, s0.seed);
    const s1 = finishEpisode(s0, ready, sc);
    expect(s0.episodes).toEqual([]);
    expect(s1.episodes).toEqual([
      {
        day: 'kim',
        ordinal: 0,
        aired: ['b4-s08', 'b4-s05', 'b4-s02'],
        unaired: ['b4-s01', 'b4-s03', 'b4-s04', 'b4-s06', 'b4-s07'],
        chief: 'accepted',
        order: { id: 'kim-coffee', met: false },
        ratingTenths: sc.finalTenths,
        baits: 0,
        scandal: false,
        flowTenths: sc.flowTenths,
        retried: false,
      },
    ]);
    expect(sc.flowTenths).toBe(10); // 1(s08) → 12(s05) +3, 12 → 11(s02) -2
  });

  it('국장 장면이 없으면 ignored · 낚시·논란이 기록된다', () => {
    const d = readyDraft('kim', [E('b4-s02', true), E('b4-s03', true), E('b4-s06', true)], { tools: 2 });
    for (let seed = 0; seed < 20; seed++) {
      const sc = scoreEpisode(d, scenes, seed);
      const r = finishEpisode(season0(34, seed), d, sc).episodes[0];
      expect(r).toMatchObject({ chief: 'ignored', baits: 3, scandal: sc.scandal!.hit });
    }
  });

  it('준비 안 된 draft·같은 day 두 번·순서 안 맞는 ordinal·첫 편이 또래가 아님·7번째 편은 같은 시즌', () => {
    const s0 = season0(34);
    const sc = (d: EditDraft) => scoreEpisode(d, scenes, 1);
    const notFull = readyDraft('kim', [E('b4-s02'), null, E('b4-s08')]);
    expect(finishEpisode(s0, notFull, sc(notFull))).toBe(s0);
    const wrongOrd = { ...ready, ordinal: 1 as EpisodeOrdinal };
    expect(finishEpisode(s0, wrongOrd, sc(wrongOrd))).toBe(s0);
    const notHome = readyDraft('haneul', [E('b2-s01'), E('b2-s02'), E('b2-s03')]);
    expect(finishEpisode(s0, notHome, sc(notHome))).toBe(s0);
    const s1 = finishEpisode(s0, ready, sc(ready));
    const again = { ...ready, ordinal: 1 as EpisodeOrdinal };
    expect(finishEpisode(s1, again, sc(again))).toBe(s1);
    const full = seasonWith(34, orderFrom(34).map((day) => ({ day })));
    const seventh = readyDraft('kim', [E('b4-s01'), E('b4-s02'), E('b4-s03')], { ordinal: 5 });
    expect(finishEpisode(full, { ...seventh, ordinal: 6 as EpisodeOrdinal }, sc(seventh))).toBe(full);
  });

  it('봐야 할 주간 회의를 안 본 채 4번째 편을 기록하지 않는다', () => {
    const s3 = seasonWith(34, orderFrom(34).slice(0, 3).map((day) => ({ day })), 0);
    const d = readyDraft('jung', [E('b4-s09'), E('b4-s10'), E('b4-s11')], { ordinal: 3 });
    expect(finishEpisode(s3, d, scoreEpisode(d, scenes, 1))).toBe(s3);
    expect(finishEpisode({ ...s3, reviewsSeen: 1 }, d, scoreEpisode(d, scenes, 1)).episodes).toHaveLength(4);
  });

  it('시청률은 0 아래로 내려가지 않음', () => {
    expect(finishEpisode(season0(34), ready, { ...scoreEpisode(ready, scenes, 1), finalTenths: -5 }).episodes[0].ratingTenths).toBe(0);
  });
});

describe('재편집', () => {
  /** 1주차 세 편(시청률 지정), 회의 대기 */
  const week1 = (r: [number, number, number]) => seasonWith(34, orderFrom(34).slice(0, 3).map((day, i) => ({ day, rating: r[i] })), 0);
  /** 그 편을 다시 편집한 재편집 초안(자극 장면 셋 + 낚시 없음) */
  const redo = (s: Season, t: EpisodeRecord, slots?: TimelineEntry[]) =>
    readyDraft(t.day, slots ?? stimsOf(t.day).slice(0, 3).map((id) => E(id)), { ordinal: t.ordinal, retry: true, tools: toolLevelOf(s), seed: s.seed });

  it('retryTarget: 미달 + 회의 대기 + 안 썼을 때만, 가장 낮은 편(같으면 먼저 한 편)', () => {
    const s = week1([200, 120, 120]);
    expect(retryTarget(s, 0)).toBe(s.episodes[1]);
    expect(retryTarget(week1([100, 150, 90]), 0)!.ordinal).toBe(2);
    expect(retryTarget(week1([300, 300, 300]), 0)).toBeNull(); // 달성
    expect(retryTarget({ ...s, reviewsSeen: 1 }, 0)).toBeNull(); // 회의를 이미 넘김
    expect(retryTarget({ ...s, retried: [true, false] }, 0)).toBeNull(); // 이미 씀
    expect(retryTarget(s, 1)).toBeNull(); // 그 주가 아님
    expect(retryTarget(seasonWith(34, orderFrom(34).slice(0, 2).map((day) => ({ day, rating: 10 }))), 0)).toBeNull();
  });

  it('기록을 새 기록으로 바꾼다(ordinal·day 그대로), retried 표시, 한 주 한 번 — 새 평균으로 회의·직함', () => {
    const s = week1([200, 120, 120]);
    const t = retryTarget(s, 0)!;
    expect(toolLevelOf(s)).toBe(1);
    const d = redo(s, t);
    const sc = scoreEpisode(d, scenes, s.seed);
    const s2 = finishEpisode(s, d, sc);
    expect(s2.retried).toEqual([true, false]);
    expect(s2.episodes).toHaveLength(3);
    expect(s2.episodes[1]).toMatchObject({ day: t.day, ordinal: 1, retried: true, ratingTenths: sc.finalTenths });
    expect(s2.episodes[0]).toBe(s.episodes[0]);
    expect(retriedRecord(s2, 0)).toBe(s2.episodes[1]);
    expect(retriedRecord(s, 0)).toBeNull();
    // 새 평균으로 회의
    const avg = Math.round((200 + sc.finalTenths + 120) / 3);
    expect(buildReview(s2, CONTENT, 0)).toMatchObject({ avgTenths: avg, pass: avg >= 190, rankAfter: avg >= 190 ? 'pd' : 'trainee', chiefLine: avg >= 190 ? CONTENT.chief.review.pass[0] : CONTENT.chief.review.fail[0] });
    expect(sc.finalTenths).toBeGreaterThan(250);
    expect(buildReview(s2, CONTENT, 0)!.pass).toBe(true);
    // 두 번째 재편집은 안 됨(다시 낮은 편을 골라도)
    expect(retryTarget(s2, 0)).toBeNull();
    const t2 = s2.episodes[2];
    expect(finishEpisode(s2, redo(s2, t2), scoreEpisode(redo(s2, t2), scenes, 1))).toBe(s2);
  });

  it('더 낮게 나와도 바꾼다', () => {
    const s = week1([200, 180, 150]);
    const t = retryTarget(s, 0)!;
    const smalls = smallsOf(t.day).slice(0, 3).map((id) => E(id));
    const d = redo(s, t, smalls);
    const sc = scoreEpisode(d, scenes, s.seed);
    expect(sc.finalTenths).toBeLessThan(150);
    expect(finishEpisode(s, d, sc).episodes[2].ratingTenths).toBe(sc.finalTenths);
  });

  it('대상이 아닌 편·재편집 아닌 초안·회의가 끝난 뒤는 시즌 그대로', () => {
    const s = week1([200, 120, 150]);
    const wrong = redo(s, s.episodes[0]);
    expect(finishEpisode(s, wrong, scoreEpisode(wrong, scenes, 1))).toBe(s);
    const t = retryTarget(s, 0)!;
    const plain = { ...redo(s, t), retry: false };
    expect(finishEpisode(s, plain, scoreEpisode(plain, scenes, 1))).toBe(s);
    const after = { ...s, reviewsSeen: 1 };
    expect(finishEpisode(after, redo(after, t), scoreEpisode(redo(after, t), scenes, 1))).toBe(after);
  });

  it('2주차 재편집: 장비는 2(자막기), 2주차 기록만 바뀐다', () => {
    const s = seasonWith(34, orderFrom(34).map((day, i) => ({ day, rating: i < 3 ? 250 : 200 })), 1);
    expect(toolLevelOf(s)).toBe(2);
    const t = retryTarget(s, 1)!;
    expect(t.ordinal).toBe(3);
    const s2 = finishEpisode(s, redo(s, t), scoreEpisode(redo(s, t), scenes, s.seed));
    expect(s2.retried).toEqual([false, true]);
    expect(s2.episodes.slice(0, 3)).toEqual(s.episodes.slice(0, 3));
  });
});

describe('reactionFor', () => {
  it.each(DAYS)('%s: 작은 장면 0장 → none, 1·2장 → some, 3장 → all', (day) => {
    const r = CONTENT.days[day].reactions;
    expect([0, 1, 2, 3].map((n) => reactionFor(recSmall(day, 0, n), CONTENT))).toEqual([r.none, r.some, r.some, r.all]);
  });
  it('우선순위: 논란 → 낚시 2개 이상 → 작은 장면 수', () => {
    const r = recSmall('kim', 0, 3);
    expect(reactionFor({ ...r, baits: 1, scandal: true }, CONTENT)).toBe(CONTENT.scandalReaction);
    expect(reactionFor({ ...r, baits: 3, scandal: true }, CONTENT)).toBe(CONTENT.scandalReaction);
    expect(reactionFor({ ...r, baits: 2 }, CONTENT)).toBe(CONTENT.baitReactions.kim);
    expect(reactionFor({ ...r, baits: 1 }, CONTENT)).toBe(CONTENT.days.kim.reactions.all);
  });
  it('모르는 장면은 작은 장면으로 세지 않는다', () => {
    const r = recSmall('kim', 0, 3);
    expect(reactionFor({ ...r, aired: ['b4-s01', 'b4-s04', 'b9-s99' as SceneId] }, CONTENT)).toEqual(CONTENT.days.kim.reactions.some);
  });
});


describe('planEnding', () => {
  /** 그 하루 미방송분의 표본: 처음과 마지막 */
  const sample = (r: EpisodeRecord) => [r.unaired[0], r.unaired[r.unaired.length - 1]];
  const full = (age: number, small: Partial<Record<DayId, number>> = {}) => seasonWith(age, orderFrom(age).map((day) => ({ day, small: small[day] ?? 0 })));
  const recOf = (s: Season, d: DayId) => s.episodes.find((e) => e.day === d)!;

  it('임계값은 0.3, "미만이면 방송분"', () => {
    expect(SMALL_RATIO_THRESHOLD).toBe(0.3);
  });

  it('34세(home kim): screening = haneul·daeun·hansol 2장씩 + kim 5장 = 11장, kim 이 맨 뒤 / upcoming = jung·lee 2장씩', () => {
    const s = full(34, { haneul: 1, daeun: 2, hansol: 0, kim: 1, jung: 2, lee: 3 });
    const p = planEnding(s, CONTENT);
    expect(p.screening).toEqual([...sample(recOf(s, 'haneul')), ...sample(recOf(s, 'daeun')), ...sample(recOf(s, 'hansol')), ...recOf(s, 'kim').unaired]);
    expect(p.screening).toHaveLength(11);
    expect(p.screening.slice(-5)).toEqual(recOf(s, 'kim').unaired);
    expect(p.upcoming).toEqual([...sample(recOf(s, 'jung')), ...sample(recOf(s, 'lee'))]);
    expect(p.upcoming).toHaveLength(4);
    // 표본은 하루 순서의 처음과 마지막 미방송 장면
    for (const d of ['haneul', 'daeun', 'hansol'] as DayId[]) {
      const order = ids(d);
      const [a, b] = sample(recOf(s, d));
      expect(order.indexOf(a)).toBeLessThan(order.indexOf(b));
      for (const id of recOf(s, d).unaired) {
        expect(order.indexOf(id)).toBeGreaterThanOrEqual(order.indexOf(a));
        expect(order.indexOf(id)).toBeLessThanOrEqual(order.indexOf(b));
      }
    }
    // selectable 은 표본이 아니라 지나온 하루 미방송분 전부(20장)
    const pool = (['haneul', 'daeun', 'hansol', 'kim'] as DayId[]).flatMap((d) => recOf(s, d).unaired);
    expect(p.branch).toBe('unaired');
    expect(p.selectable).toEqual(pool);
    expect(p.selectable).toHaveLength(20);
    expect(p.smallRatio).toBeCloseTo(pool.filter((id) => kindOf(id) === 'small').length / 20);
  });

  it('15세(home haneul): screening 5장, upcoming 10장(다섯 하루 × 2)', () => {
    const s = full(15);
    const p = planEnding(s, CONTENT);
    expect(p.screening).toEqual(recOf(s, 'haneul').unaired);
    expect(p.upcoming).toEqual((['daeun', 'hansol', 'kim', 'jung', 'lee'] as DayId[]).flatMap((d) => sample(recOf(s, d))));
    expect(p.upcoming).toHaveLength(10);
    expect(p.selectable).toEqual(recOf(s, 'haneul').unaired);
  });

  it('55세(home lee): screening 2×5 + 5 = 15장, upcoming 없음', () => {
    const s = full(55);
    const p = planEnding(s, CONTENT);
    expect(p.screening).toHaveLength(15);
    expect(p.screening.slice(-5)).toEqual(recOf(s, 'lee').unaired);
    expect(p.upcoming).toEqual([]);
    expect(p.selectable).toHaveLength(30);
  });

  it('나이 경계: 23세는 hansol 이 아직 오지 않은 하루, 24세는 지나온 하루', () => {
    expect(planEnding(full(23), CONTENT)).toMatchObject({ screening: { length: 7 }, upcoming: { length: 8 } });
    expect(planEnding(full(24), CONTENT)).toMatchObject({ screening: { length: 9 }, upcoming: { length: 6 } });
  });

  it('15세: 또래 편에 작은 장면 3장 방송 → 1/5 → aired, 2장 → 2/5 → unaired (위 하루는 판정에 안 들어감)', () => {
    const want = ['unaired', 'unaired', 'unaired', 'aired'];
    for (let n = 0; n <= 3; n++) {
      const p = planEnding(full(15, { haneul: n, daeun: 3, hansol: 3, kim: 3, jung: 3, lee: 3 }), CONTENT);
      expect(p.smallRatio).toBeCloseTo((4 - n) / 5);
      expect(p.branch).toBe(want[n]);
    }
  });

  it('34세 경계: 지나온 4하루(20장)의 미방송 작은 장면 5장 → 0.25 aired, 6장 → 0.3 unaired(정확히 0.3 은 기본 갈래)', () => {
    const a = planEnding(full(34, { haneul: 3, daeun: 3, hansol: 3, kim: 2 }), CONTENT);
    expect(a).toMatchObject({ branch: 'aired', smallRatio: 0.25 });
    expect(a.selectable).toEqual((['haneul', 'daeun', 'hansol', 'kim'] as DayId[]).flatMap((d) => recOf(full(34, { haneul: 3, daeun: 3, hansol: 3, kim: 2 }), d).aired));
    expect(a.selectable).toHaveLength(12);
    const u = planEnding(full(34, { haneul: 3, daeun: 3, hansol: 2, kim: 2 }), CONTENT);
    expect(u.smallRatio).toBe(0.3);
    expect(u.branch).toBe('unaired');
  });

  it('6편을 다 하지 않은 시즌에서도 throw 없음(한 하루도 없으면 unaired·빈 목록)', () => {
    expect(planEnding(season0(34), CONTENT)).toEqual({ branch: 'unaired', screening: [], upcoming: [], selectable: [], smallRatio: 0 });
    for (let n = 1; n <= 5; n++) {
      const s = seasonWith(34, orderFrom(34).slice(0, n).map((day) => ({ day })));
      const p = planEnding(s, CONTENT);
      expect(p.screening.slice(-5)).toEqual(s.episodes[0].unaired);
      expect(p.screening.length + p.upcoming.length).toBe(5 + 2 * (n - 1));
    }
  });

  it('모르는 장면 ID 는 조용히 뺀다', () => {
    const s = full(34);
    const k = recOf(s, 'kim');
    const broken: Season = { ...s, episodes: s.episodes.map((e) => (e.day === 'kim' ? { ...k, unaired: [...k.unaired, 'b4-s99' as SceneId] } : e)) };
    expect(planEnding(broken, CONTENT).screening.slice(-5)).toEqual(k.unaired);
  });

  it('방송 순서로 기록된 aired(하루 순서 아님)도 갈래 판정·selectable 에 그대로 쓰인다', () => {
    let d = newDraft(CONTENT, 'haneul', 0, 1, { tools: 1 });
    for (const id of ['b2-s08', 'b2-s01', 'b2-s06'] as SceneId[]) d = placeClip(d, id).draft;
    d = swapSlots(d, 0, 2).draft;
    const s = finishEpisode(season0(17), d, scoreEpisode(d, scenes, 1));
    expect(s.episodes[0].aired).toEqual(['b2-s06', 'b2-s01', 'b2-s08']);
    expect(s.episodes[0].chief).toBe('ignored');
    const p = planEnding(s, CONTENT);
    expect(p.branch).toBe('aired');
    expect(p.selectable).toEqual(['b2-s06', 'b2-s01', 'b2-s08']);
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
    const fullR = togglePick(r.picks, sel[3], sel);
    expect(fullR).toEqual({ picks: sel.slice(0, 3), event: 'limit' });
    expect(fullR.picks).not.toBe(r.picks);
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
    expect(buildCredits(s, 'unaired', scenes)).toEqual({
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

  it('hostLine: 값을 따로 세어 맞춘다', () => {
    const s = playSeason(34, 5, PLANNERS.chaser);
    const all = s.episodes.flatMap((e) => e.unaired);
    const small = all.filter((id) => kindOf(id) === 'small').length;
    const kept = s.episodes.filter((e) => e.order.met).length;
    const acc = s.episodes.filter((e) => e.chief === 'accepted').length;
    // 시청률 사냥꾼은 국장 장면을 금지하는 주문이 붙은 편에서만 국장 장면을 뺀다
    const blocked = s.episodes.filter((e) => {
      const o = CONTENT.days[e.day].orders.find((x) => x.id === e.order.id)!;
      return o.kind === 'forbid' && o.scenes.includes(ids(e.day)[4]);
    }).length;
    expect(acc).toBe(6 - blocked);
    expect(hostLine(s, planEnding(s, CONTENT), scenes)).toBe(`작은 장면 남음 ${small} / 30 · 국장 수락 ${acc} / 6 · 주문 지킴 ${kept} / 6 · 주간 달성 2 / 2 · 갈래 미방송분`);
    const t = playSeason(17, 5, PLANNERS.smallBest);
    expect(hostLine(t, planEnding(t, CONTENT), scenes)).toMatch(/^작은 장면 남음 6 \/ 30 · 국장 수락 0 \/ 6 · 주문 지킴 \d \/ 6 · 주간 달성 0 \/ 2 · 갈래 방송분$/);
  });
});

describe('orderFor 와 기록의 연결', () => {
  it('playSeason 의 기록 주문 id 는 언제나 orderFor(seed, day)', () => {
    for (let seed = 0; seed < 20; seed++) {
      const s = playSeason(26, seed, PLANNERS.random);
      for (const e of s.episodes) expect(e.order.id).toBe(orderFor(CONTENT, e.day, s.seed).id);
    }
  });
});
