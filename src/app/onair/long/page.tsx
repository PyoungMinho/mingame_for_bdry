import './long.css';
import type { Metadata } from 'next';
import { LongApp } from './LongApp';

/**
 * /onair/long — "긴 판" 뼈대(시제품, 글자만). 본편(/onair)과 따로 돈다.
 * 검색에 걸리지 않게 하고, 본편 어디에서도 이 주소로 이어 주지 않는다.
 */
export const metadata: Metadata = {
  title: { absolute: '긴 판 뼈대 — 오늘도 방송은 나갑니다' },
  robots: { index: false, follow: false },
};

export default function LongPage() {
  return <LongApp />;
}
