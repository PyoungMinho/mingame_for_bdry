/**
 * 오늘도 방송은 나갑니다 (/onair) — 모든 자료 모양 (팀 사이의 약속). 4판(2026-12-16).
 *
 * 4판에서 바뀐 것: 편집 책상(하루 8장을 펼쳐 놓고 골라 올림, 방송은 타임라인 순서), 장비 해금(순서 편집 → 자막기),
 * 흐름 보너스·낚시 자막·논란, 주간 목표 미달이면 한 주에 한 번 재편집.
 *
 * 3판에서 바뀐 것: 출연자 6명(하루 6개), 한 시즌 = 2주 × 3편 = 6편. 주마다 목표 시청률이 있고(넘기면 승진, 못 넘기면 경위서),
 * 편마다 주문(광고주·심의실 등)이 하나 붙으며, 방송 뒤에 출연자 쪽에서 문자가 온다. 나이대(band) 대신 **하루(day)** 가 단위다.
 *
 * 2판에서 바뀐 것: 한 편 = **한 사람의 하루**. 장면 8개가 아침부터 밤까지 순서대로 한 장씩 나오고,
 * 플레이어는 장면마다 넣을지 넘길지 정한다(칸 3개). 넣지 않은 5장이 그대로 미방송분이 된다.
 * 후보 6장 뽑기·같은 종류로 바꾸기·10초 시사 시각표는 없어졌다.
 *
 * 경계 규칙
 *  - 화면에 장면을 넘길 때는 `SceneView`(종류·점수가 빠진 모양)만 넘긴다. 겉모습이 정답 힌트가 되면 안 된다.
 *  - 이 파일에는 값(런타임 코드)을 두지 않는다. 타입만.
 */

/* ───────────── 나이대 · 장면 ───────────── */

/** 나이대 번호. 1=0~9세, 2=10~19세, 3=20~29세, 4=30~59세, 5=60세 이상 */
export type BandId = 1 | 2 | 3 | 4 | 5;

/** 지금 편성되는 나이대(10~19, 20~29, 30~59). 장면 ID 의 앞머리로만 쓴다 — 게임의 단위는 하루(DayId)다 */
export type PlayBand = 2 | 3 | 4;

/** 하루(= 출연자 한 사람). 나이 순: 하늘이 17 · 다은이 21 · 한솔 씨 26 · 김대리 34 · 정과장 43 · 이부장 55 */
export type DayId = 'haneul' | 'daeun' | 'hansol' | 'kim' | 'jung' | 'lee';

/**
 * 장면 ID. 형식 `b{나이대}-s{두 자리 순번}` 예) `b4-s05`. 한 하루는 이어진 8개 번호를 쓴다
 * (하늘이 b2-s01~08 · 한솔 씨 b3-s01~08 · 다은이 b3-s09~16 · 김대리 b4-s01~08 · 정과장 b4-s09~16 · 이부장 b4-s17~24).
 * 한 번 공개한 ID는 뜻을 바꾸지 않는다(저장된 시즌과 나중의 갤러리가 이 ID를 기억한다).
 */
export type SceneId = `b${BandId}-s${string}`;

/** 장면 종류. 화면 어디에도 드러나지 않는다(색·모양·아이콘·문구로 구별 금지) */
export type SceneKind = 'stim' | 'small';

/** 장면 한 장 */
export interface Scene {
  id: SceneId;
  band: BandId;
  /** 어느 하루의 장면인가 */
  day: DayId;
  kind: SceneKind;
  /** 장면의 시각 'HH:MM'. 화면 위 시계에 그대로 나온다. 하루의 순서는 배열 순서(=ID 순번)가 정한다(자정을 넘기면 '01:10') */
  time: string;
  /** 제목. 14자 이하(공백 포함), 띄어 쓴 한 낱말 7자 이하 */
  title: string;
  /** 감각 문장 한 줄. 14~22자(공백 포함) */
  line: string;
  /** 시청률 점수(정수, %p). 자극 8~12 · 작은 1~2 */
  points: number;
  /** 방송 중 시청률 풍선의 꼬리말(국장 말투). 12자 이하. 예) "지각 위기", "잔잔함" */
  cue: string;
  /** 방송에 나갈 때 화면에 박히는 자막(국장 말투). 26자 이하 */
  caption: string;
}

