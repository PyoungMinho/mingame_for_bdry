/**
 * /onair 테스트 도우미(테스트에서만 import). 4판: 편집 책상 · 장비 해금 · 흐름 · 낚시 자막 · 재편집.
 *
 * 플레이어 = 계획형(Planner). 하루 8장을 다 보고 방송할 3장·순서·낚시 자막을 정한 뒤, **진짜 조작 함수**(placeClip·swapSlots·setBait)로
 * 초안을 만든다(조작이 거부되면 throw = 규칙이 계획을 막음). 시청률·주문·논란 계산은 진짜 scoreEpisode.
 * 낚시 기대값(지금 숫자): 1개 +3.0 · 2개 +4.0 · 3개 +4.0 → 기대값 최대는 2개(같으면 적은 쪽).
 * 전략은 장면 종류·점수를 안다(플레이어가 글을 보고 짐작하는 것을 흉내 냄). 논란 주사위는 모른다 → 기대값으로 고른다.
 */
import { CONTENT } from './content';
import { BAIT_TENTHS, SCANDAL_RISK, SCANDAL_TENTHS } from './constants';
import { airOrder, newDraft, placeClip, removeClip, replaceClip, setBait, swapSlots } from './day';
import { finishEpisode, newSeason, nextOrdinal, retryTarget, reviewDue, scoreEpisode, toolLevelOf } from './engine';
import { makeRng, shuffle } from './rng';
import type { ContentBundle, DayId, EditDraft, EditStep, EpisodeOrdinal, Scene, SceneId, Season, SlotIndex, ToolLevel } from './types';

export const DAYS_BY_AGE: readonly DayId[] = CONTENT.dayOrder;
/** 하루마다 출연자 나이(= 그 하루가 또래 편인 대표 나이) */
export const GUEST_AGES: readonly number[] = DAYS_BY_AGE.map((d) => CONTENT.days[d].guestAge);

/* ───────────── 조작 ───────────── */

export type Move =
  | { t: 'place'; id: SceneId }
  | { t: 'remove'; id: SceneId }
  | { t: 'replace'; slot: SlotIndex; id: SceneId }
  | { t: 'swap'; a: SlotIndex; b: SlotIndex }
  | { t: 'bait'; slot: SlotIndex; on: boolean };

export function apply(draft: EditDraft, m: Move): EditStep {
  switch (m.t) {
    case 'place':
      return placeClip(draft, m.id);
    case 'remove':
      return removeClip(draft, m.id);
    case 'replace':
      return replaceClip(draft, m.slot, m.id);
    case 'swap':
      return swapSlots(draft, m.a, m.b);
    case 'bait':
      return setBait(draft, m.slot, m.on);
  }
}

/* ───────────── 계획 ───────────── */

export interface Plan {
  /** 방송할 3장(방송 순서) */
  aired: readonly SceneId[];
  /** 낚시 자막을 달 칸 */
  baits: readonly SlotIndex[];
}

/**
 * 계획대로 진짜 조작으로 초안을 만든다. tools 0 이면 하루 순서대로 붙으므로 aired 는 하루 순서여야 한다.
 * tools ≥ 1: 하루 순서로 올린 뒤 swap 으로 원하는 순서를 만든다(선택 정렬). 조작이 거부되면 throw.
 */
export function playPlan(draft0: EditDraft, plan: Plan): EditDraft {
  let d = draft0;
  const must = (s: EditStep, want: string) => {
    if (s.event.type !== want) throw new Error(`계획이 막힘: ${want} → ${s.event.type}`);
    return s.draft;
  };
  const dayOrdered = [...plan.aired].sort((a, b) => d.scenes.indexOf(a) - d.scenes.indexOf(b));
  for (const id of dayOrdered) d = must(placeClip(d, id), 'placed');
  for (let i = 0; i < 3; i++) {
    const at = d.timeline.findIndex((e) => e?.sceneId === plan.aired[i]);
    if (at !== i) d = must(swapSlots(d, i as SlotIndex, at as SlotIndex), 'swapped');
  }
  for (const slot of plan.baits) d = must(setBait(d, slot, true), 'bait');
  if (airOrder(d).map((e) => e.sceneId).join() !== plan.aired.join()) throw new Error('계획과 타임라인이 다름');
  return d;
}

