'use client';

/**
 * /onair 컨테이너 — reducer 하나로 화면을 바꾼다. 4판(2026-12-16): 편집 책상 · 장비 해금 · 재편집.
 *
 * 여기서만 하는 일(부수 효과): 저장 읽기(BOOT), season 이 바뀌면 저장(saveSeason), 설정 저장(savePrefs),
 * 씨앗·발급일 만들기(ISSUE 핸들러), 소리, ?host=1 읽기. 방송은 편집 화면의 "방송 내보내기"(onAir)로만 시작한다.
 * reducer(state.ts)와 엔진(@/lib/onair)은 순수하게 둔다. 화면(screens/*)은 props 로 받은 것만 그린다.
 */
import { useEffect, useLayoutEffect, useMemo, useReducer, useRef, type JSX } from 'react';
import {
  CONTENT,
  baitOf,
  buildAirCuts,
  buildCredits,
  buildReview,
  chiefKept,
  chiefMemo,
  clearSeason,
  dayLabelOf,
  endBeatsOf,
  hostLine,
  isReady,
  loadPrefs,
  loadSeason,
  openStorage,
  orderOutcomeOf,
  orderState,
  finaleCuts,
  planEnding,
  programRows,
  randomSeed,
  rankOf,
  reactionFor,
  resultChiefLine,
  retriedRecord,
  retryTarget,
  reviewDue,
  saveSeason,
  savePrefs,
  scandalRisk,
  SCANDAL_TENTHS,
  formatRating,
  seasonComplete,
  tapeLabelOf,
  toSceneView,
  toolLevelOf,
  weekOf,
  weekSummary,
  type DayId,
  type SceneId,
  type SceneView,
  type Season,
  type SlotIndex,
  type StorageLike,
  type WeekIndex,
} from '@/lib/onair';
import { initialState, reducer, type Action, type Phase } from './state';
import { useReducedMotion } from './lib/useReducedMotion';
import { useOnairSound, type SoundCue } from './lib/useOnairSound';
import { useBackGuard } from './lib/useBackGuard';
import { COPY } from './copy';
import {
  AirScreen,
  CreditsScreen,
  EditScreen,
  IdCardScreen,
  PickScreen,
  PromptScreen,
  ResultScreen,
  ReviewScreen,
  ScheduleScreen,
  ScreeningScreen,
  StoryScreen,
  TitleScreen,
  type SceneItem,
  type ScreenChrome,
  type ScreeningPart,
} from './screens';
import type { DeskClip, DeskFeedback, DeskSlot } from './screens/types';

/**
 * 화면(phase)이 바뀐 직후 주 버튼 입력을 무시하는 시간(ms).
 * 주 버튼이 화면마다 같은 자리라, 연타의 두 번째 탭이 다음 화면의 버튼을 누르지 않게 한다.
 */
export const PHASE_INPUT_GUARD_MS = 500;

/** 편집 책상이 뜬 뒤 국장 카톡 알림 소리까지(ms) — 국장 지시 줄이 나타나는 때 */
export const CHIEF_PING_MS = 900;

