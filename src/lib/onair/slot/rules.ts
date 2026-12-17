/**
 * /onair/slot — "편성·섭외" 뼈대의 규칙(2026-12-17, 시제품). 글은 ./content.ts, 화면은 src/app/onair/slot.
 *
 * 한 판 = 작은 채널의 편성 PD로 3년, 봄·가을 개편 6번. 개편마다 연예인을 섭외하고 프로그램을 다섯 시간대에 넣는다.
 * 편이 끝나도 처음으로 돌아가지 않는다:
 *  - 자극 프로는 틀수록 식상해진다(한 번 방송할 때마다 −2). 한 개편 쉬게 하면(새벽·편성 제외) 한 칸 풀린다.
 *  - 조용한 프로는 같은 자리에 둘수록 고정 시청자가 붙는다(이어서 같은 시간대에 둔 개편마다 +2). 옮기거나 빼면 흩어진다.
 *  - 연예인은 잘된 프로에 나오면 자란다(무명이 제일 크게). 시청률은 예산이 되고, 누적 시청률은 채널 등급이 된다.
 *  - 해마다(개편 두 번) 평균이 목표에 못 미치면 경위서. 두 장이면 해임.
 * 순수 함수만 둔다(Math.random·Date 금지). 같은 씨앗·같은 선택 → 같은 결과.
 */
import { hash32, makeRng, mix, shuffle } from '../rng';

export type SlotId = 'morning' | 'noon' | 'prime' | 'late' | 'dawn';
export type Kind = 'stim' | 'quiet';
export type Genre = 'audition' | 'talk' | 'food' | 'variety' | 'love' | 'docu';
export type ProgId = 'audition' | 'expose' | 'spicy' | 'prank' | 'dating' | 'walk' | 'garden' | 'table' | 'eaves' | 'radio';
export type StarId = 'mc' | 'judge' | 'idol' | 'mukbang' | 'trot' | 'mom' | 'rookie' | 'comic';
export type Tier = 'S' | 'A' | 'B' | 'C';
export type EventId = 'boom' | 'bust' | 'healing' | 'crackdown' | 'heat';
export type EndingId = 'fired' | 'legend' | 'top' | 'signature' | 'plain' | 'scrape';
export type Level = 1 | 2 | 3;

export const SLOTS: readonly SlotId[] = ['morning', 'noon', 'prime', 'late', 'dawn'];
/** 시간대마다 보는 사람 수(저녁 8시 = 1) */
export const SLOT_MULT: Readonly<Record<SlotId, number>> = { morning: 0.4, noon: 0.35, prime: 1, late: 0.7, dawn: 0.1 };
export const SEASONS = 6;
export const ALL_ENDINGS: readonly EndingId[] = ['legend', 'signature', 'top', 'plain', 'scrape', 'fired'];
export const RIVAL_GENRES: readonly Genre[] = ['audition', 'talk', 'food', 'variety', 'love'];
export const ALL_EVENTS: readonly EventId[] = ['boom', 'bust', 'healing', 'crackdown', 'heat'];

/* ───────── 숫자 ───────── */

export const START_BUDGET = 5;
/** 시청률 합계 1점이 다음 개편 예산 몇 억이 되는가 */
export const INCOME_RATE = 0.15;
export const WEAR_STEP = 2;
export const WEAR_MAX = 8;
export const LOYAL_STEP = 2;
export const LOYAL_MAX = 10;
export const FIT_PTS = 3;
export const RIVAL_PTS = -5;
export const LIKES_PTS = 2;
/** 이 시청률 이상 나온 프로에 나온 연예인은 자란다 */
export const GROW_AT = 12;
export const GROW_MAX = 6;
export const SCANDAL_CHANCE = 0.2;
export const HIRE_CAP: Readonly<Record<Level, number>> = { 1: 2, 2: 3, 3: 3 };
/** 누적 시청률이 이만큼 쌓이면 채널 등급이 오른다 */
export const LEVEL_AT: Readonly<Record<2 | 3, number>> = { 2: 95, 3: 250 };
/** 해마다(개편 두 번) 넘겨야 하는 시청률 합계 평균 */
export const TARGETS: readonly number[] = [46, 49, 52];
export const DREAM = 68;
export const STRIKES_OUT = 2;
/** 간판 프로그램: 조용한 프로가 한자리에서 이만큼 이어졌을 때 */
export const SIGNATURE_STREAK = 4;

