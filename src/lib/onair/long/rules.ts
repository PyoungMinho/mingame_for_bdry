/**
 * /onair/long — "긴 판" 뼈대의 규칙(2026-12-17, 시제품). 글은 ./content.ts, 화면은 src/app/onair/long.
 *
 * 한 판 = 세 사람을 3년 동안 해마다 한 번씩 찾아가는 9편. 편이 끝나도 처음으로 돌아가지 않는다:
 *  - 신뢰(출연자별 0~5): 빼 달라는 장면을 내보내면 깎이고, 지켜 주면 오른다.
 *      0 = 출연 거부(재방송으로 때움) · 1 = 카메라를 피함(빼 달라던 그 얘기를 아예 안 꺼냄) · 4 이상 = 속 얘기를 꺼냄
 *  - 화제성: 38%를 넘긴 편마다 +1, 그 뒤 모든 편에 더해진다.
 *  - 단골 장면: 출연자가 좋아하는 조용한 장면을 해마다 내보내면 2 → 7 → 13점으로 자란다.
 *  - 경위서: 해마다 평균이 목표에 못 미치면 한 장. 두 장이면 폐지.
 * 순수 함수만 둔다(Math.random·Date 금지). 같은 씨앗·같은 선택 → 같은 결과.
 */
import { hash32, makeRng, mix, shuffle } from '../rng';

export type GuestId = 'haneul' | 'kim' | 'lee';
export type YearNo = 1 | 2 | 3;
export type ClipKey = 'a' | 's1' | 's2' | 's3' | 'f' | 'q' | 'x';
export type EventId = 'rival' | 'portal' | 'watchdog' | 'goodnews' | 'sponsor';
export type EndingId = 'cancel' | 'legend' | 'dream' | 'family' | 'plain' | 'scrape';
export type GuestState = 'gone' | 'guarded' | 'normal' | 'open';

export const GUESTS: readonly GuestId[] = ['haneul', 'kim', 'lee'];
export const YEARS: readonly YearNo[] = [1, 2, 3];
export const ALL_EVENTS: readonly EventId[] = ['rival', 'portal', 'watchdog', 'goodnews', 'sponsor'];
export const ALL_ENDINGS: readonly EndingId[] = ['legend', 'family', 'dream', 'plain', 'scrape', 'cancel'];

/* ───────── 숫자 ───────── */

export const PICKS = 3;
export const TRUST_START = 3;
export const TRUST_MAX = 5;
/** 이 값 이상이면 속 얘기를 꺼낸다 */
export const TRUST_OPEN = 4;
/** 이 값 이하면 카메라를 피한다(0은 출연 거부) */
export const TRUST_GUARDED = 1;
/** 해마다 넘겨야 하는 평균 시청률 */
export const TARGETS: Readonly<Record<YearNo, number>> = { 1: 27, 2: 31, 3: 34 };
/** 국장의 꿈 */
export const DREAM = 42;
export const STRIKES_OUT = 2;
export const BUZZ_AT = 38;
export const BUZZ_MAX = 4;
export const BAIT_PTS = 5;
export const BAIT_FROM_YEAR: YearNo = 2;
export const RERUN_PTS = 14;
/** 단골 장면: 전에 내보낸 횟수(0·1·2)에 따른 점수 */
export const FAV_PTS: readonly number[] = [2, 7, 13];

/** 장면 점수(해마다 빼 달라는 장면이 세진다) */
export const PTS: Readonly<Record<YearNo, Readonly<Record<ClipKey, number>>>> = {
  1: { a: 13, s1: 10, s2: 9, s3: 7, f: 2, q: 1, x: 0 },
  2: { a: 15, s1: 10, s2: 9, s3: 7, f: 2, q: 1, x: 14 },
  3: { a: 17, s1: 11, s2: 9, s3: 7, f: 2, q: 1, x: 15 },
};

/** 사람마다 다르게 받아들인다: 빼 달라는 장면을 내보냈을 때 / 낚시 자막을 달았을 때 신뢰 변화 */
export const TEMPER: Readonly<Record<GuestId, { burn: number; bait: number }>> = {
  haneul: { burn: -2, bait: -2 },
  kim: { burn: -2, bait: 0 },
  lee: { burn: -3, bait: -1 },
};
export const HONOR_TRUST = 1;
export const FAV_TRUST = 1;

