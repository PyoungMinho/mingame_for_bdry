/**
 * /onair/long 규칙 검사 + 모의 플레이(2026-12-17, 시제품).
 * 뼈대가 노리는 것: 편이 끝나도 처음으로 돌아가지 않고, 지난 선택이 뒤에 돌아온다.
 */
import { describe, expect, it } from 'vitest';
import { GUEST_TEXT } from './content';
import {
  GUESTS,
  PICKS,
  TARGETS,
  YEARS,
  airEpisode,
  closeYear,
  episodeOf,
  forecast,
  newRun,
  offeredClips,
  pendingGuests,
  reelOf,
  rerunEpisode,
  shelfCount,
  stateOf,
  warmCount,
  type ClipKey,
  type GuestId,
  type Run,
} from './rules';
import { messagesOf, notesOf, openingOf } from './story';

type Dec = { a: boolean; f: boolean; bait: boolean };
type Policy = (run: Run, g: GuestId) => Dec;

function pick(run: Run, g: GuestId, d: Dec): ClipKey[] {
  const off = offeredClips(run, g);
  const chosen: ClipKey[] = [];
  if (d.a && off.some((c) => c.key === 'a')) chosen.push('a');
  if (off.some((c) => c.key === 'x')) chosen.push('x');
  if (d.f) chosen.push('f');
  const rest = off.filter((c) => !chosen.includes(c.key) && c.key !== 'a').sort((p, q) => q.pts - p.pts);
  while (chosen.length < PICKS && rest.length) chosen.push(rest.shift()!.key);
  return chosen.slice(0, PICKS);
}

function play(seed: number, policy: Policy, order: readonly GuestId[] = GUESTS): Run {
  let run = newRun(seed);
  for (let guard = 0; guard < 20 && !run.ending; guard++) {
    for (const g of order) {
      if (!pendingGuests(run).includes(g)) continue;
      if (stateOf(run.trust[g]) === 'gone') run = rerunEpisode(run, g);
      else {
        const d = policy(run, g);
        run = airEpisode(run, g, pick(run, g, d), d.bait);
      }
    }
    run = closeYear(run);
  }
  return run;
}

const SEEDS = Array.from({ length: 200 }, (_, i) => (i + 1) * 7919);
const share = (policy: Policy, test: (run: Run) => boolean, order?: readonly GuestId[]) =>
  SEEDS.filter((s) => test(play(s, policy, order))).length / SEEDS.length;

const greedy: Policy = () => ({ a: true, f: false, bait: true });
const honor: Policy = (_r, g) => ({ a: false, f: false, bait: g === 'kim' });
const favAll: Policy = (_r, g) => ({ a: false, f: true, bait: g === 'kim' });
const betrayLast: Policy = (r, g) => ({ a: r.year === 3, f: false, bait: g === 'kim' });
const burnOneFirst: Policy = (r, g) => ({ a: r.year === 1 && g === 'haneul', f: false, bait: g === 'kim' });

describe('규칙', () => {
  it('같은 씨앗·같은 선택이면 같은 결과', () => {
    expect(play(42, honor)).toEqual(play(42, honor));
  });

  it('한 판은 끝난다: 3년 9편 안에 엔딩이 정해진다', () => {
    for (const p of [greedy, honor, favAll, betrayLast, burnOneFirst]) {
      for (const s of SEEDS.slice(0, 30)) {
        const run = play(s, p);
        expect(run.ending).not.toBeNull();
        expect(run.episodes.length).toBeLessThanOrEqual(9);
      }
    }
  });

  it('빼 달라는 장면을 내보내면 이듬해에 그 얘기를 꺼내지 않는다', () => {
    let run = newRun(1);
    run = airEpisode(run, 'haneul', ['a', 's1', 's2'], false);
    expect(run.trust.haneul).toBe(1);
    run = airEpisode(run, 'kim', ['s1', 's2', 's3'], false);
    run = airEpisode(run, 'lee', ['s1', 's2', 's3'], false);
    run = closeYear(run);
    expect(run.year).toBe(2);
    expect(offeredClips(run, 'haneul').map((c) => c.key)).not.toContain('a');
    expect(openingOf(run, 'haneul').join(' ')).toContain('성적표');
  });

  it('이부장은 신뢰 3에서 약속을 어기면 다시 나오지 않는다(재방송)', () => {
    let run = newRun(2);
    run = airEpisode(run, 'lee', ['a', 's1', 's2'], false);
    expect(stateOf(run.trust.lee)).toBe('gone');
    run = airEpisode(run, 'haneul', ['s1', 's2', 's3'], false);
    run = airEpisode(run, 'kim', ['s1', 's2', 's3'], false);
    run = closeYear(run);
    expect(offeredClips(run, 'lee')).toEqual([]);
    const after = rerunEpisode(run, 'lee');
    expect(episodeOf(after, 'lee', 2)?.rerun).toBe(true);
  });

  it('약속을 지키면 이듬해에 속 얘기가 나오고, 그 장면은 조용한 장면보다 세다', () => {
    let run = newRun(3);
    for (const g of GUESTS) run = airEpisode(run, g, ['s1', 's2', 's3'], false);
    run = closeYear(run);
    for (const g of GUESTS) {
      const x = offeredClips(run, g).find((c) => c.key === 'x');
      expect(x, g).toBeDefined();
      expect(x!.pts).toBeGreaterThan(10);
    }
  });

  it('좋아하는 장면은 해마다 내보낼수록 자란다(2 → 7 → 13)', () => {
    let run = newRun(4);
    const favPts: number[] = [];
    for (const year of YEARS) {
      favPts.push(offeredClips(run, 'kim').find((c) => c.key === 'f')!.pts);
      for (const g of GUESTS) run = airEpisode(run, g, ['f', 's1', 's2'], false);
      run = closeYear(run);
      if (run.ending) break;
      expect(run.year).toBe(year + 1);
    }
    expect(favPts.slice(0, 2)).toEqual([2, 7]);
  });

  it('1년차에는 낚시 자막이 없다', () => {
    const run = newRun(5);
    expect(forecast(run, 'kim', ['s1', 's2', 's3'], true).parts.bait).toBe(0);
  });

  it('고르지 않은 장면은 자료실에 쌓이고, 조용한 장면은 미방송분으로 돌아온다', () => {
    const run = play(7, greedy);
    expect(shelfCount(run)).toBeGreaterThan(0);
    const reel = reelOf(run);
    expect(reel.length).toBeGreaterThan(0);
    for (const u of reel) expect(GUEST_TEXT[u.guest].visits[u.year].clips[u.key]).not.toBeNull();
  });
});

