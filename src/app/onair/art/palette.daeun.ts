/**
 * 다은이의 하루(21세, 대학 2학년, 4월 중순 벚꽃 지는 캠퍼스) 그림 전용 색.
 *  - DE = 다은이의 차림. 8장 내내 같다: 단발머리, 연한 하늘색 후드집업, 책이 삐져나온 베이지 에코백, 흰 운동화.
 *  - BL = 벚꽃잎.
 *  - 시각별 빛은 장면 파일 안 상수로 둔다(봄 아침 분홍·흰빛 → 오전 실내 → 한낮 식당 → 모니터 푸른 빛
 *    → 오후 기운 볕 → 해질녘 금빛 → 편의점 형광등 → 새벽 달빛). 장면의 종류로 색을 고르지 않는다.
 */

/** 다은이의 차림 */
export const DE = {
  hoodie: '#A9CDEA',
  hoodieShade: '#7FA8CC',
  hoodieDeep: '#5E84AA',
  hoodieLit: '#D6EAF8',
  bag: '#E3D3B3',
  bagShade: '#BFA985',
  bagLit: '#F4EAD4',
  pants: '#3E4A66',
  pantsShade: '#2C3650',
  shoe: '#F6F4F0',
  shoeShade: '#C9C5BE',
  hair: '#2B2430',
  hairLit: '#5A4C5C',
  /** 에코백에서 삐져나온 책 두 권 */
  book1: '#4F7F86',
  book2: '#D9734E',
} as const;

/** 벚꽃잎 */
export const BL = {
  petal: '#F7CAD5',
  lit: '#FFE6EC',
  deep: '#E7A2B5',
  bloom: '#F4C3D0',
  bloomLit: '#FFE3EA',
  bloomDeep: '#DDA0B4',
} as const;
