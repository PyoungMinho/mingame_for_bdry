/**
 * /onair/cast 규칙 검사 + 모의 플레이(2026-12-17, 시제품).
 * 뼈대가 노리는 것: 섭외한 사람이 현장의 일을 만들고, 편집에서 한 선택이 다음 섭외에 돌아온다.
 */
import { describe, expect, it } from 'vitest';
import { BANNED_PROGRAM_NAMES, BANNED_WORDS } from '../content/banned-words';
import { BOND_TEXT, ENDING_TEXT, EVENT_TEXT, PLACE_TEXT, STAR_TEXT } from './content';
import {
  AIR_SLOTS,
  ALL_ENDINGS,
  BOND_PTS,
  EPISODES,
  EXTRAS,
  FAN_STEP,
  HIRE_CAP,
  PAIRS,
  PLACES,
  STAR_IDS,
  STEPS,
  TRUST_START,
  actOn,
  advance,
  airEpisode,
  apologize,
  beginShoot,
  canAct,
  canApologize,
  canCast,
  clashOf,
  clipsOf,
  currentEvent,
  eventDef,
  feeOf,
  forecast,
  hireAide,
  newRun,
  planEvents,
  powerOf,
  reelOf,
  shootDone,
  starDef,
  statusOf,
  stepsLeft,
  type Act,
  type Clip,
  type Run,
  type StarId,
} from './rules';

type ActFn = (run: Run) => Act;
type PickFn = (run: Run, clips: Clip[]) => string[];

const top = (clips: Clip[], ok: (c: Clip) => boolean): string[] => {
  const out = clips.filter(ok).sort((a, b) => b.pts - a.pts).slice(0, AIR_SLOTS).map((c) => c.key);
  for (const c of [...clips].sort((a, b) => b.pts - a.pts)) {
    if (out.length >= AIR_SLOTS) break;
    if (!out.includes(c.key)) out.push(c.key);
  }
  return out;
};
const isPlace = (run: Run) => {
  const e = currentEvent(run);
  return !!e && eventDef(e).kind === 'place';
};
const ROLL: ActFn = () => 'roll';
const OFF: ActFn = () => 'off';
/** 사람 사건에는 끼어들고(안 되면 끈다), 장소 사건은 소문이 낮을 때만 세게 찍는다 */
const CARE: ActFn = (run) => (isPlace(run) ? (run.rumor <= 1 ? 'roll' : 'off') : stepsLeft(run) > 0 ? 'step' : 'off');
const GREEDY: PickFn = (_r, clips) => top(clips, () => true);
const SAFE: PickFn = (_r, clips) => top(clips, (c) => !c.hurt);

/** 섭외 → 촬영 → 편집 → 방송까지 한 회를 돈다(다음 회로 넘기지는 않는다) */
function shootAndAir(run: Run, cast: readonly StarId[], act: ActFn, pick: PickFn): Run {
  let r = beginShoot(run, cast);
  expect(r).not.toBe(run);
  for (let i = 0; i < 9 && !shootDone(r); i++) {
    let a = act(r);
    if (!canAct(r, a)) a = canAct(r, 'roll') ? 'roll' : 'off';
    r = actOn(r, a);
  }
  expect(shootDone(r)).toBe(true);
  const done = airEpisode(r, pick(r, clipsOf(r)));
  expect(done).not.toBe(r);
  return done;
}

/** 살 수 있는 조합 중 점수가 제일 높은 섭외 */
function bestCast(run: Run, score: (id: StarId) => number): StarId[] {
  const ok = STAR_IDS.filter((id) => statusOf(run, id) === 'ok');
  let sets: StarId[][] = [[]];
  for (const id of ok) sets = [...sets, ...sets.filter((s) => s.length < HIRE_CAP[run.level]).map((s) => [...s, id])];
  let best: StarId[] = [];
  let bestScore = -1;
  for (const s of sets) {
    if (!canCast(run, s)) continue;
    const v = s.reduce((sum, id) => sum + score(id) + 2, 0);
    if (v > bestScore) {
      bestScore = v;
      best = s;
    }
  }
  return best;
}

