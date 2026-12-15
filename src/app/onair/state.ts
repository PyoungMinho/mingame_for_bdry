/**
 * /onair 상태 기계 — 화면 단계(phase), 액션, reducer. 2판(2026-12-15).
 *
 * 흐름
 *  title → arrive(방송국 앞 컷) → idcard(사원증) → brief(편집실·국장 컷) → schedule(편성표)
 *  → tape(오늘의 원본 컷) → edit(하루 8장면 편집) → air(방송) → result(시청률·국장 한마디)
 *  → [1·2번째 편] schedule 로 / [3번째 편] finale(마지막 밤 컷 → 화면 꺼짐)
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
  acceptChief,
  canOpenProgram,
  checkAge,
  checkNickname,
  finishEpisode,
  ignoreChief,
  isReady,
  keepScene,
  newDraft,
  newSeason,
  nextOrdinal,
  passScene,
  planEnding,
  resumePointOf,
  scoreEpisode,
  seasonComplete,
  swapInto,
  togglePick,
} from '@/lib/onair';
import type { ContentBundle, EditDraft, EditEvent, EditStep, EpisodeScore, LoadResult, PickEvent, PlayBand, SceneId, Season, SlotIndex } from '@/lib/onair/types';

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
  /** 오늘의 원본 컷(테이프). edit 초안이 반드시 있음 */
  | { name: 'tape' }
  /** 편집 */
  | { name: 'edit' }
  /** 방송(score 계산됨) */
  | { name: 'air' }
  /** 편 결과(방금 끝난 편 = season.episodes 의 마지막) */
  | { name: 'result' }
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
  /** 편성표에서 편(테이프)을 고름 → 오늘의 원본 컷. 초안을 새로 만든다 */
  | { type: 'OPEN_PROGRAM'; band: PlayBand }
  /** 오늘의 원본 컷 끝 → 편집 */
  | { type: 'TAPE_DONE' }
  /** 편집·테이프 컷에서 ← (확인은 화면이 받는다) → 편성표. 초안은 버린다 */
  | { type: 'BACK_TO_SCHEDULE' }
  /** 편집 조작 */
  | { type: 'KEEP' }
  | { type: 'PASS' }
  | { type: 'SWAP_INTO'; slot: SlotIndex }
  | { type: 'CHIEF_ACCEPT' }
  | { type: 'CHIEF_IGNORE' }
  /** 편집 끝(여덟 번째 장면까지 정했고 칸이 다 참) → 점수 계산 → 방송 */
  | { type: 'START_AIR' }
  /** 방송 끝 → 편 기록(이때 저장) → 결과 */
  | { type: 'AIR_DONE' }
  /** 결과 "퇴근하기" → 3편을 다 했으면 마지막 밤, 아니면 편성표 */
  | { type: 'RESULT_DONE' }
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
  return { ...state, season: null, edit: null, score: null, picks: [], prefill, corruptNotice: false };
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
        const base = { ...state, edit: null, score: null, corruptNotice: false };
        if (at === 'schedule') return { ...base, phase: { name: 'schedule' } };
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
          season: newSeason({ age: age.age, nickname: nick.nickname, seed: action.seed, issuedOn: action.issuedOn, version: content.version }),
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
        if (phase.name !== 'schedule' || !season || !canOpenProgram(season, action.band)) return state;
        const ordinal = nextOrdinal(season);
        if (ordinal === null) return state;
        return { ...state, edit: newDraft(scenes, action.band, ordinal), score: null, phase: { name: 'tape' } };
      }

      case 'TAPE_DONE':
        if (phase.name !== 'tape' || !edit) return state;
        return { ...state, phase: { name: 'edit' } };

      case 'BACK_TO_SCHEDULE':
        if ((phase.name !== 'edit' && phase.name !== 'tape') || !season) return state;
        // 하루가 끝나 방송을 기다리는 동안은 나갈 수 없다(다 만든 편집을 버리지 않는다)
        if (phase.name === 'edit' && edit && isReady(edit)) return state;
        return { ...state, edit: null, score: null, phase: { name: 'schedule' } };

      case 'KEEP':
        if (phase.name !== 'edit' || !edit) return state;
        return applyEdit(state, keepScene(edit));
      case 'PASS':
        if (phase.name !== 'edit' || !edit) return state;
        return applyEdit(state, passScene(edit));
      case 'SWAP_INTO':
        if (phase.name !== 'edit' || !edit) return state;
        return applyEdit(state, swapInto(edit, action.slot));
      case 'CHIEF_ACCEPT':
        if (phase.name !== 'edit' || !edit) return state;
        return applyEdit(state, acceptChief(edit, scenes));
      case 'CHIEF_IGNORE':
        if (phase.name !== 'edit' || !edit) return state;
        return applyEdit(state, ignoreChief(edit));

      case 'START_AIR': {
        if (phase.name !== 'edit' || !edit || !season || !isReady(edit)) return state;
        return { ...state, score: scoreEpisode(edit, scenes, season.seed), phase: { name: 'air' } };
      }

      case 'AIR_DONE': {
        if (phase.name !== 'air' || !season || !edit || !state.score) return state;
        // 이 순간에만 편을 기록한다. 넣지 않은 5장이 미방송분이 된다(결과 화면은 그 목록을 받지 않는다)
        return { ...state, season: finishEpisode(season, edit, state.score), edit: null, score: null, phase: { name: 'result' } };
      }

      case 'RESULT_DONE':
        if (phase.name !== 'result' || !season) return state;
        return { ...state, phase: seasonComplete(season) ? { name: 'finale' } : { name: 'schedule' } };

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
        const plan = planEnding(season, scenes);
        const r = togglePick(state.picks, action.sceneId, plan.selectable);
        return { ...state, picks: r.picks, feedback: withFeedback(state, { type: 'pick', result: r.event }) };
      }

      case 'MAKE_CREDITS': {
        if (phase.name !== 'pick' || !season) return state;
        const plan = planEnding(season, scenes);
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
