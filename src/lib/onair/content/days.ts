/**
 * 출연자(하루의 주인) — 편마다 한 사람. 얼굴은 그리지 않는다(뒷모습·손·소품).
 * 호칭은 실제 인물을 떠올리게 하지 않는 흔한 이름·직함으로.
 */
import type { DayMeta, PlayBand } from '../types';

export const DAYS: Readonly<Record<PlayBand, DayMeta>> = {
  2: {
    band: 2,
    guest: '하늘이',
    guestAge: 17,
    tape: ['오늘 편집할 원본.', '하늘이, 열일곱. 어느 평범한 하루.'],
  },
  3: {
    band: 3,
    guest: '한솔 씨',
    guestAge: 26,
    tape: ['오늘 편집할 원본.', '한솔 씨, 스물여섯. 어느 평범한 하루.'],
  },
  4: {
    band: 4,
    guest: '김대리',
    guestAge: 34,
    tape: ['오늘 편집할 원본.', '김대리, 서른넷. 어느 평범한 하루.'],
  },
};