/** 화면에 넘기는 장면 모양. 종류·점수·꼬리말·자막을 일부러 뺐다 */
export interface SceneView {
  id: SceneId;
  day: DayId;
  time: string;
  title: string;
  line: string;
}

/* ───────────── 콘텐츠 묶음 ───────────── */

/**
 * 편마다 붙는 주문 하나(광고주·심의실·인사팀…). 편집 내내 화면에 붙어 있고, 방송 끝에 지켰는지에 따라 시청률이 오르내린다.
 *  need:   scenes 중 하나 이상을 방송에 넣어야 한다(지키면 +, 안 지키면 −)
 *  forbid: scenes 중 어느 것도 방송에 넣으면 안 된다(지키면 +, 어기면 −)
 * 점수는 constants.ORDER_DELTA_TENTHS.
 */
export type OrderKind = 'need' | 'forbid';

export interface Order {
  /** 예) 'kim-coffee'. 저장에 남는다 */
  id: string;
  /** 누가 보냈나. 예) "광고주", "심의실", "인사팀" (6자 이하) */
  from: string;
  /** 주문 글. 32자 이하(rules.orderTextMax). 예) "커피 나오는 장면 꼭 넣어 주세요." */
  text: string;
  kind: OrderKind;
  /** 이 주문이 가리키는 장면(그 하루의 장면이어야 한다) */
  scenes: readonly SceneId[];
  /** 방송 끝 풍선 글: 지켰을 때 / 못 지켰을 때. 예) "광고주 만족" / "광고 취소" (10자 이하) */
  met: string;
  missed: string;
}

/** 방송 뒤에 오는 문자 한 통 */
export interface Reaction {
  /** 보낸 사람. 예) "김대리 어머니" (10자 이하) */
  from: string;
  /** 40자 이하 */
  text: string;
}

/** 그 편의 출연자(하루의 주인). 얼굴은 그리지 않는다(뒷모습·손·소품) */
export interface DayMeta {
  id: DayId;
  band: PlayBand;
  /** 프로그램 제목(괄호 없이, 10자 이하). 예) "평일 생방송" */
  program: string;
  /** 호칭. 예) "김대리", "하늘이", "한솔 씨" */
  guest: string;
  guestAge: number;
  /** 플레이어 나이가 이 값 이상이면 이 하루는 "이미 지나온 나이"로 친다(미방송분 1부). 미만이면 "아직 오지 않은 장면" */
  fromAge: number;
  /** 편을 열 때 나오는 테이프 컷의 글(한 줄씩 차례로) */
  tape: readonly string[];
  /** 주문 후보 2개. 시즌 씨앗으로 하나가 골라진다(다시 하면 달라질 수 있다) */
  orders: readonly [Order, Order];
  /**
   * 방송 뒤 문자. 방송에 넣은 작은 장면 수로 고른다.
   *  none(0장): 사건만 나간 방송을 본 가족의 걱정 / some(1~2장): 본인의 반응 / all(3장): 한가해 보였다는 윗사람
   */
  reactions: { none: Reaction; some: Reaction; all: Reaction };
}

/** 이야기 컷에 쓰는 그림 이름(장면 그림 말고). 그림은 src/app/onair/art 가 그린다 */
export type StoryArt = 'station' | 'suite' | 'chief' | 'tape' | 'suite-night';

/** 이야기 컷 한 장: 그림 하나 + 한 줄씩 나오는 글 */
export interface StoryCut {
  art: StoryArt;
  lines: readonly string[];
  /** 말하는 사람이 있으면(국장) 이름표 */
  speaker?: string;
}

