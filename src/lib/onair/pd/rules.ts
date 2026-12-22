/**
 * /onair/pd — 통합 뼈대의 규칙(2026-12-22, 시제품). 설계는 docs/planning/onair-unified-onepage.md.
 * 글은 ./content.ts, 화면은 src/app/onair/pd. 섭외 뼈대(../cast)를 뼈대로 삼고 나머지 판의 요소를 박자를 달리해 얹었다.
 *
 * 한 판 = 채널 13 야외 예능 「일단 내려 봐」의 PD로 3년(3시즌 × 4회 = 12회).
 *  - 매 회: 섭외 → 현장 사건 → 편집 책상(순서가 있고, 조용한 순간에 낚시 자막을 붙일 수 있다) → 방송 → 출연자 문자.
 *  - 두 회마다: 시청률 회의. 목표 미달이면 경위서(두 장이면 폐지). 경쟁 채널 구 PD와도 견준다.
 *  - 시즌 마지막 회: 생방송 특집. 편집이 없어서 현장에서 고른 것이 그대로 나간다.
 *  - 시즌이 바뀔 때: 개편. 시간대 사다리(새벽 3시 → 밤 11시 → 저녁 8시, 거절할 수 있다), PD 특기 하나,
 *    1년 뒤 달라져 돌아오는 사람들, 새 얼굴 둘.
 * 순수 함수만 둔다(Math.random·Date 금지). 같은 씨앗·같은 선택 → 같은 결과.
 */
import { hash32, makeRng, mix, shuffle } from '../rng';

export type OldStar = 'mc' | 'judge' | 'idol' | 'mukbang' | 'trot' | 'mom' | 'rookie' | 'comic';
export type NewStar = 'retro' | 'wrestler' | 'doctor' | 'granny';
export type StarId = OldStar | NewStar;
export type Tier = 'S' | 'A' | 'B' | 'C';
/** 시간대: 1 새벽 3시 · 2 밤 11시 · 3 저녁 8시 */
export type Level = 1 | 2 | 3;
export type Act = 'roll' | 'step' | 'off';
/** bait = 낚시 자막을 붙인 조용한 순간 */
export type ClipKind = 'base' | 'calm' | 'hot' | 'warm' | 'secret' | 'bait' | 'filler';
export type Bond = 'good' | 'bad';
export type Mood = 'hurt' | 'cut' | 'kept' | 'wish' | 'plain';
export type Status = 'ok' | 'unmet' | 'locked' | 'refuse' | 'shun' | 'poached';
export type Perk = 'field' | 'edit' | 'cast';
export type EndingId = 'axed' | 'legend' | 'hit' | 'crew' | 'dawn' | 'plain' | 'scrape';
export type PlaceId = 'market' | 'sea' | 'school' | 'lot' | 'sauna' | 'kimjang' | 'station' | 'plaza' | 'island' | 'orchard' | 'snow' | 'terminal';
export type SoloId = `${OldStar}1` | `${OldStar}2` | `${NewStar}1`;
export type PairId = 'mc+comic' | 'judge+rookie' | 'idol+trot' | 'mukbang+mom' | 'judge+mom' | 'comic+mukbang';
export type PlaceEventId = `at:${PlaceId}`;
export type ExtraId = 'x:dog' | 'x:power' | 'x:elder' | 'x:drone' | 'x:feast' | 'x:lost' | 'x:script' | 'x:mic' | 'x:kid';
export type EasyId = `easy:${StarId}`;
export type EventId = SoloId | PairId | PlaceEventId | ExtraId | EasyId;
/** 1년이 지나 돌아온 사람의 근황 */
export type YearNote = 'gone' | 'loyal' | 'grown' | 'wary' | 'same';

export const OLD_STARS: readonly OldStar[] = ['mc', 'judge', 'idol', 'mukbang', 'trot', 'mom', 'rookie', 'comic'];
export const STAR_IDS: readonly StarId[] = [...OLD_STARS, 'retro', 'wrestler', 'doctor', 'granny'];
export const ALL_ENDINGS: readonly EndingId[] = ['legend', 'crew', 'hit', 'dawn', 'plain', 'scrape', 'axed'];
export const ACTS: readonly Act[] = ['roll', 'step', 'off'];
export const PERKS: readonly Perk[] = ['field', 'edit', 'cast'];
export const EXTRAS: readonly ExtraId[] = ['x:dog', 'x:power', 'x:elder', 'x:drone', 'x:feast', 'x:lost'];
/** 생방송에서만 터지는 돌발(마지막 회가 정할 것 없이 지나가지 않게) */
export const LIVE_EXTRAS: readonly ExtraId[] = ['x:script', 'x:mic', 'x:kid'];

/* ───────── 숫자 ───────── */

export const SEASONS = 3;
export const SEASON_LEN = 4;
export const EPISODES = SEASONS * SEASON_LEN;
/** 한 회에 방송되는 장면 수(편집형 특기면 +1) */
export const AIR_SLOTS = 3;
export const START_BUDGET = 5;
export const BUDGET_FLOOR = 2;
export const BASE_INCOME = 2;
export const INCOME_RATE = 0.12;
/** 시간대가 한 칸 오를 때마다 회당 제작비가 이만큼 는다 */
export const LEVEL_INCOME = 2;

