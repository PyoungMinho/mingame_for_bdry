/**
 * /onair — 게임 규칙: 나이 확인, 편성표, 주간 목표와 직함, 시청률·주문·풍선, 편 기록, 방송 뒤 문자, 엔딩 갈래, 골라 넣기, 크레딧.
 * 4판(2026-12-16): 흐름·낚시 자막·논란, 재편집. 전부 순수 함수(입력을 바꾸지 않음, throw 하지 않음 — 이상한 입력은 안전한 기본값으로).
 * 편집 규칙(편집 책상·장비·주문 상태)은 ./day.ts 에 있다.
 */
import type {
  AirCut,
  Branch,
  ChiefContent,
  ContentBundle,
  CreditsModel,
  CutResult,
  DayId,
  EditDraft,
  EndingPlan,
  EpisodeOrdinal,
  EpisodeRecord,
  EpisodeScore,
  OrderResult,
  PickEvent,
  ProgramRowModel,
  Rank,
  Reaction,
  ReasonBalloon,
  ReviewModel,
  ScandalResult,
  Scene,
  SceneId,
  SceneView,
  Season,
  WeekIndex,
  WeekSummary,
  StoryCut,
  ToolLevel,
} from './types';
import {
  AGE_MAX,
  AGE_MIN,
  BAIT_TENTHS,
  CHIEF_BONUS,
  FLOW_DOWN_TENTHS,
  FLOW_UP_TENTHS,
  DEFAULT_NICKNAME,
  EPISODES_PER_SEASON,
  EPISODES_PER_WEEK,
  JITTER_TENTHS,
  NICK_MAX,
  ORDER_DELTA_TENTHS,
  PICK_MAX,
  RATING_FLOOR_TENTHS,
  SCANDAL_RISK,
  SCANDAL_TENTHS,
  SCREENING_SAMPLE_PER_DAY,
  SMALL_RATIO_THRESHOLD,
  WEEKDAYS,
  WEEK_COUNT,
  WEEK_TARGET_TENTHS,
} from './constants';
import { airOrder, baitCount, chiefKept, dayScenes, isReady, orderMet, toolLevelFor, unairedOf } from './day';
import { charCount } from './format';
import { hash32, makeRng, mix } from './rng';

/* ───────────── 장면 찾기 ───────────── */

const sceneIndexCache = new WeakMap<readonly Scene[], ReadonlyMap<SceneId, Scene>>();

/** 장면 ID → 장면(같은 배열이면 만든 지도를 다시 쓴다 — 결과는 같고 빠르다) */
export function indexScenes(scenes: readonly Scene[]): ReadonlyMap<SceneId, Scene> {
  const hit = sceneIndexCache.get(scenes);
  if (hit) return hit;
  const m = new Map(scenes.map((s) => [s.id, s] as const));
  sceneIndexCache.set(scenes, m);
  return m;
}

/** 화면에 넘기는 모양으로 줄인다(종류·점수·꼬리말·자막 제거) */
export function toSceneView(scene: Scene): SceneView {
  return { id: scene.id, day: scene.day, time: scene.time, title: scene.title, line: scene.line };
}

/* ───────────── 사원증 ───────────── */

export type AgeCheck = { ok: true; age: number } | { ok: false; reason: 'empty' | 'notNumber' | 'range' };

/**
 * 나이 입력 확인. 앞뒤 공백 허용, 정수 숫자만(전각 숫자·소수점·부호는 'notNumber').
 * 범위 AGE_MIN(15)~AGE_MAX(59) 밖이면 'range'.
 */
export function checkAge(raw: string): AgeCheck {
  const t = typeof raw === 'string' ? raw.trim() : '';
  if (t === '') return { ok: false, reason: 'empty' };
  if (!/^[0-9]+$/.test(t)) return { ok: false, reason: 'notNumber' };
  const age = t.length > 6 ? Number.POSITIVE_INFINITY : parseInt(t, 10);
  if (!(age >= AGE_MIN && age <= AGE_MAX)) return { ok: false, reason: 'range' };
  return { ok: true, age };
}

export type NicknameCheck = { ok: true; nickname: string } | { ok: false; reason: 'tooLong' };

/** 별명 확인. 앞뒤 공백 제거, 빈 값 허용(화면은 DEFAULT_NICKNAME). NICK_MAX(8)자 초과면 'tooLong' */
export function checkNickname(raw: string): NicknameCheck {
  const t = typeof raw === 'string' ? raw.trim() : '';
  if (charCount(t) > NICK_MAX) return { ok: false, reason: 'tooLong' };
  return { ok: true, nickname: t };
}

