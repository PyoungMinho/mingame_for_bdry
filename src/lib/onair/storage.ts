/**
 * /onair — 저장(이 기기 localStorage). 선례: src/lib/witness/storage.ts (복제·참고만, import 금지).
 *
 * 소유: 페이지개발자(본문 구현 + storage.test.ts). 시그니처는 팀장 확정.
 * 근거: 방향서 §3-1 "편마다 저장", §6 "저장 데이터 손상(throw 없이 새 판)", 디자인 §2 저장 시점, UX §6-A.
 *
 * 규칙
 *  - **절대 throw 하지 않는다.** localStorage 가 막히면(사생활 보호 모드 등) 메모리 저장소로 대신하고 persistent=false.
 *  - 저장 시점: 사원증 발급 / 편이 끝날 때(S5 진입) / 상영을 다 본 때(screeningSeen) / 크레딧 만들기(picks). 편집 중에는 저장하지 않는다.
 *  - 읽을 때 구조·값 범위·장면 ID 존재를 전부 검사하고 **아는 필드만** 복사한다. 하나라도 깨졌으면 키를 지우고
 *    { kind: 'corrupt', prefill } (읽을 수 있던 나이·별명만). v 가 현재 CONTENT_VERSION 과 달라도 장면 ID가 모두 있으면 읽는다
 *    (ID는 바뀌지 않는 약속이므로). 모르는 ID가 있으면 corrupt.
 *  - 별명은 이 기기에만 저장된다(서버로 보내지 않음).
 */
import { AGE_MAX, AGE_MIN, EPISODES_PER_SEASON, NICK_MAX, PICK_MAX, PLAY_BANDS, SCENES_PER_DAY, SLOT_COUNT } from './constants';
import { charCount } from './format';
import { bandOfAge } from './engine';
import type { EpisodeRecord, LoadResult, PlayBand, Prefs, ResumePoint, Scene, SceneId, Season } from './types';

export const STORAGE_KEYS = {
  /** v2 = 2판(한 편 = 하루 8장면). 1판 저장(v1)은 읽지 않는다 — 모양이 달라 이어 할 수 없다 */
  season: 'air:season:v2',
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

function readIds(v: unknown, known: ReadonlySet<string>, min: number, max: number): SceneId[] | null {
  if (!Array.isArray(v) || v.length < min || v.length > max) return null;
  const out: SceneId[] = [];
  for (const x of v) {
    if (typeof x !== 'string' || !known.has(x)) return null;
    out.push(x as SceneId);
  }
  return out;
}

function readEpisode(v: unknown, known: ReadonlySet<string>): EpisodeRecord | null {
  if (!isRecord(v)) return null;
  if (!isInt(v.band, 2, 4) || !PLAY_BANDS.includes(v.band as PlayBand)) return null;
  if (!isInt(v.ordinal, 0, 2)) return null;
  // 하루 8장 = 방송 3 + 미방송 5 이고, 한 편 안에서 같은 장면이 두 번 나올 수 없다. 모두 그 나이대의 장면이어야 한다
  const aired = readIds(v.aired, known, SLOT_COUNT, SLOT_COUNT);
  const unaired = readIds(v.unaired, known, SCENES_PER_DAY - SLOT_COUNT, SCENES_PER_DAY - SLOT_COUNT);
  if (!aired || !unaired) return null;
  const all = [...aired, ...unaired];
  if (new Set(all).size !== all.length) return null;
  if (all.some((id) => !id.startsWith(`b${v.band}-`))) return null;
  if (typeof v.chief !== 'string' || !(CHIEF_VALUES as readonly string[]).includes(v.chief)) return null;
  if (!isInt(v.ratingTenths, 0, 3000)) return null;
  return {
    band: v.band as PlayBand,
    ordinal: v.ordinal as 0 | 1 | 2,
    aired: aired as unknown as EpisodeRecord['aired'],
    unaired,
    chief: v.chief as EpisodeRecord['chief'],
    ratingTenths: v.ratingTenths,
  };
}

/** 구조·값 범위·장면 ID 를 전부 검사하고 아는 필드만 복사한다. 하나라도 깨졌으면 null */
function readSeason(raw: unknown, known: ReadonlySet<string>): Season | null {
  if (!isRecord(raw)) return null;
  if (!isInt(raw.v, 0, 1e9)) return null;
  if (!isInt(raw.seed, 0, 4294967295)) return null;
  if (!isInt(raw.age, AGE_MIN, AGE_MAX)) return null;
  if (typeof raw.nickname !== 'string' || charCount(raw.nickname) > NICK_MAX) return null;
  const band = bandOfAge(raw.age);
  if (!isInt(raw.band, 2, 4) || raw.band !== band) return null;
  if (typeof raw.issuedOn !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(raw.issuedOn)) return null;
  if (!Array.isArray(raw.episodes) || raw.episodes.length > EPISODES_PER_SEASON) return null;
  const episodes: EpisodeRecord[] = [];
  const seen = new Set<SceneId>();
  for (const e of raw.episodes) {
    const r = readEpisode(e, known);
    if (!r || episodes.some((x) => x.band === r.band)) return null;
    // 편 순서는 기록 순서와 같고, 첫 편은 언제나 내 나이대(canOpenProgram). 편끼리 장면이 겹치지 않는다
    if (r.ordinal !== episodes.length) return null;
    if (episodes.length === 0 && r.band !== band) return null;
    for (const id of [...r.aired, ...r.unaired]) {
      if (seen.has(id)) return null;
      seen.add(id);
    }
    episodes.push(r);
  }
  if (typeof raw.screeningSeen !== 'boolean') return null;
  let picks: SceneId[] | null = null;
  if (raw.picks !== null && raw.picks !== undefined) {
    picks = readIds(raw.picks, known, 0, PICK_MAX);
    if (!picks || new Set(picks).size !== picks.length) return null;
  }
  // 3편을 다 하기 전에 엔딩 단계 값이 있을 수는 없다
  if ((raw.screeningSeen || picks !== null) && episodes.length < EPISODES_PER_SEASON) return null;
  return {
    v: raw.v,
    seed: raw.seed,
    age: raw.age,
    nickname: raw.nickname,
    band: raw.band as PlayBand,
    issuedOn: raw.issuedOn,
    episodes,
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
export function loadSeason(storage: StorageLike, scenes: readonly Scene[]): LoadResult {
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
    season = readSeason(parsed, new Set(scenes.map((s) => s.id)));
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
 *  picks 있음 → 'credits' / screeningSeen → 'prompt'(상영 다시 안 봄) / 3편 끝 → 'finale'(마지막 밤부터) / 그 밖 → 'schedule'
 */
export function resumePointOf(season: Season): ResumePoint {
  if (season.picks !== null) return 'credits';
  if (season.screeningSeen) return 'prompt';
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
