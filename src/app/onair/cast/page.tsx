import '../long/long.css';
import './cast.css';
import type { Metadata } from 'next';
import { CastApp } from './CastApp';

/**
 * /onair/cast — "섭외·현장·편집" 뼈대(시제품, 글자만). 편성 뼈대(/onair/slot)에서 재밌다는 말이 나온
 * 섭외를 남기고, 그 뒤에 촬영 현장과 편집을 붙였다.
 * 검색에 걸리지 않게 하고, 본편 어디에서도 이 주소로 이어 주지 않는다.
 */
export const metadata: Metadata = {
  title: { absolute: '섭외 뼈대 — 오늘도 방송은 나갑니다' },
  robots: { index: false, follow: false },
};

export default function CastPage() {
  return <CastApp />;
}