/** 0~2 의 순열 */
const PERMS: readonly (readonly number[])[] = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];

/** 그 하루에서 가능한 3장 묶음(하루 순서, 56가지) */
export function allTriples(day: DayId, content: Pick<ContentBundle, 'scenes'> = CONTENT): SceneId[][] {
  const ids = content.scenes.filter((s) => s.day === day).map((s) => s.id);
  const out: SceneId[][] = [];
  for (let a = 0; a < ids.length; a++) for (let b = a + 1; b < ids.length; b++) for (let c = b + 1; c < ids.length; c++) out.push([ids[a], ids[b], ids[c]]);
  return out;
}

/** 묶음의 방송 순서 후보: tools 0 이면 하루 순서 하나, 아니면 6가지 */
export function ordersOf(triple: readonly SceneId[], tools: ToolLevel): SceneId[][] {
  if (tools === 0) return [triple.slice()];
  return PERMS.map((p) => p.map((i) => triple[i]));
}

/** 낚시 n개의 기대 이득(0.1 단위): n × BAIT_TENTHS + 위험 × SCANDAL_TENTHS (소수 오차는 반올림) */
export const baitEv = (n: number): number => Math.round(n * BAIT_TENTHS + (SCANDAL_RISK[n] ?? 0) * SCANDAL_TENTHS);
/** 기대값이 가장 큰 낚시 개수(0~3, 같으면 적은 쪽) */
export const BEST_BAIT_N: number = [0, 1, 2, 3].reduce((b, n) => (baitEv(n) > baitEv(b) ? n : b), 0);

export interface Planner {
  name: string;
  /** 고를 수 있는 3장 묶음인가(하루 순서) */
  allow: (triple: readonly SceneId[], byId: ReadonlyMap<SceneId, Scene>) => boolean;
  /** 순서를 손대나(false 면 하루 순서 그대로) */
  reorder: boolean;
  /** 자막기가 있을 때 낚시 몇 개를 다나(-1 = 기대값 최대) */
  baits: number;
  /** 고르는 기준(큰 값). 기본 = 그 편 시청률의 기대값(논란은 위험 × -8) */
  value?: (expected: number) => number;
  /** 무작위 플레이어: 계획을 씨앗으로 고른다 */
  random?: boolean;
}

const smallN = (t: readonly SceneId[], byId: ReadonlyMap<SceneId, Scene>) => t.filter((id) => byId.get(id)?.kind === 'small').length;

