/**
 * /onair/cast — "섭외·현장·편집" 뼈대의 규칙(2026-12-17, 시제품). 글은 ./content.ts, 화면은 src/app/onair/cast.
 *
 * 한 판 = 채널 13 야외 예능 「일단 내려 봐」의 PD로 8회. 한 회는 PD가 실제로 일하는 순서로 돈다:
 *   섭외(예산 안에서 사람 고르기) → 촬영 현장(섭외한 사람들 때문에 일이 터지고 PD가 정한다)
 *   → 편집(찍힌 장면 중 셋을 방송) → 방송 뒤(시청률과 출연자 반응).
 * 회가 끝나도 처음으로 돌아가지 않는다. 이어지는 건 사람이다:
 *  - 빼 달라던 장면을 내보내면 그 사람의 신뢰가 깎인다. 0이 되면 다시는 전화를 받지 않는다.
 *  - 지켜 준 사람은 섭외료를 깎아 주고, 스케줄을 비워 주고, 언젠가 먼저 속 얘기를 꺼낸다.
 *  - 잘된 회에 나온 사람은 자란다(무명이 제일 크게). 둘 사이가 콤비가 되거나 틀어지기도 한다.
 *  - 센 장면을 자주 내보내면 PD 소문이 나빠져 모두의 섭외료가 오른다.
 *  - 두 회마다 평균이 목표에 못 미치면 경위서. 두 장이면 폐지.
 * 순수 함수만 둔다(Math.random·Date 금지). 같은 씨앗·같은 선택 → 같은 결과.
 */
import { hash32, makeRng, mix, shuffle } from '../rng';

export type StarId = 'mc' | 'judge' | 'idol' | 'mukbang' | 'trot' | 'mom' | 'rookie' | 'comic';
export type Tier = 'S' | 'A' | 'B' | 'C';
export type Level = 1 | 2 | 3;
/** 현장에서 PD가 하는 세 가지: 그대로 찍는다 / 끼어든다 / 카메라를 끈다 */
export type Act = 'roll' | 'step' | 'off';
export type ClipKind = 'base' | 'calm' | 'hot' | 'warm' | 'secret' | 'filler';
export type Bond = 'good' | 'bad';
export type Mood = 'hurt' | 'cut' | 'kept' | 'wish' | 'plain';
export type Status = 'ok' | 'locked' | 'refuse' | 'shun' | 'busy';
export type EndingId = 'axed' | 'legend' | 'hit' | 'crew' | 'plain' | 'scrape';
export type PlaceId = 'market' | 'sea' | 'school' | 'sauna' | 'kimjang' | 'station' | 'island' | 'terminal';
export type SoloId = `${StarId}1` | `${StarId}2`;
export type PairId = 'mc+comic' | 'judge+rookie' | 'idol+trot' | 'mukbang+mom' | 'judge+mom' | 'comic+mukbang';
export type PlaceEventId = `at:${PlaceId}`;
/** 사람과 상관없이 현장에서 터지는 돌발(그 사람의 사건을 다 겪은 자리를 채운다) */
export type ExtraId = 'x:dog' | 'x:power' | 'x:elder' | 'x:drone' | 'x:feast' | 'x:lost';
export type EasyId = `easy:${StarId}`;
export type EventId = SoloId | PairId | PlaceEventId | ExtraId | EasyId;

export const STAR_IDS: readonly StarId[] = ['mc', 'judge', 'idol', 'mukbang', 'trot', 'mom', 'rookie', 'comic'];
export const ALL_ENDINGS: readonly EndingId[] = ['legend', 'crew', 'hit', 'plain', 'scrape', 'axed'];
export const ACTS: readonly Act[] = ['roll', 'step', 'off'];
export const EXTRAS: readonly ExtraId[] = ['x:dog', 'x:power', 'x:elder', 'x:drone', 'x:feast', 'x:lost'];

/* ───────── 숫자 ───────── */

export const EPISODES = 8;
/** 한 회에 방송되는 장면 수 */
export const AIR_SLOTS = 3;
export const START_BUDGET = 5;
/** 예산이 이보다 적으면 국장이 여기까지 채워 준다 */
export const BUDGET_FLOOR = 2;
/** 회마다 기본 제작비 + 시청률 1%당 이만큼이 다음 회 예산이 된다 */
export const BASE_INCOME = 3;
export const INCOME_RATE = 0.15;

export const TRUST_START = 3;
export const TRUST_MAX = 5;
/** 이 이상이면 의리: 섭외료를 깎아 주고 스케줄을 비워 주고 속 얘기를 꺼낸다 */
export const TRUST_LOYAL = 5;
/** 이 이하면 조건부: 섭외료에 웃돈 */
export const TRUST_WARY = 1;
export const WARY_FEE = 2;
export const LOYAL_FEE = -1;