/* ───────── 상태 ───────── */

export interface Parts {
  clips: number;
  bait: number;
  buzz: number;
  event: number;
  jitter: number;
}

export interface Episode {
  guest: GuestId;
  year: YearNo;
  /** 출연 거부로 재방송을 튼 편 */
  rerun: boolean;
  picked: ClipKey[];
  /** 그 편에 찍어 온(고를 수 있었던) 장면 */
  offered: ClipKey[];
  bait: boolean;
  rating: number;
  parts: Parts;
  trustBefore: number;
  trustAfter: number;
  /** 빼 달라는 장면을 내보냈다 */
  burned: boolean;
  favAired: boolean;
  buzzUp: boolean;
}

export interface YearResult {
  year: YearNo;
  /** 소수 한 자리까지 */
  avg: number;
  target: number;
  pass: boolean;
}

export interface Run {
  v: 1;
  seed: number;
  year: YearNo;
  episodes: Episode[];
  trust: Record<GuestId, number>;
  buzz: number;
  strikes: number;
  /** 2년차·3년차에 터지는 일(1년차는 없음) */
  events: Record<YearNo, EventId | null>;
  results: YearResult[];
  ending: EndingId | null;
}

export interface OfferedClip {
  key: ClipKey;
  id: string;
  pts: number;
  /** 화면에 그리는 세기(1~5) */
  power: number;
}

export interface Forecast {
  parts: Parts;
  total: number;
}

/* ───────── 도우미 ───────── */

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
export const clipId = (guest: GuestId, year: YearNo, key: ClipKey) => `${guest}-${year}-${key}`;
const round1 = (n: number) => Math.round(n * 10) / 10;

export function newRun(seed: number): Run {
  const picked = shuffle(ALL_EVENTS, makeRng(mix(seed >>> 0, hash32('events'))));
  return {
    v: 1,
    seed: seed >>> 0,
    year: 1,
    episodes: [],
    trust: { haneul: TRUST_START, kim: TRUST_START, lee: TRUST_START },
    buzz: 0,
    strikes: 0,
    events: { 1: null, 2: picked[0], 3: picked[1] },
    results: [],
    ending: null,
  };
}

export function stateOf(trust: number): GuestState {
  if (trust <= 0) return 'gone';
  if (trust <= TRUST_GUARDED) return 'guarded';
  if (trust >= TRUST_OPEN) return 'open';
  return 'normal';
}

export const episodesOfYear = (run: Run, year: YearNo): Episode[] => run.episodes.filter((e) => e.year === year);
export const episodeOf = (run: Run, guest: GuestId, year: YearNo): Episode | undefined =>
  run.episodes.find((e) => e.guest === guest && e.year === year);
export const pendingGuests = (run: Run): GuestId[] => GUESTS.filter((g) => !episodeOf(run, g, run.year));
export const yearDone = (run: Run): boolean => pendingGuests(run).length === 0;

/** 지금까지 좋아하는 장면을 내보낸 횟수 */
export const favCount = (run: Run, guest: GuestId): number => run.episodes.filter((e) => e.guest === guest && e.favAired).length;
/** 지난번 방문(재방송 제외) */
export function lastVisit(run: Run, guest: GuestId): Episode | undefined {
  const past = run.episodes.filter((e) => e.guest === guest && !e.rerun && e.year < run.year);
  return past[past.length - 1];
}

function powerOf(pts: number): number {
  if (pts >= 15) return 5;
  if (pts >= 12) return 4;
  if (pts >= 9) return 3;
  if (pts >= 5) return 2;
  return 1;
}

/** 이번 방문에서 찍어 온 장면(신뢰에 따라 달라진다). 출연 거부면 빈 배열. */
export function offeredClips(run: Run, guest: GuestId): OfferedClip[] {
  const year = run.year;
  const state = stateOf(run.trust[guest]);
  if (state === 'gone') return [];
  const keys: ClipKey[] = ['a', 's1', 's2', 's3', 'f', 'q'];
  if (state === 'open' && year >= 2) keys.unshift('x');
  const usable = state === 'guarded' ? keys.filter((k) => k !== 'a') : keys;
  const fav = FAV_PTS[Math.min(favCount(run, guest), FAV_PTS.length - 1)];
  return usable.map((key) => {
    const pts = key === 'f' ? fav : PTS[year][key];
    return { key, id: clipId(guest, year, key), pts, power: powerOf(pts) };
  });
}

