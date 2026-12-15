/**
 * 하늘이의 하루(10~19세 편) 그림 8장의 등록부. 키 = 장면 ID.
 * 이 파일과 B2S1~B2S8.tsx, art.b2.css 는 10대 편 그림 담당만 고친다.
 */
import type { ComponentType } from 'react';
import { B2S1Art } from './B2S1';
import { B2S2Art } from './B2S2';
import { B2S3Art } from './B2S3';
import { B2S4Art } from './B2S4';
import { B2S5Art } from './B2S5';
import { B2S6Art } from './B2S6';
import { B2S7Art } from './B2S7';
import { B2S8Art } from './B2S8';

export const BAND2_ART: Record<string, ComponentType> = {
  'b2-s01': B2S1Art,
  'b2-s02': B2S2Art,
  'b2-s03': B2S3Art,
  'b2-s04': B2S4Art,
  'b2-s05': B2S5Art,
  'b2-s06': B2S6Art,
  'b2-s07': B2S7Art,
  'b2-s08': B2S8Art,
};