/** 빼 달라던 장면을 내보냈을 때 */
export const HURT = -2;
/** 찍어 놓고 내보내지 않았을 때(알아는 준다) */
export const KEPT = 0;
export const STEP_TRUST = 1;
export const OFF_TRUST = 1;
export const OFF_PAIR = 1;
/** 본인의 조용한 장면·속 얘기가 방송됐을 때 */
export const WISH = 1;
/** 한 장면도 못 나왔을 때(통편집) */
export const CUT = -1;
/** 속 얘기는 적어도 이만큼 같이 찍은 뒤에 */
export const SECRET_SHOWS = 2;

/** 한 촬영에 끼어들 수 있는 횟수(조연출을 붙이면 +1, 지난 촬영에 스태프를 쉬게 했으면 +1) */
export const STEPS = 1;
export const AIDE_COST = 3;
/** 등 돌린 사람에게 사과하러 가는 값(한 사람에 한 번, 신뢰 +1) */
export const APOLOGY_COST = 2;

export const RUMOR_MAX = 5;
/** 소문: 센 장면이 나간 회마다 +1(둘 이상이면 +2), 한 회를 깨끗하게 내보내면 −1. 소문 1마다 센 장면의 시청률 −1. */
export const RUMOR_STEP_MAX = 2;
/** 소문이 이 이상이면 모두의 섭외료 +1 */
export const RUMOR_BAD = 3;
/** 소문이 이 이상이면 이름값 있는 사람(A급·특급)은 의리가 없는 한 섭외를 거절한다 */
export const RUMOR_SHUN = 5;

export const FIT_PTS = 3;
export const BOND_PTS = 3;
export const HOT_BASE = 8;
export const WARM_BASE = 3;
export const SECRET_BASE = 8;
export const CALM_BASE = 2;
/** 그 사람의 조용한 장면을 한 번 내보낼 때마다 다음 조용한 장면에 붙는 팬 */
export const FAN_STEP = 3;
export const FAN_MAX = 6;
export const PLACE_HOT = 9;
export const PLACE_WARM = 5;

/** 방송에 얼굴이 나간 사람은 회마다 자란다(통편집이면 안 자란다). 여기까지. */
export const GROW_MAX = 6;

export const HIRE_CAP: Readonly<Record<Level, number>> = { 1: 2, 2: 3, 3: 3 };
/** 누적 시청률이 이만큼 쌓이면 프로그램 급이 오른다 */
export const LEVEL_AT: Readonly<Record<2 | 3, number>> = { 2: 40, 3: 110 };
/** 두 회마다 넘겨야 하는 평균 시청률 */
export const TARGETS: readonly number[] = [18, 22, 25, 29];
/** 국장의 꿈: 마지막 두 회 평균 */
export const DREAM = 37;
export const STRIKES_OUT = 2;
/** 사단: 끝까지 의리로 남은 사람이 이만큼 */
export const CREW_SIZE = 3;
export const REEL_MAX = 12;

export interface StarDef {
  id: StarId;
  tier: Tier;
  power: number;
  fee: number;
  /** 한 번 자랄 때 오르는 힘 */
  grow: number;
}

export const STARS: readonly StarDef[] = [
  { id: 'mc', tier: 'S', power: 12, fee: 7, grow: 1 },
  { id: 'judge', tier: 'A', power: 8, fee: 5, grow: 1 },
  { id: 'idol', tier: 'A', power: 7, fee: 5, grow: 1 },
  { id: 'mukbang', tier: 'B', power: 5, fee: 3, grow: 1 },
  { id: 'trot', tier: 'B', power: 5, fee: 3, grow: 1 },
  { id: 'mom', tier: 'B', power: 5, fee: 3, grow: 1 },
  { id: 'rookie', tier: 'C', power: 2, fee: 1, grow: 2 },
  { id: 'comic', tier: 'C', power: 3, fee: 1, grow: 1 },
];

const TIERS_AT: Readonly<Record<Level, readonly Tier[]>> = { 1: ['C', 'B'], 2: ['C', 'B', 'A'], 3: ['C', 'B', 'A', 'S'] };

export interface PlaceDef {
  ep: number;
  id: PlaceId;
  /** 이 장소와 잘 맞는 사람(+3) */
  fits: readonly StarId[];
}

export const PLACES: readonly PlaceDef[] = [
  { ep: 1, id: 'market', fits: ['mukbang', 'mom'] },
  { ep: 2, id: 'sea', fits: ['trot', 'rookie'] },
  { ep: 3, id: 'school', fits: ['comic', 'idol'] },
  { ep: 4, id: 'sauna', fits: ['mom', 'judge'] },
  { ep: 5, id: 'kimjang', fits: ['mukbang', 'trot'] },
  { ep: 6, id: 'station', fits: ['rookie', 'judge'] },
  { ep: 7, id: 'island', fits: ['idol', 'comic'] },
  { ep: 8, id: 'terminal', fits: ['mc', 'rookie'] },
];

