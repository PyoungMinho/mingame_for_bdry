/**
 * 화면 props 약속(고정). OnairApp 이 이 모양대로 넘긴다 — 화면을 만드는 사람은 이 파일을 고치지 않는다.
 * 바꿔야 하면 바꾸지 말고 보고에 적는다(두 사람이 동시에 이 약속에 기대어 화면을 만든다).
 *
 * 공통 규칙
 *  - 화면은 reducer·저장·엔진을 직접 부르지 않는다. props 로 받은 값만 그리고, 콜백만 부른다.
 *  - 장면의 종류(자극/작은)는 화면에 오지 않는다(SceneView 에 없음). 색·모양·아이콘으로 장면을 구별하지 않는다.
 *  - 고정 문구는 ../copy 의 COPY 에서. 그림은 ../art 의 <SceneArt id=… />.
 *  - 소리는 OnairApp 이 낸다(화면은 내지 않는다). 예외 없음.
 */
import type { AirCut, Branch, CreditsModel, EditDraft, PlayBand, ProgramRowModel, SceneId, SceneView, Season, SlotIndex, StoryCut } from '@/lib/onair/types';
import type { Feedback } from '../state';

/** 모든 화면이 받는 공통 props */
export interface ScreenChrome {
  soundOn: boolean;
  onToggleSound: () => void;
  /** useReducedMotion() 값. true 면 시간으로 흐르는 연출을 즉시 끝난 상태로 보여 준다 */
  reducedMotion: boolean;
}

/* ───────────── 본편: 타이틀 ~ 결과 ───────────── */

export interface TitleScreenProps extends ScreenChrome {
  /** 저장된 시즌이 있다 → "이어 하기"(주 버튼) + "새로 시작"(확인 시트 뒤 onStart) */
  hasSave: boolean;
  /** 저장 요약 한 줄. 예) "화요일 · 1편 방송함". 저장이 없으면 null */
  saveSummary: string | null;
  /** 깨진 저장을 지웠다는 안내를 보여 줄까 */
  corruptNotice: boolean;
  /** "첫 출근하기" 또는 (확인 뒤) "새로 시작" */
  onStart: () => void;
  onResume: () => void;
}

/** 이야기 컷 화면에 넘기는 컷. artText 는 그림 안 글자(tape 의 이름표) */
export interface StoryCutView extends StoryCut {
  artText?: string;
}

export interface StoryScreenProps extends ScreenChrome {
  /**
   * intro: 첫 출근·편집실 컷(건너뛰기 있음) / tape: 오늘의 원본 한 컷(← 있음)
   * finale: 마지막 밤 — 건너뛰기·← 없음. 마지막 줄 뒤 탭하면 화면이 천천히 꺼지고(약 2.2초, 움직임 줄이기면 즉시) onDone
   */
  variant: 'intro' | 'tape' | 'finale';
  cuts: readonly StoryCutView[];
  /** 마지막 컷의 마지막 줄 뒤에 보이는 안내. 예) "화면을 눌러 편집 시작". finale 는 빈 문자열(안내 없음) */
  lastHint: string;
  /** tape 에서만: ← 편성표로 */
  onBack?: () => void;
  onDone: () => void;
}

export interface IdCardScreenProps extends ScreenChrome {
  mode: 'form' | 'issued';
  /** issued 일 때 방금 만든 시즌(나이·별명·발급일) */
  season: Season | null;
  prefill: { age: number | null; nickname: string | null };
  /** 입력이 올바를 때만 부른다(검사는 @/lib/onair 의 checkAge·checkNickname) */
  onIssue: (input: { age: number; nickname: string }) => void;
  /** issued 카드의 "편집실로" */
  onDone: () => void;
}

export interface ScheduleScreenProps extends ScreenChrome {
  /** 오늘 요일. "월요일" | "화요일" | "수요일" */
  weekday: string;
  /** 테이프 3개(나이 오름차순). status: open(고를 수 있음) · locked(첫 편을 마치면 열림) · done(방송 완료, 시청률) */
  rows: readonly ProgramRowModel[];
  /** 첫 편 전에만 보이는 국장 한마디("신입, 첫 편은 자네 또래 프로 맡아."), 아니면 null */
  chiefFirst: string | null;
  doneCount: number;
  /** 저장소를 못 쓰는 브라우저 안내(닫을 수 있음) */
  storageNotice: boolean;
  onOpen: (band: PlayBand) => void;
  onDismissNotice: () => void;
}