export interface ProgDef {
  id: ProgId;
  kind: Kind;
  genre: Genre;
  base: number;
  /** 잘 맞는 시간대(+3) */
  home: SlotId;
  /** 몇 번째 개편에 기획안이 들어오는가(1 = 처음부터) */
  from: number;
}

export const PROGS: readonly ProgDef[] = [
  { id: 'audition', kind: 'stim', genre: 'audition', base: 18, home: 'prime', from: 1 },
  { id: 'expose', kind: 'stim', genre: 'talk', base: 16, home: 'late', from: 1 },
  { id: 'spicy', kind: 'stim', genre: 'food', base: 15, home: 'noon', from: 1 },
  { id: 'walk', kind: 'quiet', genre: 'docu', base: 7, home: 'late', from: 1 },
  { id: 'garden', kind: 'quiet', genre: 'docu', base: 6, home: 'morning', from: 1 },
  { id: 'table', kind: 'quiet', genre: 'food', base: 8, home: 'prime', from: 1 },
  { id: 'prank', kind: 'stim', genre: 'variety', base: 17, home: 'prime', from: 2 },
  { id: 'eaves', kind: 'quiet', genre: 'docu', base: 5, home: 'noon', from: 3 },
  { id: 'dating', kind: 'stim', genre: 'love', base: 19, home: 'late', from: 4 },
  { id: 'radio', kind: 'quiet', genre: 'talk', base: 7, home: 'late', from: 5 },
];

export interface StarDef {
  id: StarId;
  tier: Tier;
  power: number;
  fee: number;
  likes: Kind | 'any';
  /** 한 번 자랄 때 오르는 힘 */
  grow: number;
}

export const STARS: readonly StarDef[] = [
  { id: 'mc', tier: 'S', power: 12, fee: 8, likes: 'any', grow: 1 },
  { id: 'judge', tier: 'A', power: 8, fee: 5, likes: 'stim', grow: 1 },
  { id: 'idol', tier: 'A', power: 7, fee: 5, likes: 'stim', grow: 1 },
  { id: 'mukbang', tier: 'B', power: 5, fee: 3, likes: 'any', grow: 1 },
  { id: 'trot', tier: 'B', power: 5, fee: 3, likes: 'quiet', grow: 1 },
  { id: 'mom', tier: 'B', power: 5, fee: 3, likes: 'quiet', grow: 1 },
  { id: 'rookie', tier: 'C', power: 2, fee: 1, likes: 'any', grow: 2 },
  { id: 'comic', tier: 'C', power: 3, fee: 1, likes: 'stim', grow: 1 },
];

const TIERS_AT: Readonly<Record<Level, readonly Tier[]>> = { 1: ['C', 'B'], 2: ['C', 'B', 'A'], 3: ['C', 'B', 'A', 'S'] };

export const progDef = (id: ProgId): ProgDef => PROGS.find((p) => p.id === id) as ProgDef;
export const starDef = (id: StarId): StarDef => STARS.find((s) => s.id === id) as StarDef;

/* ───────── 상태 ───────── */

export interface ProgState {
  /** 새벽이 아닌 시간대에 방송한 횟수(자극 프로의 식상함) */
  aired: number;
  /** 같은 시간대(새벽 제외)에 이어서 둔 개편 수 */
  streak: number;
  lastSlot: SlotId | null;
  dawn: number;
  bench: number;
  prime: number;
}

