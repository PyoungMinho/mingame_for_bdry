import { OnairApp } from './OnairApp';

/**
 * 서버 컴포넌트 — 클라이언트 앱을 그린다. 이 게임은 전부 기기 안 상태(localStorage)라 서버에서 가져올 데이터가 없다.
 * 저장은 마운트 뒤에 읽으므로 서버 렌더는 빈 껍데기(phase 'boot')다.
 */
export default function OnairPage() {
  return <OnairApp />;
}