function playAll(seed: number, act: ActFn, pick: PickFn, loyal: boolean): Run {
  let run = newRun(seed);
  for (let guard = 0; guard < 40 && !run.ending; guard++) {
    const cast = bestCast(run, (id) => powerOf(run, id) + (loyal ? run.stars[id].trust * 2 + run.stars[id].shows * 3 : 0));
    run = advance(shootAndAir(run, cast, act, pick));
  }
  return run;
}

describe('섭외 뼈대 — 섭외', () => {
  it('같은 씨앗·같은 선택이면 결과가 같다', () => {
    const a = playAll(77, CARE, SAFE, true);
    const b = playAll(77, CARE, SAFE, true);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });

  it('처음에는 신인과 B급만 전화를 받고, 둘까지 부를 수 있다', () => {
    const run = newRun(1);
    expect(statusOf(run, 'mc')).toBe('locked');
    expect(statusOf(run, 'judge')).toBe('locked');
    expect(statusOf(run, 'mukbang')).toBe('ok');
    expect(statusOf(run, 'rookie')).toBe('ok');
    expect(canCast(run, ['mukbang', 'rookie'])).toBe(true);
    expect(canCast(run, ['mukbang', 'trot'])).toBe(false); // 3 + 3 > 5억
    expect(canCast(run, ['rookie', 'comic', 'mukbang'])).toBe(false); // 인원 초과
    expect(canCast(run, ['mc'])).toBe(false);
  });

  it('둘 사이에 사연이 있는 사람을 같이 부르면 그 사건이 먼저 터진다. 가운데는 그 장소의 사건이다', () => {
    const run = newRun(5);
    const events = planEvents(run, ['mukbang', 'comic']);
    expect(events).toHaveLength(3);
    expect(events[0]).toBe('comic+mukbang');
    expect(events[1]).toBe('at:market');
    expect(eventDef(events[2]).kind).toBe('solo');
    expect(planEvents(run, ['rookie'])).toEqual(['rookie1', 'at:market']);
    expect(planEvents(run, [])).toEqual(['at:market']);
  });

  it('같은 사람의 사건은 한 번씩만 나온다. 다 겪으면 현장 돌발이, 그것도 떨어지면 무난한 촬영이 된다', () => {
    let run = newRun(9);
    const seen: string[] = [];
    for (let i = 0; i < 9; i++) {
      run = beginShoot(run, ['rookie']);
      seen.push(run.shoot?.events[0] ?? '');
      run = { ...run, shoot: null, budget: 5 };
    }
    expect(seen.slice(0, 2)).toEqual(['rookie1', 'rookie2']);
    expect([...seen.slice(2, 8)].sort()).toEqual([...EXTRAS].sort());
    expect(seen[8]).toBe('easy:rookie');
    EXTRAS.forEach((e) => expect(eventDef(e).kind).toBe('place'));
  });
});

describe('섭외 뼈대 — 현장', () => {
  it('끼어들기는 촬영마다 한 번. 조연출을 붙이면 한 번 더', () => {
    let run = beginShoot(newRun(3), ['mukbang', 'rookie']);
    expect(stepsLeft(run)).toBe(STEPS);
    run = actOn(run, 'step');
    expect(stepsLeft(run)).toBe(0);
    expect(canAct(run, 'step')).toBe(false);
    expect(actOn(run, 'step')).toBe(run);

    const rich = hireAide({ ...newRun(3), budget: 9 });
    expect(rich.aide).toBe(true);
    expect(rich.budget).toBe(6);
    expect(stepsLeft(beginShoot(rich, ['mukbang', 'rookie']))).toBe(STEPS + 1);
  });

  it('그대로 찍으면 센 장면, 끼어들면 살린 장면, 끄면 아무것도 안 남는다', () => {
    const base = beginShoot(newRun(3), ['rookie']);
    const kinds = (act: Act) =>
      clipsOf(actOn(base, act))
        .filter((c) => c.event)
        .map((c) => c.kind);
    expect(kinds('roll')).toEqual(['hot']);
    expect(kinds('step')).toEqual(['warm']);
    expect(kinds('off')).toEqual([]);
  });

  it('장소 사건에서 카메라를 끄면 스태프가 쉬어서 다음 촬영에 끼어들기가 하나 늘어난다', () => {
    const one = advance(shootAndAir(newRun(11), ['rookie'], (r) => (isPlace(r) ? 'off' : 'roll'), SAFE));
    expect(one.rest).toBe(true);
    const two = beginShoot(one, []);
    expect(stepsLeft(two)).toBe(STEPS + 1);
    expect(two.rest).toBe(false);
  });
});