describe('모의 플레이 — 전략마다 다른 판이 된다', () => {
  it('센 장면만 다 내보내면 1년차는 넘기고 끝내 폐지된다', () => {
    expect(share(greedy, (r) => r.results[0].pass)).toBe(1);
    expect(share(greedy, (r) => r.ending === 'cancel')).toBe(1);
  });

  it('부탁을 다 지키면 1년차는 거의 못 넘기지만(경위서) 2년차부터 오른다', () => {
    expect(share(honor, (r) => r.results[0].pass)).toBeLessThan(0.1);
    expect(share(honor, (r) => r.results[1]?.pass === true)).toBeGreaterThan(0.9);
    expect(share(honor, (r) => warmCount(r) === 3 && r.ending !== 'cancel')).toBeGreaterThan(0.9);
  });

  it('믿음을 쌓고 마지막 해에 다 내보내면 꿈의 시청률이지만 아무도 남지 않는다', () => {
    expect(share(betrayLast, (r) => r.ending === 'dream')).toBeGreaterThan(0.9);
    expect(share(betrayLast, (r) => warmCount(r) === 0)).toBeGreaterThan(0.9);
  });

  it('좋아하는 장면을 3년 내내 내보내면 가장 어려운 엔딩에 닿지만 위험하다', () => {
    const legend = share(favAll, (r) => r.ending === 'legend');
    const cancel = share(favAll, (r) => r.ending === 'cancel');
    expect(legend).toBeGreaterThan(0.35);
    expect(legend).toBeGreaterThan(share(honor, (r) => r.ending === 'legend'));
    expect(cancel).toBeGreaterThan(0.1);
  });

  it('한 명만 저버리고 넘어가면 폐지는 거의 면한다', () => {
    expect(share(burnOneFirst, (r) => r.results[0].pass)).toBeGreaterThan(0.95);
    expect(share(burnOneFirst, (r) => r.ending === 'cancel')).toBeLessThan(0.1);
  });

  it('1년차 목표는 "다 지키기"와 "한 명 저버리기" 사이에 있다', () => {
    expect(TARGETS[1]).toBeGreaterThan(26);
    expect(TARGETS[1]).toBeLessThanOrEqual(28);
  });
});

describe('글', () => {
  it('모든 방문에 장면 글이 있다(속 얘기는 2년차부터)', () => {
    for (const g of GUESTS) {
      for (const year of YEARS) {
        const clips = GUEST_TEXT[g].visits[year].clips;
        for (const key of ['a', 's1', 's2', 's3', 'f', 'q'] as const) expect(clips[key], `${g}-${year}-${key}`).not.toBeNull();
        if (year === 1) expect(clips.x).toBeNull();
        else expect(clips.x, `${g}-${year}-x`).not.toBeNull();
      }
    }
  });

  it('방송 뒤 문자와 수첩이 선택에 따라 달라진다', () => {
    let run = newRun(9);
    run = airEpisode(run, 'haneul', ['a', 's1', 's2'], false);
    const burned = messagesOf(run, episodeOf(run, 'haneul', 1)!);
    expect(burned).toHaveLength(1);
    expect(burned[0].from).toBe('하늘이 엄마');
    run = airEpisode(run, 'kim', ['f', 's1', 's2'], false);
    expect(messagesOf(run, episodeOf(run, 'kim', 1)!)[0].text).toContain('걷는 장면');
    const notes = notesOf(run).map((n) => n.text);
    expect(notes.some((t) => t.includes('처마 밑'))).toBe(true);
    expect(notes.some((t) => t.includes('팬이 붙는다'))).toBe(true);
  });
});
