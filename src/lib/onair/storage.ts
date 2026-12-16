/**
 * /onair — 저장(이 기기 localStorage). 선례: src/lib/witness/storage.ts (복제·참고만, import 금지).
 *
 * 소유: 페이지개발자(본문 구현 + storage.test.ts). 시그니처는 팀장 확정.
 * 근거: 방향서 §3-1 "편마다 저장", §6 "저장 데이터 손상(throw 없이 새 판)", 디자인 §2 저장 시점, UX §6-A.
 *
 * 규칙
 *  - **절대 throw 하지 않는다.** localStorage 가 막히면(사생활 보호 모드 등) 메모리 저장소로 대신하고 persistent=false.
 *  - 저장 시점: 사원증 발급 / 편이 끝날 때 / 주간 회의를 본 때(reviewsSeen) / 상영을 다 본 때(screeningSeen) / 크레딧 만들기(picks). 편집 중에는 저장하지 않는다.
 *  - 읽을 때 구조·값 범위·장면 ID 존재를 전부 검사하고 **아는 필드만** 복사한다. 하나라도 깨졌으면 키를 지우고
 *    { kind: 'corrupt', prefill } (읽을 수 있던 나이·별명만). v 가 현재 CONTENT_VERSION 과 달라도 장면 ID가 모두 있으면 읽는다
 *    (ID는 바뀌지 않는 약속이므로). 모르는 ID가 있으면 corrupt.
 *  - 별명은 이 기기에만 저장된다(서버로 보내지 않음).
 */
import { AGE_MAX, AGE_MIN, EPISODES_PER_SEASON, FLOW_SUMS, EPISODES_PER_WEEK, NICK_MAX, PICK_MAX, SCENES_PER_DAY, SLOT_COUNT, WEEK_COUNT } from './constants';
import { charCount } from './format';
import { homeDayOf, reviewDue, weekOf } from './engine';
import type { ContentBundle, DayId, EpisodeOrdinal, EpisodeRecord, LoadResult, Prefs, ResumePoint, SceneId, Season } from './types';

export const STORAGE_KEYS = {
  /** v4 = 4판(편집 책상·장비·낚시 자막·재편집). 1~3판 저장(v1~v3)은 읽지 않는다 — 모양이 달라 이어 할 수 없다 */
  season: 'air:season:v4',
  prefs: 'air:prefs:v1',
} as const;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface OpenedStorage {
  storage: StorageLike;
  /** false 면 메모리에서만 돈다 → 편성표에 한 번 "이 브라우저에서는 나갔다 오면 처음부터 시작해요" */
  persistent: boolean;
}

/** 메모리 저장소(테스트·폴백용) */
export function memoryStorage(): StorageLike {
  const m = new Map<string, string>();
  return {
    getItem: (k) => (m.has(k) ? (m.get(k) as string) : null),
    setItem: (k, v) => {
      m.set(k, String(v));
    },
    removeItem: (k) => {
      m.delete(k);
    },
  };
}

/** window.localStorage 를 열어 본다(쓰기·지우기 시험까지). 서버 렌더 중이거나 막혀 있으면 메모리 저장소 + persistent false */
export function openStorage(): OpenedStorage {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const ls = window.localStorage;
      const probe = 'air:probe';
      ls.setItem(probe, '1');
      const ok = ls.getItem(probe) === '1';
      ls.removeItem(probe);
      if (ok) return { storage: ls, persistent: true };
    }
  } catch {
    /* 사생활 보호 모드 등 */
  }
  return { storage: memoryStorage(), persistent: false };
}

/* ───────────── 읽기 검사 ───────────── */

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isInt = (v: unknown, min: number, max: number): v is number => typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;
const CHIEF_VALUES = ['accepted', 'ignored'] as const;

type Known = Pick<ContentBundle, 'scenes' | 'days' | 'dayOrder'>;

function readIds(v: unknown, known: ReadonlySet<string>, min: number, max: number): SceneId[] | null {
  if (!Array.isArray(v) || v.length < min || v.length > max) return null;
  const out: SceneId[] = [];
  for (const x of v) {
    if (typeof x !== 'string' || !known.has(x)) return null;
    out.push(x as SceneId);
  }
  return out;
}

