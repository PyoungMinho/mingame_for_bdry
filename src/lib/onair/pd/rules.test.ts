/**
 * /onair/pd 규칙 검사 + 모의 플레이(2026-12-22, 시제품).
 * 섭외 뼈대에서 가져온 규칙(신뢰·소문·콤비·속 얘기)은 ../cast/rules.test.ts 가 본다. 여기서는 통합하면서 더한 것을 본다:
 * 3시즌 12회, 생방송, 낚시 자막, 마지막 칸, 개편(시간대·특기·1년 뒤), 구 PD.
 */
import { describe, expect, it } from 'vitest';
import { BANNED_PROGRAM_NAMES, BANNED_WORDS } from '../content/banned-words';
import { BOND_TEXT, ENDING_TEXT, EVENT_TEXT, LEVEL_TEXT, PERK_TEXT, PLACE_TEXT, RIVAL_TEXT, STAR_TEXT, YEAR_TEXT } from './content';
import {
  ALL_ENDINGS,
  CAST_BASE,
  ECHO,
  END_HOT,
  EPISODES,
  EXTRAS,
  FIELD_WARM,
  LIVE_EXTRAS,
  LIVE_OFF,
  OUTBID_COST,
  PAIRS,
  PERKS,
  PLACES,
  RIVAL_BONUS,
  STAR_IDS,
  STAY_PTS,
  STAY_TARGET,
  STEPS,
  TRUST_START,
  actOn,
  advance,
  airEpisode,
  airLive,
  airSlots,
  baitPts,
  beginShoot,
  canAct,
  canCast,
  clipsOf,
  closeBreak,
  currentEvent,
  eventDef,
  forecast,
  goalOf,
  hireCap,
  isLive,
  liveClips,
  newRun,
  outbid,
  poachOf,
  powerOf,
  reelOf,
  shootDone,
  soloIds,
  starDef,
  statusOf,
  stepsFor,
  stepsLeft,
  validPicks,
  type Act,
  type Clip,
  type Perk,
  type Run,
  type StarId,
} from './rules';

type ActFn = (run: Run) => Act;
type PickFn = (run: Run, clips: Clip[]) => { picks: string[]; baits: string[] };

const isPlace = (run: Run) => {
  const e = currentEvent(run);
  return !!e && eventDef(e).kind === 'place';
};
const ROLL: ActFn = () => 'roll';
const OFF: ActFn = () => 'off';
const CARE: ActFn = (run) => (isPlace(run) ? (run.rumor <= 1 ? 'roll' : 'off') : stepsLeft(run) > 0 ? 'step' : 'off');

/** 점수 높은 순으로 고르되, 센 장면이 있으면 마지막 칸에 둔다 */
function arrange(run: Run, clips: Clip[], ok: (c: Clip) => boolean): string[] {
  const n = airSlots(run);
  const chosen = clips.filter(ok).sort((a, b) => b.pts - a.pts).slice(0, n);
  for (const c of [...clips].sort((a, b) => b.pts - a.pts)) {
    if (chosen.length >= n) break;
    if (!chosen.includes(c)) chosen.push(c);
  }
  const tail = chosen.find((c) => c.kind === 'hot' || c.kind === 'bait');
  return [...chosen.filter((c) => c !== tail), ...(tail ? [tail] : [])].map((c) => c.key);
}
const SAFE: PickFn = (run, clips) => ({ picks: arrange(run, clips, (c) => !c.hurt), baits: [] });
const GREEDY: PickFn = (run, clips) => {
  const baits = clips.filter((c) => c.kind === 'calm' && c.star && baitPts(run, c.star) > c.pts + 3).map((c) => c.key);
  const picks = arrange(run, clipsOf(run, baits), () => true);
  return { picks, baits: baits.filter((b) => picks.includes(b)) };
};

/** 촬영을 끝까지 돈다(방송은 하지 않는다) */
function shoot(run: Run, cast: readonly StarId[], act: ActFn): Run {
  let r = beginShoot(run, cast);
  expect(r).not.toBe(run);
  for (let i = 0; i < 9 && !shootDone(r); i++) {
    let a = act(r);
    if (!canAct(r, a)) a = canAct(r, 'roll') ? 'roll' : 'off';
    r = actOn(r, a);
  }
  expect(shootDone(r)).toBe(true);
  return r;
}