export interface StoryContent {
  /** 타이틀 → 첫 출근(방송국 앞). 이 컷 뒤에 사원증을 받는다 */
  arrive: readonly StoryCut[];
  /** 사원증 뒤 → 편집실·국장. 이 컷들 뒤에 편성표 */
  brief: readonly StoryCut[];
  /** 마지막 편(2주차 금요일)이 끝난 밤. 이 컷들 뒤에 화면이 꺼지고 미방송분이 나온다 */
  finale: readonly StoryCut[];
  /** 마지막 밤 첫 컷의 첫 줄 바로 뒤에 끼우는 한 줄 — 그 시즌의 마지막 직함에 따라(engine.finaleCuts). 설명하지 않고 사실만 */
  finaleByRank: Readonly<Record<Rank, string>>;
}

/** 국장 한마디(편 결과) 구간. 시청률이 minTenths 이상이면 이 구간. 배열은 minTenths 오름차순, 첫 항목은 0 */
export interface ChiefResultTier {
  minTenths: number;
  lines: readonly string[];
}

export interface ChiefContent {
  /** 편성표 첫 방문 카드. "신입, 첫 편은 자네 또래 프로 맡아." */
  first: string;
  /** 편집 도중 국장 카톡. **몇 번째 편인가**로 고른다(0~5) — 뒤로 갈수록 말이 안 되는 지시 */
  memos: readonly string[];
  /**
   * 주간 시청률 회의의 국장 말. pass·fail 은 [1주차, 2주차].
   * 2주차에서 지난주와 결과가 다르면 turn 을 쓴다(up = 미달→달성, down = 달성→미달) — 직함이 PD 로 남는 두 경우
   */
  review: { pass: readonly [string, string]; fail: readonly [string, string]; turn: { up: string; down: string } };
  /** 편 결과 한마디(시청률 구간별) */
  results: readonly ChiefResultTier[];
  /** 한마디를 못 고를 때 기본 문장 "수고했어." */
  resultFallback: string;
  /** 방송분 갈래 말풍선 "자네는 이미 볼 걸 다 보는구만." */
  branchAired: string;
}

/** 엔진·저장·화면이 받는 콘텐츠 전체. 진짜 묶음은 content/index.ts 의 CONTENT, 테스트는 직접 만든 묶음을 넘긴다 */
export interface ContentBundle {
  version: number;
  /** 하루마다 8장, 하루 순서 */
  scenes: readonly Scene[];
  days: Readonly<Record<DayId, DayMeta>>;
  /** 하루의 표시 순서(나이 오름차순) */
  dayOrder: readonly DayId[];
  /** 장면별 방송 댓글 2개 (키 = 장면 ID) */
  sceneComments: Readonly<Record<string, readonly string[]>>;
  chief: ChiefContent;
  story: StoryContent;
  /** 4판: 장면별 낚시 자막(키 = 장면 ID, 24자 이하) */
  baits: Readonly<Record<string, string>>;
  /** 4판: 낚시 자막을 2개 이상 쓰고 무사히 넘어간 편의 방송 뒤 문자(하루별) */
  baitReactions: Readonly<Record<DayId, Reaction>>;
  /** 4판: 과장 자막 논란이 터진 편의 방송 뒤 문자 */
  scandalReaction: Reaction;
}

/* ───────────── 편집 ───────────── */

export type SlotIndex = 0 | 1 | 2;
/** 그 시즌에서 몇 번째 편인가. 0~2 = 1주차 월·수·금, 3~5 = 2주차 월·수·금 */
export type EpisodeOrdinal = 0 | 1 | 2 | 3 | 4 | 5;

/** 몇 주차인가. 0 = 1주차 */
export type WeekIndex = 0 | 1;

/** 4판: 편집 장비 단계. 0 = 컷 고르기 · 1 = + 순서 편집 · 2 = + 자막기(낚시 자막) */
export type ToolLevel = 0 | 1 | 2;

/** 타임라인 한 칸에 올라간 클립 */
export interface TimelineEntry {
  sceneId: SceneId;
  /** 낚시 자막을 달았나(자막기, tools === 2 일 때만 켤 수 있다) */
  bait: boolean;
}

/** 타임라인 세 칸(방송 순서 왼쪽 → 오른쪽) */
export type Timeline = readonly [TimelineEntry | null, TimelineEntry | null, TimelineEntry | null];

