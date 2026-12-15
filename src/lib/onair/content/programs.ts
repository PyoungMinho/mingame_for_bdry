/**
 * 프로그램 제목 — 국장이 지은 촌스러운 제목(괄호〈〉 없이 저장, 화면도 괄호 없이 씀).
 * 소유: **기획팀**(다듬을 수 있음). 기본값은 방향서 §5-6. 기획팀장 확인(2026-12-14): 기본값 그대로 쓴다.
 *
 * ── 지켜야 할 것 (content.test.ts) ──
 *  1. export 이름 그대로: PROGRAM_TITLES(나이대 1~5 모두), PROGRAMS_PLACEHOLDER.
 *  2. 각 10자 이하. 시기 느낌 단어(치열·여유 등)·실제 방송 프로그램 이름 금지(./banned-words.ts).
 */
import type { BandId } from '../types';

export const PROGRAM_TITLES: Readonly<Record<BandId, string>> = {
  1: '오늘의 놀이터',
  2: '쉬는 시간 10분',
  3: '스물몇 살의 하루',
  4: '평일 생방송',
  5: '아침 산책 생중계',
};

/** 방향서 기본값을 그대로 쓰기로 했으면 이대로 false 로 바꿔도 된다 */
export const PROGRAMS_PLACEHOLDER = false;