describe('섭외 뼈대 — 편집과 그 뒤', () => {
  it('빼 달라던 장면을 내보내면 신뢰가 깎이고 소문이 나며, 다음 센 장면은 덜 먹힌다', () => {
    const run = newRun(21);
    const after = shootAndAir(run, ['rookie'], ROLL, GREEDY);
    const rec = after.history[0];
    expect(rec.notes[0]).toMatchObject({ id: 'rookie', mood: 'hurt' });
    expect(after.stars.rookie.trust).toBe(TRUST_START - 2);
    expect(after.rumor).toBeGreaterThan(0);

    const fresh = clipsOf(actOn(beginShoot(newRun(21), ['comic']), 'roll')).find((c) => c.kind === 'hot');
    const next = advance(after);
    const dulled = clipsOf(actOn(beginShoot(next, ['comic']), 'roll')).find((c) => c.kind === 'hot');
    expect(dulled && fresh && dulled.pts).toBe((fresh?.pts ?? 0) - next.rumor);
  });

  it('찍어 놓고 내보내지 않으면 알아준다(그것만으로 신뢰가 오르진 않는다)', () => {
    const after = shootAndAir(newRun(22), ['rookie'], (r) => (isPlace(r) ? 'step' : 'roll'), SAFE);
    expect(after.history[0].aired).not.toContain('ev:rookie1');
    expect(after.history[0].notes[0].mood).toBe('kept');
    expect(after.stars.rookie.trust).toBe(TRUST_START + 1); // 오른 한 칸은 같이 나간 조용한 순간 몫
    expect(after.rumor).toBe(0);
  });

  it('두 번 팔린 사람은 전화를 받지 않는다. 사과는 한 사람에 한 번뿐이다', () => {
    let run = advance(shootAndAir(newRun(23), ['rookie'], ROLL, GREEDY));
    expect(statusOf(run, 'rookie')).toBe('ok');
    expect(feeOf(run, 'rookie')).toBe(starDef('rookie').fee + 2 + Math.floor(run.stars.rookie.grown / 2)); // 서운해함: 웃돈 2억(얼굴이 알려진 만큼도 오른다)
    run = advance(shootAndAir(run, ['rookie'], ROLL, GREEDY));
    expect(run.stars.rookie.trust).toBe(0);
    expect(statusOf(run, 'rookie')).toBe('refuse');
    expect(canCast(run, ['rookie'])).toBe(false);

    expect(canApologize(run, 'rookie')).toBe(true);
    const sorry = apologize(run, 'rookie');
    expect(sorry.stars.rookie.trust).toBe(1);
    expect(sorry.budget).toBe(run.budget - 2);
    expect(statusOf(sorry, 'rookie')).toBe('ok');
    expect(canApologize(sorry, 'rookie')).toBe(false);
  });

  it('한 장면도 못 나온 사람은 서운해하고 자라지 않는다. 나온 사람은 자란다', () => {
    const run = newRun(24);
    const shot = (() => {
      let r = beginShoot(run, ['mukbang', 'rookie']);
      for (let i = 0; i < 9 && !shootDone(r); i++) r = actOn(r, canAct(r, 'off') ? 'off' : 'roll');
      return r;
    })();
    const onlyMukbang = clipsOf(shot)
      .filter((c) => c.about.length === 1 && c.about[0] === 'mukbang')
      .map((c) => c.key);
    const filler = clipsOf(shot).find((c) => !onlyMukbang.includes(c.key) && !c.about.includes('rookie'));
    const picks = [...onlyMukbang, ...(filler ? [filler.key] : [])].slice(0, AIR_SLOTS);
    const after = airEpisode(shot, picks);
    if (after === shot) return; // 이 씨앗에서 은재 없는 세 장면이 안 나오면 건너뛴다
    const note = after.history[0].notes.find((n) => n.id === 'rookie');
    expect(note?.mood === 'cut' || (note?.delta ?? 0) >= 0).toBe(true);
    expect(after.stars.rookie.grown).toBe(0);
    expect(after.stars.mukbang.grown).toBe(starDef('mukbang').grow);
  });

  it('조용한 순간을 내보내면 신뢰가 오르고 팬이 붙어, 다음 조용한 순간이 커진다', () => {
    const calmFirst: PickFn = (_r, clips) => {
      const calm = clips.filter((c) => c.kind === 'calm').map((c) => c.key);
      return [...calm, ...top(clips, (c) => !c.hurt && c.kind !== 'calm')].slice(0, AIR_SLOTS);
    };
    const one = advance(shootAndAir(newRun(25), ['rookie'], OFF, calmFirst));
    expect(one.stars.rookie.fans).toBe(1);
    expect(one.stars.rookie.trust).toBe(TRUST_START + 2); // 카메라를 꺼 줌 +1, 조용한 순간 방송 +1
    const before = clipsOf(beginShoot(newRun(25), ['rookie'])).find((c) => c.kind === 'calm');
    const after = clipsOf(beginShoot(one, ['rookie'])).find((c) => c.kind === 'calm');
    expect(after?.pts).toBe((before?.pts ?? 0) + FAN_STEP);
    expect(after?.n).not.toBe(before?.n); // 다음 번엔 다른 순간이 찍힌다
  });

  it('둘 사이에 끼어들면 콤비가 되어 같이 나올 때 +3, 싸움을 내보내면 다시는 같이 안 나온다', () => {
    const start = { ...newRun(26), budget: 9 };
    const good = advance(shootAndAir(start, ['mukbang', 'mom'], (r) => (stepsLeft(r) > 0 && !isPlace(r) ? 'step' : 'off'), SAFE));
    expect(good.bonds['mukbang+mom']).toBe('good');
    // 다음 회에 둘을 다시 부른다(스케줄 변수는 빼고 본다)
    let r = beginShoot({ ...good, ep: 1, history: [], budget: 9 }, ['mukbang', 'mom']);
    expect(r.shoot).not.toBeNull();
    for (let i = 0; i < 9 && !shootDone(r); i++) r = actOn(r, canAct(r, 'off') ? 'off' : 'roll');
    const pts = (keys: string[]) => keys.reduce((sum, k) => sum + (clipsOf(r).find((c) => c.key === k)?.pts ?? 0), 0);
    const both = ['base:mukbang', 'base:mom', 'calm:mom'];
    const alone = ['base:mukbang', 'calm:mukbang', 'calm:mom'];
    const fit = 6; // 장터는 둘 다 잘 맞는 곳(+3씩)
    expect(forecast(r, both)).toBe(pts(both) + fit + BOND_PTS);
    expect(forecast(r, alone)).toBe(pts(alone) + fit + BOND_PTS);
    expect(forecast(r, ['base:mukbang', 'calm:mukbang'])).toBe(pts(['base:mukbang', 'calm:mukbang']) + 3);

    const bad = advance(shootAndAir(start, ['mukbang', 'mom'], ROLL, GREEDY));
    expect(bad.bonds['mukbang+mom']).toBe('bad');
    expect(clashOf({ ...bad, budget: 20 }, ['mukbang', 'mom'])?.id).toBe('mukbang+mom');
    expect(canCast({ ...bad, budget: 20 }, ['mukbang', 'mom'])).toBe(false);
  });

  it('끝까지 믿게 된 사람은 섭외료를 깎아 주고, 두 번 넘게 같이 찍으면 먼저 속 얘기를 꺼낸다(한 번뿐)', () => {
    const calmFirst: PickFn = (_r, clips) => {
      const want = clips.filter((c) => c.kind === 'secret' || c.kind === 'calm').map((c) => c.key);
      return [...want, ...top(clips, (c) => !c.hurt && !want.includes(c.key))].slice(0, AIR_SLOTS);
    };
    let run = newRun(27);
    run = advance(shootAndAir(run, ['mukbang'], OFF, calmFirst));
    run = advance(shootAndAir(run, ['mukbang'], OFF, calmFirst));
    expect(run.stars.mukbang.trust).toBe(5);
    expect(feeOf(run, 'mukbang')).toBe(starDef('mukbang').fee - 1);
    const third = beginShoot(run, ['mukbang']);
    expect(clipsOf(third).some((c) => c.kind === 'secret')).toBe(true);
    run = advance(shootAndAir(run, ['mukbang'], OFF, calmFirst));
    expect(run.stars.mukbang.secret).toBe(true);
    expect(clipsOf(beginShoot(run, ['mukbang'])).some((c) => c.kind === 'secret')).toBe(false);
  });

  it('서운해하던 사람은 한 회를 쉬면 한 칸 풀린다. 등 돌린 사람은 그대로다', () => {
    let run = advance(shootAndAir(newRun(28), ['rookie'], ROLL, GREEDY));
    expect(run.stars.rookie.trust).toBe(1);
    const other = (r: Run) => STAR_IDS.filter((id) => id !== 'rookie' && canCast(r, [id])).slice(0, 1);
    run = advance(shootAndAir(run, other(run), OFF, SAFE));
    expect(run.stars.rookie.trust).toBe(2);
    expect(run.history[1].healed).toContain('rookie');
    const gone = { ...run, stars: { ...run.stars, rookie: { ...run.stars.rookie, trust: 0 } } };
    expect(advance(shootAndAir(gone, other(gone), OFF, SAFE)).stars.rookie.trust).toBe(0);
  });
});

