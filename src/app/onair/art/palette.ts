/**
 * /onair 장면 그림 전용 팔레트 · SVG id 범위 · 결정론 난수.
 *
 *  - 그림 12장은 viewBox 0 0 400 300 한 장씩. 색은 이 파일의 값만 쓴다(hex 는 SVG 그림 안에서만).
 *  - 하루 8장(d1~d8)의 빛은 시각을 따른다: 새벽 금빛 → 아침 푸른 흰빛 → 오전 형광등 → 한낮 → 오후 흰빛
 *    → 해 진 뒤 남색 → 밤 가로등 호박색 → 자정 달빛. 장면의 종류(kind)로 색을 고르지 않는다.
 *  - 한 화면에 같은 그림이 여러 장(큰 그림 + 썸네일) 떠도 id 가 겹치지 않게 useArtIds 를 쓴다.
 */
import { useId } from 'react';

/** 그림 안 id(그라디언트·필터·클립) — useId 로 그림마다 고유 */
export function useArtIds(prefix: string) {
  const raw = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const p = `oap-${prefix}-${raw}`;
  return {
    id: (n: string) => `${p}-${n}`,
    url: (n: string) => `url(#${p}-${n})`,
  };
}
export type ArtIds = ReturnType<typeof useArtIds>;

/** 결정론 난수(mulberry32) — 창 불빛·나뭇잎 배치가 렌더마다 같게(서버·클라이언트 일치) */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 소수 1자리 */
export const r1 = (n: number) => Math.round(n * 10) / 10;

/** 공통 — 피부·머리·종이·잉크 */
export const P = {
  skin: '#F0C6A0',
  skinShade: '#D29C76',
  skinDeep: '#B9805D',
  hair: '#2E2A33',
  hairGray: '#8E8A94',
  paper: '#FBF7EE',
  paperShade: '#E3DACB',
  ink: '#1B1F2B',
  white: '#FFFFFF',
  red: '#E5383B',
  redHot: '#FF4B3E',
  amber: '#FFB54C',
  gold: '#FFD27A',
  moon: '#CFE0FF',
} as const;

/** 시각별 빛 — 하루가 지나가는 순서 */
export const TIME = {
  /** 도입: 월요일 아침 8시 52분, 맑음 */
  station: { skyTop: '#7FB6E3', skyBot: '#F9E7CB', sun: '#FFF3D2', far: '#B9CCE0', shadow: '#5D6C8E' },
  /** 도입: 어두운 편집실 */
  suite: { wall: '#121829', wallLow: '#0A0E18', screen: '#9CC8FF', desk: '#1C2030' },
  /** 도입: 국장실, 오전 창빛 */
  chief: { wall: '#E9DCC8', wallShade: '#CDBBA4', window: '#FFF4DC', blind: '#F4E6CC' },
  /** 도입: 스탠드 불빛 아래 책상 */
  tape: { dark: '#14100F', desk: '#3A2A20', deskLit: '#8A5E3C', lamp: '#FFD9A0' },
  /** d1 06:50 새벽 금빛 */
  d1: { wallTop: '#4E3E52', wallBot: '#8C6C70', floor: '#5A4038', beam: '#FFC870', skyTop: '#B9A8CE', skyBot: '#FFCF86' },
  /** d2 08:59 아침 푸른 흰빛 */
  d2: { skyTop: '#C9DDEE', skyBot: '#F3F6F8', far: '#B4C6D8', road: '#8E98A6', cabin: '#26303F', brake: '#FF3B30' },
  /** d3 10:57 형광등 + 모니터 */
  d3: { ceil: '#DDE5E8', wall: '#E6ECEC', panel: '#AEBBC3', desk: '#D9D4C8', screen: '#EAF4FF' },
  /** d4 12:20 한낮 */
  d4: { wall: '#F3DFBD', wood: '#C99360', woodLit: '#E6B67C', woodDark: '#8F6340', sun: '#FFF1CF' },
  /** d5 15:40 오후 흰빛 */
  d5: { sky: '#F1F1EC', wallTop: '#D3D8D1', wallBot: '#A3AEA6', screen: '#F2F7FF' },
  /** d6 19:10 해 진 뒤 */
  d6: { skyTop: '#141C3E', skyMid: '#2B3266', skyLow: '#7A5C86', room: '#0F1428', monitor: '#A6D2FF' },
  /** d7 21:40 가로등 */
  d7: { skyTop: '#0B1029', skyBot: '#25305A', lamp: '#FFB357', road: '#2A2A36' },
  /** d8 23:50 달빛 */
  d8: { room: '#0B1330', wall: '#121C40', moon: '#BFD4FF', bed: '#2A3766' },
} as const;
