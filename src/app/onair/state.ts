/**
 * /onair 상태 기계 — 화면 단계(phase), 액션, reducer. 4판(2026-12-16): 편집 책상 · 장비 해금 · 재편집.
 *
 * 흐름 (한 시즌 = 2주 × 월·수·금 = 6편)
 *  title → arrive(방송국 앞 컷) → idcard(사원증) → brief(편집실·국장 컷) → schedule(편성표)
 *  → tape(오늘의 원본 컷 + 이번 편의 주문) → edit(편집 책상: 8장 중 3장을 골라 올리고 "방송 내보내기") → air(방송) → result(시청률·국장 한마디·방송 뒤 문자)
 *  → [월·수] schedule 로 / [금] review(주간 시청률 회의: 목표 달성 여부와 발령) → [1주차] schedule / [2주차] finale(마지막 밤 컷 → 화면 꺼짐)
 *  재편집: review 에서 목표 미달이고 그 주 재편집을 안 썼으면 RETRY_WEEK → 가장 낮은 편으로 tape → edit → air → result → review(같은 주, 새 숫자)
 *  → screening(미방송분 상영) → prompt(한 줄) → pick(골라 넣기) → credits(크레딧)
 *
 * 규칙
 *  - reducer 는 순수 함수다. 난수(씨앗)·시계(발급일)·저장(localStorage)·소리·타이머를 안에서 쓰지 않는다.
 *    씨앗과 발급일은 액션에 실어 오고(ISSUE), 저장은 OnairApp 의 effect 가 season 변화를 보고 한다.
 *  - 화면 사이 이동은 오직 이 reducer 로(주소는 /onair 하나).
 *  - 편집 초안(edit)은 저장하지 않는다. 시즌(season)만 저장한다. 편집 도중 나가면 그 편은 처음부터.
 *  - 현재 phase 에서 말이 안 되는 액션은 상태를 그대로 돌려준다(throw 금지).
 *  - feedback 은 "방금 일어난 일" 신호다. 화면이 seq 변화를 보고 소리·움직임·안내를 낸다.
 */
import { CONTENT } from '@/lib/onair/content';
import {
  canOpenProgram,
  checkAge,
  checkNickname,
  finishEpisode,
  isReady,
  newDraft,
  newSeason,
  nextOrdinal,
  placeClip,
  planEnding,
  removeClip,
  replaceClip,
  resumePointOf,
  retryTarget,
  reviewDue,
  scoreEpisode,
  seasonComplete,
  setBait,
  swapSlots,
  togglePick,
  toolLevelOf,
} from '@/lib/onair';
import type { ContentBundle, DayId, EditDraft, EditEvent, EditStep, EpisodeOrdinal, EpisodeScore, LoadResult, PickEvent, SceneId, Season, SlotIndex } from '@/lib/onair/types';

/** 화면 단계 */
export type Phase =
  /** 서버 렌더·저장 읽기 전(빈 화면, 깜빡임 방지) */
  | { name: 'boot' }
  /** 타이틀. 저장된 시즌이 있으면 "이어 하기"가 함께 보인다(season 유무로 판단) */
  | { name: 'title' }
  /** 첫 출근 컷(content.story.arrive) */
  | { name: 'arrive' }
  /** 사원증. form = 입력 / issued = 발급 직후 카드 */
  | { name: 'idcard'; mode: 'form' | 'issued' }
  /** 편집실·국장 컷(content.story.brief) */
  | { name: 'brief' }
  /** 편성표 */
  | { name: 'schedule' }
  /** 오늘의 원본 컷(테이프). edit 초안이 반드시 있음(재편집이면 edit.retry) */
  | { name: 'tape' }
  /** 편집 책상 */
  | { name: 'edit' }
  /** 방송(score 계산됨) */
  | { name: 'air' }
  /** 편 결과(방금 끝난 편 = season.episodes[state.lastAired] — 재편집이면 마지막 편이 아닐 수 있다) */
  | { name: 'result' }
  /** 주간 시청률 회의(그 주 세 편이 끝난 뒤 한 번). 보는 주는 reviewDue(season) */
  | { name: 'review' }
  /** 마지막 밤 컷(content.story.finale) → 화면 꺼짐. 건너뛸 수 없다 */
  | { name: 'finale' }
  /** 미방송분 상영(+ 아직 오지 않은 장면) */
  | { name: 'screening' }
  /** 한 줄 */
  | { name: 'prompt' }
  /** 골라 넣기 */
  | { name: 'pick' }
  /** 크레딧 */
  | { name: 'credits' };

