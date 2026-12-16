/**
 * /onair — 규칙 숫자 (팀 사이의 약속). 4판(2026-12-16): 편집 책상·장비 해금·흐름·낚시 자막·재편집.
 */
import type { BandId, PlayBand, SceneKind } from './types';

/** 편성되는 나이대, 편성표 표시 순서(나이 오름차순 고정) */
export const PLAY_BANDS: readonly PlayBand[] = [2, 3, 4];

/** 나이대 나이 범위(포함) */
export const BAND_AGE: Readonly<Record<BandId, { min: number; max: number }>> = {
  1: { min: 0, max: 9 },
  2: { min: 10, max: 19 },
  3: { min: 20, max: 29 },
  4: { min: 30, max: 59 },
  5: { min: 60, max: 150 },
};

/** 베타가 받는 나이. 밖이면 "베타는 15~59세만 받아요." */
export const AGE_MIN = 15;
export const AGE_MAX = 59;

/** 별명 최대 글자 수, 비었을 때 화면 이름 */
export const NICK_MAX = 8;
export const DEFAULT_NICKNAME = '신입 PD';

/** 한 시즌 = 2주 × 3편 = 6편. 방송은 월·수·금 */
export const EPISODES_PER_WEEK = 3;
export const WEEK_COUNT = 2;
export const EPISODES_PER_SEASON = EPISODES_PER_WEEK * WEEK_COUNT;
export const WEEKDAYS: readonly [string, string, string] = ['월요일', '수요일', '금요일'];

/**
 * 주간 목표: 그 주 세 편의 평균 시청률(0.1% 단위)이 이 값 이상이면 달성. 4판 2차 숫자(흐름 +3/-2, 낚시 +4·위험 10/40/80%·논란 -10)에 맞췄다.
 * 모의(나이 6 × 씨앗 40 = 240시즌, 재편집 없이, play.sim.test 표):
 *  1주차 19.0% — 무작위 플레이 48%, 자극 장면만 대충(순서 손 안 댐) 100%.
 *  2주차 39.5% — 자극 세 장·순서 최선·5·6편 낚시 하나씩 84% · 같은데 낚시 0 53% · 가장 센 자극 세 장을 하루 순서 그대로 0% ·
 *               조용한 장면 하나 + 순서 최선 + 낚시 하나 19% · 조용한 장면 둘 0%. (낚시 기대값 최대 = 두 개씩: 83%)
 *  39.0% 면 낚시 0 쪽이 71%(목표 50~65% 넘음), 40.0% 면 낚시 하나 쪽이 81%·낚시 0 쪽이 41% — 39.5% 가 조건에는 가장 가깝지만,
 *  국장 대사에 들어가는 숫자라 깔끔한 **40.0%** 로 정했다(국장의 여섯 번째 카톡 "꿈에 시청률 40%가 나왔어"와도 맞물린다).
 *  40.0% 에서: 순서 최선 + 낚시 하나씩 81% · 낚시 0 은 41% · 하루 순서 그대로 0% · 조용한 장면 하나 8% — 두 장비를 다 써야 넘는 선이고,
 *  못 넘기면 재편집으로 한 번 더 도전한다(재편집까지 쓰면 낚시 하나 쪽이 95% 를 넘는다).
 */
export const WEEK_TARGET_TENTHS: readonly [number, number] = [190, 400];

/** 주문을 지켰을 때·못 지켰을 때 시청률에 더해지는 값(0.1%p 단위) */
export const ORDER_DELTA_TENTHS = {
  /** need: 넣으라는 장면을 넣음 / 안 넣음 */
  needMet: 40,
  needMissed: -40,
  /** forbid: 빼라는 장면을 뺌 / 넣음 */
  forbidKept: 20,
  forbidBroken: -60,
} as const;