/**
 * 편집 중인 편 하나(4판: 편집 책상). **저장하지 않는다**(편이 끝날 때만 저장). 나갔다 오면 그 편은 처음부터.
 * 하루 8장이 한꺼번에 펼쳐져 있고, 플레이어가 골라 타임라인 세 칸에 올린다. 방송은 **타임라인 순서**로 나간다.
 * tools === 0 이면 순서 편집기가 없어서 찬 칸은 언제나 하루 순서로 앞에서부터 붙는다.
 */
export interface EditDraft {
  day: DayId;
  ordinal: EpisodeOrdinal;
  /** 이번 편의 주문(시즌 씨앗으로 그 하루의 후보 2개 중 하나) */
  order: Order;
  /** 그 하루의 장면 8개(하루 순서) */
  scenes: readonly SceneId[];
  /** 국장이 넣으라는 장면 = scenes[MEMO_AT]. 방송에 들어가면 시청률 +CHIEF_BONUS */
  chiefScene: SceneId;
  /** 이 초안을 만들 때의 장비 단계 */
  tools: ToolLevel;
  timeline: Timeline;
  /** 주간 회의에서 고른 재편집 초안인가 */
  retry: boolean;
}

/** 편집 조작의 결과 신호. 화면이 소리·움직임·안내를 정할 때 쓴다 */
export type EditEvent =
  /** 칸에 올림(slot = 정렬 뒤 실제로 놓인 칸) */
  | { type: 'placed'; slot: SlotIndex; sceneId: SceneId }
  /** 칸에서 뺌(slot = 빼기 전 칸) */
  | { type: 'removed'; slot: SlotIndex; sceneId: SceneId }
  /** 그 칸의 클립을 빼고 올림(out = 빠진 클립, slot = 정렬 뒤 새 클립의 칸) */
  | { type: 'replaced'; slot: SlotIndex; sceneId: SceneId; out: SceneId }
  /** 두 칸의 순서를 바꿈 */
  | { type: 'swapped'; a: SlotIndex; b: SlotIndex }
  /** 낚시 자막 켬/끔 */
  | { type: 'bait'; slot: SlotIndex; on: boolean }
  /** 빈 칸이 없는데 올리려 함 */
  | { type: 'full' }
  /** 아직 안 열린 장비를 씀(순서 바꾸기·낚시 자막) 또는 빈 칸에 자막을 달려 함 */
  | { type: 'locked' }
  | { type: 'noop' };

export interface EditStep {
  draft: EditDraft;
  event: EditEvent;
}

/* ───────────── 시청률 · 방송 ───────────── */

export type ReasonTone = 'up' | 'down';

/** 시청률 풍선. 변화가 0이면 풍선 자체가 없다(null) */
export interface ReasonBalloon {
  tone: ReasonTone;
  /** 화면 글 그대로. 예) "+10 지각 위기", "+15 국장 지시" */
  text: string;
}

/** 방송 컷 하나의 계산 결과(타임라인 순서) */
export interface CutResult {
  sceneId: SceneId;
  byChief: boolean;
  /** 4판: 이 컷에 낚시 자막을 달았나(자막기) */
  bait: boolean;
  /** 4판: 이 컷으로 넘어올 때 붙은 흐름 풍선("+3 흐름" / "-2 김 빠짐"). 첫 컷이거나 같은 세기면 null */
  flow: ReasonBalloon | null;
  /** 4판: 이 컷에 붙은 흐름(0.1%p 단위: 30 / -20 / 0). deltaTenths 에 이미 들어 있다 */
  flowTenths: number;
  /** 이 컷의 변화량(0.1%p 단위 정수, 흐름 보너스 포함) */
  deltaTenths: number;
  /** 이 컷 뒤 누적 시청률(0.1% 단위 정수) */
  ratingTenths: number;
  reason: ReasonBalloon | null;
}

/** 주문을 지켰는지와 그 값 */
export interface OrderResult {
  id: string;
  met: boolean;
  /** 시청률에 더해지는 값(0.1%p 단위, 음수 가능) */
  deltaTenths: number;
  /** 방송 끝 풍선. 예) "+4 광고주 만족", "-6 심의 경고" */
  balloon: ReasonBalloon;
}