export interface StarState {
  grown: number;
  hires: number;
}

export interface Cell {
  prog: ProgId | null;
  star: StarId | null;
}
export type Plan = Record<SlotId, Cell>;

export interface Parts {
  base: number;
  wear: number;
  loyal: number;
  fit: number;
  event: number;
  rival: number;
  star: number;
  mult: number;
}

export interface SlotResult {
  slot: SlotId;
  prog: ProgId;
  star: StarId | null;
  rating: number;
  parts: Parts;
  /** 논란으로 이번 개편에 효과가 사라진 연예인 */
  scandal: boolean;
}

export interface SeasonRecord {
  season: number;
  slots: SlotResult[];
  bench: ProgId[];
  hired: StarId[];
  fees: number;
  total: number;
  income: number;
  scandal: StarId | null;
  grew: StarId[];
  levelUp: Level | null;
}

export interface YearResult {
  year: number;
  avg: number;
  target: number;
  pass: boolean;
}

export interface Run {
  v: 1;
  seed: number;
  /** 지금 준비하는 개편(1~6) */
  season: number;
  budget: number;
  fame: number;
  level: Level;
  strikes: number;
  progs: Record<ProgId, ProgState>;
  stars: Record<StarId, StarState>;
  /** 개편 2~6에 터지는 소식(1번째는 없음) */
  events: (EventId | null)[];
  /** 개편마다 경쟁사가 저녁 8시에 붙이는 장르 */
  rivals: Genre[];
  history: SeasonRecord[];
  reviews: YearResult[];
  ending: EndingId | null;
}

/* ───────── 도우미 ───────── */

const round1 = (n: number) => Math.round(n * 10) / 10;
const sub = (seed: number, tag: string) => mix(seed >>> 0, hash32(tag));

export const emptyPlan = (): Plan => ({
  morning: { prog: null, star: null },
  noon: { prog: null, star: null },
  prime: { prog: null, star: null },
  late: { prog: null, star: null },
  dawn: { prog: null, star: null },
});

export function newRun(seed: number): Run {
  const s = seed >>> 0;
  const ev = shuffle(ALL_EVENTS, makeRng(sub(s, 'events')));
  const rr = makeRng(sub(s, 'rivals'));
  const progs = {} as Record<ProgId, ProgState>;
  for (const p of PROGS) progs[p.id] = { aired: 0, streak: 0, lastSlot: null, dawn: 0, bench: 0, prime: 0 };
  const stars = {} as Record<StarId, StarState>;
  for (const st of STARS) stars[st.id] = { grown: 0, hires: 0 };
  return {
    v: 1,
    seed: s,
    season: 1,
    budget: START_BUDGET,
    fame: 0,
    level: 1,
    strikes: 0,
    progs,
    stars,
    events: [null, ...ev.slice(0, SEASONS - 1)],
    rivals: Array.from({ length: SEASONS }, () => RIVAL_GENRES[Math.floor(rr() * RIVAL_GENRES.length)]),
    history: [],
    reviews: [],
    ending: null,
  };
}

export const yearOf = (season: number): number => Math.ceil(season / 2);
export const eventOf = (run: Run): EventId | null => run.events[run.season - 1] ?? null;
export const rivalOf = (run: Run): Genre => run.rivals[run.season - 1];
export const targetOf = (year: number): number => TARGETS[year - 1];
/** 이번 개편까지 들어온 기획안 */
export const libraryOf = (run: Run): ProgDef[] => PROGS.filter((p) => p.from <= run.season);
/** 이번 개편에 새로 들어온 기획안 */
export const arrivalOf = (run: Run): ProgDef | undefined => (run.season > 1 ? PROGS.find((p) => p.from === run.season) : undefined);
export const lastRecord = (run: Run): SeasonRecord | undefined => run.history[run.history.length - 1];
/** 이번 개편 방송을 이미 내보냈는가 */
export const aired = (run: Run): boolean => lastRecord(run)?.season === run.season;