/** 기기 날짜 'YYYY-MM-DD'(발급일 표시용, 이벤트 핸들러에서만 부른다) */
function localDate(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** 화면 하나를 가리키는 키. 사원증의 입력과 발급 카드는 다른 화면으로 본다 */
function phaseKeyOf(p: Phase): string {
  return p.name === 'idcard' ? `idcard:${p.mode}` : p.name;
}

export function OnairApp() {
  const [state, dispatch] = useReducer(reducer, initialState);
  const reducedMotion = useReducedMotion();
  const sound = useOnairSound(state.sound);
  const views = useMemo<ReadonlyMap<SceneId, SceneView>>(() => new Map(CONTENT.scenes.map((s) => [s.id, toSceneView(s)])), []);
  const send = (a: Action) => dispatch(a);

  const storageRef = useRef<StorageLike | null>(null);
  const persistentRef = useRef(true);
  /** 마지막으로 저장소와 맞춰 둔 시즌(같은 값을 또 쓰지 않으려고) */
  const savedSeason = useRef<Season | null>(null);
  const savedSound = useRef<boolean | null>(null);

  // 마운트 뒤 한 번 — 저장 읽기. 서버 렌더에서는 아무것도 읽지 않는다(첫 화면은 빈 화면)
  useEffect(() => {
    if (!storageRef.current) {
      const opened = openStorage();
      storageRef.current = opened.storage;
      persistentRef.current = opened.persistent;
    }
    const load = loadSeason(storageRef.current, CONTENT);
    const prefs = loadPrefs(storageRef.current);
    savedSeason.current = load.kind === 'ok' ? load.season : null;
    savedSound.current = prefs.sound;
    let host = false;
    try {
      host = new URLSearchParams(window.location.search).get('host') === '1';
    } catch {
      host = false;
    }
    dispatch({ type: 'BOOT', load, persistent: persistentRef.current, sound: prefs.sound, host });
  }, []);

  // state.season 이 바뀌면 저장(사원증 발급·편이 끝날 때·상영을 다 본 때·크레딧 만들기), 지워지면 저장도 지운다
  useEffect(() => {
    const st = storageRef.current;
    if (state.phase.name === 'boot' || !st) return;
    if (state.season === savedSeason.current) return;
    if (state.season) {
      // 저장 실패(용량 초과 등)는 조용히 넘기지 않고 "나갔다 오면 처음부터" 안내로 알린다
      if (!saveSeason(st, state.season)) dispatch({ type: 'STORAGE_FAILED' });
    } else clearSeason(st);
    savedSeason.current = state.season;
  }, [state.season, state.phase.name]);

  useEffect(() => {
    const st = storageRef.current;
    if (state.phase.name === 'boot' || !st || savedSound.current === state.sound) return;
    savePrefs(st, { sound: state.sound });
    savedSound.current = state.sound;
  }, [state.sound, state.phase.name]);

  // 첫 터치·키 입력에서 소리 잠금을 푼다(실패해도 게임은 그대로)
  useEffect(() => {
    const on = () => sound.unlock();
    document.addEventListener('pointerup', on, { passive: true });
    document.addEventListener('keydown', on);
    return () => {
      document.removeEventListener('pointerup', on);
      document.removeEventListener('keydown', on);
    };
  }, [sound]);

  // 편집·고르기 신호 → 소리. 처음 보는 신호만, 같은 신호는 한 번
  const seenFeedback = useRef(0);
  useEffect(() => {
    const f = state.feedback;
    if (!f || f.seq === seenFeedback.current) return;
    seenFeedback.current = f.seq;
    const ev = f.event;
    let cue: SoundCue | null = null;
    switch (ev.type) {
      case 'placed':
      case 'replaced':
        cue = 'tuk';
        break;
      case 'removed':
      case 'swapped':
        cue = 'tick';
        break;
      case 'bait':
        cue = ev.on ? 'click' : 'tick';
        break;
      case 'full':
      case 'locked':
        cue = 'tick';
        break;
      case 'pick':
        cue = ev.result === 'added' ? 'clack' : ev.result === 'removed' ? 'tuk' : 'tick';
        break;
      default:
        cue = null;
    }
    if (cue) sound.play(cue);
  }, [state.feedback, sound]);

  // 상영 음악은 한 줄 화면이 시작되면 1초에 걸쳐 줄어 멈춘다. 상영을 떠나는 다른 길에서도 멈춘다
  const phaseName = state.phase.name;
  useEffect(() => {
    if (phaseName !== 'screening') sound.stopMusic(phaseName === 'prompt' ? 1000 : 200);
  }, [phaseName, sound]);

  // 편집 책상이 뜨면 한 번, 국장 지시 줄이 나타나는 때(0.9초 뒤)에 카톡 알림 소리
  const editKey = state.phase.name === 'edit' && state.edit ? `${state.edit.day}:${state.edit.retry ? 'r' : ''}` : null;
  useEffect(() => {
    if (!editKey) return;
    const id = setTimeout(() => sound.play('ping'), CHIEF_PING_MS);
    return () => clearTimeout(id);
  }, [editKey, sound]);

  // 화면마다 한 번 나는 소리: 방송 시작 세 음 / 크레딧 찰칵 + 마지막 줄 즈음 아주 작은 소리
  useEffect(() => {
    if (phaseName === 'air') sound.play('sting');
    if (phaseName === 'review') {
      // 도장이 찍히는 때(회의 화면이 뜬 뒤 약 1.4초)에 맞춰 한 번
      const stamp = setTimeout(() => sound.play('clack'), 1400);
      return () => clearTimeout(stamp);
    }
    if (phaseName !== 'credits') return;
    sound.play('clack');
    const id = setTimeout(() => sound.play('soft'), 2200);
    return () => clearTimeout(id);
  }, [phaseName, sound]);

  // 화면이 바뀐 시각. 그리기 직후·첫 탭 전에 기록한다
  const phaseKey = phaseKeyOf(state.phase);
  const phaseAt = useRef(0);
  useLayoutEffect(() => {
    phaseAt.current = Date.now();
  }, [phaseKey]);
  /** 주 버튼 핸들러 감싸기: 화면이 바뀐 지 PHASE_INPUT_GUARD_MS 안의 탭은 무시 */
  const primary =
    <A extends unknown[]>(fn: (...args: A) => void) =>
    (...args: A): void => {
      const dt = Date.now() - phaseAt.current;
      if (dt >= 0 && dt < PHASE_INPUT_GUARD_MS) return;
      fn(...args);
    };

  // 판 도중 뒤로가기(안드로이드·카톡 인앱): 게임을 나가지 않게 막는다. 오늘의 원본 컷에서만 편성표로 돌아가고,
  // 편집·방송·마지막 밤·상영 중에는 아무 일 없음(편집을 실수로 날리거나 연출을 깨지 않는다).
  // 타이틀과 크레딧(판이 끝난 뒤)에서는 막지 않는다
  const inGame = phaseName !== 'boot' && phaseName !== 'title' && phaseName !== 'credits';
  useBackGuard(inGame, () => {
    if (state.phase.name === 'tape') dispatch({ type: 'BACK_TO_SCHEDULE' });
  });

  const chrome: ScreenChrome = {
    soundOn: state.sound,
    onToggleSound: () => {
      sound.unlock();
      send({ type: 'TOGGLE_SOUND' });
    },
    reducedMotion,
  };
  const { phase, season, edit } = state;
  // 엔딩 계획·방송 컷은 값이 바뀔 때만 다시 만든다(화면이 배열을 그대로 붙잡고 시간에 따라 돌기 때문)
  const plan = useMemo(() => (season ? planEnding(season, CONTENT) : null), [season]);
  const airCuts = useMemo(() => (state.score ? buildAirCuts(state.score, CONTENT) : null), [state.score]);
  const endBeats = useMemo(() => (state.score ? endBeatsOf(state.score) : null), [state.score]);
  const toItems = useMemo(
    () =>
      (ids: readonly SceneId[]): SceneItem[] => {
        const out: SceneItem[] = [];
        for (const id of ids) {
          const view = views.get(id);
          if (view) out.push({ view, guest: CONTENT.days[view.day]?.guest ?? '' });
        }
        return out;
      },
    [views],
  );
  const screeningParts = useMemo<readonly ScreeningPart[]>(() => {
    if (!plan) return [];
    const parts: ScreeningPart[] = [];
    if (plan.screening.length > 0) parts.push({ caption: COPY.screening.captionUnaired, items: toItems(plan.screening) });
    if (plan.upcoming.length > 0) parts.push({ caption: COPY.screening.captionUpcoming, items: toItems(plan.upcoming) });
    return parts;
  }, [plan, toItems]);
  const pickItems = useMemo(() => (plan ? toItems(plan.selectable) : []), [plan, toItems]);

  let screen: JSX.Element | null = null;
  switch (phase.name) {
    case 'boot':
      screen = null;
      break;

    case 'title': {
      const done = season ? season.episodes.length : 0;
      // 세 편을 마치고 회의 전에 나갔으면 이어 하기는 회의로 간다 — 요약도 요일이 아니라 회의라고 적는다
      const pendingReview = season ? reviewDue(season) : null;
      screen = (
        <TitleScreen
          {...chrome}
          hasSave={season !== null}
          saveSummary={
            season
              ? seasonComplete(season)
                ? COPY.title.saveComplete
                : pendingReview !== null
                  ? COPY.title.saveReview(pendingReview + 1, done)
                  : COPY.title.saveSummary(dayLabelOf(done), done)
              : null
          }
          corruptNotice={state.corruptNotice}
          onStart={primary(() => {
            sound.unlock();
            sound.play('click');
            send({ type: 'START_NEW' });
          })}
          onResume={primary(() => {
            sound.unlock();
            send({ type: 'RESUME' });
          })}
        />
      );
      break;
    }

    case 'arrive':
      screen = (
        <StoryScreen key="arrive" {...chrome} variant="intro" cuts={CONTENT.story.arrive} lastHint={COPY.story.toIdcard} onDone={() => send({ type: 'ARRIVE_DONE' })} />
      );
      break;

    case 'idcard':
      screen = (
        <IdCardScreen
          key={phase.mode}
          {...chrome}
          mode={phase.mode}
          season={season}
          prefill={state.prefill}
          onIssue={primary(({ age, nickname }: { age: number; nickname: string }) => {
            // 씨앗과 발급일은 이 이벤트 핸들러에서만 만든다(reducer·엔진은 순수하게 둔다)
            sound.unlock();
            sound.play('clack');
            send({ type: 'ISSUE', age, nickname, seed: randomSeed(), issuedOn: localDate() });
          })}
          onDone={primary(() => send({ type: 'IDCARD_DONE' }))}
        />
      );
      break;

    case 'brief':
      screen = (
        <StoryScreen key="brief" {...chrome} variant="intro" cuts={CONTENT.story.brief} lastHint={COPY.story.toSchedule} onDone={() => send({ type: 'BRIEF_DONE' })} />
      );
      break;

    case 'schedule': {
      if (!season) break;
      const n = season.episodes.length;
      const toolNotice =
        n === 2 ? { from: COPY.schedule.techName, text: COPY.schedule.toolNoticeOrder } : n === 4 ? { from: COPY.schedule.techName, text: COPY.schedule.toolNoticeCaption } : null;
      screen = (
        <ScheduleScreen
          {...chrome}
          dayLabel={dayLabelOf(n)}
          rows={programRows(season, CONTENT)}
          chiefFirst={n === 0 ? CONTENT.chief.first : null}
          week={weekSummary(season, weekOf(n))}
          rank={rankOf(season)}
          tools={toolLevelOf(season)}
          toolNotice={toolNotice}
          storageNotice={!state.persistent && !state.storageNoticeDismissed}
          onOpen={primary((day: DayId) => {
            sound.play('click');
            send({ type: 'OPEN_PROGRAM', day });
          })}
          onDismissNotice={() => send({ type: 'DISMISS_STORAGE_NOTICE' })}
        />
      );
      break;
    }

    case 'tape': {
      if (!season || !edit) break;
      const day = CONTENT.days[edit.day];
      screen = (
        <StoryScreen
          key={`tape-${edit.day}`}
          {...chrome}
          variant="tape"
          cuts={[{ art: 'tape', artText: tapeLabelOf(CONTENT, edit.day), lines: day.tape }]}
          lastHint={COPY.story.toEdit}
          order={{ from: edit.order.from, text: edit.order.text }}
          onBack={() => send({ type: 'BACK_TO_SCHEDULE' })}
          onDone={() => send({ type: 'TAPE_DONE' })}
        />
      );
      break;
    }

    case 'edit': {
      if (!season || !edit) break;
      const done = season.episodes.length;
      const clips: DeskClip[] = [];
      for (const id of edit.scenes) {
        const v = views.get(id);
        if (!v) continue;
        const at = edit.timeline.findIndex((e) => e?.sceneId === id);
        clips.push({ id, time: v.time, title: v.title, line: v.line, bait: baitOf(id), slot: at >= 0 ? (at as SlotIndex) : null, chief: id === edit.chiefScene });
      }
      const slot = (i: number): DeskSlot => ({ clipId: edit.timeline[i]?.sceneId ?? null, bait: edit.timeline[i]?.bait ?? false });
      const f = state.feedback;
      let deskFeedback: DeskFeedback | null = null;
      if (f && f.event.type !== 'pick' && f.event.type !== 'noop') {
        const ev = f.event;
        const at = 'slot' in ev ? ev.slot : ev.type === 'swapped' ? ev.b : undefined;
        deskFeedback = at === undefined ? { seq: f.seq, event: ev.type } : { seq: f.seq, event: ev.type, slot: at };
      }
      screen = (
        <EditScreen
          key={`edit-${edit.day}${edit.retry ? '-retry' : ''}`}
          {...chrome}
          programTitle={CONTENT.days[edit.day].program}
          tapeLabel={tapeLabelOf(CONTENT, edit.day)}
          clips={clips}
          timeline={[slot(0), slot(1), slot(2)]}
          tools={edit.tools}
          newTool={edit.retry ? null : done === 2 ? 'order' : done === 4 ? 'caption' : null}
          order={{ from: edit.order.from, text: edit.order.text, state: orderState(edit) }}
          chief={{ memo: chiefMemo(CONTENT.chief, edit.ordinal), kept: chiefKept(edit) }}
          risk={edit.tools === 2 ? scandalRisk(edit) : null}
          ready={isReady(edit)}
          feedback={deskFeedback}
          onPlace={primary((id: SceneId) => send({ type: 'PLACE', id }))}
          onRemove={primary((id: SceneId) => send({ type: 'REMOVE', id }))}
          onReplace={primary((slotIndex: SlotIndex, id: SceneId) => send({ type: 'REPLACE', slot: slotIndex, id }))}
          onSwap={primary((a: SlotIndex, b: SlotIndex) => send({ type: 'SWAP', a, b }))}
          onBait={primary((slotIndex: SlotIndex, on: boolean) => send({ type: 'BAIT', slot: slotIndex, on }))}
          onAir={primary(() => send({ type: 'START_AIR' }))}
          onBack={() => send({ type: 'BACK_TO_SCHEDULE' })}
        />
      );
      break;
    }

    case 'air':
      if (!season || !edit || !airCuts || !endBeats) break;
      screen = (
        <AirScreen
          key={`air-${edit.day}${edit.retry ? '-retry' : ''}`}
          {...chrome}
          programTitle={CONTENT.days[edit.day].program}
          cuts={airCuts}
          endBeats={endBeats}
          onDone={() => send({ type: 'AIR_DONE' })}
        />
      );
      break;

    case 'result': {
      const last = season ? (state.lastAired !== null ? season.episodes[state.lastAired] : season.episodes[season.episodes.length - 1]) : undefined;
      if (!season || !last) break;
      const aired: SceneView[] = [];
      for (const id of last.aired) {
        const v = views.get(id);
        if (v) aired.push(v);
      }
      const outcome = orderOutcomeOf(last, CONTENT);
      const notes: { label: string; good: boolean; text: string }[] = [];
      if (outcome) notes.push({ label: COPY.result.orderLabel, good: outcome.met, text: outcome.balloon.text });
      if (last.flowTenths > 0) notes.push({ label: COPY.result.flowLabel, good: true, text: COPY.result.flowUp(formatRating(last.flowTenths)) });
      else if (last.flowTenths < 0) notes.push({ label: COPY.result.flowLabel, good: false, text: COPY.result.flowDown(formatRating(-last.flowTenths)) });
      if (last.baits > 0)
        notes.push(
          last.scandal
            ? { label: COPY.result.captionLabel, good: false, text: COPY.result.baitScandal(formatRating(-SCANDAL_TENTHS)) }
            : { label: COPY.result.captionLabel, good: true, text: COPY.result.baitSafe(last.baits) },
        );
      screen = (
        <ResultScreen
          key={`result-${last.day}${last.retried ? '-retry' : ''}`}
          {...chrome}
          dayLabel={dayLabelOf(last.ordinal)}
          programTitle={CONTENT.days[last.day].program}
          tapeLabel={tapeLabelOf(CONTENT, last.day)}
          ratingTenths={last.ratingTenths}
          chiefLine={resultChiefLine(CONTENT.chief, last.ratingTenths, season.seed, last.day)}
          aired={aired}
          notes={notes}
          retry={last.retried}
          reaction={reactionFor(last, CONTENT)}
          onLeave={primary(() => send({ type: 'RESULT_DONE' }))}
        />
      );
      break;
    }

    case 'review': {
      if (!season) break;
      const week = reviewDue(season);
      const review = week === null ? null : buildReview(season, CONTENT, week);
      if (!review || week === null) break;
      const target = retryTarget(season, week as WeekIndex);
      const redone = retriedRecord(season, week as WeekIndex);
      screen = (
        <ReviewScreen
          key={`review-${review.week}-${redone ? 'r' : ''}`}
          {...chrome}
          review={review}
          last={seasonComplete(season)}
          retry={target ? { tapeLabel: tapeLabelOf(CONTENT, target.day), ratingTenths: target.ratingTenths } : null}
          retried={redone ? redone.day : null}
          onRetry={primary(() => {
            sound.play('click');
            send({ type: 'RETRY_WEEK' });
          })}
          onDone={primary(() => send({ type: 'REVIEW_DONE' }))}
        />
      );
      break;
    }

    case 'finale':
      if (!season) break;
      screen = <StoryScreen key="finale" {...chrome} variant="finale" cuts={finaleCuts(season, CONTENT)} lastHint="" onDone={() => send({ type: 'FINALE_DONE' })} />;
      break;

    case 'screening':
      if (!season) break;
      screen = <ScreeningScreen {...chrome} parts={screeningParts} onMusicStart={() => sound.startMusic()} onDone={() => send({ type: 'SCREENING_DONE' })} />;
      break;

    case 'prompt':
      if (!season || !plan) break;
      screen = <PromptScreen {...chrome} branch={plan.branch} chiefAired={CONTENT.chief.branchAired} onNext={primary(() => send({ type: 'PROMPT_DONE' }))} />;
      break;

    case 'pick':
      if (!season || !plan) break;
      screen = (
        <PickScreen
          {...chrome}
          branch={plan.branch}
          items={pickItems}
          upcomingCount={plan.branch === 'unaired' ? plan.upcoming.length : 0}
          picks={state.picks}
          feedback={state.feedback}
          onToggle={(sceneId) => send({ type: 'TOGGLE_PICK', sceneId })}
          onMake={primary(() => send({ type: 'MAKE_CREDITS' }))}
        />
      );
      break;

    case 'credits':
      if (!season || !plan) break;
      screen = (
        <CreditsScreen
          {...chrome}
          credits={buildCredits(season, plan.branch, CONTENT.scenes)}
          hostLine={state.host ? hostLine(season, plan, CONTENT.scenes) : null}
          onNewSeason={primary(() => send({ type: 'NEW_SEASON' }))}
        />
      );
      break;
  }

  return (
    <main className="oap-root" data-phase={phase.name}>
      <div className="oap-phone">{screen}</div>
      {/* 가로로 돌린 낮은 화면에서만 보인다(onair.css). 세로 전용 게임이라 안내 한 줄만 */}
      <p className="oap-rotate" aria-hidden>
        {COPY.rotate}
      </p>
    </main>
  );
}