/** 한 회를 방송까지(생방송이면 편집 없이) */
function playEp(run: Run, cast: readonly StarId[], act: ActFn, pick: PickFn): Run {
  const shot = shoot(run, cast, act);
  if (isLive(shot.ep)) return airLive(shot);
  const { picks, baits } = pick(shot, clipsOf(shot));
  const done = airEpisode(shot, picks, baits);
  expect(done).not.toBe(shot);
  return done;
}

function bestCast(run: Run, loyal: boolean): StarId[] {
  const ok = STAR_IDS.filter((id) => statusOf(run, id) === 'ok');
  let sets: StarId[][] = [[]];
  for (const id of ok) sets = [...sets, ...sets.filter((s) => s.length < hireCap(run)).map((s) => [...s, id])];
  let best: StarId[] = [];
  let bestScore = -1;
  for (const s of sets) {
    if (!canCast(run, s)) continue;
    const v = s.reduce((sum, id) => sum + powerOf(run, id) + 2 + (loyal ? run.stars[id].trust * 2 + run.stars[id].shows * 3 : 0), 0);
    if (v > bestScore) {
      bestScore = v;
      best = s;
    }
  }
  return best;
}

function playAll(seed: number, act: ActFn, pick: PickFn, opt: { loyal: boolean; promote: boolean; perks?: Perk[] }): Run {
  let run = newRun(seed);
  const order = [...(opt.perks ?? ['field', 'edit']), ...PERKS];
  for (let guard = 0; guard < 60 && !run.ending; guard++) {
    if (run.break) {
      run = closeBreak(run, opt.promote, order.find((p) => !run.perks.includes(p)) as Perk);
      continue;
    }
    run = advance(playEp(run, bestCast(run, opt.loyal), act, pick));
  }
  return run;
}

/** 첫 시즌 네 회를 무난하게 돌려 개편 직전까지 */
function toBreak(seed: number): Run {
  let run = newRun(seed);
  for (let i = 0; i < 4; i++) run = advance(playEp(run, bestCast(run, true), CARE, SAFE));
  return run;
}

describe('통합 뼈대 — 한 판의 틀', () => {
  it('3년 12회, 해마다 마지막 회는 생방송이다', () => {
    expect(EPISODES).toBe(12);
    expect(PLACES).toHaveLength(EPISODES);
    expect([1, 2, 3, 4, 5, 8, 12].map(isLive)).toEqual([false, false, false, true, false, true, true]);
  });

  it('같은 씨앗·같은 선택이면 결과가 같다', () => {
    const a = playAll(77, CARE, SAFE, { loyal: true, promote: true });
    const b = playAll(77, CARE, SAFE, { loyal: true, promote: true });
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });

  it('새 얼굴은 2년 차와 3년 차에 둘씩 나타난다', () => {
    const run = newRun(1);
    expect(['retro', 'wrestler', 'doctor', 'granny'].map((id) => statusOf(run, id as StarId))).toEqual(['unmet', 'unmet', 'unmet', 'unmet']);
    const second = { ...run, ep: 5 };
    expect(statusOf(second, 'retro')).toBe('ok');
    expect(statusOf(second, 'wrestler')).toBe('ok');
    expect(statusOf(second, 'doctor')).toBe('unmet');
    expect(statusOf({ ...run, ep: 9 }, 'granny')).toBe('ok');
  });
});