export interface PairDef {
  id: PairId;
  who: readonly [StarId, StarId];
  /** 그대로 찍은 장면이 나가면 다치는 쪽 */
  hurt: StarId;
}

export const PAIRS: readonly PairDef[] = [
  { id: 'mc+comic', who: ['mc', 'comic'], hurt: 'comic' },
  { id: 'judge+rookie', who: ['judge', 'rookie'], hurt: 'rookie' },
  { id: 'idol+trot', who: ['idol', 'trot'], hurt: 'idol' },
  { id: 'mukbang+mom', who: ['mukbang', 'mom'], hurt: 'mukbang' },
  { id: 'judge+mom', who: ['judge', 'mom'], hurt: 'judge' },
  { id: 'comic+mukbang', who: ['comic', 'mukbang'], hurt: 'comic' },
];

export interface EventDef {
  id: EventId;
  kind: 'solo' | 'pair' | 'place' | 'easy';
  who: StarId[];
  hurt: StarId | null;
}

export const starDef = (id: StarId): StarDef => STARS.find((s) => s.id === id) as StarDef;
export const placeOf = (ep: number): PlaceDef => PLACES[Math.min(PLACES.length, Math.max(1, ep)) - 1];
export const pairOf = (a: StarId, b: StarId): PairDef | undefined => PAIRS.find((p) => p.who.includes(a) && p.who.includes(b) && a !== b);

export function eventDef(id: EventId): EventDef {
  if (id.startsWith('at:') || id.startsWith('x:')) return { id, kind: 'place', who: [], hurt: null };
  if (id.startsWith('easy:')) return { id, kind: 'easy', who: [id.slice(5) as StarId], hurt: null };
  const pair = PAIRS.find((p) => p.id === id);
  if (pair) return { id, kind: 'pair', who: [...pair.who], hurt: pair.hurt };
  const star = id.slice(0, -1) as StarId;
  return { id, kind: 'solo', who: [star], hurt: star };
}

/* ───────── 상태 ───────── */

export interface StarState {
  trust: number;
  grown: number;
  /** 함께 찍은 횟수 */
  shows: number;
  /** 조용한 장면이 방송된 횟수 */
  fans: number;
  /** 속 얘기 장면이 이미 방송됐는가 */
  secret: boolean;
  /** 사과하러 간 적이 있는가 */
  sorry: boolean;
}

export interface Shoot {
  cast: StarId[];
  fees: number;
  events: EventId[];
  acts: Act[];
  /** 이번 촬영에 끼어들 수 있는 횟수 */
  steps: number;
}

export interface Clip {
  key: string;
  kind: ClipKind;
  pts: number;
  /** 이 장면에 얼굴이 나오는 사람(분량) */
  about: StarId[];
  /** 방송되면 다치는 사람 */
  hurt: StarId | null;
  /** 방송되면 좋아하는 사람 */
  wish: StarId[];
  event: EventId | null;
  star: StarId | null;
  /** 조용한 장면의 몇 번째 글인가 */
  n: number;
}

export interface Parts {
  clips: number;
  fit: number;
  bond: number;
  jitter: number;
}

export interface StarNote {
  id: StarId;
  mood: Mood;
  delta: number;
  /** 방송 뒤 신뢰 */
  trust: number;
}

export interface EpisodeRecord {
  ep: number;
  cast: StarId[];
  fees: number;
  acts: { event: EventId; act: Act }[];
  clips: Clip[];
  aired: string[];
  rating: number;
  parts: Parts;
  income: number;
  notes: StarNote[];
  grew: StarId[];
  /** 이번 회를 쉬면서 서운함이 한 칸 풀린 사람 */
  healed: StarId[];
  levelUp: Level | null;
  bonds: { id: PairId; bond: Bond }[];
  /** 방송 전 소문 */
  rumorWas: number;
  /** 방송 뒤 소문 */
  rumor: number;
  /** 이번에 센 장면이 몇 개 나갔는가 */
  harsh: number;
  /** 스태프가 쉬어서 다음 촬영에 끼어들기 +1 */
  rest: boolean;
}

export interface Review {
  block: number;
  avg: number;
  target: number;
  pass: boolean;
}

export interface Run {
  v: 1;
  seed: number;
  /** 지금 몇 회인가(1~8) */
  ep: number;
  budget: number;
  rumor: number;
  fame: number;
  level: Level;
  strikes: number;
  /** 조연출을 붙였는가(끼어들기 +1) */
  aide: boolean;
  rest: boolean;
  /** 이번 회 시작에 국장이 예산을 채워 줬는가 */
  bailed: boolean;
  stars: Record<StarId, StarState>;
  bonds: Partial<Record<PairId, Bond>>;
  used: EventId[];
  shoot: Shoot | null;
  history: EpisodeRecord[];
  reviews: Review[];
  ending: EndingId | null;
}

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const half = (n: number) => Math.ceil(n / 2);
const tag = (s: string) => hash32(s);

