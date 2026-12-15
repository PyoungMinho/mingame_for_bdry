/**
 * 한솔 씨의 하루(20대 편, 겨울) 그림 전용 색.
 *  - HS = 한솔 씨의 옷. 8장 내내 같다(바깥: 짙은 남색 롱패딩 + 겨자색 목도리, 안: 회색 후드티).
 *  - T3 = 시각별 빛. 겨울 아침 옅은 금빛 → 차가운 흰 아침 → 한낮 식당 조명 → 오후 3시 금빛 볕
 *    → 해질녘 창 + 노트북 → 겨울밤 노점 주황 → 역 형광등 → 새벽 방의 어둠.
 *    장면의 종류로 색을 고르지 않는다. 색은 시각과 날씨만 따른다.
 */

/** 한솔 씨의 옷 */
export const HS = {
  coat: '#1F2A45',
  coatShade: '#141B2F',
  coatLine: '#2C3A5E',
  scarf: '#D9A12E',
  scarfShade: '#A8771C',
  scarfLit: '#F2C25A',
  hoodie: '#8C9099',
  hoodieShade: '#6C7079',
  hoodieLit: '#B4B8C0',
  pants: '#23232B',
  shoe: '#15151B',
  hair: '#2A2630',
  glove: '#3A3F4E',
  apron: '#5B4636',
} as const;

/** 시각별 빛 */
export const T3 = {
  /** s1 08:10 겨울 아침 골목, 낮은 금빛 */
  s1: { skyTop: '#A8BCD8', skyBot: '#FBE6C2', sun: '#FFE7B0', lit: '#E8B77C', litFar: '#F6D3A0', shade: '#6E6A88', road: '#9A96AA', roadShade: '#706D88', gold: '#FFCD86' },
  /** s2 09:00 차가운 흰 아침 */
  s2: { skyTop: '#DCE5EE', skyBot: '#F4F6F8', wall: '#C9CED6', wallShade: '#A9B0BC', door: '#6F7C8E', box: '#C7A57E' },
  /** s3 12:30 한낮 식당 조명 */
  s3: { wall: '#F0D7AE', wallLow: '#E2BE8C', wood: '#B9844E', woodLit: '#D9A468', kitchen: '#FFE9B8', lamp: '#FFD58A' },
  /** s4 15:00 오후 3시 옥상, 낮은 금빛 볕 */
  s4: { skyTop: '#8DB6E0', skyBot: '#F3E4C6', sun: '#FFE2A2', roof: '#B9A58E', roofShade: '#8E7E70', far: '#C9B9A8' },
  /** s5 17:30 해질녘 창 + 노트북 */
  s5: { skyTop: '#2B3566', skyMid: '#B86A6A', skyBot: '#F5A866', wall: '#5A4A5C', wallLow: '#3A3044', screen: '#EAF2FF', desk: '#6B5446' },
  /** s6 20:10 겨울밤 노점 */
  s6: { skyTop: '#0E1430', skyBot: '#27305A', tent: '#E0742E', bulb: '#FFB45A', street: '#1E2032' },
  /** s7 23:41 지하철역 형광등 */
  s7: { tile: '#DCE6EA', tileLine: '#B9C8CF', stair: '#9AA6AE', stairLit: '#C8D3D8', floor: '#7F8C96', light: '#F4FBFF', board: '#10141C' },
  /** s8 01:10 새벽 방 */
  s8: { room: '#0A0F24', wall: '#111834', lamp: '#FFB357', phone: '#CFE2FF', bed: '#232E58' },
} as const;