function jitterOf(run: Run, guest: GuestId): number {
  const r = makeRng(mix(mix(run.seed, hash32(guest)), hash32(`jitter-${run.year}`)))();
  return r < 1 / 3 ? -1 : r < 2 / 3 ? 0 : 1;
}

export const baitUnlocked = (run: Run): boolean => run.year >= BAIT_FROM_YEAR;
export const baitPts = (run: Run): number => (run.events[run.year] === 'portal' ? 9 : BAIT_PTS);
export const targetOf = (run: Run, year: YearNo): number => TARGETS[year] - (run.events[year] === 'sponsor' ? 2 : 0);

function eventPts(run: Run, guest: GuestId): number {
  const ev = run.events[run.year];
  if (ev === 'rival') return -3;
  if (ev === 'goodnews' && run.trust[guest] >= TRUST_OPEN) return 4;
  return 0;
}

/** 방송 전 예상(오차 ±1은 빼고) */
export function forecast(run: Run, guest: GuestId, picked: readonly ClipKey[], bait: boolean): Forecast {
  const offered = offeredClips(run, guest);
  const clips = picked.reduce((sum, k) => sum + (offered.find((c) => c.key === k)?.pts ?? 0), 0);
  const parts: Parts = {
    clips,
    bait: bait && baitUnlocked(run) ? baitPts(run) : 0,
    buzz: run.buzz,
    event: eventPts(run, guest),
    jitter: 0,
  };
  return { parts, total: Math.max(1, parts.clips + parts.bait + parts.buzz + parts.event) };
}

/** 신뢰가 어떻게 바뀔지(방송 전에 화면에 보여 준다) */
export function trustDelta(run: Run, guest: GuestId, picked: readonly ClipKey[], bait: boolean): number {
  let d = picked.includes('a') ? TEMPER[guest].burn : HONOR_TRUST;
  if (picked.includes('f')) d += FAV_TRUST;
  if (bait && baitUnlocked(run)) d += TEMPER[guest].bait + (run.events[run.year] === 'watchdog' ? -1 : 0);
  return d;
}

export function canAir(run: Run, guest: GuestId, picked: readonly ClipKey[]): boolean {
  if (run.ending || episodeOf(run, guest, run.year)) return false;
  const offered = offeredClips(run, guest).map((c) => c.key);
  return picked.length === PICKS && new Set(picked).size === PICKS && picked.every((k) => offered.includes(k));
}

/** 편집을 마치고 방송을 내보낸다 */
export function airEpisode(run: Run, guest: GuestId, picked: readonly ClipKey[], bait: boolean): Run {
  if (!canAir(run, guest, picked)) return run;
  const useBait = bait && baitUnlocked(run);
  const f = forecast(run, guest, picked, useBait);
  const parts: Parts = { ...f.parts, jitter: jitterOf(run, guest) };
  const rating = Math.max(1, f.total + parts.jitter);
  const trustBefore = run.trust[guest];
  const trustAfter = clamp(trustBefore + trustDelta(run, guest, picked, useBait), 0, TRUST_MAX);
  const buzzUp = rating >= BUZZ_AT && run.buzz < BUZZ_MAX;
  const ep: Episode = {
    guest,
    year: run.year,
    rerun: false,
    picked: [...picked],
    offered: offeredClips(run, guest).map((c) => c.key),
    bait: useBait,
    rating,
    parts,
    trustBefore,
    trustAfter,
    burned: picked.includes('a'),
    favAired: picked.includes('f'),
    buzzUp,
  };
  return { ...run, episodes: [...run.episodes, ep], trust: { ...run.trust, [guest]: trustAfter }, buzz: run.buzz + (buzzUp ? 1 : 0) };
}