/**
 * 또래 편: 내 나이가 fromAge 이상인 하루 가운데 가장 나이 많은 하루(dayOrder 는 나이 오름차순).
 * 어느 하루도 해당하지 않으면(콘텐츠가 잘못됐을 때) 가장 어린 하루.
 */
export function homeDayOf(age: number, content: Pick<ContentBundle, 'days' | 'dayOrder'>): DayId {
  let home: DayId = content.dayOrder[0];
  for (const d of content.dayOrder) if (content.days[d].fromAge <= age) home = d;
  return home;
}

/**
 * 새 시즌. seed·issuedOn 은 호출하는 쪽(이벤트 핸들러)이 만든다 — 이 함수 안에서 난수·시계를 쓰지 않는다.
 */
export function newSeason(
  input: { age: number; nickname: string; seed: number; issuedOn: string; version: number },
  content: Pick<ContentBundle, 'days' | 'dayOrder'>,
): Season {
  return {
    v: input.version,
    seed: input.seed >>> 0,
    age: input.age,
    nickname: input.nickname,
    home: homeDayOf(input.age, content),
    issuedOn: input.issuedOn,
    episodes: [],
    reviewsSeen: 0,
    retried: [false, false],
    screeningSeen: false,
    picks: null,
  };
}

/* ───────────── 요일 · 주 ───────────── */

/** 몇 번째 편(0~5) → 몇 주차(0·1) */
export function weekOf(ordinal: number): WeekIndex {
  return ordinal >= EPISODES_PER_WEEK ? 1 : 0;
}

/** 몇 번째 편 → 요일("월요일"·"수요일"·"금요일") */
export function weekdayOf(ordinal: number): string {
  const i = ((Math.floor(ordinal) % EPISODES_PER_WEEK) + EPISODES_PER_WEEK) % EPISODES_PER_WEEK;
  return WEEKDAYS[i];
}

/** "1주차 수요일" */
export function dayLabelOf(ordinal: number): string {
  return `${weekOf(ordinal) + 1}주차 ${weekdayOf(ordinal)}`;
}

/* ───────────── 편성표 ───────────── */

/** 테이프 이름표 "김대리의 하루" */
export function tapeLabelOf(content: Pick<ContentBundle, 'days'>, day: DayId): string {
  return `${content.days[day].guest}의 하루`;
}

/** 그 편을 지금 열 수 있나: 아직 안 한 편이고, 첫 편은 또래 편만(그 뒤로는 남은 편 모두) */
export function canOpenProgram(season: Season, day: DayId): boolean {
  if (season.episodes.some((e) => e.day === day)) return false;
  if (season.episodes.length >= EPISODES_PER_SEASON) return false;
  return season.episodes.length > 0 || day === season.home;
}

/**
 * 편성표 테이프 6개(dayOrder 순서 = 나이 오름차순).
 *  끝난 편 'done' + ratingTenths / 열 수 있는 편 'open' / 그 밖 'locked'(첫 편을 마치면 열린다)
 */
export function programRows(season: Season, content: Pick<ContentBundle, 'days' | 'dayOrder' | 'scenes'>): ProgramRowModel[] {
  return content.dayOrder.map((day) => {
    const meta = content.days[day];
    const done = season.episodes.find((e) => e.day === day);
    const cover = dayScenes(content.scenes, day)[0];
    const base = {
      day,
      label: `${meta.guestAge}세`,
      title: meta.program,
      tapeLabel: tapeLabelOf(content, day),
      coverSceneId: (cover ? cover.id : `b${meta.band}-s01`) as SceneId,
    };
    if (done) return { ...base, status: 'done' as const, ratingTenths: done.ratingTenths };
    return { ...base, status: canOpenProgram(season, day) ? ('open' as const) : ('locked' as const), ratingTenths: null };
  });
}

/** 다음 편이 몇 번째 편인가(= 끝난 편 수). 6편 다 했으면 null */
export function nextOrdinal(season: Season): EpisodeOrdinal | null {
  const n = season.episodes.length;
  return n < EPISODES_PER_SEASON ? (n as EpisodeOrdinal) : null;
}

/** 6편을 다 했나 */
export function seasonComplete(season: Season): boolean {
  return season.episodes.length >= EPISODES_PER_SEASON;
}

/** 지금 쓸 수 있는 장비 단계(끝낸 편 수로). 재편집 초안도 이 값을 쓴다(그 시점의 끝낸 편 수 3·6 → 1·2) */
export function toolLevelOf(season: Season): ToolLevel {
  return toolLevelFor(season.episodes.length);
}