describe('통합 뼈대 — 편집 책상', () => {
  it('조용한 순간에 낚시 자막을 붙이면 센 장면이 되고, 당사자의 신뢰와 소문을 치른다', () => {
    const shot = shoot(newRun(11), ['rookie'], OFF);
    const calm = clipsOf(shot).find((c) => c.kind === 'calm') as Clip;
    const baited = clipsOf(shot, [calm.key]).find((c) => c.key === calm.key) as Clip;
    expect(baited.kind).toBe('bait');
    expect(baited.pts).toBe(baitPts(shot, 'rookie'));
    expect(baited.pts).toBeGreaterThan(calm.pts);
    const picks = [...clipsOf(shot).filter((c) => c.key !== calm.key).slice(0, 2).map((c) => c.key), calm.key];
    expect(validPicks(shot, picks, [calm.key])).toBe(true);
    expect(validPicks(shot, picks, ['base:rookie'])).toBe(false); // 분량에는 못 붙인다
    const after = airEpisode(shot, picks, [calm.key]);
    expect(after.history[0].notes[0].mood).toBe('hurt');
    expect(after.stars.rookie.trust).toBe(TRUST_START + 1 - 2); // 카메라를 꺼 줘서 +1, 낚시 자막 −2
    expect(after.rumor).toBe(1);
    expect(reelOf(after)).toEqual([{ ep: 1, star: 'rookie', n: 0, baited: true }]);
  });

  it('한 회에 같은 사람을 두 번 팔아도 신뢰는 한 번만 깎인다', () => {
    const shot = shoot(newRun(12), ['rookie'], (r) => (isPlace(r) ? 'off' : 'roll'));
    const after = airEpisode(shot, ['base:rookie', 'ev:rookie1', 'calm:rookie'], ['calm:rookie']);
    expect(after).not.toBe(shot);
    expect(after.stars.rookie.trust).toBe(TRUST_START - 2);
    expect(after.history[0].harsh).toBe(2);
  });

  it('마지막 칸이 센 장면이면 이번 회에 화제가, 조용한 순간이면 다음 회에 여운이 붙는다', () => {
    const shot = shoot(newRun(13), ['mukbang', 'rookie'], (r) => (isPlace(r) ? 'roll' : 'off'));
    const hot = 'ev:at:market';
    const sum = (keys: string[]) => keys.reduce((s, k) => s + (clipsOf(shot).find((c) => c.key === k)?.pts ?? 0), 0);
    const hotLast = ['base:mukbang', 'base:rookie', hot];
    const hotFirst = [hot, 'base:mukbang', 'base:rookie'];
    const fit = 3; // 장터는 밥공기와 잘 맞는다
    expect(forecast(shot, hotLast)).toBe(sum(hotLast) + fit + END_HOT);
    expect(forecast(shot, hotFirst)).toBe(sum(hotFirst) + fit);

    const quiet = advance(airEpisode(shot, [hot, 'base:mukbang', 'calm:rookie']));
    expect(quiet.history[0].echoNext).toBe(ECHO);
    expect(quiet.echo).toBe(ECHO);
    const loud = advance(airEpisode(shot, hotLast));
    expect(loud.echo).toBe(0);
  });
});

describe('통합 뼈대 — 생방송', () => {
  it('편집이 없다: 현장에서 고른 것이 그대로 나가고, 카메라를 돌린 자리는 화면 전환으로 메운다', () => {
    const live = { ...newRun(21), ep: 4, outbid: true }; // 구 PD 변수는 빼고 본다
    const shot = shoot(live, ['rookie'], (r) => (isPlace(r) ? 'off' : 'roll'));
    expect(validPicks(shot, ['base:rookie', 'calm:rookie', 'ev:rookie1'])).toBe(false);
    expect(airEpisode(shot, ['base:rookie', 'calm:rookie', 'ev:rookie1'])).toBe(shot);
    expect(liveClips(shot).map((c) => c.kind)).toEqual(['hot', 'filler']);
    expect(liveClips(shot)[1].pts).toBe(LIVE_OFF);
    const after = airLive(shot);
    const rec = after.history[after.history.length - 1];
    expect(rec.live).toBe(true);
    expect(rec.notes[0]).toMatchObject({ id: 'rookie', mood: 'hurt' });
    expect(after.stars.rookie.trust).toBe(TRUST_START - 2);
    expect(rec.parts.names).toBeGreaterThan(0);
    expect(reelOf(after)).toEqual([]); // 생방송에는 미방송분이 없다
  });

  it('그 사람의 사건을 다 겪었어도 생방송에는 생방송용 돌발이 먼저 채워진다', () => {
    const base = newRun(23);
    const used = { ...base, used: ['rookie1' as const, 'rookie2' as const] };
    expect(beginShoot({ ...used, ep: 4, outbid: true }, ['rookie']).shoot?.events[0]).toBe(LIVE_EXTRAS[0]);
    expect(EXTRAS).toContain(beginShoot(used, ['rookie']).shoot?.events[0]);
  });

  it('생방송이 아닌 회는 생방송으로 내보낼 수 없다', () => {
    const shot = shoot(newRun(22), ['rookie'], OFF);
    expect(airLive(shot)).toBe(shot);
  });
});

