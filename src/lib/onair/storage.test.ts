/** 저장(storage.ts) — throw 없이, 깨진 저장은 corrupt(키 삭제 + prefill). */
import { describe, expect, it, vi } from 'vitest';
import { CONTENT } from './content';
import { newSeason } from './engine';
import { playSeason, STRATEGIES } from './play.testkit';
import {
  STORAGE_KEYS,
  clearSeason,
  loadPrefs,
  loadSeason,
  memoryStorage,
  openStorage,
  resumePointOf,
  saveSeason,
  savePrefs,
  type StorageLike,
} from './storage';
import type { SceneId, Season } from './types';

const scenes = CONTENT.scenes;
const put = (st: StorageLike, v: unknown) => st.setItem(STORAGE_KEYS.season, typeof v === 'string' ? v : JSON.stringify(v));
const played = (n: number, age = 34) => playSeason(age, 4242, STRATEGIES.greedyAccept, n);
const full = (): Season => played(3);
const json = (s: Season) => JSON.parse(JSON.stringify(s)) as Record<string, unknown> & { episodes: Record<string, unknown>[] };

function expectCorrupt(v: unknown, prefill?: { age: number | null; nickname: string | null }) {
  const st = memoryStorage();
  put(st, v);
  st.setItem('air:season:v1', '{"old":true}');
  const r = loadSeason(st, scenes);
  expect(r.kind).toBe('corrupt');
  if (prefill && r.kind === 'corrupt') expect(r.prefill).toEqual(prefill);
  expect(st.getItem(STORAGE_KEYS.season)).toBeNull();
  expect(st.getItem('air:season:v1')).toBe('{"old":true}');
}

describe('저장 왕복', () => {
  it('편 0~3 + screeningSeen + picks 까지 같은 시즌으로 돌아온다', () => {
    for (let n = 0; n <= 3; n++) {
      const st = memoryStorage();
      const s = played(n);
      expect(saveSeason(st, s)).toBe(true);
      expect(loadSeason(st, scenes)).toEqual({ kind: 'ok', season: s, resumeAt: n === 3 ? 'finale' : 'schedule' });
    }
    const st = memoryStorage();
    const s = { ...full(), screeningSeen: true, picks: ['b4-s01', 'b2-s08'] as SceneId[] };
    saveSeason(st, s);
    expect(loadSeason(st, scenes)).toEqual({ kind: 'ok', season: s, resumeAt: 'credits' });
    const z = { ...full(), screeningSeen: true, picks: [] as SceneId[] };
    saveSeason(st, z);
    expect(loadSeason(st, scenes)).toEqual({ kind: 'ok', season: z, resumeAt: 'credits' });
  });

  it('모르는 필드는 버리고 아는 필드만', () => {
    const st = memoryStorage();
    put(st, { ...json(full()), extra: 1 });
    const r = loadSeason(st, scenes);
    expect(r.kind).toBe('ok');
    if (r.kind === 'ok') expect('extra' in r.season).toBe(false);
  });

  it('v 가 달라도 장면 ID 가 다 있으면 읽는다', () => {
    const st = memoryStorage();
    put(st, { ...json(full()), v: 1 });
    expect(loadSeason(st, scenes).kind).toBe('ok');
  });

  it('없으면 none, 1판 키(air:season:v1)만 있으면 none 이고 1판 키는 그대로', () => {
    const st = memoryStorage();
    expect(loadSeason(st, scenes)).toEqual({ kind: 'none' });
    st.setItem('air:season:v1', '{"v":1}');
    expect(loadSeason(st, scenes)).toEqual({ kind: 'none' });
    expect(st.getItem('air:season:v1')).toBe('{"v":1}');
    clearSeason(st);
    expect(st.getItem('air:season:v1')).toBe('{"v":1}');
    expect(STORAGE_KEYS.season).toBe('air:season:v2');
  });
});