/* ───────────── 주간 목표 · 직함 ───────────── */

const avgTenths = (xs: readonly number[]): number => Math.round(xs.reduce((a, b) => a + b, 0) / xs.length);

/** 그 주의 진행 상황. 평균은 0.1% 단위로 반올림 */
export function weekSummary(season: Season, week: WeekIndex): WeekSummary {
  const ratings = season.episodes.filter((e) => weekOf(e.ordinal) === week).map((e) => e.ratingTenths);
  const targetTenths = WEEK_TARGET_TENTHS[week];
  const done = ratings.length >= EPISODES_PER_WEEK;
  const avg = ratings.length > 0 ? avgTenths(ratings) : null;
  return { week, targetTenths, ratings, avgTenths: avg, done, pass: done && avg !== null ? avg >= targetTenths : null };
}

/** 지금 봐야 하는 주간 회의(그 주 세 편이 끝났는데 아직 회의를 안 봤으면). 없으면 null */
export function reviewDue(season: Season): WeekIndex | null {
  for (let w = 0; w < WEEK_COUNT; w++) {
    if (season.reviewsSeen <= w && season.episodes.length >= EPISODES_PER_WEEK * (w + 1)) return w as WeekIndex;
  }
  return null;
}

/**
 * 주간 결과들로 정해지는 직함.
 *  아직 없음 → 수습 / 1주 달성 → PD, 미달 → 수습 그대로
 *  두 주 달성 → 메인 PD / 한 주만 달성 → PD / 두 주 미달 → 자료실 PD
 */
export function rankFor(passes: readonly boolean[]): Rank {
  if (passes.length === 0) return 'trainee';
  if (passes.length === 1) return passes[0] ? 'pd' : 'trainee';
  const n = passes.filter(Boolean).length;
  return n >= 2 ? 'main' : n === 1 ? 'pd' : 'archive';
}

/** 지금 직함(회의를 본 주까지만 반영 — 회의에서 발령이 난다) */
export function rankOf(season: Season): Rank {
  const passes: boolean[] = [];
  for (let w = 0; w < Math.min(season.reviewsSeen, WEEK_COUNT); w++) {
    const s = weekSummary(season, w as WeekIndex);
    if (s.pass === null) break;
    passes.push(s.pass);
  }
  return rankFor(passes);
}

/** 주간 시청률 회의 화면 모델. 그 주 세 편이 끝나지 않았으면 null */
export function buildReview(season: Season, content: Pick<ContentBundle, 'days' | 'chief'>, week: WeekIndex): ReviewModel | null {
  const sum = weekSummary(season, week);
  if (!sum.done || sum.avgTenths === null || sum.pass === null) return null;
  const before: boolean[] = [];
  for (let w = 0; w < week; w++) {
    const p = weekSummary(season, w as WeekIndex).pass;
    if (p !== null) before.push(p);
  }
  const rows = season.episodes
    .filter((e) => weekOf(e.ordinal) === week)
    .map((e) => ({ day: e.day, tapeLabel: tapeLabelOf(content, e.day), weekday: weekdayOf(e.ordinal), ratingTenths: e.ratingTenths }));
  const lines = sum.pass ? content.chief.review.pass : content.chief.review.fail;
  // 지난주와 결과가 다르면(직함이 PD 로 남는 두 경우) 그 주만 보고 고른 말이 직함과 어긋난다 → turn
  const prev = before.length > 0 ? before[before.length - 1] : null;
  const turned = prev !== null && prev !== sum.pass;
  const chiefLine = turned ? (sum.pass ? content.chief.review.turn.up : content.chief.review.turn.down) : (lines[week] ?? content.chief.resultFallback);
  return {
    week,
    targetTenths: sum.targetTenths,
    rows,
    avgTenths: sum.avgTenths,
    pass: sum.pass,
    chiefLine,
    rankBefore: rankFor(before),
    rankAfter: rankFor([...before, sum.pass]),
    nextTargetTenths: week + 1 < WEEK_COUNT ? WEEK_TARGET_TENTHS[(week + 1) as WeekIndex] : null,
  };
}

/* ───────────── 재편집 ───────────── */

/**
 * 그 주의 재편집 대상. 지금 그 주의 회의를 봐야 하고(reviewDue), 목표 미달이고, 그 주의 재편집을 아직 안 썼을 때만.
 * 대상 = 그 주에서 시청률이 가장 낮은 편(같으면 먼저 한 편). 안 되면 null.
 */
