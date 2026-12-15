/**
 * /onair — 편집 규칙(한 편 = 한 사람의 하루). 전부 순수 함수: 입력을 바꾸지 않고, throw 하지 않는다.
 *
 * 흐름
 *  - 장면 8개가 하루 순서대로 한 장씩 나온다(cursor). 장면마다 "넣는다" 또는 "넘긴다".
 *  - 칸은 3개. 빈칸이 있으면 "넣는다"가 가장 앞 빈칸에 넣고 다음 장면으로 간다.
 *    칸이 꽉 찼으면 'full' 신호만 내고(그대로), 화면이 "어느 장면과 바꿀까요?"를 물은 뒤 swapInto 를 부른다.
 *  - "넘긴다"는 남은 장면 수(지금 장면 포함)가 빈칸 수보다 많을 때만 된다. 그래서 하루가 끝나면 칸 3개가 반드시 찬다.
 *  - 다섯 번째 장면(MEMO_AT) 앞에서 국장 카톡이 한 번 뜬다. 떠 있는 동안 다른 조작은 받지 않는다.
 *    수락 = 지금 장면이 칸에 들어간다(빈칸 → 없으면 점수가 가장 낮은 칸과 바꿈) + 시청률 보너스. 무시 = 그 장면을 직접 정한다.
 *  - 방송은 넣은 순서가 아니라 **하루 순서**로 나간다. 넣지 않은 5장이 미방송분이다.
 */
import { MEMO_AT, SLOT_COUNT } from './constants';
import type { EditDraft, EditStep, EpisodeOrdinal, PlayBand, Scene, SceneId, SlotEntry, SlotIndex, Slots } from './types';

const NOOP = (draft: EditDraft): EditStep => ({ draft, event: { type: 'noop' } });

/** 그 나이대의 하루(배열 순서 그대로) */
export function dayScenes(scenes: readonly Scene[], band: PlayBand): Scene[] {
  return scenes.filter((s) => s.band === band);
}

/** 새 편집 초안. 칸은 비어 있고 첫 장면부터 */
export function newDraft(scenes: readonly Scene[], band: PlayBand, ordinal: EpisodeOrdinal): EditDraft {
  return {
    band,
    ordinal,
    scenes: dayScenes(scenes, band).map((s) => s.id),
    cursor: 0,
    slots: [null, null, null],
    chief: 'pending',
  };
}

const entries = (draft: EditDraft): readonly (SlotEntry | null)[] => draft.slots;

/** 지금 보고 있는 장면. 하루가 끝났으면 null */
export function currentSceneId(draft: EditDraft): SceneId | null {
  return draft.cursor >= 0 && draft.cursor < draft.scenes.length ? draft.scenes[draft.cursor] : null;
}

export function emptyCount(draft: EditDraft): number {
  return entries(draft).filter((e) => e === null).length;
}

/** 지금 장면을 포함해 남은 장면 수 */
export function remainingCount(draft: EditDraft): number {
  return Math.max(0, draft.scenes.length - draft.cursor);
}

/** 하루의 마지막 장면까지 다 정했나 */
export function isDone(draft: EditDraft): boolean {
  return draft.cursor >= draft.scenes.length;
}

/** 방송 준비 끝(하루가 끝났고 칸이 모두 참) */
export function isReady(draft: EditDraft): boolean {
  return isDone(draft) && emptyCount(draft) === 0;
}

/** "넘긴다"가 되는가: 남은 장면 수가 빈칸 수보다 많아야 한다. 국장 카톡이 떠 있는 동안은 false */
export function canPass(draft: EditDraft): boolean {
  if (isDone(draft) || draft.chief === 'showing') return false;
  return remainingCount(draft) > emptyCount(draft);
}

/** 다음 장면으로. MEMO_AT 번째 장면에 처음 닿으면 국장 카톡이 뜬다 */
function advance(draft: EditDraft, slots: Slots = draft.slots): EditDraft {
  const cursor = draft.cursor + 1;
  const chief = draft.chief === 'pending' && cursor === MEMO_AT && cursor < draft.scenes.length ? 'showing' : draft.chief;
  return { ...draft, slots, cursor, chief };
}

function withSlot(slots: Slots, slot: SlotIndex, entry: SlotEntry): Slots {
  const next: [SlotEntry | null, SlotEntry | null, SlotEntry | null] = [slots[0], slots[1], slots[2]];
  next[slot] = entry;
  return next;
}

/** "넣는다". 빈칸이 있으면 가장 앞 빈칸에 넣고 다음 장면으로('kept'), 꽉 찼으면 그대로 'full' */
export function keepScene(draft: EditDraft): EditStep {
  const sceneId = currentSceneId(draft);
  if (sceneId === null || draft.chief === 'showing') return NOOP(draft);
  const empty = entries(draft).findIndex((e) => e === null);
  if (empty < 0) return { draft, event: { type: 'full' } };
  const slot = empty as SlotIndex;
  return { draft: advance(draft, withSlot(draft.slots, slot, { sceneId, byChief: false })), event: { type: 'kept', slot, sceneId } };
}