export function newRun(seed: number): Run {
  const stars = {} as Record<StarId, StarState>;
  for (const id of STAR_IDS) stars[id] = { trust: TRUST_START, grown: 0, shows: 0, fans: 0, secret: false, sorry: false };
  return {
    v: 1,
    seed: seed >>> 0,
    ep: 1,
    budget: START_BUDGET,
    rumor: 0,
    fame: 0,
    level: 1,
    strikes: 0,
    aide: false,
    rest: false,
    bailed: false,
    stars,
    bonds: {},
    used: [],
    shoot: null,
    history: [],
    reviews: [],
    ending: null,
  };
}

/* ───────── 읽기 ───────── */

/** 이번 회 방송이 끝났는가 */
export const aired = (run: Run): boolean => run.history.length >= run.ep;
export const lastRecord = (run: Run): EpisodeRecord | undefined => run.history[run.history.length - 1];
export const blockOf = (ep: number): number => Math.ceil(ep / 2);
export const targetOf = (block: number): number => TARGETS[clamp(block, 1, TARGETS.length) - 1];
export const powerOf = (run: Run, id: StarId): number => starDef(id).power + run.stars[id].grown;
export const isLoyal = (run: Run, id: StarId): boolean => run.stars[id].trust >= TRUST_LOYAL;

export function feeOf(run: Run, id: StarId): number {
  const st = run.stars[id];
  const loyal = st.trust >= TRUST_LOYAL;
  let fee = starDef(id).fee;
  if (!loyal) fee += Math.floor(st.grown / 2);
  if (st.trust <= TRUST_WARY) fee += WARY_FEE;
  if (run.rumor >= RUMOR_BAD) fee += 1;
  if (loyal) fee += LOYAL_FEE;
  return Math.max(1, fee);
}

/** 이번 회에 다른 촬영이 잡힌 사람(2회부터 한 명). 의리로 묶인 사람은 스케줄을 비운다. */
export function busyOf(run: Run): StarId | null {
  if (run.ep < 2) return null;
  const pool = STARS.filter((s) => TIERS_AT[run.level].includes(s.tier) && run.stars[s.id].trust > 0 && run.stars[s.id].trust < TRUST_LOYAL).map((s) => s.id);
  if (pool.length < 4) return null;
  // 같은 사람이 연달아 빠지지 않게, 씨앗으로 섞은 순서를 회차마다 한 칸씩 돈다
  const order = shuffle(STAR_IDS, makeRng(mix(run.seed, tag('busy'))));
  for (let k = 0; k < order.length; k++) {
    const id = order[(run.ep + k) % order.length];
    if (pool.includes(id)) return id;
  }
  return null;
}

export function statusOf(run: Run, id: StarId): Status {
  if (!TIERS_AT[run.level].includes(starDef(id).tier)) return 'locked';
  if (run.stars[id].trust <= 0) return 'refuse';
  if (run.rumor >= RUMOR_SHUN && run.stars[id].trust < TRUST_LOYAL && (starDef(id).tier === 'S' || starDef(id).tier === 'A')) return 'shun';
  if (busyOf(run) === id) return 'busy';
  return 'ok';
}

/** 같이 섭외할 수 없는 사이(방송에서 틀어진 둘) */
export function clashOf(run: Run, picks: readonly StarId[]): PairDef | undefined {
  return PAIRS.find((p) => run.bonds[p.id] === 'bad' && p.who.every((w) => picks.includes(w)));
}

export function canCast(run: Run, picks: readonly StarId[]): boolean {
  if (run.ending || run.shoot || aired(run)) return false;
  if (new Set(picks).size !== picks.length) return false;
  if (picks.length > HIRE_CAP[run.level]) return false;
  if (picks.some((id) => statusOf(run, id) !== 'ok')) return false;
  if (clashOf(run, picks)) return false;
  return picks.reduce((sum, id) => sum + feeOf(run, id), 0) <= run.budget;
}

export const canHireAide = (run: Run): boolean => !run.aide && !run.shoot && !aired(run) && !run.ending && run.budget >= AIDE_COST;

export function hireAide(run: Run): Run {
  if (!canHireAide(run)) return run;
  return { ...run, aide: true, budget: run.budget - AIDE_COST };
}

/** 등 돌렸거나 조건부인 사람에게 사과하러 갈 수 있는가(한 사람에 한 번) */
export function canApologize(run: Run, id: StarId): boolean {
  const st = run.stars[id];
  return !run.ending && !run.shoot && !aired(run) && st.shows > 0 && st.trust <= TRUST_WARY && !st.sorry && run.budget >= APOLOGY_COST;
}