export type PhaseName = Phase['name'];

export interface Feedback {
  seq: number;
  event: EditEvent | { type: 'pick'; result: PickEvent };
}

export interface AppState {
  phase: Phase;
  season: Season | null;
  /** 편집 중인 초안(tape·edit·air 동안) */
  edit: EditDraft | null;
  /** 방송 중인 편의 점수(START_AIR 때 계산) */
  score: EpisodeScore | null;
  /** 방금 방송한 편의 ordinal(결과 화면이 보여 줄 기록). AIR_DONE 때 정해진다 */
  lastAired: EpisodeOrdinal | null;
  /** 골라 넣기에서 고르는 중 */
  picks: readonly SceneId[];
  /** 사원증 입력칸 미리 채움(깨진 저장에서 읽은 값, "새 시즌" 때 이전 값) */
  prefill: { age: number | null; nickname: string | null };
  /** 타이틀에 한 번 "이어 하던 방송을 읽지 못했어요. 새로 시작해요." */
  corruptNotice: boolean;
  /** false 면 편성표 위에 한 번 "이 브라우저에서는 나갔다 오면 처음부터 시작해요" */
  persistent: boolean;
  storageNoticeDismissed: boolean;
  sound: boolean;
  /** 주소에 ?host=1 (진행자 기록 줄) */
  host: boolean;
  feedback: Feedback | null;
}

