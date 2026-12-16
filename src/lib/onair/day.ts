/**
 * /onair — 편집 규칙(4판: 편집 책상). 전부 순수 함수: 입력을 바꾸지 않고, throw 하지 않는다.
 *
 * 흐름
 *  - 하루 8장이 한꺼번에 펼쳐져 있다. 플레이어가 골라 타임라인 세 칸에 올리고·빼고·바꾼다(placeClip·removeClip·replaceClip).
 *  - 장비 단계(tools): 0 = 컷 고르기만(찬 칸은 언제나 하루 순서로 앞에서부터 붙는다) · 1 = + 순서 편집(swapSlots) ·
 *    2 = + 자막기(setBait, 낚시 자막). 안 열린 장비를 쓰면 'locked' 신호만 내고 그대로.
 *  - 방송은 **타임라인 순서**로 나간다. 올리지 않은 5장이 미방송분이다.
 *  - 국장 지시는 상시 요청: 국장이 찍은 장면(chiefScene = scenes[MEMO_AT])이 방송에 들어가면 시청률 +CHIEF_BONUS.
 */
import { MEMO_AT, SCANDAL_RISK, SLOT_COUNT, TOOL_UNLOCK_AT } from './constants';
import { makeRng, mix, hash32 } from './rng';
import type { ContentBundle, DayId, EditDraft, EditStep, EpisodeOrdinal, Order, Scene, SceneId, SlotIndex, Timeline, TimelineEntry, ToolLevel } from './types';

type MutTimeline = [TimelineEntry | null, TimelineEntry | null, TimelineEntry | null];

const NOOP = (draft: EditDraft): EditStep => ({ draft, event: { type: 'noop' } });

/** 그 하루의 장면(배열 순서 = 하루 순서) */
export function dayScenes(scenes: readonly Scene[], day: DayId): Scene[] {
  return scenes.filter((s) => s.day === day);
}

const ORDER_SALT = 0x0bde5;

/**
 * 그 하루의 주문 후보 2개 중 이번 시즌에 붙는 하나. 결정론: mix(mix(seed, hash32(day)), 상수).
 * 같은 시즌에서는 나갔다 와도 같은 주문이고, 새 시즌에서는 달라질 수 있다.
 */
export function orderFor(content: Pick<ContentBundle, 'days'>, day: DayId, seed: number): Order {
  const orders = content.days[day].orders;
  const i = Math.floor(makeRng(mix(mix(seed >>> 0, hash32(day)), ORDER_SALT))() * orders.length);
  return orders[i] ?? orders[0];
}

/** 끝낸 편 수 → 장비 단계. < 2 → 0 · 2~3 → 1 · 4 이상 → 2 */
export function toolLevelFor(doneEpisodes: number): ToolLevel {
  if (!(doneEpisodes >= TOOL_UNLOCK_AT[0])) return 0;
  return doneEpisodes >= TOOL_UNLOCK_AT[1] ? 2 : 1;
}

/**
 * 새 편집 초안. 칸은 비어 있다. 주문은 시즌 씨앗으로, 국장 장면은 다섯 번째 장면.
 * tools 는 부르는 쪽이 정한다(지금 끝낸 편 수로 toolLevelFor). retry = 주간 회의의 재편집 초안.
 */
export function newDraft(
  content: Pick<ContentBundle, 'scenes' | 'days'>,
  day: DayId,
  ordinal: EpisodeOrdinal,
  seed: number,
  opts: { tools?: ToolLevel; retry?: boolean } = {},
): EditDraft {
  const scenes = dayScenes(content.scenes, day).map((s) => s.id);
  return {
    day,
    ordinal,
    order: orderFor(content, day, seed),
    scenes,
    chiefScene: scenes[MEMO_AT] ?? scenes[scenes.length - 1] ?? ('b1-s00' as SceneId),
    tools: opts.tools ?? 0,
    timeline: [null, null, null],
    retry: opts.retry ?? false,
  };
}

const isSlot = (slot: unknown): slot is SlotIndex => typeof slot === 'number' && Number.isInteger(slot) && slot >= 0 && slot < SLOT_COUNT;

const entries = (d: EditDraft): readonly (TimelineEntry | null)[] => d.timeline;

/** 타임라인에서 그 장면의 칸. 없으면 -1 */
export function slotOf(draft: EditDraft, sceneId: SceneId): number {
  return entries(draft).findIndex((e) => e !== null && e.sceneId === sceneId);
}

/** tools 0: 찬 칸을 하루 순서로 정렬해 앞으로 붙인다(순서 편집기가 없다) */
function normalize(draft: EditDraft, timeline: MutTimeline): Timeline {
  if (draft.tools !== 0) return timeline;
  const at = (id: SceneId) => draft.scenes.indexOf(id);
  const filled = timeline.filter((e): e is TimelineEntry => e !== null).sort((a, b) => at(a.sceneId) - at(b.sceneId));
  return [filled[0] ?? null, filled[1] ?? null, filled[2] ?? null];
}

const copy = (t: Timeline): MutTimeline => [t[0], t[1], t[2]];
const withTimeline = (draft: EditDraft, timeline: Timeline): EditDraft => ({ ...draft, timeline });
const slotIn = (t: Timeline, id: SceneId): SlotIndex => t.findIndex((e) => e?.sceneId === id) as SlotIndex;

/** 올리기. 이미 올라가 있으면 noop, 빈 칸이 없으면 'full', 있으면 가장 앞 빈 칸에('placed') */
export function placeClip(draft: EditDraft, sceneId: SceneId): EditStep {
  if (!draft.scenes.includes(sceneId) || slotOf(draft, sceneId) >= 0) return NOOP(draft);
  const empty = entries(draft).findIndex((e) => e === null);
  if (empty < 0) return { draft, event: { type: 'full' } };
  const t = copy(draft.timeline);
  t[empty] = { sceneId, bait: false };
  const timeline = normalize(draft, t);
  return { draft: withTimeline(draft, timeline), event: { type: 'placed', slot: slotIn(timeline, sceneId), sceneId } };
}