export function apologize(run: Run, id: StarId): Run {
  if (!canApologize(run, id)) return run;
  const st = run.stars[id];
  return { ...run, budget: run.budget - APOLOGY_COST, stars: { ...run.stars, [id]: { ...st, trust: st.trust + 1, sorry: true } } };
}

/** 섭외한 조합에서 이번 촬영의 사건을 뽑는다: 둘 사이 사건이 먼저, 그다음 각자의 사건. 가운데에는 그 장소의 사건.
 *  각자의 사건을 다 겪은 자리는 현장 돌발이 채우고, 그것도 떨어지면 별일 없는 촬영이 된다. */
export function planEvents(run: Run, cast: readonly StarId[]): EventId[] {
  const rng = makeRng(mix(mix(run.seed, run.ep), tag('events')));
  const sorted = STAR_IDS.filter((id) => cast.includes(id));
  const want = Math.min(2, sorted.length);
  const picked: EventId[] = [];
  const featured = new Set<StarId>();

  const pairs = PAIRS.filter((p) => p.who.every((w) => sorted.includes(w)) && !run.used.includes(p.id));
  if (want > 0 && pairs.length > 0) {
    const p = pairs[Math.floor(rng() * pairs.length)];
    picked.push(p.id);
    p.who.forEach((w) => featured.add(w));
  }
  // 아직 겪지 않은 사건이 남은 사람이 먼저다. 둘 사이 사건에 이미 나온 사람은 그다음.
  const fresh = (id: StarId) => ([`${id}1`, `${id}2`] as SoloId[]).some((e) => !run.used.includes(e));
  const others = shuffle(sorted.filter((id) => !featured.has(id)), rng);
  const again = shuffle(sorted.filter((id) => featured.has(id)), rng);
  const order = [...others.filter(fresh), ...again.filter(fresh), ...others.filter((id) => !fresh(id)), ...again.filter((id) => !fresh(id))];
  for (const id of order) {
    if (picked.length >= want) break;
    const solos: SoloId[] = [`${id}1`, `${id}2`];
    const next = solos.find((e) => !run.used.includes(e) && !picked.includes(e));
    const extra = shuffle(EXTRAS, makeRng(mix(run.seed, tag('extras')))).find((e) => !run.used.includes(e) && !picked.includes(e));
    picked.push(next ?? extra ?? `easy:${id}`);
  }
  const place: PlaceEventId = `at:${placeOf(run.ep).id}`;
  const out: EventId[] = [];
  if (picked[0]) out.push(picked[0]);
  out.push(place);
  if (picked[1]) out.push(picked[1]);
  return out;
}

/* ───────── 촬영 ───────── */

export function beginShoot(run: Run, picks: readonly StarId[]): Run {
  if (!canCast(run, picks)) return run;
  const cast = STAR_IDS.filter((id) => picks.includes(id));
  const fees = cast.reduce((sum, id) => sum + feeOf(run, id), 0);
  const events = planEvents(run, cast);
  const steps = STEPS + (run.aide ? 1 : 0) + (run.rest ? 1 : 0);
  return {
    ...run,
    budget: run.budget - fees,
    rest: false,
    used: [...run.used, ...events.filter((e) => eventDef(e).kind !== 'easy')],
    shoot: { cast, fees, events, acts: [], steps },
  };
}

export const stepsLeft = (run: Run): number => (run.shoot ? run.shoot.steps - run.shoot.acts.filter((a) => a === 'step').length : 0);
export const currentEvent = (run: Run): EventId | null => (run.shoot && run.shoot.acts.length < run.shoot.events.length ? run.shoot.events[run.shoot.acts.length] : null);
export const shootDone = (run: Run): boolean => !!run.shoot && run.shoot.acts.length >= run.shoot.events.length;

export function canAct(run: Run, act: Act): boolean {
  const ev = currentEvent(run);
  if (!ev) return false;
  if (eventDef(ev).kind === 'easy') return act === 'roll';
  return act !== 'step' || stepsLeft(run) > 0;
}

export function actOn(run: Run, act: Act): Run {
  if (!run.shoot || !canAct(run, act)) return run;
  return { ...run, shoot: { ...run.shoot, acts: [...run.shoot.acts, act] } };
}

/** 센 장면은 자주 내보낼수록 덜 먹힌다: 소문 1마다 −1 */
export const hotPts = (run: Run, raw: number): number => Math.max(1, raw - run.rumor);

