import './onair.css';
import './onair.ending.css';
import './onair.review.css';
import './onair.desk.css';
import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';

/**
 * /onair 전용 레이아웃. 루트 layout.tsx·globals.css·providers.tsx 무수정 — 스타일은 `.oap-root` 범위의 onair.css(공통·본편) + onair.ending.css(상영~크레딧) + onair.review.css(주간 회의).
 *  - 루트의 제목 템플릿이 붙지 않게 title.absolute.
 *  - 베타: 검색 노출 끔(선례 monthly-close). OG 이미지는 2단계.
 *  - 설명 문구에 반전(미방송분)을 쓰지 않는다.
 */
const TITLE = '오늘도 방송은 나갑니다';
const DESCRIPTION = '신입 PD가 되어 한 사람의 하루를 시청률에 맞춰 편집하는 10분짜리 방송국 게임.';

export const metadata: Metadata = {
  metadataBase: new URL('https://project-orsrw.vercel.app'),
  title: { absolute: TITLE },
  description: DESCRIPTION,
  applicationName: TITLE,
  appleWebApp: { capable: true, title: TITLE, statusBarStyle: 'black-translucent' },
  openGraph: { type: 'website', locale: 'ko_KR', title: TITLE, description: DESCRIPTION, siteName: TITLE, url: '/onair' },
  robots: { index: false, follow: false },
  formatDetection: { telephone: false, email: false, address: false },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  viewportFit: 'cover',
  themeColor: '#0b0f1a',
};

export default function OnairLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