export const TRUST_START = 3;
export const TRUST_MAX = 5;
export const TRUST_LOYAL = 5;
export const TRUST_WARY = 1;
export const WARY_FEE = 2;
export const LOYAL_FEE = -1;
export const HURT = -2;
export const STEP_TRUST = 1;
export const OFF_TRUST = 1;
export const WISH = 1;
export const CUT = -1;
export const SECRET_SHOWS = 2;

export const STEPS = 1;
export const APOLOGY_COST = 2;
/** 구 PD가 먼저 잡은 사람을 웃돈으로 데려오는 값 */
export const OUTBID_COST = 2;

export const RUMOR_MAX = 5;
export const RUMOR_STEP_MAX = 2;
export const RUMOR_BAD = 3;
export const RUMOR_SHUN = 5;

export const FIT_PTS = 3;
export const BOND_PTS = 3;
export const HOT_BASE = 8;
export const WARM_BASE = 3;
export const SECRET_BASE = 8;
export const CALM_BASE = 2;
export const FAN_STEP = 3;
export const FAN_MAX = 6;
export const PLACE_HOT = 9;
export const PLACE_WARM = 5;
export const GROW_MAX = 6;

/** 마지막 칸이 센 장면이면 이번 회에 붙는 화제 */
export const END_HOT = 3;
/** 마지막 칸이 조용한 순간·속 얘기면 다음 회에 붙는 여운 */
export const ECHO = 3;
/** 좋은 시간대를 사양할 때마다 붙는 고정 시청자(끝까지) */
export const STAY_PTS = 2;
/** 생방송에서 카메라를 돌린 자리(화면 전환) */
export const LIVE_OFF = 2;

export const HIRE_CAP: Readonly<Record<Level, number>> = { 1: 2, 2: 3, 3: 3 };
/** 두 회 묶음(1~6)의 목표: 새벽 기준 + 시간대 몫 + 사양한 횟수 × 3 */
export const TARGET_BY_BLOCK: readonly number[] = [17, 19, 20, 22, 23, 25];
export const TARGET_LEVEL: Readonly<Record<Level, number>> = { 1: 0, 2: 4, 3: 11 };
/** 좋은 시간대를 사양하면 국장이 목표를 이만큼 올린다("그럼 거기서 증명해 봐") */
export const STAY_TARGET = 3;
/** 국장의 꿈: 마지막 두 회 평균 */
export const DREAM = 43;
export const STRIKES_OUT = 2;
export const CREW_SIZE = 3;
export const REEL_MAX = 12;
/** 구 PD의 시청률: 내 목표보다 이만큼 위 + 등 돌려 건너간 사람 한 명마다 +2 */
export const RIVAL_EDGE = 4;
export const RIVAL_PER_DEFECTOR = 2;
export const RIVAL_BONUS = 2;

export interface StarDef {
  id: StarId;
  tier: Tier;
  power: number;
  fee: number;
  grow: number;
  /** 몇 번째 시즌부터 나오는가 */
  from: number;
}

export const STARS: readonly StarDef[] = [
  { id: 'mc', tier: 'S', power: 12, fee: 7, grow: 1, from: 1 },
  { id: 'judge', tier: 'A', power: 8, fee: 5, grow: 1, from: 1 },
  { id: 'idol', tier: 'A', power: 7, fee: 5, grow: 1, from: 1 },
  { id: 'mukbang', tier: 'B', power: 5, fee: 3, grow: 1, from: 1 },
  { id: 'trot', tier: 'B', power: 5, fee: 3, grow: 1, from: 1 },
  { id: 'mom', tier: 'B', power: 5, fee: 3, grow: 1, from: 1 },
  { id: 'rookie', tier: 'C', power: 2, fee: 1, grow: 2, from: 1 },
  { id: 'comic', tier: 'C', power: 3, fee: 1, grow: 1, from: 1 },
  { id: 'retro', tier: 'B', power: 5, fee: 3, grow: 1, from: 2 },
  { id: 'wrestler', tier: 'C', power: 4, fee: 2, grow: 1, from: 2 },
  { id: 'doctor', tier: 'C', power: 3, fee: 1, grow: 2, from: 3 },
  { id: 'granny', tier: 'B', power: 6, fee: 3, grow: 1, from: 3 },
];

const TIERS_AT: Readonly<Record<Level, readonly Tier[]>> = { 1: ['C', 'B'], 2: ['C', 'B', 'A'], 3: ['C', 'B', 'A', 'S'] };

export interface PlaceDef {
  ep: number;
  id: PlaceId;
  fits: readonly StarId[];
}