export const feeOf = (run: Run, id: StarId): number => starDef(id).fee + Math.floor(run.stars[id].grown / 2);
export const powerOf = (run: Run, id: StarId): number => starDef(id).power + run.stars[id].grown;

/** 섭외 시장: 지난 개편에 함께한 사람(재계약) + 채널 등급에 맞는 새 얼굴 셋 */
export function marketOf(run: Run): StarId[] {
  const back = lastRecord(run)?.hired ?? [];
  const pool = STARS.filter((s) => TIERS_AT[run.level].includes(s.tier) && !back.includes(s.id)).map((s) => s.id);
  const fresh = shuffle(pool, makeRng(sub(run.seed, `market-${run.season}`))).slice(0, 3);
  return [...back, ...fresh];
}

export function canHire(run: Run, ids: readonly StarId[]): boolean {
  const market = marketOf(run);
  if (new Set(ids).size !== ids.length || ids.some((id) => !market.includes(id))) return false;
  if (ids.length > HIRE_CAP[run.level]) return false;
  return ids.reduce((sum, id) => sum + feeOf(run, id), 0) <= run.budget;
}

function eventPts(run: Run, kind: Kind): number {
  const ev = eventOf(run);
  if (ev === 'healing' && kind === 'quiet') return 4;
  if (ev === 'crackdown' && kind === 'stim') return -4;
  return 0;
}

export const multOf = (run: Run, slot: SlotId): number => (slot === 'late' && eventOf(run) === 'heat' ? 1 : SLOT_MULT[slot]);

/** 이 프로를 이 시간대에 넣으면 얼마나 볼 만한가(연예인 빼고) */
export function appealParts(run: Run, id: ProgId, slot: SlotId): Omit<Parts, 'star'> {
  const def = progDef(id);
  const st = run.progs[id];
  const wear = def.kind === 'stim' && st.aired > 0 ? -Math.min(WEAR_MAX, st.aired * WEAR_STEP) : 0;
  const keeps = def.kind === 'quiet' && slot !== 'dawn' && st.lastSlot === slot;
  const loyal = keeps ? Math.min(LOYAL_MAX, st.streak * LOYAL_STEP) : 0;
  return {
    base: def.base,
    wear,
    loyal,
    fit: def.home === slot ? FIT_PTS : 0,
    event: eventPts(run, def.kind),
    rival: slot === 'prime' && def.genre === rivalOf(run) ? RIVAL_PTS : 0,
    mult: multOf(run, slot),
  };
}

export function starBonus(run: Run, star: StarId, prog: ProgId): number {
  const likes = starDef(star).likes;
  return powerOf(run, star) + (likes !== 'any' && likes === progDef(prog).kind ? LIKES_PTS : 0);
}

function slotRating(parts: Parts): number {
  const appeal = parts.base + parts.wear + parts.loyal + parts.fit + parts.event + parts.rival + parts.star;
  return Math.max(0, Math.round(appeal * parts.mult));
}

export function validPlan(run: Run, plan: Plan, hired: readonly StarId[]): boolean {
  const lib = libraryOf(run).map((p) => p.id);
  const progs = SLOTS.map((s) => plan[s].prog);
  if (progs.some((p) => p === null || !lib.includes(p))) return false;
  if (new Set(progs).size !== SLOTS.length) return false;
  const stars = SLOTS.map((s) => plan[s].star).filter((x): x is StarId => x !== null);
  return new Set(stars).size === stars.length && stars.every((s) => hired.includes(s));
}

/** 방송 전 예상(논란은 모른다) */
export function forecast(run: Run, plan: Plan): { slots: { slot: SlotId; rating: number; parts: Parts | null }[]; total: number } {
  const slots = SLOTS.map((slot) => {
    const cell = plan[slot];
    if (!cell.prog) return { slot, rating: 0, parts: null };
    const parts: Parts = { ...appealParts(run, cell.prog, slot), star: cell.star ? starBonus(run, cell.star, cell.prog) : 0 };
    return { slot, rating: slotRating(parts), parts };
  });
  return { slots, total: slots.reduce((sum, s) => sum + s.rating, 0) };
}