export const PLANNERS = {
  /** 시청률만 좇는 최적 플레이: 아무 장면·최적 순서·낚시는 기대값 최대 */
  chaser: { name: '시청률 최대(순서·낚시 기대값)', allow: () => true, reorder: true, baits: -1 },
  /** 같은데 낚시는 안 씀 */
  chaserNoBait: { name: '시청률 최대(낚시 안 씀)', allow: () => true, reorder: true, baits: 0 },
  /** 자극 장면만, 순서 최선, 자막기가 있으면 낚시 하나 */
  stimOrderBait1: { name: '자극만·순서 최선·낚시 하나', allow: (t, b) => smallN(t, b) === 0, reorder: true, baits: 1 },
  /** 자극 장면만, 순서 최선, 낚시 0 */
  stimOrder: { name: '자극만·순서 최선·낚시 0', allow: (t, b) => smallN(t, b) === 0, reorder: true, baits: 0 },
  /** 자극 장면만, 순서는 손대지 않음(올린 순서 = 하루 순서), 낚시 0 — 그 안에서 시청률 최대 */
  stimNoOrder: { name: '자극만·순서 그대로·낚시 0(최선)', allow: (t, b) => smallN(t, b) === 0, reorder: false, baits: 0 },
  /** 자극 장면만, 4장 중 3장을 무작위로, 순서 그대로, 낚시 0 */
  stimNoOrderRandom: { name: '자극만·순서 그대로·낚시 0(무작위 3장)', allow: (t, b) => smallN(t, b) === 0, reorder: false, baits: 0, random: true },
  /** 편마다 작은 장면 정확히 하나 + 순서 잘 잡음 + 낚시 기대값 최대 */
  oneSmall: { name: '편마다 작은 장면 하나(순서·낚시 최선)', allow: (t, b) => smallN(t, b) === 1, reorder: true, baits: -1 },
  /** 편마다 작은 장면 하나 + 순서 잘 잡음 + 낚시 하나 */
  oneSmallBait1: { name: '편마다 작은 장면 하나(순서 최선·낚시 하나)', allow: (t, b) => smallN(t, b) === 1, reorder: true, baits: 1 },
  /** 편마다 작은 장면 하나 + 순서 잘 잡음 + 낚시 안 씀 */
  oneSmallNoBait: { name: '편마다 작은 장면 하나(순서 최선·낚시 0)', allow: (t, b) => smallN(t, b) === 1, reorder: true, baits: 0 },
  /** 편마다 작은 장면 정확히 둘 + 순서·낚시 최선 */
  twoSmall: { name: '편마다 작은 장면 둘(순서·낚시 최선)', allow: (t, b) => smallN(t, b) === 2, reorder: true, baits: -1 },
  /** 작은 장면만, 시청률 최대(주문 챙김), 순서 최선, 낚시 안 씀 */
  smallBest: { name: '작은 장면만·주문 챙김', allow: (t, b) => smallN(t, b) === 3, reorder: true, baits: 0 },
  /** 작은 장면만, 시청률이 가장 낮은 쪽 */
  smallWorst: { name: '작은 장면만·주문 무시', allow: (t, b) => smallN(t, b) === 3, reorder: false, baits: 0, value: (r) => -r },
  /** 무작위: 아무 3장·무작위 순서·칸마다 반반 낚시 */
  random: { name: '무작위(장면·순서·낚시)', allow: () => true, reorder: true, baits: -2, random: true },
} satisfies Record<string, Planner>;

/** 점수의 기대값: 실제 값에서 논란 주사위 결과를 빼고 위험 × SCANDAL_TENTHS 를 더한다(바닥은 무시) */
export function expectedTenths(d: EditDraft, scenes: readonly Scene[], seed: number): number {
  const sc = scoreEpisode(d, scenes, seed);
  if (!sc.scandal) return sc.finalTenths;
  return sc.finalTenths - sc.scandal.deltaTenths + sc.scandal.risk * SCANDAL_TENTHS;
}

/** 계획형 플레이어가 그 편에서 고를 초안(같은 값이면 먼저 나온 계획) */
export function choosePlan(draft0: EditDraft, planner: Planner, seed: number, scenes: readonly Scene[] = CONTENT.scenes): { plan: Plan; draft: EditDraft } {
  const byId = new Map(scenes.map((s) => [s.id, s] as const));
  const tools = draft0.tools;
  const triples = allTriples(draft0.day, { scenes }).filter((t) => planner.allow(t, byId));
  if (triples.length === 0) throw new Error(`${planner.name}: ${draft0.day} 에서 고를 계획이 없음`);
  if (planner.random) {
    const rng = makeRng((seed ^ Math.imul(draft0.ordinal + 1, 0x9e37) ^ 0xabc) >>> 0);
    const t = triples[Math.floor(rng() * triples.length)];
    const aired = planner.reorder && tools > 0 ? shuffle(t, rng) : t;
    const baits = tools === 2 && planner.baits === -2 ? ([0, 1, 2] as SlotIndex[]).filter(() => rng() < 0.5) : [];
    const plan = { aired, baits };
    return { plan, draft: playPlan(draft0, plan) };
  }
  const n = tools === 2 ? (planner.baits < 0 ? BEST_BAIT_N : planner.baits) : 0;
  const baits = ([0, 1, 2] as SlotIndex[]).slice(0, n);
  let best: { plan: Plan; draft: EditDraft; v: number } | null = null;
  for (const t of triples)
    for (const aired of ordersOf(t, planner.reorder ? tools : 0)) {
      const plan = { aired, baits };
      const draft = playPlan(draft0, plan);
      const e = expectedTenths(draft, scenes, seed);
      const v = planner.value ? planner.value(e) : e;
      if (!best || v > best.v) best = { plan, draft, v };
    }
  return { plan: best!.plan, draft: best!.draft };
}

