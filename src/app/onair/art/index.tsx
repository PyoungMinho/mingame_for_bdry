'use client';
/**
 * /onair 장면 그림의 입구. 화면은 이 파일의 `SceneArt`만 쓴다.
 *
 * 약속(바꾸지 않는다):
 *  - `<SceneArt id={ArtId} className? label? text? />`
 *  - SVG 하나를 그린다. viewBox "0 0 400 300", preserveAspectRatio "xMidYMid slice", width·height 100%.
 *  - label이 있으면 role="img"와 aria-label, 없으면 aria-hidden.
 *  - text 는 그림 안 글자를 바꿀 수 있는 그림만 쓴다(지금은 tape 의 이름표 "김대리의 하루").
 *
 * id
 *  - 이야기 컷: station · suite · chief · tape · suite-night
 *  - 장면: 장면 ID 그대로 `b{나이대}-s{01~08}` (src/lib/onair/content/scenes.ts)
 *
 * 구도 기준: 세로 틀(6:7)에서 좌우 15%씩 잘리므로 핵심은 x 60~340 안, 아래 15%(y 255~)에는 중요한 것을 두지 않는다.
 * 그라디언트·클립 id 는 그림마다 useId 로 고유(같은 그림이 한 화면에 여러 장 떠도 충돌 없음).
 *
 * 파일 나눔(동시에 그려도 서로 건드리지 않게)
 *  - band2.tsx + B2S1~8.tsx + art.b2.css : 하늘이의 하루(10대)
 *  - band3.tsx + B3S1~8.tsx + art.b3.css : 한솔 씨의 하루(20대)
 *  - D1~D8.tsx : 김대리의 하루(30~59세) = b4-s01~08
 */
import './art.css';
import './art.b2.css';
import './art.b3.css';
import type { ComponentType } from 'react';
import type { SceneId, StoryArt } from '@/lib/onair/types';
import { StationArt } from './Station';
import { SuiteArt } from './Suite';
import { SuiteNightArt } from './SuiteNight';
import { ChiefArt } from './Chief';
import { TapeArt } from './Tape';
import { BAND2_ART } from './band2';
import { BAND3_ART } from './band3';
import { D1Art } from './D1';
import { D2Art } from './D2';
import { D3Art } from './D3';
import { D4Art } from './D4';
import { D5Art } from './D5';
import { D6Art } from './D6';
import { D7Art } from './D7';
import { D8Art } from './D8';

export type ArtId = StoryArt | SceneId;

export interface SceneArtProps {
  id: ArtId;
  className?: string;
  /** 낭독기용 이름. 없으면 장식으로 취급 */
  label?: string;
  /** 그림 안 글자(tape 의 이름표) */
  text?: string;
}

type ArtComponent = ComponentType<{ text?: string }>;

const STORY_ART: Record<StoryArt, ArtComponent> = {
  station: StationArt,
  suite: SuiteArt,
  chief: ChiefArt,
  tape: TapeArt,
  'suite-night': SuiteNightArt,
};

const BAND4_ART: Record<string, ArtComponent> = {
  'b4-s01': D1Art,
  'b4-s02': D2Art,
  'b4-s03': D3Art,
  'b4-s04': D4Art,
  'b4-s05': D5Art,
  'b4-s06': D6Art,
  'b4-s07': D7Art,
  'b4-s08': D8Art,
};

const ART: Record<string, ArtComponent> = { ...STORY_ART, ...BAND2_ART, ...BAND3_ART, ...BAND4_ART };

const dayIds = (band: 2 | 3 | 4): ArtId[] => Array.from({ length: 8 }, (_, i) => `b${band}-s0${i + 1}` as SceneId);

/** 모든 그림 id(검수 페이지용): 이야기 컷 5 + 하루 8 × 3 */
export const ART_IDS: readonly ArtId[] = ['station', 'suite', 'chief', 'tape', 'suite-night', ...dayIds(2), ...dayIds(3), ...dayIds(4)];

/** 그 id 의 그림이 실제로 있는가(없으면 빈 남색 판이 나온다) */
export const hasArt = (id: string): boolean => Boolean(ART[id]);

export function SceneArt({ id, className, label, text }: SceneArtProps) {
  const Art = ART[id];
  return (
    <svg
      className={className ? `oap-art ${className}` : 'oap-art'}
      viewBox="0 0 400 300"
      preserveAspectRatio="xMidYMid slice"
      width="100%"
      height="100%"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
      data-art={id}
      xmlns="http://www.w3.org/2000/svg"
    >
      {Art ? <Art text={text} /> : <rect width="400" height="300" fill="#1B2233" />}
    </svg>
  );
}