describe('통합 뼈대 — 개편', () => {
  it('시즌이 끝나면 개편이 열리고, 얼굴을 비춘 사람은 1년 사이 자란다', () => {
    const run = toBreak(31);
    expect(run.ending).toBeNull();
    expect(run.break).not.toBeNull();
    expect(run.break?.season).toBe(1);
    expect(run.break?.fresh).toEqual(['retro', 'wrestler']);
    const grown = (run.break?.notes ?? []).filter((n) => n.gain > 0);
    expect(grown.length).toBeGreaterThan(0);
    grown.forEach((n) => expect(run.stars[n.id].grown).toBe(n.gain));
    expect(STAR_IDS.every((id) => run.stars[id].seen === 0)).toBe(true);
    // 개편 중에는 섭외도 다음 회도 못 간다
    expect(canCast(run, [])).toBe(false);
    expect(advance(run)).toBe(run);
  });

  it('목표를 다 넘긴 시즌 뒤에는 국장이 좋은 시간대를 내민다. 올라가면 더 많이, 더 높은 급을 부를 수 있고 목표도 오른다', () => {
    const run = toBreak(31);
    expect(run.reviews.every((r) => r.pass)).toBe(true);
    expect(run.break?.offer).toBe(true);
    const up = closeBreak(run, true, 'field');
    expect(up.level).toBe(2);
    expect(up.ep).toBe(5);
    expect(hireCap(up)).toBe(3);
    expect(statusOf(up, 'judge') === 'ok' || poachOf(up) === 'judge').toBe(true);
    expect(goalOf(up, 3)).toBeGreaterThan(goalOf({ ...run, break: null }, 3));
  });

  it('사양하면 새벽에 남는다: 고정 시청자가 붙고, 국장은 목표를 올린다', () => {
    const run = toBreak(31);
    const stay = closeBreak(run, false, 'field');
    expect(stay.level).toBe(1);
    expect(stay.stays).toBe(1);
    expect(goalOf(stay, 3)).toBe(goalOf({ ...stay, stays: 0 }, 3) + STAY_TARGET);
    const shot = shoot(stay, [], OFF);
    expect(forecast(shot, clipsOf(shot).slice(0, 3).map((c) => c.key))).toBe(STAY_PTS);
  });

  it('특기는 개편마다 하나, 같은 걸 두 번 고를 수 없다', () => {
    const run = toBreak(31);
    const one = closeBreak(run, true, 'edit');
    expect(one.perks).toEqual(['edit']);
    expect(airSlots(one)).toBe(4);
    const again = { ...one, break: run.break };
    expect(closeBreak(again, true, 'edit')).toBe(again);
  });

  it('현장형은 끼어들기와 살린 장면이, 섭외형은 분량이 늘고 구 PD가 못 빼 간다', () => {
    const base = { ...newRun(33), ep: 2 };
    const field: Run = { ...base, perks: ['field'] };
    const cast: Run = { ...base, perks: ['cast'] };
    expect(stepsFor(field)).toBe(STEPS + 1);
    const warm = (r: Run) => clipsOf(actOn(beginShoot({ ...r, ep: 1 }, ['rookie']), 'step')).find((c) => c.kind === 'warm')?.pts ?? 0;
    expect(warm(field)).toBe(warm(base) + FIELD_WARM);
    const basePts = (r: Run) => clipsOf(beginShoot({ ...r, ep: 1 }, ['rookie'])).find((c) => c.kind === 'base')?.pts ?? 0;
    expect(basePts(cast)).toBe(basePts(base) + CAST_BASE);
    expect(poachOf(base)).not.toBeNull();
    expect(poachOf(cast)).toBeNull();
  });
});

describe('통합 뼈대 — 구 PD', () => {
  it('구 PD가 먼저 잡은 사람은 웃돈을 얹어야 데려올 수 있다', () => {
    const run = { ...newRun(41), ep: 2 };
    const who = poachOf(run) as StarId;
    expect(statusOf(run, who)).toBe('poached');
    expect(canCast(run, [who])).toBe(false);
    const paid = outbid(run);
    expect(paid.budget).toBe(run.budget - OUTBID_COST);
    expect(statusOf(paid, who)).toBe('ok');
    expect(outbid(paid)).toBe(paid);
  });

  it('회의 때마다 구 PD와 견준다. 이기면 예산이 붙고, 건너간 사람이 있으면 구 PD가 세진다', () => {
    const run = playAll(42, CARE, SAFE, { loyal: true, promote: true });
    expect(run.reviews.length).toBeGreaterThan(0);
    run.reviews.forEach((r) => expect(r.win).toBe(r.avg > r.rival));
    expect(run.rivalWins).toBe(run.reviews.filter((r) => r.win).length);
    expect(RIVAL_BONUS).toBeGreaterThan(0);
  });
});

