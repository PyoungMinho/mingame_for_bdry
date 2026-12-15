/**
 * /onair 테스트 도우미(테스트에서만 import). 하루를 "전략"으로 끝까지 편집하고, 시즌을 세 편까지 돌린다.
 * 전략은 장면 종류·점수를 안다(플레이어가 글을 보고 짐작하는 것을 흉내 냄).
 */
import { CONTENT } from './content';
import { acceptChief, currentSceneId, emptyCount, ignoreChief, isDone, keepScene, lowestSlot, newDraft, passScene, swapInto, canPass } from './day';
import { finishEpisode, newSeason, nextOrdinal, scoreEpisode } from './engine';
import { makeRng } from './rng';
import type { EditDraft, EditStep, PlayBand, Scene, SceneId, Season, SlotIndex } from './types';

export type Move = { t: 'keep' } | { t: 'pass' } | { t: 'swap'; slot: SlotIndex } | { t: 'accept' } | { t: 'ignore' };

export function apply(draft: EditDraft, m: Move, scenes: readonly Scene[]): EditStep {
  switch (m.t) {
    case 'keep':
      return keepScene(draft);
    case 'pass':
      return passScene(draft);
    case 'swap':
      return swapInto(draft, m.slot);
    case 'accept':
      return acceptChief(draft, scenes);
    case 'ignore':
      return ignoreChief(draft);
  }
}

/** 전략: 국장을 수락할지 + 장면마다 무엇을 할지 */
export interface Strategy {
  name: string;
  chief: (draft: EditDraft, rng: () => number) => 'accept' | 'ignore';
  /** 칸 상태를 보고 다음 조작 하나 */
  decide: (draft: EditDraft, scene: Scene, byId: ReadonlyMap<SceneId, Scene>, rng: () => number) => Move;
}

const slotsOf = (d: EditDraft) => d.slots.map((e, i) => ({ e, i: i as SlotIndex }));

/** 원하는 종류(want)만 고르기: 원하는 장면이면 빈칸 → 원치 않는 칸과 교체 → 넘김. 원치 않는 장면은 넘길 수 있으면 넘김 */
function kindPicker(want: 'stim' | 'small') {
  return (draft: EditDraft, scene: Scene, byId: ReadonlyMap<SceneId, Scene>): Move => {
    if (scene.kind === want) {
      if (emptyCount(draft) > 0) return { t: 'keep' };
      const bad = slotsOf(draft).find(({ e }) => e && byId.get(e.sceneId)?.kind !== want && !e.byChief);
      if (bad) return { t: 'swap', slot: bad.i };
      const badChief = slotsOf(draft).find(({ e }) => e && byId.get(e.sceneId)?.kind !== want);
      if (badChief) return { t: 'swap', slot: badChief.i };
      return { t: 'pass' };
    }
    if (canPass(draft)) return { t: 'pass' };
    return { t: 'keep' };
  };
}

/** 점수를 아는 시청률 사냥꾼: 빈칸이면 넣고, 꽉 찼으면 가장 낮은 칸보다 높을 때 바꾼다 */
function greedy(draft: EditDraft, scene: Scene, byId: ReadonlyMap<SceneId, Scene>): Move {
  if (emptyCount(draft) > 0) {
    // 남은 장면 중 더 나은 게 있으면 넘긴다(넘길 수 있을 때)
    const rest = draft.scenes.slice(draft.cursor + 1).map((id) => byId.get(id)!);
    const better = rest.filter((s) => s.points > scene.points).length;
    if (canPass(draft) && better >= emptyCount(draft)) return { t: 'pass' };
    return { t: 'keep' };
  }
  const low = lowestSlot(draft, [...byId.values()]);
  if (low !== null) {
    const lowScene = byId.get(draft.slots[low]!.sceneId)!;
    if (scene.points > lowScene.points) return { t: 'swap', slot: low };
  }
  return { t: 'pass' };
}