function readEpisode(v: unknown, content: Known): EpisodeRecord | null {
  if (!isRecord(v)) return null;
  if (typeof v.day !== 'string' || !content.dayOrder.includes(v.day as DayId)) return null;
  const day = v.day as DayId;
  if (!isInt(v.ordinal, 0, EPISODES_PER_SEASON - 1)) return null;
  // 하루 8장 = 방송 3 + 미방송 5 이고, 한 편 안에서 같은 장면이 두 번 나올 수 없다. 모두 그 하루의 장면이어야 한다
  const dayIds = new Set<string>(content.scenes.filter((s) => s.day === day).map((s) => s.id));
  const aired = readIds(v.aired, dayIds, SLOT_COUNT, SLOT_COUNT);
  const unaired = readIds(v.unaired, dayIds, SCENES_PER_DAY - SLOT_COUNT, SCENES_PER_DAY - SLOT_COUNT);
  if (!aired || !unaired) return null;
  const all = [...aired, ...unaired];
  if (new Set(all).size !== all.length) return null;
  if (typeof v.chief !== 'string' || !(CHIEF_VALUES as readonly string[]).includes(v.chief)) return null;
  if (!isRecord(v.order) || typeof v.order.id !== 'string' || typeof v.order.met !== 'boolean') return null;
  if (!content.days[day].orders.some((o) => o.id === (v.order as { id: string }).id)) return null;
  if (!isInt(v.ratingTenths, 0, 3000)) return null;
  // 4판: 낚시 개수 0~3, 논란은 낚시가 있을 때만, 흐름 합은 FLOW_SUMS 중 하나, 재편집 표시
  if (!isInt(v.baits, 0, SLOT_COUNT)) return null;
  if (typeof v.scandal !== 'boolean' || (v.scandal && v.baits === 0)) return null;
  if (typeof v.flowTenths !== 'number' || !FLOW_SUMS.includes(v.flowTenths)) return null;
  if (typeof v.retried !== 'boolean') return null;
  return {
    day,
    ordinal: v.ordinal as EpisodeOrdinal,
    aired: aired as unknown as EpisodeRecord['aired'],
    unaired,
    chief: v.chief as EpisodeRecord['chief'],
    order: { id: v.order.id, met: v.order.met },
    ratingTenths: v.ratingTenths,
    baits: v.baits,
    scandal: v.scandal,
    flowTenths: v.flowTenths,
    retried: v.retried,
  };
}

/** 구조·값 범위·장면 ID 를 전부 검사하고 아는 필드만 복사한다. 하나라도 깨졌으면 null */
function readSeason(raw: unknown, content: Known): Season | null {
  if (!isRecord(raw)) return null;
  if (!isInt(raw.v, 0, 1e9)) return null;
  if (!isInt(raw.seed, 0, 4294967295)) return null;
  if (!isInt(raw.age, AGE_MIN, AGE_MAX)) return null;
  if (typeof raw.nickname !== 'string' || charCount(raw.nickname) > NICK_MAX) return null;
  const home = homeDayOf(raw.age, content);
  if (raw.home !== home) return null;
  if (typeof raw.issuedOn !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(raw.issuedOn)) return null;
  if (!Array.isArray(raw.episodes) || raw.episodes.length > EPISODES_PER_SEASON) return null;
  const episodes: EpisodeRecord[] = [];
  for (const e of raw.episodes) {
    const r = readEpisode(e, content);
    if (!r || episodes.some((x) => x.day === r.day)) return null;
    // 편 순서는 기록 순서와 같고, 첫 편은 언제나 또래 편(canOpenProgram)
    if (r.ordinal !== episodes.length) return null;
    if (episodes.length === 0 && r.day !== home) return null;
    episodes.push(r);
  }
  // 주간 회의는 그 주 세 편이 끝난 뒤에만 볼 수 있다
  if (!isInt(raw.reviewsSeen, 0, WEEK_COUNT)) return null;
  if (raw.reviewsSeen > Math.floor(episodes.length / EPISODES_PER_WEEK)) return null;
  // 회의를 안 본 채 다음 주 편을 할 수는 없다
  if (episodes.length > EPISODES_PER_WEEK * (raw.reviewsSeen + 1)) return null;
  // 4판: 주마다 재편집은 한 번. retried[주] 와 그 주의 재편집 기록 수(0·1)가 맞아야 한다
  if (!Array.isArray(raw.retried) || raw.retried.length !== WEEK_COUNT || raw.retried.some((x) => typeof x !== 'boolean')) return null;
  const retried: [boolean, boolean] = [raw.retried[0] as boolean, raw.retried[1] as boolean];
  for (let w = 0; w < WEEK_COUNT; w++) {
    const n = episodes.filter((e) => e.retried && weekOf(e.ordinal) === w).length;
    if (n !== (retried[w] ? 1 : 0)) return null;
    // 재편집은 그 주 세 편이 끝난 뒤(회의에서)만 할 수 있다
    if (retried[w] && episodes.length < EPISODES_PER_WEEK * (w + 1)) return null;
  }
  if (typeof raw.screeningSeen !== 'boolean') return null;
  let picks: SceneId[] | null = null;
  if (raw.picks !== null && raw.picks !== undefined) {
    picks = readIds(raw.picks, new Set<string>(content.scenes.map((s) => s.id)), 0, PICK_MAX);
    if (!picks || new Set(picks).size !== picks.length) return null;
  }
  // 6편과 마지막 회의를 마치기 전에 엔딩 단계 값이 있을 수는 없다
  const ended = episodes.length >= EPISODES_PER_SEASON && raw.reviewsSeen >= WEEK_COUNT;
  if ((raw.screeningSeen || picks !== null) && !ended) return null;
  return {
    v: raw.v,
    seed: raw.seed,
    age: raw.age,
    nickname: raw.nickname,
    home,
    issuedOn: raw.issuedOn,
    episodes,
    reviewsSeen: raw.reviewsSeen,
    retried,
    screeningSeen: raw.screeningSeen,
    picks,
  };
}