/** 이 사건에서 이 선택을 하면 어떤 장면이 찍히는가(없으면 null) */
export function clipFor(run: Run, cast: readonly StarId[], event: EventId, act: Act): Clip | null {
  const def = eventDef(event);
  const key = `ev:${event}`;
  const blank = { key, event, star: null, n: 0 } as const;
  if (def.kind === 'easy') {
    const id = def.who[0];
    return { ...blank, kind: 'warm', pts: WARM_BASE - 1 + half(powerOf(run, id)), about: [id], hurt: null, wish: [] };
  }
  if (act === 'off') return null;
  if (def.kind === 'place') {
    return act === 'roll'
      ? { ...blank, kind: 'hot', pts: hotPts(run, PLACE_HOT), about: [...cast], hurt: null, wish: [] }
      : { ...blank, kind: 'warm', pts: PLACE_WARM, about: [...cast], hurt: null, wish: [] };
  }
  const top = Math.max(...def.who.map((w) => powerOf(run, w)));
  const extra = def.kind === 'pair' ? 1 : 0;
  return act === 'roll'
    ? { ...blank, kind: 'hot', pts: hotPts(run, HOT_BASE + half(top) + extra), about: [...def.who], hurt: def.hurt, wish: [] }
    : { ...blank, kind: 'warm', pts: WARM_BASE + half(top) + extra, about: [...def.who], hurt: null, wish: [...def.who] };
}

/** 지금까지 찍힌 장면 전부: 각자의 분량·조용한 순간·속 얘기 + 사건에서 나온 장면 */
export function clipsOf(run: Run): Clip[] {
  const shoot = run.shoot;
  if (!shoot) return [];
  const out: Clip[] = [];
  for (const id of shoot.cast) {
    out.push({ key: `base:${id}`, kind: 'base', pts: powerOf(run, id), about: [id], hurt: null, wish: [], event: null, star: id, n: 0 });
  }
  shoot.acts.forEach((act, i) => {
    const clip = clipFor(run, shoot.cast, shoot.events[i], act);
    if (clip) out.push(clip);
  });
  for (const id of shoot.cast) {
    const st = run.stars[id];
    if (st.trust >= TRUST_LOYAL && st.shows >= SECRET_SHOWS && !st.secret) {
      out.push({ key: `secret:${id}`, kind: 'secret', pts: SECRET_BASE + half(powerOf(run, id)), about: [id], hurt: null, wish: [id], event: null, star: id, n: 0 });
    }
  }
  for (const id of shoot.cast) {
    const st = run.stars[id];
    out.push({ key: `calm:${id}`, kind: 'calm', pts: CALM_BASE + Math.min(FAN_MAX, st.fans * FAN_STEP), about: [id], hurt: null, wish: [id], event: null, star: id, n: st.shows % 3 });
  }
  for (let i = out.length; i < AIR_SLOTS; i++) {
    out.push({ key: `filler:${i}`, kind: 'filler', pts: 0, about: [], hurt: null, wish: [], event: null, star: null, n: i });
  }
  return out;
}

export function validPicks(run: Run, picks: readonly string[]): boolean {
  if (!shootDone(run)) return false;
  const keys = clipsOf(run).map((c) => c.key);
  return picks.length === AIR_SLOTS && new Set(picks).size === AIR_SLOTS && picks.every((k) => keys.includes(k));
}

function scoreOf(run: Run, picks: readonly string[]): { parts: Omit<Parts, 'jitter'>; seen: Set<StarId>; airedClips: Clip[] } {
  const shoot = run.shoot as Shoot;
  const airedClips = clipsOf(run).filter((c) => picks.includes(c.key));
  const seen = new Set<StarId>();
  airedClips.forEach((c) => c.about.forEach((id) => seen.add(id)));
  const clips = airedClips.reduce((sum, c) => sum + c.pts, 0);
  const fit = placeOf(run.ep).fits.filter((id) => shoot.cast.includes(id) && seen.has(id)).length * FIT_PTS;
  const bond = PAIRS.filter((p) => run.bonds[p.id] === 'good' && p.who.every((w) => shoot.cast.includes(w) && seen.has(w))).length * BOND_PTS;
  return { parts: { clips, fit, bond }, seen, airedClips };
}

/** 이 셋을 내보내면 예상 시청률(오차 ±1) */
export function forecast(run: Run, picks: readonly string[]): number {
  if (!run.shoot) return 0;
  const { parts } = scoreOf(run, picks);
  return parts.clips + parts.fit + parts.bond;
}

/** 이 셋을 내보내면 분량이 하나도 없는 사람 */
export function cutOf(run: Run, picks: readonly string[]): StarId[] {
  if (!run.shoot) return [];
  const { seen } = scoreOf(run, picks);
  return run.shoot.cast.filter((id) => !seen.has(id));
}

/* ───────── 방송 ───────── */

