/**
 * 정과장의 하루(43세, 맞벌이 부모) 그림 8장의 등록부. 키 = 장면 ID(b4-s09~16).
 * 이 파일과 JG1~JG8.tsx, art.jung.css 는 이 편 그림 담당만 고친다.
 */
import type { ComponentType } from 'react';
import { JG1Art } from './JG1';
import { JG2Art } from './JG2';
import { JG3Art } from './JG3';
import { JG4Art } from './JG4';
import { JG5Art } from './JG5';
import { JG6Art } from './JG6';
import { JG7Art } from './JG7';
import { JG8Art } from './JG8';

export const JUNG_ART: Record<string, ComponentType> = {
  'b4-s09': JG1Art,
  'b4-s10': JG2Art,
  'b4-s11': JG3Art,
  'b4-s12': JG4Art,
  'b4-s13': JG5Art,
  'b4-s14': JG6Art,
  'b4-s15': JG7Art,
  'b4-s16': JG8Art,
};