export const PLACES: readonly PlaceDef[] = [
  { ep: 1, id: 'market', fits: ['mukbang', 'mom'] },
  { ep: 2, id: 'sea', fits: ['trot', 'rookie'] },
  { ep: 3, id: 'school', fits: ['comic', 'mukbang'] },
  { ep: 4, id: 'lot', fits: ['comic', 'trot'] },
  { ep: 5, id: 'sauna', fits: ['mom', 'wrestler'] },
  { ep: 6, id: 'kimjang', fits: ['mukbang', 'retro'] },
  { ep: 7, id: 'station', fits: ['rookie', 'judge'] },
  { ep: 8, id: 'plaza', fits: ['idol', 'retro'] },
  { ep: 9, id: 'island', fits: ['doctor', 'comic'] },
  { ep: 10, id: 'orchard', fits: ['granny', 'mukbang'] },
  { ep: 11, id: 'snow', fits: ['wrestler', 'trot'] },
  { ep: 12, id: 'terminal', fits: ['mc', 'rookie'] },
];

export interface PairDef {
  id: PairId;
  who: readonly [StarId, StarId];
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

const isOld = (id: StarId): id is OldStar => (OLD_STARS as readonly string[]).includes(id);
export const soloIds = (id: StarId): SoloId[] => (isOld(id) ? [`${id}1`, `${id}2`] : [`${id as NewStar}1`]);
export const starDef = (id: StarId): StarDef => STARS.find((s) => s.id === id) as StarDef;
export const placeOf = (ep: number): PlaceDef => PLACES[Math.min(PLACES.length, Math.max(1, ep)) - 1];
export const seasonOf = (ep: number): number => Math.ceil(ep / SEASON_LEN);
/** 시즌 마지막 회는 생방송 특집 */
export const isLive = (ep: number): boolean => ep % SEASON_LEN === 0;
export const blockOf = (ep: number): number => Math.ceil(ep / 2);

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
  shows: number;
  fans: number;
  secret: boolean;
  sorry: boolean;
  /** 이번 시즌에 방송에 얼굴이 나간 횟수(개편 때 이만큼 자란다) */
  seen: number;
}

export interface Shoot {
  cast: StarId[];
  fees: number;
  events: EventId[];
  acts: Act[];
  steps: number;
}

export interface Clip {
  key: string;
  kind: ClipKind;
  pts: number;
  about: StarId[];
  hurt: StarId | null;
  wish: StarId[];
  event: EventId | null;
  star: StarId | null;
  n: number;
}

export interface Parts {
  clips: number;
  fit: number;
  bond: number;
  /** 마지막 칸이 센 장면 */
  end: number;
  /** 지난 회의 여운 */
  echo: number;
  /** 고정 시청자 */
  stay: number;
  /** 생방송: 출연진 이름값 */
  names: number;
  jitter: number;
}

export interface StarNote {
  id: StarId;
  mood: Mood;
  delta: number;
  trust: number;
}

export interface EpisodeRecord {
  ep: number;
  live: boolean;
  cast: StarId[];
  fees: number;
  acts: { event: EventId; act: Act }[];
  /** 찍힌 장면 전부(낚시 자막을 붙인 것은 kind 가 bait 로 바뀌어 들어간다) */
  clips: Clip[];
  /** 방송된 순서대로 */
  aired: string[];
  rating: number;
  parts: Parts;
  income: number;
  notes: StarNote[];
  grew: StarId[];
  healed: StarId[];
  bonds: { id: PairId; bond: Bond }[];
  rumorWas: number;
  rumor: number;
  harsh: number;
  rest: boolean;
  /** 다음 회에 붙을 여운 */
  echoNext: number;
}

export interface Review {
  block: number;
  avg: number;
  target: number;
  pass: boolean;
  rival: number;
  win: boolean;
}

/** 시즌 사이 개편: 1년 뒤의 사람들, 시간대 제안, 특기 고르기 */
export interface Break {
  /** 방금 끝난 시즌 */
  season: number;
  /** 국장이 더 좋은 시간대를 내밀었는가 */
  offer: boolean;
  /** gain = 1년 사이 자란 만큼 */
  notes: { id: StarId; note: YearNote; gain: number }[];
  fresh: StarId[];
}

export interface Run {
  v: 1;
  seed: number;
  ep: number;
  budget: number;
  rumor: number;
  level: Level;
  strikes: number;
  perks: Perk[];
  rest: boolean;
  bailed: boolean;
  /** 이번 회에 붙는 여운 */
  echo: number;
  /** 좋은 시간대를 사양한 횟수 */
  stays: number;
  rivalWins: number;
  /** 이번 회에 구 PD가 잡은 사람을 웃돈으로 데려왔는가 */
  outbid: boolean;
  stars: Record<StarId, StarState>;
  bonds: Partial<Record<PairId, Bond>>;
  used: EventId[];
  shoot: Shoot | null;
  history: EpisodeRecord[];
  reviews: Review[];
  break: Break | null;
  ending: EndingId | null;
}

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const half = (n: number) => Math.ceil(n / 2);
const tag = (s: string) => hash32(s);

export function newRun(seed: number): Run {
  const stars = {} as Record<StarId, StarState>;
  for (const id of STAR_IDS) stars[id] = { trust: TRUST_START, grown: 0, shows: 0, fans: 0, secret: false, sorry: false, seen: 0 };
  return {
    v: 1,
    seed: seed >>> 0,
    ep: 1,
    budget: START_BUDGET,
    rumor: 0,
    level: 1,
    strikes: 0,
    perks: [],
    rest: false,
    bailed: false,
    echo: 0,
    stays: 0,
    rivalWins: 0,
    outbid: false,
    stars,
    bonds: {},
    used: [],
    shoot: null,
    history: [],
    reviews: [],
    break: null,
    ending: null,
  };
}

