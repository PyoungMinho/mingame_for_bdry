import type { LucideIcon } from 'lucide-react';
import {
  Briefcase,
  Clapperboard,
  Crown,
  MapPinned,
  Rewind,
  ShieldCheck,
  Sheet,
  Sigma,
  Skull,
  Spade,
  Speaker,
  UserSearch,
  Waypoints,
} from 'lucide-react';

/**
 * 메인 화면(모음) 카드 데이터. 화면은 이 파일만 읽는다.
 *
 * 카드를 추가하려면 SERVICES 배열에 한 덩어리를 넣으면 된다.
 *  - 배열에 적힌 순서가 곧 화면 순서다(같은 묶음 안에서 위에 있을수록 먼저 나온다).
 *  - href 는 배포 브랜치(mingame/main)에 실제로 올라간 경로만 적는다. 로컬에만 있는 경로는 넣지 않는다.
 *  - 아직 공개하기 이른 서비스는 지우지 말고 hidden: true 로 둔다(화면에서만 빠진다).
 *  - 아이콘은 lucide-react 에서 고른다. 이모지는 쓰지 않는다.
 */

export const SITE_NAME = '팀메이크';
export const SITE_TAGLINE = '만든 것들을 한곳에 모았어요';

export type ServiceGroupId = 'solo' | 'together' | 'tool';

export interface ServiceGroup {
  readonly id: ServiceGroupId;
  /** 묶음 제목 */
  readonly title: string;
  /** 제목 옆에 붙는 짧은 설명 */
  readonly note: string;
}

export interface Service {
  /** 고유 이름(영문). 화면의 key 로 쓴다 */
  readonly id: string;
  /** 이동할 경로. 반드시 '/'로 시작한다 */
  readonly href: string;
  readonly name: string;
  /** 한 줄 설명. PC 카드에서 두 줄을 넘지 않게 45자까지 */
  readonly summary: string;
  readonly group: ServiceGroupId;
  /** 고를 때 도움이 되는 사실 한두 개(인원·시간 등). 각 서비스 화면에 적힌 값만 쓴다 */
  readonly facts: readonly string[];
  readonly icon: LucideIcon;
  /** 베타 배지를 붙인다 */
  readonly beta?: boolean;
  /** true 면 화면에 나오지 않는다 */
  readonly hidden?: boolean;
}

/** 묶음 순서 = 화면에 나오는 순서 */
export const GROUPS: readonly ServiceGroup[] = [
  { id: 'solo', title: '혼자 하기', note: '지금 바로, 혼자서' },
  { id: 'together', title: '같이 하기', note: '동료·친구와 방을 만들어서' },
  { id: 'tool', title: '도구', note: '필요할 때 꺼내 쓰는' },
];