export function retryTarget(season: Season, week: WeekIndex): EpisodeRecord | null {
  if (reviewDue(season) !== week) return null;
  if (season.retried?.[week]) return null;
  if (weekSummary(season, week).pass !== false) return null;
  let best: EpisodeRecord | null = null;
  for (const e of season.episodes) if (weekOf(e.ordinal) === week && (!best || e.ratingTenths < best.ratingTenths)) best = e;
  return best;
}

/** 그 주에 재편집한 편(없으면 null) */
export function retriedRecord(season: Season, week: WeekIndex): EpisodeRecord | null {
  return season.episodes.find((e) => e.retried && weekOf(e.ordinal) === week) ?? null;
}

/* ───────────── 국장 ───────────── */

const RESULT_LINE_SALT = 0x5ec01;

/** 그 편(몇 번째 편인가)의 국장 카톡 문장 */
export function chiefMemo(chief: ChiefContent, ordinal: EpisodeOrdinal): string {
  return chief.memos[ordinal] ?? chief.memos[chief.memos.length - 1] ?? '';
}

/**
 * 편 결과 국장 한마디. results 에서 ratingTenths 가 들어가는 가장 높은 구간을 고르고, 그 안의 문장은
 * 결정론으로 하나(mix(seed, hash32(day))). 구간이 비었거나 못 고르면 chief.resultFallback.
 */
export function resultChiefLine(chief: ChiefContent, ratingTenths: number, seed: number, day: DayId): string {
  let tier: ChiefContent['results'][number] | null = null;
  for (const t of chief.results) if (ratingTenths >= t.minTenths && t.lines.length > 0) tier = t;
  if (!tier) return chief.resultFallback;
  const i = Math.floor(makeRng(mix(mix(seed >>> 0, hash32(day)), RESULT_LINE_SALT))() * tier.lines.length);
  return tier.lines[i] ?? chief.resultFallback;
}

/* ───────────── 시청률 · 주문 · 방송 ───────────── */

function jitterTenths(seed: number, day: DayId, sceneId: SceneId): number {
  const span = JITTER_TENTHS.max - JITTER_TENTHS.min + 1;
  return JITTER_TENTHS.min + Math.floor(makeRng(mix(mix(seed >>> 0, hash32(day)), hash32(sceneId)))() * span);
}

const signed = (tenths: number): string => `${tenths >= 0 ? '+' : '-'}${Math.max(1, Math.round(Math.abs(tenths) / 10))}`;

/** 0.1 단위 → "+1.5" (흐름 풍선·결과 줄) */
export const signedTenths = (tenths: number): string => `${tenths >= 0 ? '+' : '-'}${Math.floor(Math.abs(tenths) / 10)}.${Math.abs(tenths) % 10}`;

/**
 * 시청률 풍선 문장.
 *  byChief → "+{반올림 정수} 국장 지시" / 아니면 "+{반올림 정수} {scene.cue}"
 *  delta > 0 → 'up', < 0 → 'down', 0 → null(풍선 없음)
 */
export function reasonFor(scene: Scene, deltaTenths: number, byChief: boolean): ReasonBalloon | null {
  if (!deltaTenths) return null;
  const why = byChief ? '국장 지시' : scene.cue;
  return { tone: deltaTenths > 0 ? 'up' : 'down', text: `${signed(deltaTenths)} ${why}`.trim() };
}

/** 주문 결과: 지켰는지와 그 값, 풍선("+4 협찬사 만족" / "-6 심의 경고") */
export function orderResultFor(draft: EditDraft): OrderResult {
  const aired = airOrder(draft).map((e) => e.sceneId);
  const met = orderMet(draft.order, aired);
  const d = ORDER_DELTA_TENTHS;
  const deltaTenths = draft.order.kind === 'need' ? (met ? d.needMet : d.needMissed) : met ? d.forbidKept : d.forbidBroken;
  return {
    id: draft.order.id,
    met,
    deltaTenths,
    balloon: { tone: deltaTenths >= 0 ? 'up' : 'down', text: `${signed(deltaTenths)} ${met ? draft.order.met : draft.order.missed}` },
  };
}

const SCANDAL_SALT = 'scandal';

/**
 * 논란 판정(결정론). 자막기(tools === 2)로 낚시 자막을 n ≥ 1개 달았을 때만, 아니면 null.
 *  위험 = SCANDAL_RISK[n], 주사위 = makeRng(mix(mix(mix(seed, hash32(day)), hash32('scandal')), attempt)) 의 첫 값, 주사위 < 위험이면 터짐.
 *  attempt: 재편집이면 1, 아니면 0 — 같은 편을 다시 해도 주사위가 다를 수 있다.
 */