/** 상영에서 또래 편이 아닌 하루마다 보여 주는 장면 수(그 하루의 처음과 마지막 미방송 장면) */
/** 한 편 시청률의 바닥(0.1 단위). 0.0%는 고장처럼 보여서 "애국가 시청률"쯤에서 멈춘다 */
export const RATING_FLOOR_TENTHS = 3;

export const SCREENING_SAMPLE_PER_DAY = 2;

/** 하루의 장면 수 / 방송 칸 수 */
export const SCENES_PER_DAY = 8;
export const SLOT_COUNT = 3;
/** 하루 안의 종류별 장면 수(자극 4 · 작은 4) */
export const KIND_PER_DAY: Readonly<Record<SceneKind, number>> = { stim: 4, small: 4 };

/** 국장 카톡이 뜨는 장면 번호(0부터, 다섯 번째 장면 앞). 그 장면은 자극 장면이어야 한다(content.test 가 검사) */
export const MEMO_AT = 4;

/** 장면 종류별 시청률 점수 범위(%p, 포함) */
export const POINTS_RANGE: Readonly<Record<SceneKind, { min: number; max: number }>> = {
  stim: { min: 8, max: 12 },
  small: { min: 1, max: 2 },
};

/** 국장 지시 보너스(%p): 국장이 넣으라는 장면이 방송에 들어가면 */
export const CHIEF_BONUS = 3;

/**
 * 장비 해금: 끝낸 편 수가 이 값 이상이면 그 장비가 열린다. [순서 편집, 자막기].
 * 끝낸 편 0~1 → 0(컷 고르기) · 2~3 → 1(+순서 편집) · 4 이상 → 2(+자막기)
 */
export const TOOL_UNLOCK_AT: readonly [number, number] = [2, 4];

/**
 * 흐름(0.1%p): 순서 편집기가 있을 때(tools ≥ 1), 2·3번째 컷의 점수가 바로 앞 컷보다 크면 FLOW_UP_TENTHS("+3 흐름"),
 * 작으면 FLOW_DOWN_TENTHS("-2 김 빠짐"), 같으면 0.
 */
export const FLOW_UP_TENTHS = 30;
export const FLOW_DOWN_TENTHS = -20;
/** 한 편 흐름 합이 될 수 있는 값(두 번의 흐름: 내림·같음·오름의 합) — 저장 검사가 쓴다 */
export const FLOW_SUMS: readonly number[] = [-40, -20, 0, 10, 30, 60];

/** 낚시 자막 한 개의 보너스(0.1%p) */
export const BAIT_TENTHS = 40;

/** 낚시 자막 개수(0~3)별 논란이 터질 확률. 한 개는 쓸 만하게, 두 개부터 도박 */
export const SCANDAL_RISK: readonly [number, number, number, number] = [0, 0.1, 0.4, 0.8];

/** 논란이 터지면 더해지는 값(0.1%p) */
export const SCANDAL_TENTHS = -100;

/**
 * 컷마다 붙는 시청률 흔들림(0.1%p 단위, 포함). 씨앗으로 정해지는 결정론 값.
 * "19.2%"처럼 실제 시청률 같은 소수 한 자리를 만들기 위한 장치. 변화량 부호는 절대 바뀌지 않는다(최소 점수 1 = 10 > 4).
 */
export const JITTER_TENTHS = { min: -4, max: 4 } as const;

/**
 * 엔딩 갈래 기준: 상영할 미방송분 중 작은 장면 비율이 이 값 **미만**이면 방송분 갈래, 이상이면 기본 갈래.
 * 한 편의 미방송분 5장 중 작은 장면은 1~4장(방송에 작은 장면을 3·2·1·0장 넣었을 때).
 * 즉 "작은 장면만 골라 방송한" 플레이(1/5 = 0.2)만 방송분 갈래로 간다.
 */
export const SMALL_RATIO_THRESHOLD = 0.3;

/** 골라 넣기에서 고를 수 있는 최대 장 수 */
export const PICK_MAX = 3;