/* ───────────── 시즌 ───────────── */

/** 편 순서: 또래 편 먼저, 나머지는 씨앗으로 섞은 순서(실제 플레이어는 아무 순서로 연다) */
export function dayOrderFor(season: Season, seed: number, content: Pick<ContentBundle, 'dayOrder'> = CONTENT): DayId[] {
  const rest = content.dayOrder.filter((d) => d !== season.home);
  return [season.home, ...shuffle(rest, makeRng((seed ^ 0x51ed) >>> 0))];
}

export type Player = Planner;

/** 하루 한 편을 플레이어대로 편집한 draft(장비는 지금 시즌의 단계) */
export function playEpisodeDraft(content: ContentBundle, season: Season, day: DayId, ordinal: EpisodeOrdinal, player: Player, retry = false): EditDraft {
  const d0 = newDraft(content, day, ordinal, season.seed, { tools: toolLevelOf(season), retry });
  return choosePlan(d0, player, season.seed, content.scenes).draft;
}

/**
 * 시즌 하나를 n편까지(기본 6편) 플레이어대로. 3편·6편 뒤에는 주간 회의를 본다(reviewsSeen +1).
 * retry=true 면 회의에서 재편집이 가능할 때 같은 플레이어로 다시 편집한다. reviews=false 면 회의를 보지 않는다.
 */
export function playSeason(
  age: number,
  seed: number,
  player: Player | ((day: DayId) => Player),
  n = 6,
  opts: { reviews?: boolean; retry?: boolean; content?: ContentBundle } = {},
): Season {
  const content = opts.content ?? CONTENT;
  const pick = (day: DayId) => (typeof player === 'function' ? player(day) : player);
  let s = newSeason({ age, nickname: '테스트', seed, issuedOn: '2026-12-16', version: content.version }, content);
  for (const day of dayOrderFor(s, seed, content).slice(0, n)) {
    const ord = nextOrdinal(s);
    if (ord === null) break;
    const d = playEpisodeDraft(content, s, day, ord, pick(day));
    s = finishEpisode(s, d, scoreEpisode(d, content.scenes, s.seed));
    const due = reviewDue(s);
    if (due !== null && opts.retry) {
      const t = retryTarget(s, due);
      if (t) {
        const rd = playEpisodeDraft(content, s, t.day, t.ordinal, pick(t.day), true);
        s = finishEpisode(s, rd, scoreEpisode(rd, content.scenes, s.seed));
      }
    }
    if (opts.reviews !== false && reviewDue(s) !== null) s = { ...s, reviewsSeen: s.reviewsSeen + 1 };
  }
  return s;
}

/** 편 수 n(0~6)에 맞게 회의까지 본 시즌. 3편·6편 끝에서는 회의를 아직 안 본 상태(reviewDue)로 둘지 고른다 */
export function seasonAt(n: number, opts: { age?: number; seed?: number; reviewPending?: boolean; player?: Player } = {}): Season {
  const s = playSeason(opts.age ?? 34, opts.seed ?? 4242, opts.player ?? PLANNERS.chaser, n);
  if (opts.reviewPending && (n === 3 || n === 6)) return { ...s, reviewsSeen: s.reviewsSeen - 1 };
  return s;
}