export function scandalFor(draft: EditDraft, seed: number, attempt: number): ScandalResult | null {
  const n = baitCount(draft);
  if (n < 1) return null;
  const risk = SCANDAL_RISK[Math.min(3, n)] ?? 0;
  const roll = makeRng(mix(mix(mix(seed >>> 0, hash32(draft.day)), hash32(SCANDAL_SALT)), attempt >>> 0))();
  const hit = roll < risk;
  return hit
    ? { risk, hit, deltaTenths: SCANDAL_TENTHS, balloon: { tone: 'down', text: `${signed(SCANDAL_TENTHS)} 과장 자막 논란` } }
    : { risk, hit, deltaTenths: 0, balloon: { tone: 'up', text: '낚시 자막 무사 통과' } };
}

const EMPTY_CUT = (total: number): CutResult => ({ sceneId: 'b1-s00' as SceneId, byChief: false, bait: false, flow: null, flowTenths: 0, deltaTenths: 0, ratingTenths: total, reason: null });

/**
 * 한 편의 시청률. 0.0%에서 시작해 **타임라인 순서**대로 세 컷을 더하고, 주문 결과, 그리고 논란을 더한다(RATING_FLOOR_TENTHS 아래로는 안 내려감).
 *  컷 delta(0.1 단위) = points × 10 + 흔들림 + (국장 장면 ? CHIEF_BONUS × 10 : 0) + (낚시 ? BAIT_TENTHS : 0) + 흐름
 *  흔들림 = JITTER_TENTHS 범위의 정수, 결정론: makeRng(mix(mix(seed, hash32(day)), hash32(sceneId)))
 *  흐름(tools ≥ 1): 2·3번째 컷의 points 가 바로 앞 컷보다 크면 FLOW_UP_TENTHS("+3 흐름"), 작으면 FLOW_DOWN_TENTHS("-2 김 빠짐"),
 *   같으면 0·null. cut.flowTenths 에 그 값.
 *  컷의 이유 풍선(reason)은 흐름을 뺀 값으로 쓴다(흐름은 따로 풍선이 있다). deltaTenths·ratingTenths 는 흐름 포함.
 *  낚시는 자막기(tools === 2)일 때만 센다.
 * attempt 기본값 = draft.retry ? 1 : 0. 칸이 덜 찼으면 빈 칸은 변화 0인 빈 컷(흐름은 바로 앞 칸이 찼을 때만).
 */
export function scoreEpisode(draft: EditDraft, scenes: readonly Scene[], seed: number, attempt: number = draft.retry ? 1 : 0): EpisodeScore {
  const byId = indexScenes(scenes);
  const tools = draft.tools;
  let total = 0;
  let flowTenths = 0;
  let prev: Scene | null = null;
  const cuts = [0, 1, 2].map((i): CutResult => {
    const entry = draft.timeline[i];
    const sc = entry ? byId.get(entry.sceneId) : undefined;
    if (!entry || !sc) {
      prev = null;
      return EMPTY_CUT(total);
    }
    const byChief = entry.sceneId === draft.chiefScene;
    const bait = tools === 2 && entry.bait === true;
    const base = sc.points * 10 + jitterTenths(seed, draft.day, entry.sceneId) + (byChief ? CHIEF_BONUS * 10 : 0) + (bait ? BAIT_TENTHS : 0);
    const cmp = tools >= 1 && i > 0 && prev !== null ? Math.sign(sc.points - (prev as Scene).points) : 0;
    const flow = cmp > 0 ? FLOW_UP_TENTHS : cmp < 0 ? FLOW_DOWN_TENTHS : 0;
    flowTenths += flow;
    const delta = base + flow;
    total += delta;
    prev = sc;
    return {
      sceneId: entry.sceneId,
      byChief,
      bait,
      flow: flow > 0 ? { tone: 'up', text: `${signed(flow)} 흐름` } : flow < 0 ? { tone: 'down', text: `${signed(flow)} 김 빠짐` } : null,
      flowTenths: flow,
      deltaTenths: delta,
      ratingTenths: total,
      reason: reasonFor(sc, base, byChief),
    };
  });
  const orderResult = orderResultFor(draft);
  const scandal = scandalFor(draft, seed, attempt);
  return {
    cuts: cuts as unknown as EpisodeScore['cuts'],
    order: orderResult,
    flowTenths,
    baits: baitCount(draft),
    scandal,
    finalTenths: Math.max(RATING_FLOOR_TENTHS, total + orderResult.deltaTenths + (scandal?.deltaTenths ?? 0)),
  };
}

