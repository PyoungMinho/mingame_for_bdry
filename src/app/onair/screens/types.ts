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
import type {
  AirCut,
  Branch,
  CreditsModel,
  DayId,
  ProgramRowModel,
  Rank,
  Reaction,
  ReasonBalloon,
  ReviewModel,
  SceneId,
  SceneView,
  Season,
  SlotIndex,
  StoryCut,
  WeekSummary,
} from '@/lib/onair/types';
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
  /**
   * tape 에서만: 이번 편에 붙은 주문. 마지막 줄 뒤 한 번 더 탭하면 쪽지(포스트잇 느낌)로 나타나고, 그다음 탭에 onDone.
   * 예) { from: "협찬사", text: "커피 협찬입니다. 커피 나오는 장면 꼭." }
   */
  order?: { from: string; text: string };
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
  /** 오늘. "1주차 월요일" … "2주차 금요일" */
  dayLabel: string;
  /**
   * 테이프 6개(나이 오름차순). status: open(고를 수 있음) · locked(첫 편을 마치면 열림) · done(방송 완료, 시청률).
   * 360×660 한 화면에 6개가 스크롤 없이 들어가야 한다(2열 × 3줄 권장).
   */
  rows: readonly ProgramRowModel[];
  /** 첫 편 전에만 보이는 국장 한마디("신입, 첫 편은 자네 또래 프로 맡아."), 아니면 null */
  chiefFirst: string | null;
  /**
   * 이번 주 목표. targetTenths = 목표 평균 시청률, ratings = 이번 주에 끝난 편들의 시청률, avgTenths = 지금 평균(없으면 null).
   * "이번 주 목표 평균 20.0% · 지금 23.4% (2/3편)"처럼 한 줄 + 막대(목표선이 보이게)로.
   */
  week: WeekSummary;
  /** 지금 직함(COPY.rank 로 글을 만든다) */
  rank: Rank;
  /**
   * 4판: 지금 쓸 수 있는 편집 장비 단계. 0 = 컷 고르기만 · 1 = + 순서 편집(세 번째 편부터) · 2 = + 자막기(다섯 번째 편부터).
   * 장비 세 개를 작은 칩 한 줄로 보여 준다(COPY.schedule.gear*): 열린 것은 또렷하게, 잠긴 것은 흐리게 + 자물쇠 + "3편째부터".
   * "할수록 할 수 있는 일이 늘어난다"가 편성표에서 먼저 보여야 한다.
   */
  tools: ToolLevel;
  /** 이번에 새로 열린 장비가 있을 때만: 기술팀 말풍선(국장 말풍선과 같은 자리·모양, 얼굴 대신 스패너 아이콘). chiefFirst 와 동시에 오지 않는다 */
  toolNotice: { from: string; text: string } | null;
  /** 저장소를 못 쓰는 브라우저 안내(닫을 수 있음) */
  storageNotice: boolean;
  onOpen: (day: DayId) => void;
  onDismissNotice: () => void;
}

/** 편집 장비 단계. 0 = 컷 고르기 · 1 = + 순서 편집 · 2 = + 자막기 */
export type ToolLevel = 0 | 1 | 2;

/** 편집 책상의 원본 클립 한 장(하루 8장, 하루 순서). 종류(자극/작은)는 오지 않는다 */
export interface DeskClip {
  id: SceneId;
  time: string;
  title: string;
  /** 담백한 자막(기본) */
  line: string;
  /** 낚시 자막(자막기가 열렸을 때만 화면에 쓴다) */
  bait: string;
  /** 타임라인 몇 번째 칸에 올라가 있나(0~2). 안 올라갔으면 null */
  slot: SlotIndex | null;
  /** 국장이 넣으라고 한 장면인가(국장 지시 딱지) */
  chief: boolean;
}

/** 타임라인 한 칸(방송 순서 왼쪽 → 오른쪽) */
export interface DeskSlot {
  clipId: SceneId | null;
  /** 이 칸에 낚시 자막을 달았나(자막기) */
  bait: boolean;
}

/** 방금 일어난 일(seq 가 바뀔 때 한 번만 반응). full = 칸이 다 찼는데 올리려 함 · locked = 아직 안 열린 장비를 씀 */
export interface DeskFeedback {
  seq: number;
  event: 'placed' | 'removed' | 'replaced' | 'swapped' | 'bait' | 'full' | 'locked';
  slot?: SlotIndex;
}

