/**
 * 하늘이의 하루(10대 편) 그림 전용 색.
 *  - U: 8장 내내 같은 교복(흰 반팔 셔츠 · 남색 하의 · 남색 백팩). 빛에 따라 밝은 면/그늘 면만 바꿔 쓴다.
 *  - B2: 시각과 날씨에 따른 빛. 장면의 종류(kind)로 색을 고르지 않는다.
 *    맑은 아침 푸른 빛 → 오전 강한 햇볕 → 한낮 창가 → 책상 밑 휴대폰의 찬 빛 → 먹구름 오후 → 비의 회청색
 *    → 비 갠 저녁 + 스탠드 → 밤 편의점 형광 흰빛.
 */

/** 교복 · 머리 */
export const U = {
  shirt: '#F4F6F8',
  shirtShade: '#C6CFDB',
  shirtDeep: '#9AA6B8',
  navy: '#27325A',
  navyDeep: '#1A2240',
  navyLit: '#3B4A7E',
  bag: '#2D3C70',
  bagDeep: '#1D2A54',
  bagLit: '#4A5C98',
  hair: '#2A2630',
  shoe: '#F2F2EE',
} as const;

/** 시각별 빛 */
export const B2 = {
  /** 07:50 맑은 아침 */
  s1: { skyTop: '#86BDE6', skyBot: '#E6F2F6', far: '#AFC8DD', sun: '#FFF4D6', shade: '#5F7396', leaf: '#5E9A55', leafLit: '#9CCB6A', leafDark: '#3C6E45' },
  /** 10:30 운동장 강한 햇볕 */
  s2: { skyTop: '#4FA2E0', skyBot: '#CFE8F6', dirt: '#D9A273', dirtLit: '#EDC195', dirtShade: '#B07A55', line: '#FBF8F0', cloud: '#FFFFFF' },
  /** 12:50 한낮 교실 창가 */
  s3: { wall: '#EDE6D6', wallShade: '#CFC6B2', sky: '#BFE0F4', sun: '#FFF3D0', desk: '#D8B07C', deskLit: '#F0CF9A', deskDark: '#9C7448' },
  /** 13:40 책상 밑 휴대폰 */
  s4: { dark: '#141A24', under: '#232A36', screen: '#EAF3FF', glow: '#CFE4FF' },
  /** 15:50 먹구름 몰려오는 종례 */
  s5: { wall: '#D9DCD6', wallShade: '#AEB4AE', board: '#2F4A40', cloud: '#5E6676', cloudLit: '#9AA2AE', fluo: '#F4F8F6' },
  /** 16:40 소나기 */
  s6: { skyTop: '#6E7E8E', skyBot: '#A9B6C0', wet: '#4E5B66', wetLit: '#8496A4', rain: '#DDE6EE', band: '#F2EBD2' },
  /** 19:30 비 갠 저녁 + 스탠드 */
  s7: { skyTop: '#2B2F5C', skyMid: '#5B4F86', skyLow: '#C78A8E', lamp: '#FFE0A6', desk: '#E9DDC6', deskDark: '#8E7E66', room: '#2A2B3E' },
  /** 22:20 밤 편의점 형광 */
  s8: { night: '#0E1424', store: '#EEF7F8', storeCool: '#BFEAE6', wet: '#1E2632', sign: '#7FD6C8' },
} as const;