export interface EditScreenProps extends ScreenChrome {
  /**
   * 편집 초안(진실은 여기 하나). cursor = 지금 장면 번호, slots = 방송 칸 3개, chief = 국장 카톡 상태.
   * cursor === scenes.length 이면 하루가 끝난 것 — 이때 화면은 조작을 닫고 기다린다(OnairApp 이 잠시 뒤 방송으로 넘긴다).
   */
  draft: EditDraft;
  views: ReadonlyMap<SceneId, SceneView>;
  programTitle: string;
  /** "김대리의 하루" */
  tapeLabel: string;
  /** 이번 편의 국장 카톡 글. draft.chief === 'showing' 일 때 카톡 창을 띄운다(뒤 화면은 조작 불가) */
  chiefMemo: string;
  /** 지금 "넘긴다"가 되는가(안 되면 꺼진 모양 — 눌러도 onPass 는 불러도 된다, 'mustKeep' 신호가 돌아온다) */
  canPass: boolean;
  /**
   * 방금 일어난 일(seq 가 바뀔 때 한 번만 반응):
   *  kept·swapped·chiefApplied → 장면 그림이 그 칸(slot)으로 날아가 꽂힘 / passed → 장면이 옆으로 빠짐
   *  full → "어느 장면과 바꿀까요?" 모드(칸을 눌러 onSwapInto, 취소 가능) / mustKeep → 안내 한 줄
   */
  feedback: Feedback | null;
  onKeep: () => void;
  onPass: () => void;
  onSwapInto: (slot: SlotIndex) => void;
  onChiefAccept: () => void;
  onChiefIgnore: () => void;
  /** ← (확인 시트 "이 편의 편집이 처음으로 돌아가요" 뒤에 부른다) */
  onBack: () => void;
}

export interface AirScreenProps extends ScreenChrome {
  programTitle: string;
  /** 방송 컷 3개(하루 순서). ratingTenths 는 누적 시청률(0.1% 단위) — 0.0에서 시작해 컷마다 굴러 올라간다 */
  cuts: readonly AirCut[];
  /** 세 컷이 다 나가면 한 번 */
  onDone: () => void;
}

export interface ResultScreenProps extends ScreenChrome {
  weekday: string;
  programTitle: string;
  tapeLabel: string;
  ratingTenths: number;
  chiefLine: string;
  /** 방송된 장면 3장(하루 순서) */
  aired: readonly SceneView[];
  /**
   * 이번 주의 마지막 편인가. true 면 "퇴근하기" 뒤 ON AIR 불이 꺼지고 화면이 천천히 어두워진 다음 onLeave
   * (이어서 마지막 밤 컷이 나온다). false 면 짧게 어두워지고 onLeave.
   */
  last: boolean;
  onLeave: () => void;
}

/* ───────────── 엔딩: 상영 ~ 크레딧 ───────────── */

/** 상영·골라 넣기에 나오는 장면 한 장. guest = 그 하루의 주인("김대리") */
export interface SceneItem {
  view: SceneView;
  guest: string;
}

export interface ScreeningPart {
  /** "미방송분" | "아직 오지 않은 장면" */
  caption: string;
  items: readonly SceneItem[];
}

export interface ScreeningScreenProps extends ScreenChrome {
  /** 1부(미방송분) + 있으면 2부(아직 오지 않은 장면). items 가 빈 부는 오지 않는다. parts 가 비면 곧바로 onDone */
  parts: readonly ScreeningPart[];
  /** 첫 자막이 사라지고 첫 장면이 나올 때 한 번(음악 시작) */
  onMusicStart: () => void;
  /** 마지막 장면까지 다 본 뒤 한 번 */
  onDone: () => void;
}

export interface PromptScreenProps extends ScreenChrome {
  branch: Branch;
  /** 방송분 갈래에서만 먼저 뜨는 국장 말풍선 */
  chiefAired: string;
  /** 버튼이 나타난 뒤 눌렀을 때만 */
  onNext: () => void;
}

export interface PickScreenProps extends ScreenChrome {
  branch: Branch;
  /** 고를 수 있는 장면(상영 순서) */
  items: readonly SceneItem[];
  /** 기본 갈래에서만: "아직 오지 않은 장면 N장"(고를 수 없음). 0이면 안 보임 */
  upcomingCount: number;
  picks: readonly SceneId[];
  /** { type: 'pick', result: 'limit' } 이면 "3장까지 고를 수 있어요" */
  feedback: Feedback | null;
  onToggle: (sceneId: SceneId) => void;
  onMake: () => void;
}

export interface CreditsScreenProps extends ScreenChrome {
  credits: CreditsModel;
  /** ?host=1 일 때만 진행자 기록 줄, 아니면 null */
  hostLine: string | null;
  onNewSeason: () => void;
}
