/** 저장(storage.ts) — 4판(air:season:v4). throw 없이, 깨진 저장은 corrupt(키 삭제 + prefill). */
import { describe, expect, it, vi } from 'vitest';
import { CONTENT } from './content';
import { finishEpisode, newSeason, retryTarget, reviewDue, scoreEpisode, toolLevelOf } from './engine';
import { newDraft, placeClip } from './day';
import { playSeason, PLANNERS, seasonAt } from './play.testkit';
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

const put = (st: StorageLike, v: unknown) => st.setItem(STORAGE_KEYS.season, typeof v === 'string' ? v : JSON.stringify(v));
type Json = Record<string, unknown> & { episodes: Record<string, unknown>[] };
const json = (s: Season) => JSON.parse(JSON.stringify(s)) as Json;
const full = (): Season => seasonAt(6);
const OLD = { 'air:season:v1': '{"old":1}', 'air:season:v2': '{"old":2}', 'air:season:v3': '{"old":3}' };

function expectCorrupt(v: unknown, prefill?: { age: number | null; nickname: string | null }) {
  const st = memoryStorage();
  put(st, v);
  for (const [k, x] of Object.entries(OLD)) st.setItem(k, x);
  const r = loadSeason(st, CONTENT);
  expect(r.kind, JSON.stringify(v).slice(0, 200)).toBe('corrupt');
  if (prefill && r.kind === 'corrupt') expect(r.prefill).toEqual(prefill);
  expect(st.getItem(STORAGE_KEYS.season)).toBeNull();
  for (const [k, x] of Object.entries(OLD)) expect(st.getItem(k)).toBe(x);
}
function expectOk(v: unknown) {
  const st = memoryStorage();
  put(st, v);
  const r = loadSeason(st, CONTENT);
  expect(r.kind, JSON.stringify(v).slice(0, 200)).toBe('ok');
  return r;
}

describe('저장 왕복', () => {
  it('키는 air:season:v4', () => {
    expect(STORAGE_KEYS.season).toBe('air:season:v4');
  });

  it('재편집한 시즌(1주차·2주차)도 왕복된다', () => {
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
      const s = playSeason(34, seed, PLANNERS.twoSmall, 6, { retry: true });
      const st = memoryStorage();
      saveSeason(st, s);
      expect(loadSeason(st, CONTENT)).toEqual({ kind: 'ok', season: s, resumeAt: 'finale' });
    }
    expect(withRetry().retried).toEqual([true, false]);
    expectOk(json(withRetry()));
  });

  it('편 0~6(+회의) · screeningSeen · picks 까지 같은 시즌으로 돌아온다', () => {
    const cases: [Season, string][] = [
      [seasonAt(0), 'schedule'],
      [seasonAt(2), 'schedule'],
      [seasonAt(3, { reviewPending: true }), 'review'],
      [seasonAt(3), 'schedule'],
      [seasonAt(5), 'schedule'],
      [seasonAt(6, { reviewPending: true }), 'review'],
      [seasonAt(6), 'finale'],
      [{ ...full(), screeningSeen: true }, 'prompt'],
      [{ ...full(), screeningSeen: true, picks: ['b4-s01', 'b2-s08'] as SceneId[] }, 'credits'],
      [{ ...full(), screeningSeen: true, picks: [] as SceneId[] }, 'credits'],
    ];
    for (const [s, at] of cases) {
      const st = memoryStorage();
      expect(saveSeason(st, s)).toBe(true);
      expect(loadSeason(st, CONTENT)).toEqual({ kind: 'ok', season: s, resumeAt: at });
    }
    expect(seasonAt(6).episodes).toHaveLength(6);
    expect(seasonAt(6).reviewsSeen).toBe(2);
  });

  it('여섯 나이 모두 6편 시즌이 왕복된다', () => {
    for (const age of [15, 21, 26, 34, 43, 55]) {
      const s = seasonAt(6, { age, seed: age });
      expect(s.episodes[0].day).toBe(s.home);
      expectOk(json(s));
    }
  });

  it('모르는 필드는 버리고 아는 필드만(편 기록 안의 모르는 필드도)', () => {
    const b = json(full());
    b.episodes[0] = { ...b.episodes[0], extra: 1 };
    const r = expectOk({ ...b, extra: 1, band: 4 });
    if (r.kind === 'ok') {
      expect('extra' in r.season).toBe(false);
      expect('band' in r.season).toBe(false);
      expect('extra' in r.season.episodes[0]).toBe(false);
      expect(r.season).toEqual(full());
    }
  });

  it('v 가 달라도 장면 ID 가 다 있으면 읽는다', () => {
    expectOk({ ...json(full()), v: 3 });
  });

  it('없으면 none, 옛 키(v1~v3)만 있으면 none 이고 옛 키는 그대로(지우지도 읽지도 않음)', () => {
    const st = memoryStorage();
    expect(loadSeason(st, CONTENT)).toEqual({ kind: 'none' });
    // 옛 키에 4판과 같은 모양을 넣어도 읽지 않는다
    for (const k of ['air:season:v1', 'air:season:v2', 'air:season:v3']) st.setItem(k, JSON.stringify(full()));
    expect(loadSeason(st, CONTENT)).toEqual({ kind: 'none' });
    clearSeason(st);
    for (const k of ['air:season:v1', 'air:season:v2', 'air:season:v3']) expect(st.getItem(k)).toBe(JSON.stringify(full()));
  });
});

