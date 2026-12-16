import type { Metadata, Viewport } from 'next';
import { Hub } from './_hub/Hub';
import { SITE_NAME } from './_hub/services';

/**
 * 메인 화면(/) — 이 사이트에 올라간 서비스 모음. 화면과 카드 데이터는 ./_hub 에 있다.
 * 문제팩토리 첫 화면은 /factory 로 옮겼다(루트 layout.tsx 의 기본 제목·설명은 그쪽이 그대로 물려받는다).
 *
 * 루트 layout.tsx 는 문제팩토리 메타(제목 템플릿 "%s | 문제팩토리", 앱 이름, 키워드, 아이콘)를 깔아 두므로
 * 여기서 전부 덮어쓴다. 공유 파일(layout.tsx·providers.tsx·globals.css)은 건드리지 않는다.
 */
const SITE_URL = 'https://project-orsrw.vercel.app';
const TITLE = `${SITE_NAME} — 게임과 도구 모음`;
const DESCRIPTION = '혼자 하는 게임, 같이 하는 게임, 쓸모 있는 도구를 한곳에 모았어요. 설치도 가입도 없이 누르면 바로 열려요.';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { absolute: TITLE },
  description: DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: ['웹 게임', '무료 게임', '추리 게임', '직장인 게임', '선택형 게임', '온라인 도구'],
  authors: [{ name: SITE_NAME }],
  creator: SITE_NAME,
  appleWebApp: { capable: true, title: SITE_NAME, statusBarStyle: 'default' },
  icons: {
    icon: [{ url: '/hub/icon.svg', type: 'image/svg+xml' }],
    shortcut: '/hub/icon.svg',
    apple: '/hub/icon.svg',
  },
  openGraph: {
    type: 'website',
    locale: 'ko_KR',
    title: TITLE,
    description: DESCRIPTION,
    siteName: SITE_NAME,
    url: '/',
  },
  twitter: { card: 'summary', title: TITLE, description: DESCRIPTION },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: '#FFFFFF',
};

export default function HomePage() {
  return <Hub />;
}