/** 깨진 저장에서 읽을 수 있는 나이·별명만 */
function prefillOf(raw: unknown): { age: number | null; nickname: string | null } {
  if (!isRecord(raw)) return { age: null, nickname: null };
  const age = isInt(raw.age, 1, 150) ? raw.age : null;
  const nickname = typeof raw.nickname === 'string' ? Array.from(raw.nickname.trim()).slice(0, NICK_MAX).join('') : null;
  return { age, nickname };
}

/** 저장된 시즌 읽기. 위 규칙대로 none / ok / corrupt. resumeAt 은 resumePointOf(season) */
export function loadSeason(storage: StorageLike, content: Pick<ContentBundle, 'scenes' | 'days' | 'dayOrder'>): LoadResult {
  let text: string | null = null;
  try {
    text = storage.getItem(STORAGE_KEYS.season);
  } catch {
    return { kind: 'none' };
  }
  if (text === null) return { kind: 'none' };
  let parsed: unknown = null;
  let season: Season | null = null;
  try {
    parsed = JSON.parse(text);
    season = readSeason(parsed, content);
  } catch {
    season = null;
  }
  if (season) return { kind: 'ok', season, resumeAt: resumePointOf(season) };
  try {
    storage.removeItem(STORAGE_KEYS.season);
  } catch {
    /* 지우기 실패는 무시 */
  }
  return { kind: 'corrupt', prefill: prefillOf(parsed) };
}

/** 시즌 저장. 성공 true, 실패(용량·막힘) false — throw 금지 */
export function saveSeason(storage: StorageLike, season: Season): boolean {
  try {
    storage.setItem(STORAGE_KEYS.season, JSON.stringify(season));
    return true;
  } catch {
    return false;
  }
}

/** 시즌 지우기("새로 시작" 확인 뒤, "새 시즌 시작" 때) */
export function clearSeason(storage: StorageLike): void {
  try {
    storage.removeItem(STORAGE_KEYS.season);
  } catch {
    /* 무시 */
  }
}

/**
 * 이어 하기로 돌아갈 곳.
 *  picks 있음 → 'credits' / screeningSeen → 'prompt'(상영 다시 안 봄) / 봐야 할 주간 회의가 있음 → 'review'
 *  6편과 회의를 다 마침 → 'finale'(마지막 밤부터) / 그 밖 → 'schedule'
 */
export function resumePointOf(season: Season): ResumePoint {
  if (season.picks !== null) return 'credits';
  if (season.screeningSeen) return 'prompt';
  if (reviewDue(season) !== null) return 'review';
  if (season.episodes.length >= EPISODES_PER_SEASON) return 'finale';
  return 'schedule';
}

/** 설정 읽기. 없거나 깨졌으면 { sound: true }(소리 기본 켬, 방향서 1-3) */
export function loadPrefs(storage: StorageLike): Prefs {
  try {
    const text = storage.getItem(STORAGE_KEYS.prefs);
    if (text === null) return { sound: true };
    const v: unknown = JSON.parse(text);
    if (isRecord(v) && typeof v.sound === 'boolean') return { sound: v.sound };
  } catch {
    /* 깨진 설정은 기본값 */
  }
  return { sound: true };
}

export function savePrefs(storage: StorageLike, prefs: Prefs): boolean {
  try {
    storage.setItem(STORAGE_KEYS.prefs, JSON.stringify({ sound: Boolean(prefs.sound) }));
    return true;
  } catch {
    return false;
  }
}