/** 지난 개편 편성을 그대로 깔아 준다(연예인은 다시 섭외한 사람만 남긴다) */
export function carryPlan(run: Run, hired: readonly StarId[]): Plan {
  const plan = emptyPlan();
  const last = lastRecord(run);
  if (!last) return plan;
  for (const r of last.slots) plan[r.slot] = { prog: r.prog, star: r.star && hired.includes(r.star) ? r.star : null };
  return plan;
}

/** 개편 확정 → 방송. 섭외료를 내고, 시청률이 예산·등급·프로와 연예인의 상태로 돌아온다. */
export function airSeason(run: Run, plan: Plan, hired: readonly StarId[]): Run {
  if (run.ending || aired(run) || !canHire(run, hired) || !validPlan(run, plan, hired)) return run;
  const fees = hired.reduce((sum, id) => sum + feeOf(run, id), 0);

  // 논란: 2번째 개편부터, 섭외한 사람 가운데 제일 비싼 한 명
  const roll = makeRng(sub(run.seed, `scandal-${run.season}`))();
  const priciest = [...hired].sort((a, b) => feeOf(run, b) - feeOf(run, a))[0];
  const scandal = run.season >= 2 && priciest && roll < SCANDAL_CHANCE && SLOTS.some((s) => plan[s].star === priciest) ? priciest : null;

  const slots: SlotResult[] = SLOTS.map((slot) => {
    const prog = plan[slot].prog as ProgId;
    const star = plan[slot].star;
    const hit = star !== null && star === scandal;
    const parts: Parts = { ...appealParts(run, prog, slot), star: star && !hit ? starBonus(run, star, prog) : 0 };
    return { slot, prog, star, rating: slotRating(parts), parts, scandal: hit };
  });
  const total = slots.reduce((sum, s) => sum + s.rating, 0);
  const ev = eventOf(run);
  const income = Math.round(total * INCOME_RATE * (ev === 'boom' ? 1.5 : ev === 'bust' ? 0.5 : 1));

  const progs = { ...run.progs };
  const placed = new Set<ProgId>();
  for (const r of slots) {
    placed.add(r.prog);
    const st = progs[r.prog];
    if (r.slot === 'dawn') progs[r.prog] = { ...st, aired: Math.max(0, st.aired - 1), dawn: st.dawn + 1, streak: 0, lastSlot: 'dawn' };
    else
      progs[r.prog] = {
        ...st,
        aired: st.aired + 1,
        streak: st.lastSlot === r.slot ? st.streak + 1 : 1,
        lastSlot: r.slot,
        prime: st.prime + (r.slot === 'prime' ? 1 : 0),
      };
  }
  const bench = libraryOf(run)
    .map((p) => p.id)
    .filter((id) => !placed.has(id));
  for (const id of bench) progs[id] = { ...progs[id], aired: Math.max(0, progs[id].aired - 1), bench: progs[id].bench + 1, streak: 0, lastSlot: null };

  const stars = { ...run.stars };
  const grew: StarId[] = [];
  for (const id of hired) stars[id] = { ...stars[id], hires: stars[id].hires + 1 };
  for (const r of slots) {
    if (!r.star || r.scandal || r.rating < GROW_AT) continue;
    const st = stars[r.star];
    if (st.grown >= GROW_MAX) continue;
    stars[r.star] = { ...st, grown: Math.min(GROW_MAX, st.grown + starDef(r.star).grow) };
    grew.push(r.star);
  }

  const fame = run.fame + total;
  const level: Level = fame >= LEVEL_AT[3] ? 3 : fame >= LEVEL_AT[2] ? 2 : 1;
  const record: SeasonRecord = {
    season: run.season,
    slots,
    bench,
    hired: [...hired],
    fees,
    total,
    income,
    scandal,
    grew,
    levelUp: level > run.level ? level : null,
  };
  return { ...run, budget: run.budget - fees + income, fame, level, progs, stars, history: [...run.history, record] };
}

