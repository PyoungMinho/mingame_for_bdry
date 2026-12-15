/**
 * 한솔 씨의 하루(20~29세 편) 그림 8장의 등록부. 키 = 장면 ID.
 * 이 파일과 B3S1~B3S8.tsx, art.b3.css 는 20대 편 그림 담당만 고친다.
 */
import type { ComponentType } from 'react';
import { B3S1Art } from './B3S1';
import { B3S2Art } from './B3S2';
import { B3S3Art } from './B3S3';
import { B3S4Art } from './B3S4';
import { B3S5Art } from './B3S5';
import { B3S6Art } from './B3S6';
import { B3S7Art } from './B3S7';
import { B3S8Art } from './B3S8';

export const BAND3_ART: Record<string, ComponentType> = {
  'b3-s01': B3S1Art,
  'b3-s02': B3S2Art,
  'b3-s03': B3S3Art,
  'b3-s04': B3S4Art,
  'b3-s05': B3S5Art,
  'b3-s06': B3S6Art,
  'b3-s07': B3S7Art,
  'b3-s08': B3S8Art,
};