export type Action =
  /** 마운트 뒤 저장 읽기 결과 */
  | { type: 'BOOT'; load: LoadResult; persistent: boolean; sound: boolean; host: boolean }
  /** 타이틀 "첫 출근하기"(저장 없음) 또는 "새로 시작"(확인 뒤) → 시즌을 지우고 첫 출근 컷으로 */
  | { type: 'START_NEW' }
  /** 타이틀 "이어 하기" → resumePointOf */
  | { type: 'RESUME' }
  /** 첫 출근 컷 끝(또는 건너뛰기) → 사원증 */
  | { type: 'ARRIVE_DONE' }
  /** 사원증 "사원증 받기". seed·issuedOn 은 핸들러에서 randomSeed()·기기 날짜로 만들어 실어 온다 */
  | { type: 'ISSUE'; age: number; nickname: string; seed: number; issuedOn: string }
  /** 사원증 발급 카드 "편집실로" → 편집실·국장 컷 */
  | { type: 'IDCARD_DONE' }
  /** 편집실·국장 컷 끝(또는 건너뛰기) → 편성표 */
  | { type: 'BRIEF_DONE' }
  | { type: 'DISMISS_STORAGE_NOTICE' }
  /** 저장(saveSeason)이 실패함(용량 초과 등) → persistent false, 편성표 안내를 다시 띄운다 */
  | { type: 'STORAGE_FAILED' }
  /** 편성표에서 편(테이프)을 고름 → 오늘의 원본 컷. 초안을 새로 만든다(주문은 시즌 씨앗으로 정해진다) */
  | { type: 'OPEN_PROGRAM'; day: DayId }
  /** 오늘의 원본 컷 끝 → 편집 */
  | { type: 'TAPE_DONE' }
  /** 편집·테이프 컷에서 ← (확인은 화면이 받는다) → 편성표(재편집 중이면 회의). 초안은 버린다 */
  | { type: 'BACK_TO_SCHEDULE' }
  /** 편집 책상 조작 */
  | { type: 'PLACE'; id: SceneId }
  | { type: 'REMOVE'; id: SceneId }
  | { type: 'REPLACE'; slot: SlotIndex; id: SceneId }
  | { type: 'SWAP'; a: SlotIndex; b: SlotIndex }
  | { type: 'BAIT'; slot: SlotIndex; on: boolean }
  /** "방송 내보내기"(세 칸이 다 찼을 때만) → 점수 계산 → 방송 */
  | { type: 'START_AIR' }
  /** 주간 회의 "재편집"(목표 미달·그 주 미사용일 때만) → 가장 낮은 편의 재편집 초안으로 테이프 컷 */
  | { type: 'RETRY_WEEK' }
  /** 방송 끝 → 편 기록(이때 저장) → 결과 */
  | { type: 'AIR_DONE' }
  /** 결과 "퇴근하기" → 그 주 세 편이 끝났으면 주간 회의, 아니면 편성표 */
  | { type: 'RESULT_DONE' }
  /** 주간 회의 끝 → reviewsSeen +1(저장) → 6편을 다 했으면 마지막 밤, 아니면 편성표(다음 주) */
  | { type: 'REVIEW_DONE' }
  /** 마지막 밤 컷과 화면 꺼짐이 끝남 → 상영 */
  | { type: 'FINALE_DONE' }
  /** 상영 끝 → screeningSeen true(저장) → 한 줄 */
  | { type: 'SCREENING_DONE' }
  /** 한 줄 화면의 버튼 → 골라 넣기 */
  | { type: 'PROMPT_DONE' }
  | { type: 'TOGGLE_PICK'; sceneId: SceneId }
  /** 골라 넣기 "크레딧 만들기"(또는 고를 장면이 없을 때 "그대로 크레딧 보기") → season.picks(저장) → 크레딧 */
  | { type: 'MAKE_CREDITS' }
  /** 크레딧 "새 시즌 시작" → 시즌을 지우고 타이틀로(나이·별명은 prefill 로) */
  | { type: 'NEW_SEASON' }
  | { type: 'TOGGLE_SOUND' };

export const initialState: AppState = {
  phase: { name: 'boot' },
  season: null,
  edit: null,
  score: null,
  lastAired: null,
  picks: [],
  prefill: { age: null, nickname: null },
  corruptNotice: false,
  persistent: true,
  storageNoticeDismissed: false,
  sound: true,
  host: false,
  feedback: null,
};

/** seq 는 판 전체에서 늘어나기만 한다(화면이 "처음 보는 신호"를 seq 로 가린다) */
const withFeedback = (state: AppState, event: Feedback['event']): Feedback => ({ seq: (state.feedback?.seq ?? 0) + 1, event });

/** 편집 조작 하나를 상태에 반영한다. 아무 일도 없었으면(noop) 상태를 그대로 돌려준다 */
function applyEdit(state: AppState, step: EditStep): AppState {
  if (step.event.type === 'noop') return step.draft === state.edit ? state : { ...state, edit: step.draft };
  return { ...state, edit: step.draft, feedback: withFeedback(state, step.event) };
}

/** 시즌을 지우되 나이·별명은 다음 사원증 입력칸에 남긴다 */
function cleared(state: AppState): AppState {
  const prefill = state.season ? { age: state.season.age, nickname: state.season.nickname } : state.prefill;
  return { ...state, season: null, edit: null, score: null, lastAired: null, picks: [], prefill, corruptNotice: false };
}

/**
 * 상태 전이. 장면 자료는 content 로 받는다(테스트는 직접 만든 묶음을 넣는다).
 */