/** 4판: 낚시 자막 논란 판정(자막기를 쓰고 낚시 자막을 1개 이상 달았을 때만) */
export interface ScandalResult {
  /** 터질 확률(0~1) = SCANDAL_RISK[낚시 개수] */
  risk: number;
  hit: boolean;
  /** 터지면 SCANDAL_TENTHS, 아니면 0 */
  deltaTenths: number;
  /** "-8 과장 자막 논란" / "낚시 자막 무사 통과" */
  balloon: ReasonBalloon;
}

export interface EpisodeScore {
  cuts: readonly [CutResult, CutResult, CutResult];
  order: OrderResult;
  /** 흐름 합(0.1%p 단위, 음수 가능, 컷 delta 에 이미 들어 있다) */
  flowTenths: number;
  /** 낚시 자막 개수(0~3) */
  baits: number;
  /** 논란 판정. 낚시가 없거나 자막기가 없으면 null */
  scandal: ScandalResult | null;
  /** 세 컷 + 주문 + 논란. RATING_FLOOR_TENTHS 아래로는 내려가지 않는다 */
  finalTenths: number;
}

/** 방송 화면이 받는 컷(계산 결과 + 화면 글) */
export interface AirCut extends CutResult {
  time: string;
  title: string;
  caption: string;
  /** 이 컷 동안 올라오는 댓글(0~2개) */
  comments: readonly string[];
}

/* ───────────── 시즌 · 저장 ───────────── */

export interface EpisodeRecord {
  day: DayId;
  ordinal: EpisodeOrdinal;
  /** 방송된 장면 3장(**방송 순서** — 4판부터 하루 순서가 아닐 수 있다) */
  aired: readonly [SceneId, SceneId, SceneId];
  /** 미방송분: 그 하루에서 방송되지 않은 5장(하루 순서) */
  unaired: readonly SceneId[];
  /** 국장이 넣으라는 장면이 방송에 들어갔으면 'accepted' */
  chief: 'accepted' | 'ignored';
  /** 그 편의 주문과 지켰는지 */
  order: { id: string; met: boolean };
  ratingTenths: number;
  /** 4판: 낚시 자막 개수(0~3) */
  baits: number;
  /** 4판: 과장 자막 논란이 터졌나 */
  scandal: boolean;
  /** 4판: 흐름 합(0.1%p 단위, -40·-20·0·10·30·60) */
  flowTenths: number;
  /** 4판: 주간 회의에서 다시 편집한 편인가 */
  retried: boolean;
}

/** 저장되는 한 시즌. 사원증 발급·편이 끝날 때·상영을 다 본 때·크레딧을 만든 때 저장한다 */
export interface Season {
  /** 발급 당시 CONTENT_VERSION */
  v: number;
  /** 시즌 씨앗(uint32). 시청률 흔들림과 국장 한마디가 여기서 나온다 */
  seed: number;
  /** 15~59 */
  age: number;
  /** 0~8자. 빈 문자열이면 화면에서 DEFAULT_NICKNAME 으로 보인다 */
  nickname: string;
  /** 또래 편(첫 편으로 맡는 하루). 나이로 정해진다 */
  home: DayId;
  /** 발급일 'YYYY-MM-DD'(기기 시간) */
  issuedOn: string;
  episodes: readonly EpisodeRecord[];
  /** 주간 시청률 회의를 몇 번 봤나(0~2). 3편·6편이 끝난 뒤 하나씩 는다 */
  reviewsSeen: number;
  /** 4판: 주마다 재편집을 썼나([1주차, 2주차]). 한 주에 한 번 */
  retried: readonly [boolean, boolean];
  /** 미방송분 상영을 끝까지 봤는가 */
  screeningSeen: boolean;
  /** 골라 넣기에서 고른 장면(크레딧 만들기를 누른 뒤에만 값이 있음) */
  picks: readonly SceneId[] | null;
}

/** 이어 하기로 돌아갈 곳 */
export type ResumePoint = 'schedule' | 'review' | 'finale' | 'prompt' | 'credits';