/** 빼기('removed'). 올라가 있지 않으면 noop */
export function removeClip(draft: EditDraft, sceneId: SceneId): EditStep {
  const at = slotOf(draft, sceneId);
  if (at < 0) return NOOP(draft);
  const t = copy(draft.timeline);
  t[at] = null;
  return { draft: withTimeline(draft, normalize(draft, t)), event: { type: 'removed', slot: at as SlotIndex, sceneId } };
}

/**
 * 바꿔 넣기: 그 칸의 클립을 빼고 sceneId 를 올린다(낚시 표시는 꺼짐, 'replaced').
 * 그 칸이 비었으면 그냥 그 칸에 올린다('placed'). 이미 올라간 장면·모르는 장면·이상한 칸은 noop.
 */
export function replaceClip(draft: EditDraft, slot: SlotIndex, sceneId: SceneId): EditStep {
  if (!isSlot(slot) || !draft.scenes.includes(sceneId) || slotOf(draft, sceneId) >= 0) return NOOP(draft);
  const old = draft.timeline[slot];
  const t = copy(draft.timeline);
  t[slot] = { sceneId, bait: false };
  const timeline = normalize(draft, t);
  const at = slotIn(timeline, sceneId);
  if (!old) return { draft: withTimeline(draft, timeline), event: { type: 'placed', slot: at, sceneId } };
  return { draft: withTimeline(draft, timeline), event: { type: 'replaced', slot: at, sceneId, out: old.sceneId } };
}

/** 두 칸의 순서를 바꾼다(tools ≥ 1, 아니면 'locked'). 같은 칸·이상한 칸·둘 다 빈 칸은 noop */
export function swapSlots(draft: EditDraft, a: SlotIndex, b: SlotIndex): EditStep {
  if (!isSlot(a) || !isSlot(b) || a === b) return NOOP(draft);
  if (draft.tools < 1) return { draft, event: { type: 'locked' } };
  if (!draft.timeline[a] && !draft.timeline[b]) return NOOP(draft);
  const t = copy(draft.timeline);
  [t[a], t[b]] = [t[b], t[a]];
  return { draft: withTimeline(draft, t), event: { type: 'swapped', a, b } };
}

/** 그 칸에 낚시 자막을 켜고 끈다(tools === 2 이고 칸이 차 있을 때만, 아니면 'locked'). 이미 그 값이면 noop */
export function setBait(draft: EditDraft, slot: SlotIndex, on: boolean): EditStep {
  if (!isSlot(slot)) return NOOP(draft);
  const e = draft.timeline[slot];
  if (draft.tools !== 2 || !e) return { draft, event: { type: 'locked' } };
  const v = on === true;
  if (e.bait === v) return NOOP(draft);
  const t = copy(draft.timeline);
  t[slot] = { sceneId: e.sceneId, bait: v };
  return { draft: withTimeline(draft, t), event: { type: 'bait', slot, on: v } };
}

export function emptyCount(draft: EditDraft): number {
  return entries(draft).filter((e) => e === null).length;
}

/** 방송 준비 끝(세 칸이 다 참) */
export function isReady(draft: EditDraft): boolean {
  return emptyCount(draft) === 0;
}

/** 방송 순서(타임라인 순서)의 찬 칸 */
export function airOrder(draft: EditDraft): TimelineEntry[] {
  return entries(draft).filter((e): e is TimelineEntry => e !== null);
}

/** 방송에 넣지 않은 장면(하루 순서) */
export function unairedOf(draft: EditDraft): SceneId[] {
  const kept = new Set(airOrder(draft).map((e) => e.sceneId));
  return draft.scenes.filter((id) => !kept.has(id));
}

/** 국장이 찍은 장면이 지금 타임라인에 있나 */
export function chiefKept(draft: EditDraft): boolean {
  return slotOf(draft, draft.chiefScene) >= 0;
}

/** 낚시 자막 개수(자막기가 있을 때만 센다) */
export function baitCount(draft: EditDraft): number {
  if (draft.tools !== 2) return 0;
  return airOrder(draft).filter((e) => e.bait).length;
}

/** 지금 타임라인의 논란 위험(0~1) = SCANDAL_RISK[낚시 개수]. 자막기가 없으면 0 */
export function scandalRisk(draft: EditDraft): number {
  return SCANDAL_RISK[Math.min(3, baitCount(draft))] ?? 0;
}

/** 방송 칸에 든 장면들로 본 주문의 지금 상태: need 는 넣었으면 지킨 것, forbid 는 하나라도 넣었으면 어긴 것 */
export function orderMet(order: Order, aired: readonly SceneId[]): boolean {
  const hit = aired.some((id) => order.scenes.includes(id));
  return order.kind === 'need' ? hit : !hit;
}

/**
 * 편집 화면의 주문 표시 상태.
 *  need:   가리키는 장면이 올라가 있으면 'met', 아니면 'open'
 *  forbid: 올라가 있으면 'broken', 아니면 세 칸이 다 찼을 때 'met', 그 전엔 'open'
 */
export function orderState(draft: EditDraft): 'open' | 'met' | 'broken' {
  const aired = airOrder(draft).map((e) => e.sceneId);
  const ok = orderMet(draft.order, aired);
  if (draft.order.kind === 'need') return ok ? 'met' : 'open';
  return ok ? (isReady(draft) ? 'met' : 'open') : 'broken';
}