export function createReducer(content: ContentBundle): (state: AppState, action: Action) => AppState {
  const scenes = content.scenes;
  return function reducer(state: AppState, action: Action): AppState {
    const { phase, season, edit } = state;

    switch (action.type) {
      case 'BOOT': {
        if (phase.name !== 'boot') return state;
        const base: AppState = { ...state, persistent: action.persistent, sound: action.sound, host: action.host };
        if (action.load.kind === 'ok') return { ...base, season: action.load.season, phase: { name: 'title' } };
        if (action.load.kind === 'corrupt') return { ...base, prefill: action.load.prefill, corruptNotice: true, phase: { name: 'title' } };
        return { ...base, phase: { name: 'title' } };
      }

      case 'START_NEW':
        if (phase.name !== 'title') return state;
        return { ...cleared(state), phase: { name: 'arrive' } };

      case 'RESUME': {
        if (phase.name !== 'title' || !season) return state;
        const at = resumePointOf(season);
        const base = { ...state, edit: null, score: null, lastAired: null, corruptNotice: false };
        if (at === 'schedule') return { ...base, phase: { name: 'schedule' } };
        if (at === 'review') return { ...base, phase: { name: 'review' } };
        if (at === 'finale') return { ...base, phase: { name: 'finale' } };
        if (at === 'prompt') return { ...base, picks: [], phase: { name: 'prompt' } };
        return { ...base, picks: season.picks ?? [], phase: { name: 'credits' } };
      }

      case 'ARRIVE_DONE':
        if (phase.name !== 'arrive') return state;
        return { ...state, phase: { name: 'idcard', mode: 'form' } };

      case 'ISSUE': {
        if (phase.name !== 'idcard' || phase.mode !== 'form') return state;
        const age = checkAge(String(action.age));
        const nick = checkNickname(action.nickname);
        if (!age.ok || !nick.ok) return state;
        return {
          ...state,
          season: newSeason({ age: age.age, nickname: nick.nickname, seed: action.seed, issuedOn: action.issuedOn, version: content.version }, content),
          edit: null,
          score: null,
          picks: [],
          corruptNotice: false,
          phase: { name: 'idcard', mode: 'issued' },
        };
      }

      case 'IDCARD_DONE':
        if (phase.name !== 'idcard' || phase.mode !== 'issued' || !season) return state;
        return { ...state, phase: { name: 'brief' } };

      case 'BRIEF_DONE':
        if (phase.name !== 'brief' || !season) return state;
        return { ...state, phase: { name: 'schedule' } };

      case 'STORAGE_FAILED':
        if (!state.persistent) return state;
        return { ...state, persistent: false, storageNoticeDismissed: false };

      case 'DISMISS_STORAGE_NOTICE':
        return state.storageNoticeDismissed ? state : { ...state, storageNoticeDismissed: true };

      case 'OPEN_PROGRAM': {
        if (phase.name !== 'schedule' || !season || !canOpenProgram(season, action.day)) return state;
        // 주간 회의를 봐야 하는 동안에는 다음 편을 열 수 없다
        if (reviewDue(season) !== null) return state;
        const ordinal = nextOrdinal(season);
        if (ordinal === null) return state;
        return { ...state, edit: newDraft(content, action.day, ordinal, season.seed, { tools: toolLevelOf(season) }), score: null, phase: { name: 'tape' } };
      }

      case 'RETRY_WEEK': {
        if (phase.name !== 'review' || !season) return state;
        const week = reviewDue(season);
        const target = week === null ? null : retryTarget(season, week);
        if (!target) return state;
        const draft = newDraft(content, target.day, target.ordinal, season.seed, { tools: toolLevelOf(season), retry: true });
        return { ...state, edit: draft, score: null, phase: { name: 'tape' } };
      }

      case 'TAPE_DONE':
        if (phase.name !== 'tape' || !edit) return state;
        return { ...state, phase: { name: 'edit' } };

      case 'BACK_TO_SCHEDULE':
        if ((phase.name !== 'edit' && phase.name !== 'tape') || !season) return state;
        // 재편집 중이면 회의로 돌아간다(시즌은 그대로 — 재편집을 안 쓴 상태)
        if (edit?.retry && reviewDue(season) !== null) return { ...state, edit: null, score: null, phase: { name: 'review' } };
        return { ...state, edit: null, score: null, phase: { name: 'schedule' } };

      case 'PLACE':
        if (phase.name !== 'edit' || !edit) return state;
        return applyEdit(state, placeClip(edit, action.id));
      case 'REMOVE':
        if (phase.name !== 'edit' || !edit) return state;
        return applyEdit(state, removeClip(edit, action.id));
      case 'REPLACE':
        if (phase.name !== 'edit' || !edit) return state;
        return applyEdit(state, replaceClip(edit, action.slot, action.id));
      case 'SWAP':
        if (phase.name !== 'edit' || !edit) return state;
        return applyEdit(state, swapSlots(edit, action.a, action.b));
      case 'BAIT':
        if (phase.name !== 'edit' || !edit) return state;
        return applyEdit(state, setBait(edit, action.slot, action.on));

      case 'START_AIR': {
        if (phase.name !== 'edit' || !edit || !season || !isReady(edit)) return state;
        return { ...state, score: scoreEpisode(edit, scenes, season.seed, edit.retry ? 1 : 0), phase: { name: 'air' } };
      }

      case 'AIR_DONE': {
        if (phase.name !== 'air' || !season || !edit || !state.score) return state;
        // 이 순간에만 편을 기록한다(재편집이면 그 편의 기록을 바꾼다). 올리지 않은 5장이 미방송분이 된다
        const next = finishEpisode(season, edit, state.score);
        const lastAired = next === season ? (season.episodes.length > 0 ? ((season.episodes.length - 1) as EpisodeOrdinal) : null) : edit.ordinal;
        return { ...state, season: next, edit: null, score: null, lastAired, phase: { name: 'result' } };
      }

      case 'RESULT_DONE':
        if (phase.name !== 'result' || !season) return state;
        if (reviewDue(season) !== null) return { ...state, phase: { name: 'review' } };
        return { ...state, phase: seasonComplete(season) ? { name: 'finale' } : { name: 'schedule' } };

      case 'REVIEW_DONE': {
        if (phase.name !== 'review' || !season || reviewDue(season) === null) return state;
        const next: Season = { ...season, reviewsSeen: season.reviewsSeen + 1 };
        return { ...state, season: next, phase: seasonComplete(next) ? { name: 'finale' } : { name: 'schedule' } };
      }

      case 'FINALE_DONE':
        if (phase.name !== 'finale' || !season) return state;
        return { ...state, phase: { name: 'screening' } };

      case 'SCREENING_DONE':
        if (phase.name !== 'screening' || !season) return state;
        return { ...state, season: { ...season, screeningSeen: true }, picks: [], phase: { name: 'prompt' } };

      case 'PROMPT_DONE':
        if (phase.name !== 'prompt') return state;
        return { ...state, phase: { name: 'pick' } };

      case 'TOGGLE_PICK': {
        if (phase.name !== 'pick' || !season) return state;
        const plan = planEnding(season, content);
        const r = togglePick(state.picks, action.sceneId, plan.selectable);
        return { ...state, picks: r.picks, feedback: withFeedback(state, { type: 'pick', result: r.event }) };
      }

      case 'MAKE_CREDITS': {
        if (phase.name !== 'pick' || !season) return state;
        const plan = planEnding(season, content);
        if (state.picks.length === 0 && plan.selectable.length > 0) return state;
        return { ...state, season: { ...season, picks: state.picks.slice() }, phase: { name: 'credits' } };
      }

      case 'NEW_SEASON':
        if (phase.name !== 'credits') return state;
        return { ...cleared(state), phase: { name: 'title' } };

      case 'TOGGLE_SOUND':
        return { ...state, sound: !state.sound };

      default:
        return state;
    }
  };
}

/** 실제 앱이 쓰는 reducer(진짜 콘텐츠) */
export const reducer: (state: AppState, action: Action) => AppState = createReducer(CONTENT);