describe('깨진 저장 → corrupt', () => {
  const base = () => json(full());
  const ep = (i: number, patch: Record<string, unknown>) => {
    const b = base();
    b.episodes[i] = { ...b.episodes[i], ...patch };
    return b;
  };
  const strs = (v: unknown) => [...(v as string[])];

  it('기준선: 고치지 않은 사본은 ok', () => {
    expectOk(base());
  });

  it('깨진 JSON → prefill 없음', () => {
    for (const t of ['{not json', 'null', '[]', '"str"', '42']) expectCorrupt(t, { age: null, nickname: null });
  });

  it('모르는 day', () => {
    expectCorrupt(ep(1, { day: 'park' }), { age: 34, nickname: '테스트' });
    expectCorrupt(ep(1, { day: 4 }));
  });

  it('모르는 장면 ID / 다른 하루의 장면이 섞임', () => {
    const b = base();
    const u = strs(b.episodes[0].unaired);
    expectCorrupt(ep(0, { unaired: [...u.slice(0, 4), 'b4-s99'] }));
    // 같은 나이대(b4)인 다른 하루(정과장)의 장면
    const mixed = strs(b.episodes[0].unaired);
    expect(b.episodes[0].day).toBe('kim');
    mixed[0] = 'b4-s09';
    expectCorrupt(ep(0, { unaired: mixed }));
    const mixed2 = strs(b.episodes[0].aired);
    mixed2[0] = 'b2-s01';
    expectCorrupt(ep(0, { aired: mixed2 }));
  });

  it('한 편 안에서 겹치는 장면 / 같은 하루가 두 번', () => {
    const b = base();
    const a = strs(b.episodes[0].aired);
    const u = strs(b.episodes[0].unaired);
    u[0] = a[0];
    expectCorrupt(ep(0, { unaired: u }));
    const c = base();
    c.episodes[1] = { ...c.episodes[0], ordinal: 1 };
    expectCorrupt(c);
  });

  it('aired 2장 / unaired 4장 / aired 4장 / unaired 6장', () => {
    const b = base();
    const a = strs(b.episodes[0].aired);
    const u = strs(b.episodes[0].unaired);
    expectCorrupt(ep(0, { aired: a.slice(0, 2), unaired: [...u, a[2]] }));
    expectCorrupt(ep(0, { aired: [...a, u[0]], unaired: u.slice(1) }));
    expectCorrupt(ep(0, { unaired: u.slice(0, 4) }));
    expectCorrupt(ep(0, { aired: a.slice(0, 2) }));
  });

  it('ordinal 순서 틀림 · 첫 편이 또래가 아님 · 7편', () => {
    expectCorrupt(ep(0, { ordinal: 1 }));
    expectCorrupt(ep(2, { ordinal: 1 }));
    expectCorrupt(ep(5, { ordinal: 6 }));
    const b = base();
    expectCorrupt({ ...b, episodes: [b.episodes[1], b.episodes[0], ...b.episodes.slice(2)] });
    const c = base();
    expectCorrupt({ ...c, episodes: [{ ...c.episodes[1], ordinal: 0 }], reviewsSeen: 0 });
    const d = base();
    expectCorrupt({ ...d, episodes: [...d.episodes, { ...d.episodes[0], ordinal: 6 }] });
  });

  it('home 이 나이와 안 맞음(나이를 바꾸거나 home 을 바꾸거나)', () => {
    const b = base();
    expect(b.home).toBe('kim');
    expectCorrupt({ ...b, home: 'jung' }, { age: 34, nickname: '테스트' });
    expectCorrupt({ ...b, home: undefined });
    // 나이 41 → 또래 편은 jung 인데 home·첫 편은 kim
    expectCorrupt({ ...b, age: 41 }, { age: 41, nickname: '테스트' });
    // 같은 또래 편 안에서 나이만 바꾸는 건 ok(30~39 모두 kim)
    expectOk({ ...b, age: 39 });
  });

  it('모르는 주문 id · 다른 하루의 주문 id · met 이 boolean 아님 · order 없음', () => {
    expectCorrupt(ep(0, { order: { id: 'kim-nope', met: true } }));
    expectCorrupt(ep(0, { order: { id: 'jung-study', met: true } }));
    expectCorrupt(ep(0, { order: { id: 'kim-coffee', met: 'yes' } }));
    expectCorrupt(ep(0, { order: undefined }));
    expectCorrupt(ep(0, { order: 'kim-coffee' }));
    // 같은 하루의 다른 후보 id 는 ok(씨앗과 맞는지는 검사하지 않는다)
    const other = CONTENT.days.kim.orders.find((o) => o.id !== (base().episodes[0].order as { id: string }).id)!.id;
    expectOk(ep(0, { order: { id: other, met: false } }));
  });

  it('reviewsSeen 이 편 수보다 앞섬 / 범위 밖', () => {
    const two = json(seasonAt(2));
    expectCorrupt({ ...two, reviewsSeen: 1 });
    const five = json(seasonAt(5));
    expectCorrupt({ ...five, reviewsSeen: 2 });
    for (const v of [3, -1, 1.5, '1', null]) expectCorrupt({ ...base(), reviewsSeen: v });
  });

  it('회의를 안 보고 4번째 편이 있음', () => {
    expectCorrupt({ ...json(seasonAt(4)), reviewsSeen: 0 });
    expectCorrupt({ ...json(seasonAt(6)), reviewsSeen: 0 });
    // 3편 + 회의 안 봄은 정상(회의 대기)
    expectOk({ ...json(seasonAt(3)), reviewsSeen: 0 });
  });

  it('6편과 회의 2번 전에 screeningSeen / picks 가 있음', () => {
    const five = json(seasonAt(5));
    expectCorrupt({ ...five, screeningSeen: true });
    expectCorrupt({ ...five, picks: [] });
    const six1 = { ...base(), reviewsSeen: 1 };
    expectOk(six1);
    expectCorrupt({ ...six1, screeningSeen: true });
    expectCorrupt({ ...six1, picks: ['b4-s01'] });
  });

  it('값 범위: 나이·씨앗·별명·발급일·chief·시청률·screeningSeen·picks', () => {
    const b = base();
    expectCorrupt({ ...b, age: 14 }, { age: 14, nickname: '테스트' });
    expectCorrupt({ ...b, age: 60 });
    expectCorrupt({ ...b, age: '34' }, { age: null, nickname: '테스트' });
    expectCorrupt({ ...b, seed: -1 });
    expectCorrupt({ ...b, seed: 1.5 });
    expectCorrupt({ ...b, nickname: '가나다라마바사아자' }, { age: 34, nickname: '가나다라마바사아' });
    expectCorrupt({ ...b, nickname: 3 });
    expectCorrupt({ ...b, issuedOn: '2026/12/16' });
    expectCorrupt(ep(0, { chief: 'showing' }));
    expectCorrupt(ep(0, { ratingTenths: -1 }));
    expectCorrupt(ep(0, { ratingTenths: 12.5 }));
    expectCorrupt({ ...b, screeningSeen: 'yes' });
    expectCorrupt({ ...b, screeningSeen: true, picks: ['b4-s01', 'b4-s01'] });
    expectCorrupt({ ...b, screeningSeen: true, picks: ['b4-s01', 'b4-s04', 'b4-s07', 'b4-s08'] });
    expectCorrupt({ ...b, screeningSeen: true, picks: ['b9-s01'] });
    expectCorrupt({ ...b, screeningSeen: true, picks: 'b4-s01' });
    expectCorrupt({ ...b, episodes: {} });
  });
});