export const SERVICES: readonly Service[] = [
  // ── 혼자 하기 ──────────────────────────────────────────────
  {
    id: 'liar',
    href: '/liar',
    name: '거짓말로 대표까지',
    summary: '거짓말을 기억해서 맞춰야 살아남아요. 인턴에서 대표까지 가는 직장 생존 게임.',
    group: 'solo',
    facts: ['혼자', '약 15분'],
    icon: Briefcase,
  },
  {
    id: 'witness',
    href: '/witness',
    name: '목격자는 AI',
    summary: '용의자는 넷, 증인은 스피커 하나. 행동 13번 안에 거짓말을 깨는 추리.',
    group: 'solo',
    facts: ['혼자', '약 25분'],
    icon: Speaker,
  },
  {
    id: 'rewind',
    href: '/rewind',
    name: '인생 2회차',
    summary: '서른셋의 기억으로 2000년에 눈을 떠요. 실제 시세로 사고팔아 자산을 불려요.',
    group: 'solo',
    facts: ['혼자', '실제 시세 반영'],
    icon: Rewind,
  },
  {
    id: 'zombie',
    href: '/zombie',
    name: '좀비 터지면',
    summary: '토요일 오후 2시, 긴급재난문자가 울려요. 선택 하나로 갈리는 서울 생존기.',
    group: 'solo',
    facts: ['혼자', '한 판 25~30분'],
    icon: Skull,
  },
  {
    id: 'dongne',
    href: '/dongne',
    name: '동네고수',
    summary: '실루엣만 보고 대한민국 시·군·구를 6번 안에 맞히는 매일 퀴즈.',
    group: 'solo',
    facts: ['혼자', '매일 1문제'],
    icon: MapPinned,
  },
  {
    id: 'office-archetype',
    href: '/office-archetype',
    name: '직장인 성향 분석기',
    summary: 'MBTI 말고, 진짜 회사에서의 내 모습. 여덟 가지 직장 유형 테스트.',
    group: 'solo',
    facts: ['10문항', '1분'],
    icon: UserSearch,
  },
  {
    id: 'onair',
    href: '/onair',
    name: '오늘도 방송은 나갑니다',
    summary: '신입 PD가 되어 한 사람의 하루를 시청률에 맞춰 편집하는 방송국 게임.',
    group: 'solo',
    facts: ['혼자', '약 10분'],
    icon: Clapperboard,
    beta: true,
    // 라이브는 2판. 새 판이 배포되면 아래 한 줄을 지운다
    hidden: true,
  },

  // ── 같이 하기 ──────────────────────────────────────────────
  {
    id: 'gung',
    href: '/gung',
    name: '세자 독살 사건',
    summary: '오늘 밤 세자가 독살당했어요. 폰 하나씩 들고 말로 푸는 궁중 추리.',
    group: 'together',
    facts: ['4~6명', '약 35분'],
    icon: Crown,
  },
  {
    id: 'pae',
    href: '/pae',
    name: '오후의 패',
    summary: '점심시간에 동료들과 한 판. 방 코드만 나누면 시작하는 타일 카드게임.',
    group: 'together',
    facts: ['3~5명', '한 판 5분'],
    icon: Spade,
  },
  {
    id: 'monthly-close',
    href: '/monthly-close',
    name: '월마감',
    summary: '엑셀처럼 생긴 화면에서 상대 칸을 찾아 맞히는 1대1 좌표 해전.',
    group: 'together',
    facts: ['2명', '혼자 연습 가능'],
    icon: Sheet,
    beta: true,
  },

  // ── 도구 ───────────────────────────────────────────────────
  {
    id: 'moira',
    href: '/moira',
    name: '모이라',
    summary: '모두에게 공평한 중간 지점을 찾고, 카톡 투표로 약속을 정해요.',
    group: 'tool',
    facts: ['친구·동료 약속'],
    icon: Waypoints,
  },
  {
    id: 'munje-factory',
    href: '/factory',
    name: '문제팩토리',
    summary: '주제만 넣으면 수능 유형 그대로 문제를 만들고 채점·해설까지 해 줘요.',
    group: 'tool',
    facts: ['학생 자습', '강사용 시험지'],
    icon: Sigma,
  },
  {
    id: 'cloudcheck',
    href: '/cloudcheck',
    name: '문단속 5',
    summary: 'AWS·Azure 설정 다섯 곳에서 위험 신호를 찾아 주는 무료 교육 도구.',
    group: 'tool',
    facts: ['AWS', 'Azure'],
    icon: ShieldCheck,
    beta: true,
    // 보안 도구라 실제 계정 검증(자체 공개 기준)을 통과하면 아래 한 줄을 지운다
    hidden: true,
  },
];

/** 화면에 나올 카드만(hidden 제외), 묶음별로 */
export function servicesByGroup(): { group: ServiceGroup; items: Service[] }[] {
  return GROUPS.map((group) => ({
    group,
    items: SERVICES.filter((s) => s.group === group.id && !s.hidden),
  })).filter((g) => g.items.length > 0);
}

export function visibleCount(): number {
  return SERVICES.filter((s) => !s.hidden).length;
}