/* ───────── 읽기 ───────── */

export const aired = (run: Run): boolean => run.history.length >= run.ep;
export const lastRecord = (run: Run): EpisodeRecord | undefined => run.history[run.history.length - 1];
export const hasPerk = (run: Run, perk: Perk): boolean => run.perks.includes(perk);
export const targetOf = (block: number, level: Level, stays = 0): number => TARGET_BY_BLOCK[clamp(block, 1, TARGET_BY_BLOCK.length) - 1] + TARGET_LEVEL[level] + stays * STAY_TARGET;
/** 지금 이 판의 그 묶음 목표 */
export const goalOf = (run: Run, block: number): number => targetOf(block, run.level, run.stays);
export const airSlots = (run: Run): number => AIR_SLOTS + (hasPerk(run, 'edit') ? 1 : 0);
export const hireCap = (run: Run): number => HIRE_CAP[run.level];
export const loyalAt = (_run: Run): number => TRUST_LOYAL;
/** 현장형 PD가 끼어들어 살린 장면에 붙는 점수 */
export const FIELD_WARM = 2;
/** 섭외형 PD가 고른 사람의 분량에 붙는 점수 */
export const CAST_BASE = 2;
export const powerOf = (run: Run, id: StarId): number => starDef(id).power + run.stars[id].grown;
export const isLoyal = (run: Run, id: StarId): boolean => run.stars[id].trust >= loyalAt(run);
export const metYet = (run: Run, id: StarId): boolean => starDef(id).from <= seasonOf(run.ep);
/** 등 돌려 경쟁 채널로 건너간 사람들 */
export const defectors = (run: Run): StarId[] => STAR_IDS.filter((id) => run.stars[id].shows > 0 && run.stars[id].trust <= 0);

export function feeOf(run: Run, id: StarId): number {
  const st = run.stars[id];
  const loyal = st.trust >= loyalAt(run);
  let fee = starDef(id).fee;
  if (!loyal) fee += Math.floor(st.grown / 2);
  if (st.trust <= TRUST_WARY) fee += WARY_FEE;
  if (run.rumor >= RUMOR_BAD) fee += 1;
  if (loyal) fee += LOYAL_FEE;
  return Math.max(1, fee);
}

const reachable = (run: Run, id: StarId): boolean => metYet(run, id) && TIERS_AT[run.level].includes(starDef(id).tier);

/** 이번 회에 구 PD가 먼저 전화를 넣은 사람(2회부터 한 명). 의리로 묶인 사람은 넘어가지 않고, 섭외형 PD에게서는 못 빼앗는다. */
export function poachOf(run: Run): StarId | null {
  if (run.ep < 2 || hasPerk(run, 'cast')) return null;
  const pool = STAR_IDS.filter((id) => reachable(run, id) && run.stars[id].trust > 0 && !isLoyal(run, id));
  if (pool.length < 4) return null;
  const order = shuffle(STAR_IDS, makeRng(mix(run.seed, tag('poach'))));
  for (let k = 0; k < order.length; k++) {
    const id = order[(run.ep + k) % order.length];
    if (pool.includes(id)) return id;
  }
  return null;
}

export function statusOf(run: Run, id: StarId): Status {
  if (!metYet(run, id)) return 'unmet';
  if (!TIERS_AT[run.level].includes(starDef(id).tier)) return 'locked';
  if (run.stars[id].trust <= 0) return 'refuse';
  if (run.rumor >= RUMOR_SHUN && !isLoyal(run, id) && (starDef(id).tier === 'S' || starDef(id).tier === 'A')) return 'shun';
  if (!run.outbid && poachOf(run) === id) return 'poached';
  return 'ok';
}

export function clashOf(run: Run, picks: readonly StarId[]): PairDef | undefined {
  return PAIRS.find((p) => run.bonds[p.id] === 'bad' && p.who.every((w) => picks.includes(w)));
}

const casting = (run: Run): boolean => !run.ending && !run.break && !run.shoot && !aired(run);

export function canCast(run: Run, picks: readonly StarId[]): boolean {
  if (!casting(run)) return false;
  if (new Set(picks).size !== picks.length) return false;
  if (picks.length > hireCap(run)) return false;
  if (picks.some((id) => statusOf(run, id) !== 'ok')) return false;
  if (clashOf(run, picks)) return false;
  return picks.reduce((sum, id) => sum + feeOf(run, id), 0) <= run.budget;
}

export function canApologize(run: Run, id: StarId): boolean {
  const st = run.stars[id];
  return casting(run) && st.shows > 0 && st.trust <= TRUST_WARY && !st.sorry && run.budget >= APOLOGY_COST;
}

export function apologize(run: Run, id: StarId): Run {
  if (!canApologize(run, id)) return run;
  const st = run.stars[id];
  return { ...run, budget: run.budget - APOLOGY_COST, stars: { ...run.stars, [id]: { ...st, trust: st.trust + 1, sorry: true } } };
}