export const STRATEGIES: Record<string, Strategy> = {
  stimIgnore: { name: '자극만(국장 무시)', chief: () => 'ignore', decide: kindPicker('stim') },
  stimAccept: { name: '자극만(국장 수락)', chief: () => 'accept', decide: kindPicker('stim') },
  smallIgnore: { name: '작은 장면만(국장 무시)', chief: () => 'ignore', decide: kindPicker('small') },
  smallAccept: { name: '작은 장면만(국장 수락)', chief: () => 'accept', decide: kindPicker('small') },
  greedyAccept: { name: '시청률 사냥(국장 수락)', chief: () => 'accept', decide: greedy },
  /** 처음 세 장을 넣고 나머지는 넘김 — 아무 생각 없이 누르는 사람 */
  firstThree: {
    name: '앞 세 장(국장 무시)',
    chief: () => 'ignore',
    decide: (d) => (emptyCount(d) > 0 ? { t: 'keep' } : { t: 'pass' }),
  },
  /** 끝까지 넘기다 강제로 넣음 — 마지막 세 장 */
  lastThree: { name: '뒤 세 장(국장 무시)', chief: () => 'ignore', decide: (d) => (canPass(d) ? { t: 'pass' } : { t: 'keep' }) },
  random: {
    name: '무작위(국장 반반)',
    chief: (_d, rng) => (rng() < 0.5 ? 'accept' : 'ignore'),
    decide: (d, _s, _b, rng) => {
      const r = rng();
      if (r < 0.4) return { t: 'keep' };
      if (r < 0.75) return { t: 'pass' };
      return { t: 'swap', slot: Math.floor(rng() * 3) as SlotIndex };
    },
  },
  chiefRandom: {
    name: '국장 항상 수락 + 무작위',
    chief: () => 'accept',
    decide: (d, _s, _b, rng) => {
      const r = rng();
      if (r < 0.4) return { t: 'keep' };
      if (r < 0.75) return { t: 'pass' };
      return { t: 'swap', slot: Math.floor(rng() * 3) as SlotIndex };
    },
  },
};

/**
 * 하루를 전략대로 끝까지 편집한다. 'full' 이 나오면 가장 낮은 칸과 바꾼다(화면의 "어느 장면과 바꿀까요?" 흉내).
 * 200번 안에 안 끝나면 throw(= 막힘).
 */
export function playDay(draft0: EditDraft, strategy: Strategy, seed: number, scenes: readonly Scene[] = CONTENT.scenes): EditDraft {
  const byId = new Map(scenes.map((s) => [s.id, s] as const));
  const rng = makeRng(seed);
  let d = draft0;
  for (let guard = 0; guard < 200; guard++) {
    if (isDone(d)) return d;
    if (d.chief === 'showing') {
      d = apply(d, { t: strategy.chief(d, rng) }, scenes).draft;
      continue;
    }
    const scene = byId.get(currentSceneId(d)!)!;
    const step = apply(d, strategy.decide(d, scene, byId, rng), scenes);
    if (step.event.type === 'full') {
      d = swapInto(d, lowestSlot(d, scenes) ?? 0).draft;
    } else if (step.event.type === 'mustKeep') {
      const k = keepScene(d);
      d = k.event.type === 'full' ? swapInto(d, lowestSlot(d, scenes) ?? 0).draft : k.draft;
    } else {
      d = step.draft;
    }
  }
  throw new Error(`막힘: ${strategy.name} cursor=${d.cursor}`);
}

/** 나이 → 편 순서(첫 편 = 내 나이대, 나머지 오름차순) */
export function bandOrder(own: PlayBand): PlayBand[] {
  return [own, ...([2, 3, 4] as PlayBand[]).filter((b) => b !== own)];
}

export const AGE_OF: Record<PlayBand, number> = { 2: 17, 3: 26, 4: 34 };

/** 시즌 하나를 세 편까지(또는 n편까지) 전략대로 */
export function playSeason(age: number, seed: number, strategy: Strategy | ((band: PlayBand) => Strategy), n = 3, scenes: readonly Scene[] = CONTENT.scenes): Season {
  let s = newSeason({ age, nickname: '테스트', seed, issuedOn: '2026-12-15', version: CONTENT.version });
  for (const band of bandOrder(s.band).slice(0, n)) {
    const ord = nextOrdinal(s)!;
    const st = typeof strategy === 'function' ? strategy(band) : strategy;
    const d = playDay(newDraft(scenes, band, ord), st, (seed ^ (band * 7919)) >>> 0, scenes);
    s = finishEpisode(s, d, scoreEpisode(d, scenes, s.seed));
  }
  return s;
}