/**
 * 방송 끝 박자들(방송 화면): [주문 박자, (논란 판정이 있으면) 논란 박자].
 * 박자의 ratingTenths 는 그 박자까지의 누적(바닥 적용), 마지막 박자는 finalTenths.
 */
export function endBeatsOf(score: EpisodeScore): { balloon: ReasonBalloon; ratingTenths: number }[] {
  const afterCuts = score.cuts[2].ratingTenths;
  if (!score.scandal) return [{ balloon: score.order.balloon, ratingTenths: score.finalTenths }];
  return [
    { balloon: score.order.balloon, ratingTenths: Math.max(RATING_FLOOR_TENTHS, afterCuts + score.order.deltaTenths) },
    { balloon: score.scandal.balloon, ratingTenths: score.finalTenths },
  ];
}

/** 방송 화면이 그릴 컷 3개(계산 결과 + 시각·제목·자막·댓글). 모르는 장면은 빼고 돌려준다 */
export function buildAirCuts(score: EpisodeScore, content: Pick<ContentBundle, 'scenes' | 'sceneComments' | 'baits'>): AirCut[] {
  const byId = indexScenes(content.scenes);
  const out: AirCut[] = [];
  for (const cut of score.cuts) {
    const sc = byId.get(cut.sceneId);
    if (!sc) continue;
    const bait = cut.bait ? content.baits[sc.id] : undefined;
    out.push({ ...cut, time: sc.time, title: sc.title, caption: bait || sc.caption, comments: (content.sceneComments[sc.id] ?? []).slice(0, 2) });
  }
  return out;
}

/**
 * 편 하나를 마친다(방송이 끝났을 때). 새 시즌을 돌려준다(입력 불변).
 *  aired = 방송된 3장(방송 순서), unaired = 올리지 않은 5장(하루 순서).
 *  chief = 국장이 찍은 장면이 방송에 들어갔으면 'accepted', 아니면 'ignored'.
 * 새 편: 편집이 안 끝났거나(isReady 아님), 지금 열 수 없는 편이거나(이미 한 편·첫 편이 또래 편이 아님·6편 끝),
 *  편 순서가 맞지 않거나, 봐야 할 주간 회의를 아직 안 봤으면 시즌을 그대로 돌려준다 — 저장 검사(storage.readSeason)와 같은 기준.
 * 재편집(draft.retry): 그 주 회의를 보는 중이고 재편집이 가능할 때(retryTarget 이 그 편)만, 그 ordinal 의 기록을 새 기록으로
 *  **바꾼다**(더 낮게 나와도). retried[주] = true, 기록의 retried = true. 아니면 시즌 그대로.
 */
export function finishEpisode(season: Season, draft: EditDraft, score: EpisodeScore): Season {
  if (!isReady(draft)) return season;
  const order = airOrder(draft);
  if (order.length !== 3) return season;
  const make = (retried: boolean): EpisodeRecord => ({
    day: draft.day,
    ordinal: draft.ordinal,
    aired: [order[0].sceneId, order[1].sceneId, order[2].sceneId],
    unaired: unairedOf(draft),
    chief: chiefKept(draft) ? 'accepted' : 'ignored',
    order: { id: score.order.id, met: score.order.met },
    ratingTenths: Math.max(0, score.finalTenths),
    baits: score.baits,
    scandal: score.scandal?.hit === true,
    flowTenths: score.flowTenths,
    retried,
  });
  if (draft.retry) {
    const week = weekOf(draft.ordinal);
    const target = retryTarget(season, week);
    if (!target || target.ordinal !== draft.ordinal || target.day !== draft.day) return season;
    const retried: [boolean, boolean] = [season.retried[0], season.retried[1]];
    retried[week] = true;
    return { ...season, retried, episodes: season.episodes.map((e) => (e.ordinal === draft.ordinal ? make(true) : e)) };
  }
  if (!canOpenProgram(season, draft.day)) return season;
  // 회의를 안 본 채 다음 주 편을 기록하면 저장 검사가 그 시즌을 깨진 것으로 지운다
  if (reviewDue(season) !== null) return season;
  if (draft.ordinal !== season.episodes.length) return season;
  return { ...season, episodes: [...season.episodes, make(false)] };
}