export function airEpisode(run: Run, picks: readonly string[]): Run {
  const shoot = run.shoot;
  if (!shoot || run.ending || aired(run) || !validPicks(run, picks)) return run;
  const all = clipsOf(run);
  const { parts, seen, airedClips } = scoreOf(run, picks);
  const jitter = Math.floor(makeRng(mix(mix(run.seed, run.ep), tag('jitter')))() * 3) - 1;
  const rating = Math.max(0, parts.clips + parts.fit + parts.bond + jitter);

  const delta = {} as Record<StarId, number>;
  const flag = {} as Record<StarId, { hurt: boolean; kept: boolean }>;
  for (const id of shoot.cast) {
    delta[id] = 0;
    flag[id] = { hurt: false, kept: false };
  }
  const bonds: { id: PairId; bond: Bond }[] = [];
  let harsh = 0;
  let rest = false;

  shoot.events.forEach((event, i) => {
    const def = eventDef(event);
    const act = shoot.acts[i];
    if (def.kind === 'easy') return;
    const onAir = picks.includes(`ev:${event}`);
    if (def.kind === 'place') {
      if (act === 'off') rest = true;
      if (act === 'roll' && onAir) harsh += 1;
      return;
    }
    if (act === 'step') {
      def.who.forEach((w) => (delta[w] += STEP_TRUST));
      if (def.kind === 'pair') bonds.push({ id: event as PairId, bond: 'good' });
    } else if (act === 'off') {
      def.who.forEach((w) => (delta[w] += def.kind === 'pair' ? OFF_PAIR : OFF_TRUST));
    } else if (def.hurt) {
      if (onAir) {
        delta[def.hurt] += HURT;
        flag[def.hurt].hurt = true;
        harsh += 1;
        if (def.kind === 'pair') bonds.push({ id: event as PairId, bond: 'bad' });
      } else {
        delta[def.hurt] += KEPT;
        flag[def.hurt].kept = true;
      }
    }
  });

  const stars = { ...run.stars };
  for (const id of shoot.cast) stars[id] = { ...stars[id], shows: stars[id].shows + 1 };
  for (const c of airedClips) {
    if (c.kind === 'calm' || c.kind === 'secret') c.wish.forEach((w) => (delta[w] += WISH));
    if (c.kind === 'calm' && c.star) stars[c.star] = { ...stars[c.star], fans: stars[c.star].fans + 1 };
    if (c.kind === 'secret' && c.star) stars[c.star] = { ...stars[c.star], secret: true };
  }
  for (const id of shoot.cast) if (!seen.has(id)) delta[id] += CUT;

  const grew: StarId[] = [];
  const notes: StarNote[] = [];
  for (const id of shoot.cast) {
    const before = stars[id].trust;
    const trust = clamp(before + delta[id], 0, TRUST_MAX);
    let grown = stars[id].grown;
    if (seen.has(id) && grown < GROW_MAX) {
      grown = Math.min(GROW_MAX, grown + starDef(id).grow);
      grew.push(id);
    }
    stars[id] = { ...stars[id], trust, grown };
    const mood: Mood = flag[id].hurt ? 'hurt' : !seen.has(id) && delta[id] < 0 ? 'cut' : flag[id].kept ? 'kept' : delta[id] > 0 ? 'wish' : 'plain';
    notes.push({ id, mood, delta: trust - before, trust });
  }

  const healed: StarId[] = [];
  for (const id of STAR_IDS) {
    if (shoot.cast.includes(id)) continue;
    if (stars[id].trust > 0 && stars[id].trust < TRUST_START) {
      stars[id] = { ...stars[id], trust: stars[id].trust + 1 };
      healed.push(id);
    }
  }

  const nextBonds = { ...run.bonds };
  bonds.forEach((b) => (nextBonds[b.id] = b.bond));
  const rumor = harsh > 0 ? Math.min(RUMOR_MAX, run.rumor + Math.min(RUMOR_STEP_MAX, harsh)) : Math.max(0, run.rumor - 1);
  const fame = run.fame + rating;
  const level: Level = fame >= LEVEL_AT[3] ? 3 : fame >= LEVEL_AT[2] ? 2 : 1;
  const income = BASE_INCOME + Math.round(rating * INCOME_RATE);

  const record: EpisodeRecord = {
    ep: run.ep,
    cast: shoot.cast,
    fees: shoot.fees,
    acts: shoot.events.map((event, i) => ({ event, act: shoot.acts[i] })),
    clips: all,
    aired: all.filter((c) => picks.includes(c.key)).map((c) => c.key),
    rating,
    parts: { ...parts, jitter },
    income,
    notes,
    grew,
    healed,
    levelUp: level > run.level ? level : null,
    bonds,
    rumorWas: run.rumor,
    rumor,
    harsh,
    rest,
  };

  return {
    ...run,
    budget: run.budget + income,
    rumor,
    fame,
    level: level > run.level ? level : run.level,
    rest,
    stars,
    bonds: nextBonds,
    shoot: null,
    history: [...run.history, record],
  };
}

