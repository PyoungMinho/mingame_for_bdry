/**
 * /onair — 화면 표기 도우미(완성본). 화면 부품이 import 해도 되는 유일한 lib 값 모듈.
 * 소유: 프론트팀장(수정 금지). 표기를 바꾸고 싶으면 팀장에게.
 */
import { BAND_AGE } from './constants';
import type { BandId, EpisodeOrdinal } from './types';

/** 0.1% 단위 정수 → "19.2" (숫자만, % 기호는 화면이 붙인다) */
export function formatRating(tenths: number): string {
  const t = Math.max(0, Math.round(tenths));
  return `${Math.floor(t / 10)}.${t % 10}`;
}

/** 화면 낭독기용 "시청률 19.2퍼센트" */
export function speakRating(tenths: number): string {
  return `시청률 ${formatRating(tenths)}퍼센트`;
}

/** 1204 → "1,204" (로케일 비의존) */
export function formatCount(n: number): string {
  const s = String(Math.max(0, Math.round(n)));
  return s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** 4 → "30~59세 편" */
export function bandLabel(band: BandId): string {
  const r = BAND_AGE[band];
  return band === 5 ? `${r.min}세 이상 편` : `${r.min}~${r.max}세 편`;
}

const ORDINALS = ['첫 번째 편', '두 번째 편', '세 번째 편'] as const;

/** 0 → "첫 번째 편" */
export function ordinalLabel(ordinal: EpisodeOrdinal): string {
  return ORDINALS[ordinal];
}

/** "30~59세 편 · 첫 번째 편" (S3·S5 위 작은 줄) */
export function episodeEyebrow(band: BandId, ordinal: EpisodeOrdinal): string {
  return `${bandLabel(band)} · ${ordinalLabel(ordinal)}`;
}

/** 'YYYY-MM-DD' → "2026.12.14" */
export function formatIssued(issuedOn: string): string {
  return issuedOn.replace(/-/g, '.');
}

/** 별명 첫 글자(사원증 이니셜 원). 빈 별명이면 기본 별명의 첫 글자 */
export function initialOf(nickname: string, fallback: string): string {
  const name = nickname.trim() || fallback;
  return Array.from(name)[0] ?? '';
}

/** 글자 수(서로게이트 쌍을 한 글자로) — 별명 8자 검사, 콘텐츠 글자 수 검사에 같은 기준을 쓴다 */
export function charCount(s: string): number {
  return Array.from(s).length;
}