/** 칸의 장면과 지금 장면을 바꾼다(빠진 장면은 미방송분). 그 칸이 비어 있으면 그냥 넣는다 */
export function swapInto(draft: EditDraft, slot: SlotIndex): EditStep {
  const sceneId = currentSceneId(draft);
  if (sceneId === null || draft.chief === 'showing') return NOOP(draft);
  // 정수 0~2 만(1.5 같은 값은 배열에 엉뚱한 속성을 만들고 장면이 사라진다)
  if (!(Number.isInteger(slot) && slot >= 0 && slot < SLOT_COUNT)) return NOOP(draft);
  const old = draft.slots[slot];
  // 찬 칸과 바꾸면 빈칸 수는 그대로인데 남은 장면은 하나 준다 = "넘긴다"와 같다.
  // 넘길 수 없을 때(남은 장면 = 빈칸 수) 허용하면 하루가 끝나도 칸이 비므로 막는다
  if (old && !canPass(draft)) return { draft, event: { type: 'mustKeep' } };
  const next = advance(draft, withSlot(draft.slots, slot, { sceneId, byChief: false }));
  if (!old) return { draft: next, event: { type: 'kept', slot, sceneId } };
  return { draft: next, event: { type: 'swapped', slot, sceneId, out: old.sceneId } };
}

/** "넘긴다". 넘길 수 없으면 그대로 'mustKeep' */
export function passScene(draft: EditDraft): EditStep {
  const sceneId = currentSceneId(draft);
  if (sceneId === null || draft.chief === 'showing') return NOOP(draft);
  if (!canPass(draft)) return { draft, event: { type: 'mustKeep' } };
  return { draft: advance(draft), event: { type: 'passed', sceneId } };
}

/** 점수가 가장 낮은 칸(같으면 앞 칸). 칸이 모두 비었으면 null */
export function lowestSlot(draft: EditDraft, scenes: readonly Scene[]): SlotIndex | null {
  const points = new Map(scenes.map((s) => [s.id, s.points] as const));
  let best: SlotIndex | null = null;
  let bestPoints = Infinity;
  entries(draft).forEach((e, i) => {
    if (!e) return;
    const p = points.get(e.sceneId) ?? 0;
    if (p < bestPoints) {
      bestPoints = p;
      best = i as SlotIndex;
    }
  });
  return best;
}

/**
 * 국장 수락. 지금 장면이 byChief 로 칸에 들어간다: 빈칸이 있으면 가장 앞 빈칸, 없으면 점수가 가장 낮은 칸과 바꾼다.
 * 그리고 다음 장면으로. 카톡이 떠 있을 때만 받는다.
 */
export function acceptChief(draft: EditDraft, scenes: readonly Scene[]): EditStep {
  const sceneId = currentSceneId(draft);
  if (draft.chief !== 'showing' || sceneId === null) return NOOP(draft);
  const empty = entries(draft).findIndex((e) => e === null);
  const slot = (empty >= 0 ? empty : (lowestSlot(draft, scenes) ?? 0)) as SlotIndex;
  const old = draft.slots[slot];
  const accepted: EditDraft = { ...draft, chief: 'accepted' };
  return {
    draft: advance(accepted, withSlot(draft.slots, slot, { sceneId, byChief: true })),
    event: { type: 'chiefApplied', slot, sceneId, out: old ? old.sceneId : null },
  };
}

/** 국장 무시. 장면은 그대로 남고 플레이어가 직접 정한다 */
export function ignoreChief(draft: EditDraft): EditStep {
  if (draft.chief !== 'showing') return NOOP(draft);
  return { draft: { ...draft, chief: 'ignored' }, event: { type: 'chiefIgnored' } };
}

/** 방송 순서(하루 순서)로 정렬한 칸 */
export function airOrder(draft: EditDraft): SlotEntry[] {
  const at = (id: SceneId): number => draft.scenes.indexOf(id);
  return entries(draft)
    .filter((e): e is SlotEntry => e !== null)
    .slice()
    .sort((a, b) => at(a.sceneId) - at(b.sceneId));
}

/** 방송에 넣지 않은 장면(하루 순서). 하루가 끝나기 전에 부르면 아직 안 나온 장면도 들어간다 */
export function unairedOf(draft: EditDraft): SceneId[] {
  const kept = new Set(entries(draft).filter((e): e is SlotEntry => e !== null).map((e) => e.sceneId));
  return draft.scenes.filter((id) => !kept.has(id));
}