/**
 * 4판 편집 화면 = **편집 책상**. 한 장씩 넘기던 방식을 버렸다.
 * 하루 8장이 한꺼번에 펼쳐져 있고, 플레이어가 골라서 타임라인 세 칸에 올리고·빼고·바꾸고, 준비되면 "방송 내보내기"를 직접 누른다.
 *
 * 화면 구성(위 → 아래, 360×660 한 화면에 스크롤 없이):
 *  1. 머리줄: ← · 프로그램 제목/이름표 · 소리
 *  2. 요청 두 줄: 주문("협찬사 · 커피 장면 꼭 넣어 주세요" + 지킴/어김 표시) · 국장("국장 · {memo}" + 넣었으면 체크).
 *  3. **모니터**: 지금 고른 클립을 크게(그림 + 시각 + 제목 + 자막). 처음엔 첫 클립이 골라져 있다.
 *     모니터 아래(또는 안)에 그 클립의 주 버튼 하나: 안 올라간 클립이면 "올리기", 올라간 클립이면 "빼기",
 *     칸이 다 찼는데 안 올라간 클립이면 "바꿔 넣기" → 타임라인 칸을 눌러 onReplace(취소 가능).
 *     tools === 2 이고 고른 클립이 타임라인에 있으면 자막 고르기(담백 line / 낚시 bait 두 줄 중 하나, onBait).
 *  4. **원본 8장**(4열 × 2줄 작은 그림 + 시각). 누르면 모니터에 뜬다(선택은 화면 안의 상태). 올라간 클립은 칸 번호 배지,
 *     국장이 찍은 클립은 "국장" 딱지. 종류를 색·모양으로 구별하지 않는다.
 *  5. **타임라인 세 칸**(방송 순서). 찬 칸을 누르면 그 클립이 모니터에 뜬다.
 *     tools >= 1 이면 칸 사이에 "⇄" 버튼 두 개(1↔2, 2↔3 → onSwap). tools === 0 이면 순서는 시각순으로 자동 정렬되고
 *     "순서는 시간순으로 나가요" 한 줄(COPY.desk.orderLocked).
 *     tools === 2 이면 낚시 자막을 단 칸에 "낚시" 표시 + 타임라인 옆에 논란 위험(risk)을 퍼센트로.
 *  6. **"방송 내보내기"** 버튼: ready 일 때만 켜진다. 누르면 짧게(약 0.6초) 잠기는 연출 뒤 onAir 한 번.
 *
 * 조작은 전부 탭(끌어 놓기 없음). 터치 영역 44px 이상. 키보드로도 전부 된다.
 */
export interface EditScreenProps extends ScreenChrome {
  programTitle: string;
  /** "김대리의 하루" */
  tapeLabel: string;
  /** 원본 8장(하루 순서) */
  clips: readonly DeskClip[];
  /** 타임라인 세 칸(방송 순서) */
  timeline: readonly [DeskSlot, DeskSlot, DeskSlot];
  tools: ToolLevel;
  /** 이번 편에서 처음 쓰는 장비가 있으면 한 번 알려 준다(책상 위 안내 한 줄, 닫을 수 있음). COPY.desk.newToolOrder / newToolCaption */
  newTool: 'order' | 'caption' | null;
  /**
   * 이번 편의 주문. state: open(아직) · met(지금 타임라인이면 지킴 — 체크) · broken(금지 장면이 올라가 있음 — 경고).
   * 주문이 가리키는 장면이 어느 것인지는 알려 주지 않는다(플레이어가 글을 읽고 짐작한다).
   */
  order: { from: string; text: string; state: 'open' | 'met' | 'broken' };
  /** 국장 지시: memo = 카톡 글, kept = 국장이 찍은 클립(clips 의 chief)이 타임라인에 있나. 넣으면 시청률 +3 */
  chief: { memo: string; kept: boolean };
  /** 논란 위험(0~1). tools === 2 일 때만 숫자, 아니면 null. 낚시 자막 개수에 따라 오른다(0개면 0) */
  risk: number | null;
  /** 세 칸이 다 찼나 */
  ready: boolean;
  feedback: DeskFeedback | null;
  /** 빈 칸이 있으면 가장 앞 빈 칸에 올린다(없으면 'full' 신호가 돌아온다) */
  onPlace: (id: SceneId) => void;
  onRemove: (id: SceneId) => void;
  /** 그 칸의 클립을 빼고 id 를 올린다 */
  onReplace: (slot: SlotIndex, id: SceneId) => void;
  /** 두 칸의 순서를 바꾼다(tools >= 1) */
  onSwap: (a: SlotIndex, b: SlotIndex) => void;
  /** 그 칸의 자막을 낚시(true)/담백(false)으로(tools === 2) */
  onBait: (slot: SlotIndex, on: boolean) => void;
  /** "방송 내보내기" */
  onAir: () => void;
  /** ← (타임라인에 올린 게 있으면 확인 시트 "이 편의 편집이 처음으로 돌아가요" 뒤에, 비어 있으면 바로 부른다) */
  onBack: () => void;
}

