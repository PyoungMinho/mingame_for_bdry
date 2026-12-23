import type { Metadata } from 'next';
import { HumApp } from './HumApp';

/**
 * /hum — 콧노래로 영화음악 만들기(소리 시제품).
 * 확인하려는 것은 하나다: 콧노래가 듣기 좋은 음악이 되는가. 방 만들기와 같이 하기는 아직 없다.
 */
const TITLE = '콧노래 영화음악 (시험판)';
const DESCRIPTION = '전 애인 결혼식에 왔다. 장면마다 흥얼거리면 악기로 바꿔서 1분짜리 영화음악으로 만들어요.';

/** 루트(문제팩토리) 소개가 링크 카드에 딸려 나오지 않게 여기서 덮어쓴다 */
export const metadata: Metadata = {
  metadataBase: new URL('https://project-orsrw.vercel.app'),
  applicationName: TITLE,
  authors: [{ name: TITLE }],
  creator: TITLE,
  appleWebApp: { title: TITLE },
  keywords: ['콧노래', '허밍', '영화음악'],
  title: { absolute: TITLE },
  description: DESCRIPTION,
  openGraph: { title: TITLE, description: DESCRIPTION, type: 'website', locale: 'ko_KR', siteName: TITLE, url: '/hum' },
  twitter: { card: 'summary', title: TITLE, description: DESCRIPTION },
  robots: { index: false, follow: false },
};

export default function HumPage() {
  return <HumApp />;
}
