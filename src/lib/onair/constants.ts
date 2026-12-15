/**
 * /onair — 규칙 숫자 (팀 사이의 약속). 2판(2026-12-15): 한 편 = 한 사람의 하루 8장면.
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

/** 한 시즌 = 3편. 편마다 요일이 하나씩 지나간다 */
export const EPISODES_PER_SEASON = 3;
export const WEEKDAYS: readonly [string, string, string] = ['월요일', '화요일', '수요일'];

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

/** 국장 수락 보너스(%p) */
export const CHIEF_BONUS = 3;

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