/**
 * 끝난 편의 주문 결과를 화면 글로(결과 화면용). 기록에는 주문 id 와 지켰는지만 남으므로 콘텐츠에서 다시 찾는다.
 * 주문을 못 찾으면(콘텐츠가 바뀜) null.
 */
export function orderOutcomeOf(record: EpisodeRecord, content: Pick<ContentBundle, 'days'>): { from: string; request: string; met: boolean; balloon: ReasonBalloon } | null {
  const order = content.days[record.day]?.orders.find((o) => o.id === record.order.id);
  if (!order) return null;
  const d = ORDER_DELTA_TENTHS;
  const met = record.order.met;
  const delta = order.kind === 'need' ? (met ? d.needMet : d.needMissed) : met ? d.forbidKept : d.forbidBroken;
  return { from: order.from, request: order.text, met, balloon: { tone: delta >= 0 ? 'up' : 'down', text: `${signed(delta)} ${met ? order.met : order.missed}` } };
}

/**
 * 방송 뒤에 오는 문자. 우선순위:
 *  논란이 터졌으면 scandalReaction → 낚시 자막 2개 이상이면 baitReactions[day] →
 *  아니면 방송에 넣은 작은 장면 수: 0장 → none(가족의 걱정) / 1~2장 → some(본인) / 3장 → all(한가해 보였다는 윗사람)
 */
export function reactionFor(record: EpisodeRecord, content: Pick<ContentBundle, 'days' | 'scenes' | 'baitReactions' | 'scandalReaction'>): Reaction {
  if (record.scandal) return content.scandalReaction;
  if (record.baits >= 2 && content.baitReactions[record.day]) return content.baitReactions[record.day];
  const byId = indexScenes(content.scenes);
  const small = record.aired.filter((id) => byId.get(id)?.kind === 'small').length;
  const r = content.days[record.day].reactions;
  return small <= 0 ? r.none : small >= 3 ? r.all : r.some;
}

/* ───────────── 엔딩 ───────────── */

/** 그 하루의 미방송 장면에서 상영에 내보낼 표본: 처음과 마지막(하루의 아침과 밤 쪽). 2장 이하면 그대로 */
function sampleOf(ids: readonly SceneId[]): SceneId[] {
  if (ids.length <= SCREENING_SAMPLE_PER_DAY) return ids.slice();
  return [ids[0], ids[ids.length - 1]];
}

/**
 * 마지막 밤 컷. 첫 컷의 첫 줄 바로 뒤에 그 시즌의 마지막 직함 한 줄(story.finaleByRank)을 끼운다.
 * 승진했든 자료실로 갔든 사실만 한 줄 — 그 뒤에 미방송분이 나온다.
 */
export function finaleCuts(season: Season, content: Pick<ContentBundle, 'story'>): StoryCut[] {
  const line = content.story.finaleByRank[rankOf(season)];
  return content.story.finale.map((cut, i) => (i === 0 ? { ...cut, lines: [...cut.lines.slice(0, 1), line, ...cut.lines.slice(1)] } : cut));
}

/**
 * 엔딩 계획. "지나온 하루" = fromAge ≤ 내 나이인 하루(또래 편은 언제나 들어간다). 순서는 dayOrder(나이 오름차순).
 *  - screening: 지나온 하루들. 또래 편은 미방송분 전부, 다른 하루는 처음과 마지막 미방송 장면 2장씩.
 *  - upcoming: 아직 오지 않은 하루들, 하루마다 처음과 마지막 미방송 장면 2장씩.
 *  - smallRatio: 지나온 하루들의 미방송분 **전부** 중 작은 장면 비율(비면 0)
 *  - branch: smallRatio < SMALL_RATIO_THRESHOLD(0.3) → 'aired', 아니면 'unaired'. 미방송분이 비면 'unaired'
 *  - selectable: 'unaired' → 지나온 하루들의 미방송분 전부 / 'aired' → 지나온 하루들의 방송분 전부
 *  - 모르는 장면 ID(콘텐츠에서 사라짐)는 조용히 뺀다.
 */