/** 구 PD가 먼저 잡은 사람을 웃돈을 얹어 데려온다 */
export const canOutbid = (run: Run): boolean => casting(run) && !run.outbid && poachOf(run) !== null && run.budget >= OUTBID_COST;

export function outbid(run: Run): Run {
  if (!canOutbid(run)) return run;
  return { ...run, outbid: true, budget: run.budget - OUTBID_COST };
}

/** 섭외한 조합에서 이번 촬영의 사건을 뽑는다: 둘 사이 사건, 각자의 사건, 가운데에는 그 장소의 사건. */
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
  const fresh = (id: StarId) => soloIds(id).some((e) => !run.used.includes(e));
  const others = shuffle(sorted.filter((id) => !featured.has(id)), rng);
  const again = shuffle(sorted.filter((id) => featured.has(id)), rng);
  const order = [...others.filter(fresh), ...again.filter(fresh), ...others.filter((id) => !fresh(id)), ...again.filter((id) => !fresh(id))];
  for (const id of order) {
    if (picked.length >= want) break;
    const next = soloIds(id).find((e) => !run.used.includes(e) && !picked.includes(e));
    const normal = shuffle(EXTRAS, makeRng(mix(run.seed, tag('extras'))));
    const extra = (isLive(run.ep) ? [...LIVE_EXTRAS, ...normal] : normal).find((e) => !run.used.includes(e) && !picked.includes(e));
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

export const stepsFor = (run: Run): number => STEPS + (hasPerk(run, 'field') ? 1 : 0) + (run.rest ? 1 : 0);

export function beginShoot(run: Run, picks: readonly StarId[]): Run {
  if (!canCast(run, picks)) return run;
  const cast = STAR_IDS.filter((id) => picks.includes(id));
  const fees = cast.reduce((sum, id) => sum + feeOf(run, id), 0);
  const events = planEvents(run, cast);
  return {
    ...run,
    budget: run.budget - fees,
    rest: false,
    used: [...run.used, ...events.filter((e) => eventDef(e).kind !== 'easy')],
    shoot: { cast, fees, events, acts: [], steps: stepsFor(run) },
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

export function clipFor(run: Run, cast: readonly StarId[], event: EventId, act: Act): Clip | null {
  const def = eventDef(event);
  const blank = { key: `ev:${event}`, event, star: null, n: 0 } as const;
  if (def.kind === 'easy') {
    const id = def.who[0];
    return { ...blank, kind: 'warm', pts: WARM_BASE - 1 + half(powerOf(run, id)), about: [id], hurt: null, wish: [] };
  }
  if (act === 'off') return null;
  const saved = hasPerk(run, 'field') ? FIELD_WARM : 0;
  if (def.kind === 'place') {
    return act === 'roll'
      ? { ...blank, kind: 'hot', pts: hotPts(run, PLACE_HOT), about: [...cast], hurt: null, wish: [] }
      : { ...blank, kind: 'warm', pts: PLACE_WARM + saved, about: [...cast], hurt: null, wish: [] };
  }
  const top = Math.max(...def.who.map((w) => powerOf(run, w)));
  const extra = def.kind === 'pair' ? 1 : 0;
  return act === 'roll'
    ? { ...blank, kind: 'hot', pts: hotPts(run, HOT_BASE + half(top) + extra), about: [...def.who], hurt: def.hurt, wish: [] }
    : { ...blank, kind: 'warm', pts: WARM_BASE + half(top) + extra + saved, about: [...def.who], hurt: null, wish: [...def.who] };
}

/** 이 사람의 조용한 순간에 낚시 자막을 붙이면 몇 점짜리 센 장면이 되는가 */
export const baitPts = (run: Run, id: StarId): number => hotPts(run, HOT_BASE + half(powerOf(run, id)));

/** 찍힌 장면 전부. baits 에 든 조용한 순간은 낚시 자막이 붙은 센 장면(bait)으로 바뀐다. */
export function clipsOf(run: Run, baits: readonly string[] = []): Clip[] {
  const shoot = run.shoot;
  if (!shoot) return [];
  const out: Clip[] = [];
  for (const id of shoot.cast) {
    out.push({ key: `base:${id}`, kind: 'base', pts: powerOf(run, id) + (hasPerk(run, 'cast') ? CAST_BASE : 0), about: [id], hurt: null, wish: [], event: null, star: id, n: 0 });
  }
  shoot.acts.forEach((act, i) => {
    const clip = clipFor(run, shoot.cast, shoot.events[i], act);
    if (clip) out.push(clip);
  });
  for (const id of shoot.cast) {
    const st = run.stars[id];
    if (st.trust >= loyalAt(run) && st.shows >= SECRET_SHOWS && !st.secret) {
      out.push({ key: `secret:${id}`, kind: 'secret', pts: SECRET_BASE + half(powerOf(run, id)), about: [id], hurt: null, wish: [id], event: null, star: id, n: 0 });
    }
  }
  for (const id of shoot.cast) {
    const st = run.stars[id];
    const key = `calm:${id}`;
    const n = st.shows % 3;
    if (baits.includes(key)) out.push({ key, kind: 'bait', pts: baitPts(run, id), about: [id], hurt: id, wish: [], event: null, star: id, n });
    else out.push({ key, kind: 'calm', pts: CALM_BASE + Math.min(FAN_MAX, st.fans * FAN_STEP), about: [id], hurt: null, wish: [id], event: null, star: id, n });
  }
  for (let i = out.length; i < airSlots(run); i++) {
    out.push({ key: `filler:${i}`, kind: 'filler', pts: 0, about: [], hurt: null, wish: [], event: null, star: null, n: i });
  }
  return out;
}

/** 생방송에서는 사건에서 고른 것이 그대로 나간다. 카메라를 돌린 자리는 화면 전환으로 메운다. */
export function liveClips(run: Run): Clip[] {
  const shoot = run.shoot;
  if (!shoot) return [];
  return shoot.acts.map((act, i) => {
    const clip = clipFor(run, shoot.cast, shoot.events[i], act);
    return clip ?? { key: `cutaway:${i}`, kind: 'filler' as const, pts: LIVE_OFF, about: [], hurt: null, wish: [], event: shoot.events[i], star: null, n: i };
  });
}

export function validPicks(run: Run, picks: readonly string[], baits: readonly string[] = []): boolean {
  if (!shootDone(run) || isLive(run.ep)) return false;
  const clips = clipsOf(run);
  const keys = clips.map((c) => c.key);
  const n = airSlots(run);
  if (picks.length !== n || new Set(picks).size !== n || !picks.every((k) => keys.includes(k))) return false;
  return baits.every((k) => picks.includes(k) && clips.find((c) => c.key === k)?.kind === 'calm');
}

interface Score {
  parts: Omit<Parts, 'jitter'>;
  seen: Set<StarId>;
  airedClips: Clip[];
  echoNext: number;
}

function scoreOf(run: Run, picks: readonly string[], baits: readonly string[]): Score {
  const shoot = run.shoot as Shoot;
  const all = clipsOf(run, baits);
  const airedClips = picks.map((k) => all.find((c) => c.key === k)).filter((c): c is Clip => !!c);
  const seen = new Set<StarId>();
  airedClips.forEach((c) => c.about.forEach((id) => seen.add(id)));
  const clips = airedClips.reduce((sum, c) => sum + c.pts, 0);
  const fit = placeOf(run.ep).fits.filter((id) => shoot.cast.includes(id) && seen.has(id)).length * FIT_PTS;
  const bond = PAIRS.filter((p) => run.bonds[p.id] === 'good' && p.who.every((w) => shoot.cast.includes(w) && seen.has(w))).length * BOND_PTS;
  const last = airedClips.length === airSlots(run) ? airedClips[airedClips.length - 1] : undefined;
  const end = last && (last.kind === 'hot' || last.kind === 'bait') ? END_HOT : 0;
  const echoNext = last && (last.kind === 'calm' || last.kind === 'secret') ? ECHO : 0;
  return { parts: { clips, fit, bond, end, echo: run.echo, stay: run.stays * STAY_PTS, names: 0 }, seen, airedClips, echoNext };
}

const sumParts = (p: Omit<Parts, 'jitter'>) => p.clips + p.fit + p.bond + p.end + p.echo + p.stay + p.names;

/** 이 순서로 내보내면 예상 시청률(오차 ±1) */
export function forecast(run: Run, picks: readonly string[], baits: readonly string[] = []): number {
  return run.shoot ? sumParts(scoreOf(run, picks, baits).parts) : 0;
}

export function cutOf(run: Run, picks: readonly string[]): StarId[] {
  if (!run.shoot) return [];
  const { seen } = scoreOf(run, picks, []);
  return run.shoot.cast.filter((id) => !seen.has(id));
}

function liveScore(run: Run): Omit<Parts, 'jitter'> {
  const shoot = run.shoot as Shoot;
  const clips = liveClips(run).reduce((sum, c) => sum + c.pts, 0);
  const fit = placeOf(run.ep).fits.filter((id) => shoot.cast.includes(id)).length * FIT_PTS;
  const bond = PAIRS.filter((p) => run.bonds[p.id] === 'good' && p.who.every((w) => shoot.cast.includes(w))).length * BOND_PTS;
  const names = half(shoot.cast.reduce((sum, id) => sum + powerOf(run, id), 0));
  return { clips, fit, bond, end: 0, echo: run.echo, stay: run.stays * STAY_PTS, names };
}

/** 생방송: 지금까지 고른 대로 나가면 예상 시청률 */
export const liveForecast = (run: Run): number => (run.shoot ? sumParts(liveScore(run)) : 0);

/* ───────── 방송 ───────── */

function settle(run: Run, live: boolean, picks: readonly string[], baits: readonly string[]): Run {
  const shoot = run.shoot as Shoot;
  const all = live ? liveClips(run) : clipsOf(run, baits);
  const score = live ? undefined : scoreOf(run, picks, baits);
  const parts0 = live ? liveScore(run) : (score as Score).parts;
  const airedClips = live ? all : (score as Score).airedClips;
  const seen = live ? new Set<StarId>(shoot.cast) : (score as Score).seen;
  const jitter = Math.floor(makeRng(mix(mix(run.seed, run.ep), tag('jitter')))() * 3) - 1;
  const rating = Math.max(0, sumParts(parts0) + jitter);
  const airedKeys = airedClips.map((c) => c.key);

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
    const onAir = airedKeys.includes(`ev:${event}`);
    if (def.kind === 'place') {
      if (act === 'off') rest = true;
      if (act === 'roll' && onAir) harsh += 1;
      return;
    }
    if (act === 'step') {
      def.who.forEach((w) => (delta[w] += STEP_TRUST));
      if (def.kind === 'pair') bonds.push({ id: event as PairId, bond: 'good' });
    } else if (act === 'off') {
      def.who.forEach((w) => (delta[w] += OFF_TRUST));
    } else if (def.hurt) {
      if (onAir) {
        if (!flag[def.hurt].hurt) delta[def.hurt] += HURT;
        flag[def.hurt].hurt = true;
        harsh += 1;
        if (def.kind === 'pair') bonds.push({ id: event as PairId, bond: 'bad' });
      } else {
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
    if (c.kind === 'bait' && c.star) {
      if (!flag[c.star].hurt) delta[c.star] += HURT;
      flag[c.star].hurt = true;
      harsh += 1;
    }
  }
  if (!live) for (const id of shoot.cast) if (!seen.has(id)) delta[id] += CUT;

  const grew: StarId[] = [];
  const notes: StarNote[] = [];
  for (const id of shoot.cast) {
    const before = stars[id].trust;
    const trust = clamp(before + delta[id], 0, TRUST_MAX);
    if (seen.has(id)) grew.push(id);
    stars[id] = { ...stars[id], trust, seen: stars[id].seen + (seen.has(id) ? 1 : 0) };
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
  const income = BASE_INCOME + (run.level - 1) * LEVEL_INCOME + Math.round(rating * INCOME_RATE);
  const echoNext = live ? 0 : (score as Score).echoNext;

  const record: EpisodeRecord = {
    ep: run.ep,
    live,
    cast: shoot.cast,
    fees: shoot.fees,
    acts: shoot.events.map((event, i) => ({ event, act: shoot.acts[i] })),
    clips: all,
    aired: airedKeys,
    rating,
    parts: { ...parts0, jitter },
    income,
    notes,
    grew,
    healed,
    bonds,
    rumorWas: run.rumor,
    rumor,
    harsh,
    rest,
    echoNext,
  };

  return { ...run, budget: run.budget + income, rumor, rest, stars, bonds: nextBonds, shoot: null, history: [...run.history, record] };
}

/** 편집본을 내보낸다. picks 는 방송 순서, baits 는 그중 낚시 자막을 붙일 조용한 순간. */
export function airEpisode(run: Run, picks: readonly string[], baits: readonly string[] = []): Run {
  if (!run.shoot || run.ending || aired(run) || !validPicks(run, picks, baits)) return run;
  return settle(run, false, picks, baits);
}

/** 생방송 특집: 편집 없이 현장에서 고른 그대로 나간다 */
export function airLive(run: Run): Run {
  if (!run.shoot || run.ending || aired(run) || !isLive(run.ep) || !shootDone(run)) return run;
  return settle(run, true, [], []);
}

export function blockAverage(run: Run, block: number): number {
  const recs = run.history.filter((r) => blockOf(r.ep) === block);
  if (recs.length === 0) return 0;
  return Math.round((recs.reduce((sum, r) => sum + r.rating, 0) / recs.length) * 10) / 10;
}

/** 경쟁 채널 구 PD의 그 묶음 시청률 */
export function rivalAverage(run: Run, block: number): number {
  const jitter = Math.floor(makeRng(mix(mix(run.seed, block), tag('rival')))() * 3) - 1;
  return goalOf(run, block) + RIVAL_EDGE + defectors(run).length * RIVAL_PER_DEFECTOR + jitter;
}

export const reviewDue = (run: Run): boolean => aired(run) && run.ep % 2 === 0 && run.reviews.length < run.ep / 2;
export const loyalCount = (run: Run): number => STAR_IDS.filter((id) => run.stars[id].shows > 0 && isLoyal(run, id)).length;

export function endingOf(run: Run): EndingId {
  if (run.strikes >= STRIKES_OUT) return 'axed';
  const last = run.reviews[run.reviews.length - 1];
  const dream = run.level === 3 && !!last && last.block === EPISODES / 2 && last.avg >= DREAM;
  const crew = loyalCount(run) >= CREW_SIZE;
  if (dream && crew) return 'legend';
  if (dream) return 'hit';
  if (crew) return 'crew';
  if (run.level === 1 && run.strikes === 0) return 'dawn';
  return run.strikes === 0 ? 'plain' : 'scrape';
}

/** 1년이 지난다: 이번 시즌에 얼굴을 비춘 사람은 자라고(세 번 넘게 나왔으면 두 배), 서운해하던 사람은 한 칸 풀린다 */
function passYear(run: Run): { stars: Record<StarId, StarState>; notes: Break['notes'] } {
  const stars = { ...run.stars };
  const notes: Break['notes'] = [];
  for (const id of STAR_IDS) {
    const st = stars[id];
    if (st.shows <= 0) continue;
    const note: YearNote = st.trust <= 0 ? 'gone' : st.trust >= loyalAt(run) ? 'loyal' : st.trust <= TRUST_WARY ? 'wary' : st.seen > 0 ? 'grown' : 'same';
    const want = st.trust <= 0 || st.seen <= 0 ? 0 : starDef(id).grow * (st.seen >= 3 ? 2 : 1);
    const gain = Math.min(GROW_MAX - st.grown, want);
    const trust = st.trust > 0 && st.trust < TRUST_START ? st.trust + 1 : st.trust;
    stars[id] = { ...st, grown: st.grown + gain, trust, seen: 0 };
    notes.push({ id, note, gain });
  }
  return { stars, notes };
}

/** 방송 뒤 다음으로: 두 회마다 회의, 시즌 끝이면 개편, 마지막이면 엔딩 */
export function advance(run: Run): Run {
  if (run.ending || run.break || !aired(run)) return run;
  let next: Run = run;
  if (reviewDue(run)) {
    const block = run.ep / 2;
    const avg = blockAverage(run, block);
    const target = goalOf(run, block);
    const pass = avg >= target;
    const rival = rivalAverage(run, block);
    const win = avg >= rival;
    next = {
      ...next,
      strikes: next.strikes + (pass ? 0 : 1),
      rivalWins: next.rivalWins + (win ? 1 : 0),
      budget: next.budget + (win ? RIVAL_BONUS : 0),
      reviews: [...next.reviews, { block, avg, target, pass, rival, win }],
    };
  }
  if (next.strikes >= STRIKES_OUT || next.ep >= EPISODES) return { ...next, ending: endingOf(next) };
  if (isLive(next.ep)) {
    const season = seasonOf(next.ep);
    const passed = next.reviews.filter((r) => seasonOf(r.block * 2) === season).every((r) => r.pass);
    const fresh = STARS.filter((s) => s.from === season + 1).map((s) => s.id);
    const year = passYear(next);
    return { ...next, stars: year.stars, break: { season, offer: passed && next.level < 3, notes: year.notes, fresh } };
  }
  return step(next);
}

function step(run: Run): Run {
  const bailed = run.budget < BUDGET_FLOOR;
  const echo = lastRecord(run)?.echoNext ?? 0;
  return { ...run, ep: run.ep + 1, bailed, budget: bailed ? BUDGET_FLOOR : run.budget, echo, outbid: false };
}

/** 개편을 마친다: 시간대 제안을 받을지(promote), 특기 하나 */
export function closeBreak(run: Run, promote: boolean, perk: Perk): Run {
  if (!run.break || run.ending || hasPerk(run, perk)) return run;
  const up = promote && run.break.offer;
  const next: Run = {
    ...run,
    level: (up ? run.level + 1 : run.level) as Level,
    stays: run.stays + (run.break.offer && !promote ? 1 : 0),
    perks: [...run.perks, perk],
    break: null,
  };
  return step(next);
}

/* ───────── 끝 화면 ───────── */

export interface ReelItem {
  ep: number;
  star: StarId;
  n: number;
  /** 낚시 자막을 붙여 다른 뜻으로 내보낸 순간 */
  baited: boolean;
}

/** 미방송분: 찍혔지만 제 모습으로는 한 번도 나가지 않은 조용한 순간(같은 순간은 한 번만) */
export function reelOf(run: Run): ReelItem[] {
  const airedOnce = new Set<string>();
  const baited = new Set<string>();
  for (const rec of run.history) {
    for (const c of rec.clips) {
      if (!c.star || !rec.aired.includes(c.key)) continue;
      if (c.kind === 'calm') airedOnce.add(`${c.star}:${c.n}`);
      if (c.kind === 'bait') baited.add(`${c.star}:${c.n}`);
    }
  }
  const all: ReelItem[] = [];
  const have = new Set<string>();
  for (const rec of run.history) {
    for (const c of rec.clips) {
      if ((c.kind !== 'calm' && c.kind !== 'bait') || !c.star) continue;
      const id = `${c.star}:${c.n}`;
      if (airedOnce.has(id) || have.has(id)) continue;
      have.add(id);
      all.push({ ep: rec.ep, star: c.star, n: c.n, baited: baited.has(id) });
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
  bait: number;
  off: number;
  shelved: number;
}

export function tallyOf(run: Run): Tally {
  const t: Tally = { hot: 0, warm: 0, calm: 0, base: 0, secret: 0, bait: 0, off: 0, shelved: 0 };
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
  if (!r.stars || typeof r.stars !== 'object' || !Array.isArray(r.history) || !Array.isArray(r.reviews) || !Array.isArray(r.used) || !Array.isArray(r.perks)) return false;
  if (r.ep < 1 || r.ep > EPISODES || r.history.length > r.ep) return false;
  return STAR_IDS.every((id) => {
    const s = (r.stars as Record<string, Partial<StarState> | undefined>)[id];
    return !!s && typeof s.trust === 'number' && typeof s.grown === 'number' && typeof s.shows === 'number';
  });
}
