/**
 * 다은이의 하루(21세, 대학 2학년) 그림 8장의 등록부. 키 = 장면 ID(b3-s09~16).
 * 이 파일과 DE1~DE8.tsx, art.daeun.css 는 이 편 그림 담당만 고친다.
 */
import type { ComponentType } from 'react';
import { DE1Art } from './DE1';
import { DE2Art } from './DE2';
import { DE3Art } from './DE3';
import { DE4Art } from './DE4';
import { DE5Art } from './DE5';
import { DE6Art } from './DE6';
import { DE7Art } from './DE7';
import { DE8Art } from './DE8';

export const DAEUN_ART: Record<string, ComponentType> = {
  'b3-s09': DE1Art,
  'b3-s10': DE2Art,
  'b3-s11': DE3Art,
  'b3-s12': DE4Art,
  'b3-s13': DE5Art,
  'b3-s14': DE6Art,
  'b3-s15': DE7Art,
  'b3-s16': DE8Art,
};