describe('통합 뼈대 — 한 판', () => {
  it('센 장면과 낚시 자막만 쓰면 첫 회가 제일 높고, 사람이 떠나 폐지된다', () => {
    for (const seed of [1, 2, 3]) {
      const run = playAll(seed * 7919, ROLL, GREEDY, { loyal: false, promote: true });
      expect(run.ending).toBe('axed');
      expect(run.history[0].rating).toBeGreaterThan(run.history[run.history.length - 1].rating);
    }
  });

  it('사람을 지키면서 가면 대부분 12회를 다 채운다', () => {
    const runs = Array.from({ length: 30 }, (_, i) => playAll((i + 1) * 7919, CARE, SAFE, { loyal: true, promote: true }));
    const alive = runs.filter((r) => r.ending !== 'axed');
    expect(alive.length).toBeGreaterThanOrEqual(26);
    alive.forEach((r) => expect(r.history).toHaveLength(EPISODES));
  });

  it('좋은 시간대를 두 번 사양하고 목표를 다 넘기면 새벽의 장수 프로가 된다', () => {
    const runs = Array.from({ length: 12 }, (_, i) => playAll((i + 1) * 7919, CARE, SAFE, { loyal: true, promote: false }));
    const dawn = runs.filter((r) => r.ending === 'dawn');
    expect(dawn.length).toBeGreaterThan(0);
    dawn.forEach((r) => {
      expect(r.level).toBe(1);
      expect(r.stays).toBe(2);
      expect(r.strikes).toBe(0);
    });
  });
});

describe('통합 뼈대 — 글', () => {
  const all: string[] = [];
  for (const id of STAR_IDS) {
    const s = STAR_TEXT[id];
    all.push(s.name, s.job, s.desc, s.base.title, s.base.line, s.secret.title, s.secret.line, s.easy, s.refuse, s.last.warm, s.last.mid, s.last.cold);
    s.calm.forEach((c) => all.push(c.title, c.line));
    Object.values(s.mood).forEach((m) => all.push(...m));
  }
  for (const e of Object.values(EVENT_TEXT)) {
    all.push(e.title, ...e.setup, e.roll.label, e.roll.result, e.step.label, e.step.result, e.off.label, e.off.result, e.hot.title, e.hot.line, e.warm.title, e.warm.line, e.plea ?? '');
  }
  for (const p of Object.values(PLACE_TEXT)) all.push(p.name, p.intro);
  for (const b of Object.values(BOND_TEXT)) all.push(b.good, b.bad);
  for (const e of Object.values(ENDING_TEXT)) all.push(e.title, ...e.lines);
  for (const p of Object.values(PERK_TEXT)) all.push(p.name, p.desc);
  for (const l of Object.values(LEVEL_TEXT)) all.push(l.name, l.note, l.perk);
  all.push(...Object.values(YEAR_TEXT), ...RIVAL_TEXT.win, ...RIVAL_TEXT.lose);

  it('사람·사건·장소·엔딩마다 글이 있다', () => {
    for (const id of STAR_IDS) {
      expect(starDef(id).from).toBeGreaterThanOrEqual(1);
      soloIds(id).forEach((e) => expect(EVENT_TEXT[e].plea).toBeTruthy());
      expect(STAR_TEXT[id].calm).toHaveLength(3);
    }
    PAIRS.forEach((p) => expect(EVENT_TEXT[p.id].plea).toBeTruthy());
    PLACES.forEach((p) => {
      expect(EVENT_TEXT[`at:${p.id}`].title.length).toBeGreaterThan(0);
      expect(PLACE_TEXT[p.id].name.length).toBeGreaterThan(0);
    });
    [...EXTRAS, ...LIVE_EXTRAS].forEach((e) => expect(EVENT_TEXT[e].setup.length).toBeGreaterThan(0));
    ALL_ENDINGS.forEach((e) => expect(ENDING_TEXT[e].lines.length).toBeGreaterThan(0));
    PERKS.forEach((p) => expect(PERK_TEXT[p].desc.length).toBeGreaterThan(0));
  });

  it('금지한 낱말과 실제 프로그램 이름을 쓰지 않는다', () => {
    const joined = all.join('\n');
    const squashed = joined.replace(/\s/g, '');
    BANNED_WORDS.forEach((w) => expect(joined.includes(w), w).toBe(false));
    BANNED_PROGRAM_NAMES.forEach((w) => expect(squashed.includes(w), w).toBe(false));
  });
});
