import '../long/long.css';
import '../cast/cast.css';
import './pd.css';
import type { Metadata } from 'next';
import { PdApp } from './PdApp';

/**
 * /onair/pd — 통합 뼈대(시제품, 글자만). 설계는 docs/planning/onair-unified-onepage.md.
 * 섭외 뼈대(/onair/cast)를 뼈대로 3시즌, 시간대 사다리, 1년 뒤의 사람들, PD 특기, 구 PD, 생방송, 낚시 자막을 얹었다.
 * 검색에 걸리지 않게 하고, 본편 어디에서도 이 주소로 이어 주지 않는다.
 */
export const metadata: Metadata = {
  title: { absolute: '통합 뼈대 — 오늘도 방송은 나갑니다' },
  robots: { index: false, follow: false },
};

export default function PdPage() {
  return <PdApp />;
}