describe('깨진 저장 → corrupt', () => {
  const base = () => json(full());
  const ep = (i: number, patch: Record<string, unknown>) => {
    const b = base();
    b.episodes[i] = { ...b.episodes[i], ...patch };
    return b;
  };

  it('깨진 JSON → prefill 없음', () => {
    expectCorrupt('{not json', { age: null, nickname: null });
    expectCorrupt('null', { age: null, nickname: null });
    expectCorrupt('[]', { age: null, nickname: null });
    expectCorrupt('"str"', { age: null, nickname: null });
  });

  it('모르는 장면 ID', () => {
    const b = base();
    const u = b.episodes[0].unaired as string[];
    expectCorrupt(ep(0, { unaired: [...u.slice(0, 4), 'b4-s09'] }), { age: 34, nickname: '테스트' });
  });

  it('다른 나이대 장면이 섞인 편', () => {
    const b = base();
    const u = [...(b.episodes[0].unaired as string[])];
    u[0] = 'b2-s01';
    expectCorrupt(ep(0, { unaired: u }));
  });

  it('한 편 안에서 겹치는 장면 / 편끼리 겹치는 장면', () => {
    const b = base();
    const a = b.episodes[0].aired as string[];
    const u = [...(b.episodes[0].unaired as string[])];
    u[0] = a[0];
    expectCorrupt(ep(0, { unaired: u }));
    const c = base();
    c.episodes[1] = { ...c.episodes[0], band: c.episodes[1].band, ordinal: 1 };
    expectCorrupt(c);
  });

  it('aired 2장 / unaired 4장 / aired 4장 / unaired 6장', () => {
    const b = base();
    const a = b.episodes[0].aired as string[];
    const u = b.episodes[0].unaired as string[];
    expectCorrupt(ep(0, { aired: a.slice(0, 2), unaired: [...u, a[2]] }));
    expectCorrupt(ep(0, { aired: [...a, u[0]], unaired: u.slice(1) }));
    expectCorrupt(ep(0, { unaired: u.slice(0, 4) }));
  });

  it('ordinal 순서 틀림 · 첫 편이 내 나이대가 아님 · 같은 나이대 두 번 · 4편', () => {
    expectCorrupt(ep(0, { ordinal: 1 }));
    const b = base();
    expectCorrupt({ ...b, episodes: [b.episodes[1], b.episodes[0], b.episodes[2]] });
    const c = base();
    expectCorrupt({ ...c, episodes: [{ ...c.episodes[1], ordinal: 0 }] });
    const d = base();
    expectCorrupt({ ...d, episodes: [...d.episodes, { ...d.episodes[0], ordinal: 3 }] });
  });

  it('세 편 전에 screeningSeen / picks 가 있음', () => {
    const two = json(played(2));
    expectCorrupt({ ...two, screeningSeen: true });
    expectCorrupt({ ...two, picks: [] });
    expectCorrupt({ ...two, picks: ['b4-s01'] });
  });

  it('값 범위: 나이·band·씨앗·별명·발급일·chief·시청률·picks', () => {
    const b = base();
    expectCorrupt({ ...b, age: 14 }, { age: 14, nickname: '테스트' });
    expectCorrupt({ ...b, age: 60 });
    expectCorrupt({ ...b, age: '34' }, { age: null, nickname: '테스트' });
    expectCorrupt({ ...b, band: 3 });
    expectCorrupt({ ...b, seed: -1 });
    expectCorrupt({ ...b, seed: 1.5 });
    expectCorrupt({ ...b, nickname: '가나다라마바사아자' }, { age: 34, nickname: '가나다라마바사아' });
    expectCorrupt({ ...b, nickname: 3 });
    expectCorrupt({ ...b, issuedOn: '2026/12/15' });
    expectCorrupt(ep(0, { chief: 'showing' }));
    expectCorrupt(ep(0, { ratingTenths: -1 }));
    expectCorrupt(ep(0, { ratingTenths: 12.5 }));
    expectCorrupt({ ...b, screeningSeen: 'yes' });
    expectCorrupt({ ...b, screeningSeen: true, picks: ['b4-s01', 'b4-s01'] });
    expectCorrupt({ ...b, screeningSeen: true, picks: ['b4-s01', 'b4-s04', 'b4-s07', 'b4-s08'] });
    expectCorrupt({ ...b, screeningSeen: true, picks: 'b4-s01' });
    expectCorrupt({ ...b, episodes: {} });
  });
});

describe('resumePointOf 네 갈래', () => {
  it('schedule / finale / prompt / credits', () => {
    expect(resumePointOf(played(0))).toBe('schedule');
    expect(resumePointOf(played(2))).toBe('schedule');
    expect(resumePointOf(full())).toBe('finale');
    expect(resumePointOf({ ...full(), screeningSeen: true })).toBe('prompt');
    expect(resumePointOf({ ...full(), screeningSeen: true, picks: [] })).toBe('credits');
  });
});

describe('throw 하지 않음', () => {
  const throwing: StorageLike = {
    getItem: () => {
      throw new Error('blocked');
    },
    setItem: () => {
      throw new Error('quota');
    },
    removeItem: () => {
      throw new Error('blocked');
    },
  };

  it('getItem/setItem/removeItem 이 throw 해도', () => {
    expect(loadSeason(throwing, scenes)).toEqual({ kind: 'none' });
    expect(saveSeason(throwing, full())).toBe(false);
    expect(() => clearSeason(throwing)).not.toThrow();
    expect(loadPrefs(throwing)).toEqual({ sound: true });
    expect(savePrefs(throwing, { sound: false })).toBe(false);
  });

  it('깨진 값 + removeItem 이 throw 해도 corrupt', () => {
    const st: StorageLike = { getItem: () => '{bad', setItem: () => {}, removeItem: () => { throw new Error('x'); } };
    expect(loadSeason(st, scenes).kind).toBe('corrupt');
  });

  it('openStorage: window 가 없으면 메모리, localStorage 가 throw 하면 메모리', () => {
    expect(openStorage().persistent).toBe(false);
    vi.stubGlobal('window', {
      get localStorage() {
        throw new Error('SecurityError');
      },
    });
    try {
      const o = openStorage();
      expect(o.persistent).toBe(false);
      o.storage.setItem('a', 'b');
      expect(o.storage.getItem('a')).toBe('b');
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('설정: 없거나 깨지면 소리 켬, 왕복', () => {
    const st = memoryStorage();
    expect(loadPrefs(st)).toEqual({ sound: true });
    savePrefs(st, { sound: false });
    expect(loadPrefs(st)).toEqual({ sound: false });
    st.setItem(STORAGE_KEYS.prefs, '{"sound":"no"}');
    expect(loadPrefs(st)).toEqual({ sound: true });
  });

  it('newSeason 직후(편 0) 저장도 읽힌다', () => {
    const st = memoryStorage();
    const s = newSeason({ age: 15, nickname: '', seed: 0, issuedOn: '2026-01-01', version: CONTENT.version });
    saveSeason(st, s);
    expect(loadSeason(st, scenes)).toEqual({ kind: 'ok', season: s, resumeAt: 'schedule' });
  });
});