describe('섭외 뼈대 — 한 판', () => {
  it('센 장면만 내보내면 첫 회가 제일 높고, 사람이 떠나 폐지된다', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const run = playAll(seed * 7919, ROLL, GREEDY, false);
      expect(run.ending).toBe('axed');
      expect(run.history[0].rating).toBeGreaterThan(run.history[run.history.length - 1].rating);
      expect(STAR_IDS.filter((id) => run.stars[id].trust <= 1).length).toBeGreaterThanOrEqual(2);
    }
  });

  it('사람을 지키면서 가면 대부분 끝까지 간다', () => {
    const runs = Array.from({ length: 30 }, (_, i) => playAll((i + 1) * 7919, CARE, SAFE, true));
    const alive = runs.filter((r) => r.ending !== 'axed');
    expect(alive.length).toBeGreaterThanOrEqual(26);
    alive.forEach((r) => expect(r.history).toHaveLength(EPISODES));
    expect(runs.every((r) => STAR_IDS.every((id) => r.stars[id].trust > 0))).toBe(true);
  });

  it('조용한 장면만 내보내면 첫 회의에서 목표에 못 미친다', () => {
    const calmOnly: PickFn = (_r, clips) => top(clips, (c) => c.kind === 'calm' || c.kind === 'base').slice(0, AIR_SLOTS);
    const run = playAll(31, OFF, calmOnly, true);
    expect(run.reviews[0].pass).toBe(false);
  });

  it('미방송분에는 찍혔지만 나가지 않은 조용한 순간이 남는다', () => {
    const run = playAll(41, ROLL, GREEDY, false);
    const reel = reelOf(run);
    expect(reel.length).toBeGreaterThan(0);
    reel.forEach((x) => expect(STAR_TEXT[x.star].calm[x.n % 3].title.length).toBeGreaterThan(0));
  });
});

describe('섭외 뼈대 — 글', () => {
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

  it('사건·장소·엔딩마다 글이 있다', () => {
    for (const id of STAR_IDS) {
      expect(EVENT_TEXT[`${id}1`].setup.length).toBeGreaterThan(0);
      expect(EVENT_TEXT[`${id}2`].plea).toBeTruthy();
    }
    PAIRS.forEach((p) => expect(EVENT_TEXT[p.id].plea).toBeTruthy());
    PLACES.forEach((p) => expect(EVENT_TEXT[`at:${p.id}`].title.length).toBeGreaterThan(0));
    expect(PLACES).toHaveLength(EPISODES);
    ALL_ENDINGS.forEach((e) => expect(ENDING_TEXT[e].lines.length).toBeGreaterThan(0));
  });

  it('금지한 낱말과 실제 프로그램 이름을 쓰지 않는다', () => {
    const joined = all.join('\n');
    const squashed = joined.replace(/\s/g, '');
    BANNED_WORDS.forEach((w) => expect(joined.includes(w), w).toBe(false));
    BANNED_PROGRAM_NAMES.forEach((w) => expect(squashed.includes(w), w).toBe(false));
  });
});