describe('4판 칸 검사: 낚시·논란·흐름·재편집', () => {
  const base = () => json(full());
  const ep = (i: number, patch: Record<string, unknown>) => {
    const b = base();
    b.episodes[i] = { ...b.episodes[i], ...patch };
    return b;
  };

  it('기록의 새 칸: baits 0~3 정수 · scandal 은 boolean 이고 낚시가 있을 때만 · flowTenths -40/-20/0/10/30/60 · retried boolean', () => {
    for (const v of [-1, 4, 1.5, '1', null, undefined]) expectCorrupt(ep(0, { baits: v }));
    for (const v of ['yes', 1, null, undefined]) expectCorrupt(ep(0, { scandal: v }));
    expectCorrupt(ep(0, { baits: 0, scandal: true }));
    expectOk(ep(0, { baits: 2, scandal: true }));
    for (const v of [-60, -30, 15, 20, 40, 45, 90, 1.5, '30', null, undefined]) expectCorrupt(ep(0, { flowTenths: v }));
    for (const v of [-40, -20, 0, 10, 30, 60]) expectOk(ep(0, { flowTenths: v }));
    for (const v of ['no', 0, null, undefined]) expectCorrupt(ep(0, { retried: v }));
  });

  it('시즌 retried: [boolean, boolean] 이고 주마다 재편집 기록 수와 맞아야 한다(한 주 한 번)', () => {
    for (const v of [undefined, null, [false], [false, false, false], [0, 0], 'no']) expectCorrupt({ ...base(), retried: v });
    // 표시만 있고 기록이 없음
    expectCorrupt({ ...base(), retried: [true, false] });
    // 기록만 있고 표시가 없음
    expectCorrupt(ep(1, { retried: true }));
    // 한 주에 두 번
    const two = ep(1, { retried: true });
    two.episodes[2] = { ...two.episodes[2], retried: true };
    expectCorrupt({ ...two, retried: [true, false] });
    // 맞으면 ok(1주차 1번, 2주차 1번)
    const ok = ep(1, { retried: true });
    ok.episodes[4] = { ...ok.episodes[4], retried: true };
    expectOk({ ...ok, retried: [true, true] });
    // 주가 다른 기록에 표시
    expectCorrupt({ ...ep(4, { retried: true }), retried: [true, false] });
  });
});

