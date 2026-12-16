/**
 * 정과장의 하루(43세, 맞벌이 부모, 늦가을) 그림 전용 색.
 *  - JG = 정과장의 옷·머리. 8장 내내 같다(밖: 베이지 트렌치코트, 회사: 남색 재킷, 집: 회색 카디건).
 *  - KID = 초등 2학년 아이(노란 책가방, 초록 잠옷).
 *  - J = 시각별 빛. 푸른 새벽+무드등 → 아침 현관 → 오전 임원실 찬 흰빛 → 한낮 은행나무 노랑 → 오후 사무실
 *    → 저녁 부엌 조명 → 침실 주황 무드등 → 밤 식탁 작은 등.
 *    장면의 종류로 색을 고르지 않는다. 색은 시각과 장소의 빛만 따른다.
 */

/** 정과장 */
export const JG = {
  trench: '#C8AC80',
  trenchLit: '#E4CDA2',
  trenchShade: '#9C8160',
  trenchDeep: '#7A6248',
  navy: '#2C3A5C',
  navyLit: '#465883',
  navyShade: '#1D2740',
  cardigan: '#8E9098',
  cardiganLit: '#B5B7BE',
  cardiganShade: '#6B6D76',
  shirt: '#EEF0F2',
  pants: '#34343E',
  shoe: '#26222A',
  hair: '#2B2730',
  hairLit: '#5A5360',
  tie: '#3A3440',
} as const;

/** 아이 */
export const KID = {
  bag: '#F2C232',
  bagLit: '#FFE07A',
  bagShade: '#C9961C',
  bagDeep: '#9E7414',
  pj: '#7DB487',
  pjLit: '#A8D6AF',
  pjShade: '#5A9068',
  pjDeep: '#3F6E4C',
  hair: '#3A2E2C',
  hairLit: '#6A5650',
  sock: '#F4F1EA',
  sockShade: '#CFC8BA',
} as const;

/** 시각별 빛 */
export const J = {
  /** s9 06:40 푸른 새벽 + 무드등 */
  s1: { wallTop: '#27304E', wallBot: '#3A4366', floor: '#2A2A40', dawn: '#9DB8E8', dawnPale: '#D6E2F6', lamp: '#FFB868', blanket: '#C9B6D8', blanketShade: '#8A79A6' },
  /** s10 08:20 아침 현관, 문밖 볕 */
  s2: { wall: '#ECE4D6', wallShade: '#CFC3B0', tile: '#B9B2A8', tileShade: '#958D84', wood: '#C9A47A', woodShade: '#9C7A56', sun: '#FFF2D6' },
  /** s11 11:00 임원실, 오전의 찬 흰빛 */
  s3: { skyTop: '#B8CDE2', skyBot: '#EEF2F5', wall: '#D9DEE3', wallShade: '#B4BCC5', desk: '#5A4638', deskLit: '#8A6E58', glass: '#F4F8FB' },
  /** s12 13:10 한낮 은행나무 길 */
  s4: { skyTop: '#8EBBE6', skyBot: '#E8F1F6', gingko: '#F2C230', gingkoLit: '#FFE27A', gingkoShade: '#C9921E', road: '#C9BFAE', shadow: '#7A6A52', far: '#BFCBD6' },
  /** s13 15:30 오후 사무실 */
  s5: { desk: '#D8D2C6', deskLit: '#ECE7DC', deskShade: '#B5AE9F', screen: '#EEF4FF', light: '#FFF6E4' },
  /** s14 19:40 저녁 부엌 조명 */
  s6: { wall: '#E9D3B0', wallShade: '#C6A880', lamp: '#FFD08A', night: '#1A2340', nightLow: '#2C3558', tile: '#F2E6D2', counter: '#B88A5E' },
  /** s15 21:30 침실 주황 무드등 */
  s7: { room: '#3A2630', wall: '#5A3A3A', lamp: '#FFA850', pillow: '#F4DCC4', pillowShade: '#C99E84', sheet: '#E9C9A6' },
  /** s16 23:20 불 꺼진 거실, 작은 등 + 창밖 */
  s8: { room: '#121628', wall: '#1A2038', night: '#0C1230', lamp: '#FFC27A', win: '#FFCF86', table: '#3A2E2A', tableLit: '#7A5A44' },
} as const;