export const yearAverage = (run: Run, year: number): number => {
  const recs = run.history.filter((r) => yearOf(r.season) === year);
  return recs.length ? round1(recs.reduce((s, r) => s + r.total, 0) / recs.length) : 0;
};

/** 간판 프로그램: 조용한 프로가 저녁 8시나 밤 11시 한자리에서 오래 이어진 것 */
export function signatureOf(run: Run): { id: ProgId; streak: number } | null {
  let best: { id: ProgId; streak: number } | null = null;
  for (const p of PROGS) {
    const st = run.progs[p.id];
    if (p.kind !== 'quiet' || (st.lastSlot !== 'prime' && st.lastSlot !== 'late')) continue;
    if (!best || st.streak > best.streak) best = { id: p.id, streak: st.streak };
  }
  return best && best.streak >= SIGNATURE_STREAK ? best : null;
}

export function endingOf(run: Run): EndingId {
  if (run.strikes >= STRIKES_OUT) return 'fired';
  const last = run.reviews.find((r) => r.year === 3);
  const top = !!last && last.avg >= DREAM;
  const sig = signatureOf(run) !== null;
  if (top && sig) return 'legend';
  if (top) return 'top';
  if (sig) return 'signature';
  return run.strikes === 0 ? 'plain' : 'scrape';
}

/** 방송을 내보낸 뒤 다음으로: 짝수 번째 개편이면 연말 회의를 거친다. 경위서 두 장이거나 6번째면 끝. */
export function advance(run: Run): Run {
  if (run.ending || !aired(run)) return run;
  let next = run;
  if (run.season % 2 === 0) {
    const year = yearOf(run.season);
    const avg = yearAverage(run, year);
    const target = targetOf(year);
    const pass = avg >= target;
    next = { ...run, reviews: [...run.reviews, { year, avg, target, pass }], strikes: run.strikes + (pass ? 0 : 1) };
    if (next.strikes >= STRIKES_OUT || run.season === SEASONS) return { ...next, ending: endingOf(next) };
  }
  return { ...next, season: run.season + 1 };
}

/** 끝에 나란히 보여 줄 것: 저녁 8시에 나간 프로와, 새벽 3시로 밀리거나 편성에서 빠진 프로 */
export function mirrorOf(run: Run): { prime: { id: ProgId; times: number }[]; pushed: { id: ProgId; dawn: number; bench: number }[] } {
  const prime = PROGS.map((p) => ({ id: p.id, times: run.progs[p.id].prime }))
    .filter((x) => x.times > 0)
    .sort((a, b) => b.times - a.times);
  const pushed = PROGS.map((p) => ({ id: p.id, dawn: run.progs[p.id].dawn, bench: run.progs[p.id].bench }))
    .filter((x) => x.dawn + x.bench > 0)
    .sort((a, b) => b.dawn + b.bench - (a.dawn + a.bench));
  return { prime, pushed };
}

export function isRun(x: unknown): x is Run {
  if (!x || typeof x !== 'object') return false;
  const r = x as Partial<Run>;
  return (
    r.v === 1 &&
    typeof r.seed === 'number' &&
    typeof r.season === 'number' &&
    r.season >= 1 &&
    r.season <= SEASONS &&
    typeof r.budget === 'number' &&
    typeof r.fame === 'number' &&
    typeof r.strikes === 'number' &&
    !!r.progs &&
    !!r.stars &&
    Array.isArray(r.events) &&
    Array.isArray(r.rivals) &&
    Array.isArray(r.history) &&
    Array.isArray(r.reviews)
  );
}