/** 두 회 묶음의 평균(소수 첫째 자리) */
export function blockAverage(run: Run, block: number): number {
  const recs = run.history.filter((r) => blockOf(r.ep) === block);
  if (recs.length === 0) return 0;
  return Math.round((recs.reduce((sum, r) => sum + r.rating, 0) / recs.length) * 10) / 10;
}

/** 지금 시청률 회의를 할 차례인가(두 회마다) */
export const reviewDue = (run: Run): boolean => aired(run) && run.ep % 2 === 0 && run.reviews.length < run.ep / 2;

export const loyalCount = (run: Run): number => STAR_IDS.filter((id) => run.stars[id].shows > 0 && run.stars[id].trust >= TRUST_LOYAL).length;

export function endingOf(run: Run): EndingId {
  if (run.strikes >= STRIKES_OUT) return 'axed';
  const last = run.reviews[run.reviews.length - 1];
  const dream = !!last && last.block === TARGETS.length && last.avg >= DREAM;
  const crew = loyalCount(run) >= CREW_SIZE;
  if (dream && crew) return 'legend';
  if (crew) return 'crew';
  if (dream) return 'hit';
  return run.strikes === 0 ? 'plain' : 'scrape';
}

/** 방송이 끝난 뒤 다음으로: 두 회마다 회의를 하고, 끝이면 엔딩을 정한다 */
export function advance(run: Run): Run {
  if (run.ending || !aired(run)) return run;
  let next: Run = run;
  if (reviewDue(run)) {
    const block = run.ep / 2;
    const avg = blockAverage(run, block);
    const target = targetOf(block);
    const pass = avg >= target;
    next = { ...next, strikes: next.strikes + (pass ? 0 : 1), reviews: [...next.reviews, { block, avg, target, pass }] };
  }
  if (next.strikes >= STRIKES_OUT || next.ep >= EPISODES) return { ...next, ending: endingOf(next) };
  const bailed = next.budget < BUDGET_FLOOR;
  return { ...next, ep: next.ep + 1, bailed, budget: bailed ? BUDGET_FLOOR : next.budget };
}

/* ───────── 끝 화면 ───────── */

export interface ReelItem {
  ep: number;
  star: StarId;
  n: number;
}

/** 미방송분: 찍혔지만 한 번도 나가지 않은 조용한 장면(같은 순간은 한 번만). 너무 길면 고르게 추린다. */
export function reelOf(run: Run): ReelItem[] {
  const airedOnce = new Set<string>();
  for (const rec of run.history) {
    for (const c of rec.clips) if (c.kind === 'calm' && c.star && rec.aired.includes(c.key)) airedOnce.add(`${c.star}:${c.n}`);
  }
  const all: ReelItem[] = [];
  const have = new Set<string>();
  for (const rec of run.history) {
    for (const c of rec.clips) {
      if (c.kind !== 'calm' || !c.star) continue;
      const id = `${c.star}:${c.n}`;
      if (airedOnce.has(id) || have.has(id)) continue;
      have.add(id);
      all.push({ ep: rec.ep, star: c.star, n: c.n });
    }
  }
  if (all.length <= REEL_MAX) return all;
  const out: ReelItem[] = [];
  for (let i = 0; i < REEL_MAX; i++) out.push(all[Math.floor((i * all.length) / REEL_MAX)]);
  return out;
}

export interface Tally {
  hot: number;
  warm: number;
  calm: number;
  base: number;
  secret: number;
  /** 카메라를 끈 횟수 */
  off: number;
  /** 찍혔지만 나가지 않은 조용한 장면 수 */
  shelved: number;
}

export function tallyOf(run: Run): Tally {
  const t: Tally = { hot: 0, warm: 0, calm: 0, base: 0, secret: 0, off: 0, shelved: 0 };
  for (const rec of run.history) {
    for (const c of rec.clips) {
      const on = rec.aired.includes(c.key);
      if (on && c.kind !== 'filler') t[c.kind] += 1;
      if (!on && c.kind === 'calm') t.shelved += 1;
    }
    t.off += rec.acts.filter((a) => a.act === 'off').length;
  }
  return t;
}

export function isRun(x: unknown): x is Run {
  if (!x || typeof x !== 'object') return false;
  const r = x as Partial<Run>;
  if (r.v !== 1 || typeof r.seed !== 'number' || typeof r.ep !== 'number' || typeof r.budget !== 'number') return false;
  if (!r.stars || typeof r.stars !== 'object' || !Array.isArray(r.history) || !Array.isArray(r.reviews) || !Array.isArray(r.used)) return false;
  if (r.ep < 1 || r.ep > EPISODES || r.history.length > r.ep) return false;
  return STAR_IDS.every((id) => {
    const s = (r.stars as Record<string, Partial<StarState> | undefined>)[id];
    return !!s && typeof s.trust === 'number' && typeof s.grown === 'number' && typeof s.shows === 'number';
  });
}
