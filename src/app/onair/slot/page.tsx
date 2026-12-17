import '../long/long.css';
import './slot.css';
import type { Metadata } from 'next';
import { SlotApp } from './SlotApp';

/**
 * /onair/slot — "편성·섭외" 뼈대(시제품, 글자만). 긴 판 뼈대(/onair/long)와 비교하려고 만든 두 번째 뼈대다.
 * 검색에 걸리지 않게 하고, 본편 어디에서도 이 주소로 이어 주지 않는다.
 */
export const metadata: Metadata = {
  title: { absolute: '편성 뼈대 — 오늘도 방송은 나갑니다' },
  robots: { index: false, follow: false },
};

export default function SlotPage() {
  return <SlotApp />;
}
