/**
 * 이부장의 하루(55세) 그림 8장의 등록부. 키 = 장면 ID(b4-s17~24).
 * 이 파일과 LE1~LE8.tsx, art.lee.css 는 이 편 그림 담당만 고친다.
 */
import type { ComponentType } from 'react';
import { LE1Art } from './LE1';
import { LE2Art } from './LE2';
import { LE3Art } from './LE3';
import { LE4Art } from './LE4';
import { LE5Art } from './LE5';
import { LE6Art } from './LE6';
import { LE7Art } from './LE7';
import { LE8Art } from './LE8';

export const LEE_ART: Record<string, ComponentType> = {
  'b4-s17': LE1Art,
  'b4-s18': LE2Art,
  'b4-s19': LE3Art,
  'b4-s20': LE4Art,
  'b4-s21': LE5Art,
  'b4-s22': LE6Art,
  'b4-s23': LE7Art,
  'b4-s24': LE8Art,
};