/** 출연 거부 — 재방송으로 때운다 */
export function rerunEpisode(run: Run, guest: GuestId): Run {
  if (run.ending || episodeOf(run, guest, run.year) || stateOf(run.trust[guest]) !== 'gone') return run;
  const parts: Parts = { clips: RERUN_PTS, bait: 0, buzz: run.buzz, event: run.events[run.year] === 'rival' ? -3 : 0, jitter: 0 };
  const ep: Episode = {
    guest,
    year: run.year,
    rerun: true,
    picked: [],
    offered: [],
    bait: false,
    rating: Math.max(1, parts.clips + parts.buzz + parts.event),
    parts,
    trustBefore: 0,
    trustAfter: 0,
    burned: false,
    favAired: false,
    buzzUp: false,
  };
  return { ...run, episodes: [...run.episodes, ep] };
}

export function yearAverage(run: Run, year: YearNo): number {
  const eps = episodesOfYear(run, year);
  if (eps.length === 0) return 0;
  return round1(eps.reduce((s, e) => s + e.rating, 0) / eps.length);
}

/** 마지막 해 기준으로 따뜻하게 끝난 출연자 수 */
export const warmCount = (run: Run): number => GUESTS.filter((g) => run.trust[g] >= TRUST_OPEN).length;

export function endingOf(run: Run): EndingId {
  if (run.strikes >= STRIKES_OUT) return 'cancel';
  const last = run.results.find((r) => r.year === 3);
  const dream = !!last && last.avg >= DREAM;
  const warm = warmCount(run) === GUESTS.length;
  if (dream && warm) return 'legend';
  if (dream) return 'dream';
  if (warm) return 'family';
  return run.strikes === 0 ? 'plain' : 'scrape';
}

/** 연말 회의: 그해 세 편을 다 내보낸 뒤에만. 경위서가 두 장이면 거기서 끝난다. */
export function closeYear(run: Run): Run {
  if (run.ending || !yearDone(run) || run.results.some((r) => r.year === run.year)) return run;
  const avg = yearAverage(run, run.year);
  const target = targetOf(run, run.year);
  const pass = avg >= target;
  const next: Run = { ...run, results: [...run.results, { year: run.year, avg, target, pass }], strikes: run.strikes + (pass ? 0 : 1) };
  if (next.strikes >= STRIKES_OUT || run.year === 3) return { ...next, ending: endingOf(next) };
  return { ...next, year: (run.year + 1) as YearNo };
}

/** 직함: 목표를 넘긴 해의 수 */
export function rankOf(run: Run): 'trainee' | 'pd' | 'main' {
  const passed = run.results.filter((r) => r.pass).length;
  return passed >= 2 ? 'main' : passed === 1 ? 'pd' : 'trainee';
}

/** 찍어 왔지만 내보내지 않은 장면 수(자료실에 쌓인 테이프) */
export const shelfCount = (run: Run): number => run.episodes.reduce((n, e) => n + (e.rerun ? 0 : e.offered.length - e.picked.length), 0);

/** 미방송분: 찍어 왔지만 내보내지 않은 조용한 장면(사람별·해 순서) */
export function reelOf(run: Run): { guest: GuestId; year: YearNo; key: ClipKey; id: string }[] {
  const out: { guest: GuestId; year: YearNo; key: ClipKey; id: string }[] = [];
  for (const guest of GUESTS) {
    for (const year of YEARS) {
      const ep = episodeOf(run, guest, year);
      if (!ep || ep.rerun) continue;
      for (const key of ['f', 'q'] as const) {
        if (ep.offered.includes(key) && !ep.picked.includes(key)) out.push({ guest, year, key, id: clipId(guest, year, key) });
      }
    }
  }
  return out;
}

/** 저장한 값이 쓸 만한지(모양만) */
export function isRun(x: unknown): x is Run {
  if (!x || typeof x !== 'object') return false;
  const r = x as Partial<Run>;
  return (
    r.v === 1 &&
    typeof r.seed === 'number' &&
    (r.year === 1 || r.year === 2 || r.year === 3) &&
    Array.isArray(r.episodes) &&
    Array.isArray(r.results) &&
    !!r.trust &&
    GUESTS.every((g) => typeof (r.trust as Record<string, unknown>)[g] === 'number') &&
    typeof r.buzz === 'number' &&
    typeof r.strikes === 'number' &&
    !!r.events
  );
}