/** 1주차 회의에서 재편집까지 마친(회의는 아직 대기) 시즌 */
function withRetry(): Season {
  for (let seed = 1; seed < 200; seed++) {
    const s = playSeason(34, seed, PLANNERS.twoSmall, 3, { reviews: false });
    if (reviewDue(s) !== 0) continue;
    const t = retryTarget(s, 0);
    if (!t) continue;
    let d = newDraft(CONTENT, t.day, t.ordinal, s.seed, { tools: toolLevelOf(s), retry: true });
    for (const id of d.scenes.slice(1, 4)) d = placeClip(d, id).draft;
    return finishEpisode(s, d, scoreEpisode(d, CONTENT.scenes, s.seed));
  }
  throw new Error('재편집 시즌을 못 만듦');
}

describe('resumePointOf 다섯 갈래', () => {
  it('schedule / review / finale / prompt / credits', () => {
    expect(resumePointOf(seasonAt(0))).toBe('schedule');
    expect(resumePointOf(seasonAt(2))).toBe('schedule');
    expect(resumePointOf(seasonAt(3, { reviewPending: true }))).toBe('review');
    expect(resumePointOf(seasonAt(3))).toBe('schedule');
    expect(resumePointOf(seasonAt(4))).toBe('schedule');
    expect(resumePointOf(seasonAt(6, { reviewPending: true }))).toBe('review');
    // 재편집을 마친 뒤 새로고침 → 회의로(재편집 도중이면 시즌이 그대로라 역시 회의)
    expect(resumePointOf(withRetry())).toBe('review');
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
    expect(loadSeason(throwing, CONTENT)).toEqual({ kind: 'none' });
    expect(saveSeason(throwing, full())).toBe(false);
    expect(() => clearSeason(throwing)).not.toThrow();
    expect(loadPrefs(throwing)).toEqual({ sound: true });
    expect(savePrefs(throwing, { sound: false })).toBe(false);
  });

  it('깨진 값 + removeItem 이 throw 해도 corrupt', () => {
    const st: StorageLike = { getItem: () => '{bad', setItem: () => {}, removeItem: () => { throw new Error('x'); } };
    expect(loadSeason(st, CONTENT).kind).toBe('corrupt');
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

  it('openStorage: setItem 이 throw 하는 localStorage 도 메모리', () => {
    vi.stubGlobal('window', { localStorage: { setItem: () => { throw new Error('quota'); }, getItem: () => null, removeItem: () => {} } });
    try {
      expect(openStorage().persistent).toBe(false);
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
    const s = newSeason({ age: 15, nickname: '', seed: 0, issuedOn: '2026-01-01', version: CONTENT.version }, CONTENT);
    saveSeason(st, s);
    expect(loadSeason(st, CONTENT)).toEqual({ kind: 'ok', season: s, resumeAt: 'schedule' });
  });
});
