/**
 * 이부장의 하루(55세 편, 이른 봄 꽃샘추위) 그림 전용 색.
 *  - LE = 이부장의 몸·옷. 8장 내내 같다.
 *    새벽·저녁: 회색 등산 조끼 + 밤색 플리스 긴팔 / 회사: 감색 양복 + 흰 셔츠 + 버건디 넥타이.
 *    희끗한 짧은 머리, 손등의 잔주름, 낡은 쇠줄 손목시계.
 *  - TL = 시각별 빛. 동트기 전 푸른빛 + 가로등 → 아침 사무실 → 복도 형광등 → 한낮 옥상의 흰빛
 *    → 오후 스탠드 → 저녁 실내등 → 봄밤 가게 불빛 → 베란다 등.
 *    장면의 종류로 색을 고르지 않는다. 색은 시각과 장소의 빛만 따른다.
 */

/** 이부장 — 몸과 옷 */
export const LE = {
  skin: '#EBBE98',
  skinLit: '#FAD8BA',
  skinShade: '#CC9470',
  skinDeep: '#A9714F',
  skinLine: '#A06C4E',
  nail: '#F7E0D0',
  nailEdge: '#D8AE94',
  spot: '#C58C64',
  hair: '#9E9C9A',
  hairDark: '#6E6C6C',
  hairLit: '#DAD8D4',
  vest: '#7C8086',
  vestShade: '#5C6066',
  vestLit: '#A6AAB0',
  vestZip: '#3C4046',
  fleece: '#5E4C42',
  fleeceShade: '#3C2F29',
  suit: '#26304C',
  suitShade: '#1A2238',
  suitLit: '#3E4A6C',
  shirt: '#EEF1F4',
  shirtShade: '#C4CCD6',
  tie: '#7C2236',
  tieShade: '#561628',
  tieLit: '#A23A4E',
  steel: '#B8BCC2',
  steelDark: '#7E848C',
  dial: '#F2EBDA',
} as const;

/** 시각별 빛 */
export const TL = {
  /** e1 05:50 산 아래 약수터 — 동트기 전 푸른빛 + 가로등 호박색 */
  e1: { skyTop: '#121B3A', skyMid: '#2C4170', skyLow: '#7F95BE', dawn: '#C9C4D8', ridgeFar: '#3A4A72', ridgeNear: '#222E4E', stone: '#6C7690', stoneDark: '#454E68', lamp: '#FFB357', ground: '#262C42' },
  /** e2 08:10 사무실 창가 — 아침 푸른 흰빛 */
  e2: { skyTop: '#B9D3EA', skyBot: '#F2F0E6', wall: '#E3E7E8', wallShade: '#C3CACD', desk: '#D8D1C2', deskDark: '#A99F8C', screen: '#EEF5FF', sun: '#FFF6DE' },
  /** e3 10:30 복도 — 형광등 + 문틈의 창빛 */
  e3: { ceil: '#E4E9EA', wall: '#D5DBDA', wallShade: '#AEB7B6', floor: '#A5ACAA', floorLit: '#C7CDCB', door: '#8E6E52', doorShade: '#6A5040', light: '#F6FBFF', window: '#FFF4DC' },
  /** e4 12:40 회사 옥상 — 한낮의 부드러운 흰빛 */
  e4: { skyTop: '#BCD4E8', skyBot: '#EEF1EE', far: '#B9C5CF', farShade: '#9AA8B6', roof: '#B9B5AB', roofShade: '#97928A', rail: '#8C949A', sun: '#FFFBEE' },
  /** e5 15:00 책상 서랍 — 오후 스탠드 */
  e5: { desk: '#6E5442', deskLit: '#A27C5C', drawer: '#4A382C', drawerIn: '#2E231C', drawerLit: '#7E6048', lamp: '#FFE2AE', room: '#3A3A44' },
  /** e6 18:20 퇴근 무렵 책상 — 스탠드 + 저녁 남색 창 */
  e6: { skyTop: '#151C3E', skyMid: '#2E3866', skyLow: '#6C6488', room: '#1A1E32', desk: '#4E4038', deskLit: '#C09A70', lamp: '#FFD9A0' },
  /** e7 20:30 봄밤 동네 상가 — 가게 불빛 */
  e7: { skyTop: '#0F1534', skyBot: '#2A3262', street: '#1F2236', shop: '#FFC878', shopIn: '#FFE2A8', awning: '#2E6A5A', lamp: '#FFB357' },
  /** e8 22:40 베란다 — 따뜻한 등 + 창밖 야경 */
  e8: { night: '#0C1230', nightLow: '#1C2550', wall: '#5A4A44', wallLit: '#A27E62', lamp: '#FFCF8A', floor: '#4A3C36', glass: '#2A3050' },
} as const;