export function planEnding(season: Season, content: Pick<ContentBundle, 'days' | 'dayOrder' | 'scenes'>): EndingPlan {
  const byId = indexScenes(content.scenes);
  const known = (ids: readonly SceneId[]) => ids.filter((id) => byId.has(id));
  const recordOf = new Map(season.episodes.map((e) => [e.day, e] as const));
  const lived = (day: DayId): boolean => day === season.home || content.days[day].fromAge <= season.age;
  const played = content.dayOrder.filter((d) => recordOf.has(d));
  const mine = played.filter(lived).map((d) => recordOf.get(d) as EpisodeRecord);
  const above = played.filter((d) => !lived(d)).map((d) => recordOf.get(d) as EpisodeRecord);
  const pool = mine.flatMap((e) => known(e.unaired));
  const screening = mine.flatMap((e) => (e.day === season.home ? known(e.unaired) : sampleOf(known(e.unaired))));
  const upcoming = above.flatMap((e) => sampleOf(known(e.unaired)));
  const small = pool.filter((id) => byId.get(id)?.kind === 'small').length;
  const smallRatio = pool.length === 0 ? 0 : small / pool.length;
  const branch: Branch = pool.length === 0 || smallRatio >= SMALL_RATIO_THRESHOLD ? 'unaired' : 'aired';
  const selectable = branch === 'unaired' ? pool : mine.flatMap((e) => known(e.aired));
  return { branch, screening, upcoming, selectable, smallRatio };
}

/**
 * 골라 넣기 토글.
 *  이미 고른 것 → 빼고 'removed' / 안 고른 것 + PICK_MAX(3) 미만 → 뒤에 붙이고 'added'
 *  안 고른 것 + 꽉 참, 또는 selectable 에 없는 ID → 그대로 'limit'
 */
export function togglePick(picks: readonly SceneId[], sceneId: SceneId, selectable: readonly SceneId[]): { picks: SceneId[]; event: PickEvent } {
  if (picks.includes(sceneId)) return { picks: picks.filter((id) => id !== sceneId), event: 'removed' };
  if (!selectable.includes(sceneId) || picks.length >= PICK_MAX) return { picks: picks.slice(), event: 'limit' };
  return { picks: [...picks, sceneId], event: 'added' };
}

const CREDITS_SHOW = '오늘도 방송은 나갑니다';
const CREDITS_CLOSING = '이 방송은 아직 끝나지 않았습니다.';

/**
 * 크레딧 화면 모델.
 *  heading: "{age}세의 미방송분" | "{age}세의 방송분"
 *  roles: 출연 "나" / 연출 {별명 또는 DEFAULT_NICKNAME} / 편집 {같은 값} / 제작 "{age}년의 하루들"
 *  scenes: season.picks 의 장면(고른 순서). picks 가 null 이면 []
 */
export function buildCredits(season: Season, branch: Branch, scenes: readonly Scene[]): CreditsModel {
  const byId = indexScenes(scenes);
  const name = season.nickname.trim() || DEFAULT_NICKNAME;
  const picked: { id: SceneId; title: string }[] = [];
  for (const id of season.picks ?? []) {
    const sc = byId.get(id);
    if (sc) picked.push({ id: sc.id, title: sc.title });
  }
  return {
    show: CREDITS_SHOW,
    heading: `${season.age}세의 ${branch === 'unaired' ? '미방송분' : '방송분'}`,
    scenes: picked,
    roles: [
      { label: '출연', value: '나' },
      { label: '연출', value: name },
      { label: '편집', value: name },
      { label: '제작', value: `${season.age}년의 하루들` },
    ],
    closing: CREDITS_CLOSING,
  };
}

/**
 * 진행자 기록 한 줄(`?host=1`일 때만 크레딧 맨 아래).
 * 예) "작은 장면 남음 21 / 30 · 국장 수락 4 / 6 · 주문 지킴 3 / 6 · 주간 달성 1 / 2 · 갈래 미방송분"
 */
export function hostLine(season: Season, plan: EndingPlan, scenes: readonly Scene[]): string {
  const byId = indexScenes(scenes);
  const all = season.episodes.flatMap((e) => e.unaired);
  const small = all.filter((id) => byId.get(id)?.kind === 'small').length;
  const accepted = season.episodes.filter((e) => e.chief === 'accepted').length;
  const kept = season.episodes.filter((e) => e.order.met).length;
  let passed = 0;
  for (let w = 0; w < WEEK_COUNT; w++) if (weekSummary(season, w as WeekIndex).pass) passed += 1;
  const n = season.episodes.length;
  return `작은 장면 남음 ${small} / ${all.length} · 국장 수락 ${accepted} / ${n} · 주문 지킴 ${kept} / ${n} · 주간 달성 ${passed} / ${WEEK_COUNT} · 갈래 ${plan.branch === 'unaired' ? '미방송분' : '방송분'}`;
}

/** 기록 하나에서 장면 ID 모두(검증·저장 손상 검사에 씀) */
export function sceneIdsOf(record: EpisodeRecord): SceneId[] {
  return [...record.aired, ...record.unaired];
}