export type LoadResult =
  | { kind: 'none' }
  | { kind: 'ok'; season: Season; resumeAt: ResumePoint }
  /** 읽다가 깨짐: 키를 지우고 읽을 수 있던 나이·별명만 돌려준다(throw 금지) */
  | { kind: 'corrupt'; prefill: { age: number | null; nickname: string | null } };

export interface Prefs {
  sound: boolean;
}

/* ───────────── 엔딩 ───────────── */

/** 'unaired' = 기본 갈래(미방송분), 'aired' = 갈래 B(방송분) */
export type Branch = 'unaired' | 'aired';

export interface EndingPlan {
  branch: Branch;
  /**
   * 상영 1부 "미방송분": 내가 지나온 나이의 하루들(fromAge ≤ 내 나이), 나이 오름차순.
   * 또래 편은 미방송분 5장 전부, 다른 하루는 그 하루의 처음과 마지막 미방송 장면 2장씩(전부 틀면 30장이라 추린다).
   */
  screening: readonly SceneId[];
  /** 상영 2부 "아직 오지 않은 장면": 내 나이보다 위의 하루들, 하루마다 처음과 마지막 미방송 장면 2장씩. 비면 2부 없음 */
  upcoming: readonly SceneId[];
  /** 골라 넣기에서 고를 수 있는 장면. 기본 갈래 = 지나온 하루들의 미방송분 전부, 갈래 B = 지나온 하루들의 방송분 전부 */
  selectable: readonly SceneId[];
  /** 판정에 쓴 값: 지나온 하루들의 미방송분 전부 중 작은 장면 비율(0~1) */
  smallRatio: number;
}

export type PickEvent = 'added' | 'removed' | 'limit';

export interface CreditsModel {
  /** "오늘도 방송은 나갑니다" */
  show: string;
  /** "34세의 미방송분" / "34세의 방송분" */
  heading: string;
  /** 고른 순서의 장면 0~3개(그림은 id 로 그린다) */
  scenes: readonly { id: SceneId; title: string }[];
  /** 출연·연출·편집·제작 */
  roles: readonly { label: string; value: string }[];
  /** "이 방송은 아직 끝나지 않았습니다." */
  closing: string;
}

/* ───────────── 편성표 ───────────── */

export type ProgramStatus = 'open' | 'locked' | 'done';

/* ───────────── 주간 목표 · 승진 ───────────── */

/** 직함. trainee 수습 PD → pd PD → main 메인 PD / archive 자료실 PD(두 주 모두 미달) */
export type Rank = 'trainee' | 'pd' | 'main' | 'archive';

/** 그 주의 진행 상황(편성표 위 목표 줄에 쓴다) */
export interface WeekSummary {
  week: WeekIndex;
  /** 목표 평균 시청률(0.1% 단위) */
  targetTenths: number;
  /** 그 주에 끝난 편의 시청률(방송 순서) */
  ratings: readonly number[];
  /** 지금까지의 평균(끝난 편이 없으면 null) */
  avgTenths: number | null;
  /** 세 편을 다 했나 */
  done: boolean;
  /** 다 했을 때만: 평균이 목표 이상인가 */
  pass: boolean | null;
}

/** 주간 시청률 회의 화면 모델 */
export interface ReviewModel {
  week: WeekIndex;
  targetTenths: number;
  /** 그 주의 세 편(방송 순서) */
  rows: readonly { day: DayId; tapeLabel: string; weekday: string; ratingTenths: number }[];
  avgTenths: number;
  pass: boolean;
  /** 국장 한마디 */
  chiefLine: string;
  rankBefore: Rank;
  rankAfter: Rank;
  /** 다음 주 목표(마지막 주면 null) */
  nextTargetTenths: number | null;
}

export interface ProgramRowModel {
  day: DayId;
  /** "34세" */
  label: string;
  /** 프로그램 제목(괄호 없이) */
  title: string;
  /** "김대리의 하루" */
  tapeLabel: string;
  /** 테이프 썸네일로 쓸 장면(그 하루의 첫 장면) */
  coverSceneId: SceneId;
  status: ProgramStatus;
  /** status 가 'done' 일 때만 */
  ratingTenths: number | null;
}