export interface AirScreenProps extends ScreenChrome {
  programTitle: string;
  /**
   * 방송 컷 3개(**타임라인 순서** — 4판부터 하루 순서가 아닐 수 있다). ratingTenths 는 누적 시청률(0.1% 단위).
   *  cut.caption = 화면에 나갈 자막(낚시 자막을 달았으면 그 글), cut.bait = 낚시 자막인가(자막 옆에 작은 "낚시" 표시),
   *  cut.flow = 이 컷으로 넘어올 때 붙는 흐름 풍선("+1.5 흐름", 없으면 null — 컷의 이유 풍선보다 먼저/위에 잠깐 뜬다).
   */
  cuts: readonly AirCut[];
  /**
   * 세 컷 뒤의 마지막 박자들(1~2개, 하나에 약 1.8초): 주문 결과("+4 협찬사 만족" / "-6 심의 경고"),
   * 그리고 낚시 자막을 썼으면 그 결과("-8 과장 자막 논란" / "낚시 자막 무사 통과").
   * 박자마다 풍선이 뜨고 시청률이 그 박자의 ratingTenths 로 굴러간다. 마지막 컷의 그림은 그대로 둔다.
   */
  endBeats: readonly { balloon: ReasonBalloon; ratingTenths: number }[];
  /** 마지막 박자까지 나가면 한 번 */
  onDone: () => void;
}

export interface ResultScreenProps extends ScreenChrome {
  /** "1주차 수요일" */
  dayLabel: string;
  programTitle: string;
  tapeLabel: string;
  ratingTenths: number;
  chiefLine: string;
  /** 방송된 장면 3장(방송 순서) */
  aired: readonly SceneView[];
  /**
   * 시청률 아래 작은 줄들(0~3줄, 이 순서대로): 주문 · 흐름 · 자막.
   * 예) { label: '주문', good: true, text: '+4 협찬사 만족' } · { label: '흐름', good: true, text: '+3.0 점점 세게' } · { label: '자막', good: false, text: '-8 과장 자막 논란' }
   * good 이면 노란 점, 아니면 회색 점(지금 주문 줄과 같은 모양).
   */
  notes: readonly { label: string; good: boolean; text: string }[];
  /** 재편집본인가(주간 회의에서 "재편집"을 골라 다시 만든 편). true 면 프로그램 제목 옆에 작은 "재편집본" 표시 */
  retry: boolean;
  /**
   * 방송 뒤에 온 문자 한 통. 결과가 다 나온 뒤(약 1.6초) 휴대폰 알림처럼 위에서 내려온다(국장 카톡과 같은 모양, 버튼 없음).
   * 예) from "김대리 어머니", text "얘, 너 회사에서 무슨 일 있니. 밥은 먹고 다니니."
   */
  reaction: Reaction;
  /** "퇴근하기" → 짧게(약 0.5초) 어두워지고 onLeave. 화면이 뜬 뒤 0.5초 안의 탭은 받지 않는다 */
  onLeave: () => void;
}

export interface ReviewScreenProps extends ScreenChrome {
  /**
   * 주간 시청률 회의. rows = 그 주 세 편(요일·이름표·시청률), targetTenths = 목표 평균, avgTenths = 실제 평균, pass = 달성 여부,
   * chiefLine = 국장 말, rankBefore → rankAfter = 직함 변화, nextTargetTenths = 다음 주 목표(마지막 주면 null).
   */
  review: ReviewModel;
  /**
   * 마지막 주(2주차)인가. true 면 버튼("퇴근하기") 뒤 화면이 천천히 어두워지고(약 2.2초) onDone
   * — 이어서 마지막 밤 컷이 나온다. false 면 버튼("다음 주로") 뒤 짧게 어두워지고 onDone.
   */
  last: boolean;
  /**
   * 4판 재도전. 목표 미달이고 이번 주 재편집을 아직 안 썼을 때만 값이 온다(달성했거나 이미 썼으면 null).
   * 값이 오면 버튼이 둘: 주 버튼 "{tapeLabel} 재편집"(COPY.review.retry) → onRetry, 보조 버튼 "경위서 쓰고 넘어가기"(COPY.review.skip) → onDone.
   * tapeLabel·ratingTenths = 이번 주에서 가장 낮았던 편(다시 편집할 편). 버튼 위에 "재편집은 한 주에 한 번" 한 줄(COPY.review.retryNote).
   * 경위서(직함 줄 포함)는 넘어가기를 고른 뒤가 아니라 지금처럼 바로 보여 준다 — 재편집에 성공하면 회의가 새 숫자로 다시 열린다.
   */
  retry: { tapeLabel: string; ratingTenths: number } | null;
  /** 이번 주에 재편집한 편이 있으면 그 하루(막대 아래 이름표 옆에 작은 "재편집" 표시). 없으면 null */
  retried: DayId | null;
  onRetry: () => void;
  onDone: () => void;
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
