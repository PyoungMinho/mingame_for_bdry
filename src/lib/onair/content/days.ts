/**
 * 출연자(하루의 주인) — 편마다 한 사람. 얼굴은 그리지 않는다(뒷모습·손·소품). 3판(2026-12-16): 6명.
 * 호칭은 실제 인물을 떠올리게 하지 않는 흔한 이름·직함으로.
 *
 * ── 지켜야 할 것 (content.test.ts, 값은 ./rules.ts) ──
 *  1. program 10자 이하 · guest 6자 이하 · tape 한 줄 22자 이하.
 *  2. fromAge: 플레이어 나이가 이 값 이상이면 "지나온 나이". DAY_ORDER 순서대로 커져야 하고, 가장 어린 하루는 AGE_MIN(15) 이하.
 *  3. orders: 하루마다 정확히 2개(need 하나 · forbid 하나를 권장). scenes 는 그 하루의 장면 ID만.
 *     from 6자 이하 · text 32자 이하 · met/missed 10자 이하. 주문은 웃기되 실제 기업·기관 이름을 쓰지 않는다.
 *     forbid 가 국장이 밀어 주는 장면(다섯 번째)을 막으면 국장과 주문이 부딪친다 — 일부러 넣은 딜레마다.
 *  4. reactions: 방송 뒤에 오는 문자. from 10자 이하 · text 40자 이하.
 *     none(작은 장면 0장 방송) = 사건만 본 가족의 걱정 / some(1~2장) = 본인의 반응 / all(3장) = 한가해 보였다는 윗사람.
 *     웃음은 방송이 만든 오해를 향한다. 출연자를 깎아내리거나 플레이어를 꾸짖지 않는다(메시지를 말로 하지 않는다).
 *  5. 금칙어 금지(./banned-words.ts).
 */
import type { DayId, DayMeta } from '../types';

/** 편성표·상영의 표시 순서(나이 오름차순) */
export const DAY_ORDER: readonly DayId[] = ['haneul', 'daeun', 'hansol', 'kim', 'jung', 'lee'];

export const DAYS: Readonly<Record<DayId, DayMeta>> = {
  haneul: {
    id: 'haneul',
    band: 2,
    program: '쉬는 시간 10분',
    guest: '하늘이',
    guestAge: 17,
    fromAge: 15,
    tape: ['오늘 편집할 원본.', '하늘이, 열일곱. 어느 평범한 하루.'],
    orders: [
      { id: 'haneul-ramen', from: '협찬사', text: '컵라면 나오는 장면 꼭 넣어 주세요.', kind: 'need', scenes: ['b2-s08'], met: '협찬사 만족', missed: '협찬 취소' },
      { id: 'haneul-score', from: '심의실', text: '학생 성적이 나오는 장면은 안 됩니다.', kind: 'forbid', scenes: ['b2-s05'], met: '심의 통과', missed: '심의 경고' },
    ],
    reactions: {
      none: { from: '하늘이 엄마', text: '방송 보고 놀랐다. 우리 애 학교에서 무슨 일 있니?' },
      some: { from: '하늘이', text: 'PD님 저 생각보다 볼 만하네요ㅋㅋ 친구가 캡처함' },
      all: { from: '하늘이 담임', text: '우리 반이 이렇게 평화로웠나요. 교장 선생님이 좋아하십니다.' },
    },
  },
  daeun: {
    id: 'daeun',
    band: 3,
    program: '오늘도 공강',
    guest: '다은이',
    guestAge: 21,
    fromAge: 20,
    tape: ['오늘 편집할 원본.', '다은이, 스물하나. 어느 평범한 하루.'],
    orders: [
      { id: 'daeun-campus', from: '대학 홍보팀', text: '캠퍼스가 예쁜 장면 하나는 넣어 주세요.', kind: 'need', scenes: ['b3-s09', 'b3-s14'], met: '홍보팀 만족', missed: '촬영 협조 취소' },
      { id: 'daeun-grant', from: '학생처', text: '장학금 탈락 얘기는 빼 주세요.', kind: 'forbid', scenes: ['b3-s13'], met: '학생처 안심', missed: '학생처 항의' },
    ],
    reactions: {
      none: { from: '다은이 아빠', text: '딸, 용돈 보냈다. 방송 보니 밥은 먹고 다니는지.' },
      some: { from: '다은이', text: 'PD님 방송 봤어요. 동기들이 저 연예인이래요.' },
      all: { from: '다은이 동기', text: '야 너 과제도 알바도 안 하는 애로 나왔어ㅋㅋㅋ' },
    },
  },
  hansol: {
    id: 'hansol',
    band: 3,
    program: '스물몇 살의 하루',
    guest: '한솔 씨',
    guestAge: 26,
    fromAge: 24,
    tape: ['오늘 편집할 원본.', '한솔 씨, 스물여섯. 어느 평범한 하루.'],
    orders: [
      { id: 'hansol-laundry', from: '협찬사', text: '세제 협찬입니다. 빨래 장면 꼭 넣어 주세요.', kind: 'need', scenes: ['b3-s04'], met: '협찬사 만족', missed: '협찬 취소' },
      { id: 'hansol-late', from: '심의실', text: '밤 11시 이후 장면은 안 됩니다.', kind: 'forbid', scenes: ['b3-s07', 'b3-s08'], met: '심의 통과', missed: '심의 경고' },
    ],
    reactions: {
      none: { from: '한솔 씨 엄마', text: '한솔아 서울 생활 힘들면 내려와라. 김치 보낸다.' },
      some: { from: '한솔 씨', text: '방송 보고 친구가 전화했어요. 또 두 시간 통화함.' },
      all: { from: '식당 사장님', text: '우리 알바가 저렇게 한가한 줄 몰랐네. 내일 얘기 좀 하자.' },
    },
  },
  kim: {
    id: 'kim',
    band: 4,
    program: '평일 생방송',
    guest: '김대리',
    guestAge: 34,
    fromAge: 30,
    tape: ['오늘 편집할 원본.', '김대리, 서른넷. 어느 평범한 하루.'],
    orders: [
      { id: 'kim-coffee', from: '협찬사', text: '커피 협찬입니다. 커피 나오는 장면 꼭.', kind: 'need', scenes: ['b4-s01'], met: '협찬사 만족', missed: '협찬 취소' },
      { id: 'kim-bank', from: '광고주', text: '은행이 광고주입니다. 대출 장면은 빼 주세요.', kind: 'forbid', scenes: ['b4-s05'], met: '광고주 안심', missed: '광고주 항의' },
    ],
    reactions: {
      none: { from: '김대리 어머니', text: '얘, 너 회사에서 무슨 일 있니. 밥은 먹고 다니니.' },
      some: { from: '김대리', text: '방송 잘 봤습니다. 보고 나서 오랜만에 선배한테 전화했어요.' },
      all: { from: '김대리 팀장', text: '김대리가 이렇게 한가한 줄 몰랐네. 내일 얘기 좀 하지.' },
    },
  },
  jung: {
    id: 'jung',
    band: 4,
    program: '퇴근 후 2라운드',
    guest: '정과장',
    guestAge: 43,
    fromAge: 40,
    tape: ['오늘 편집할 원본.', '정과장, 마흔셋. 어느 평범한 하루.'],
    orders: [
      { id: 'jung-study', from: '협찬사', text: '학습지 협찬. 아이가 공부하는 장면 꼭.', kind: 'need', scenes: ['b4-s14', 'b4-s15'], met: '협찬사 만족', missed: '협찬 취소' },
      { id: 'jung-exec', from: '사장실', text: '임원이 서류 반려하는 장면은 빼세요.', kind: 'forbid', scenes: ['b4-s11'], met: '사장실 안심', missed: '사장실 호출' },
    ],
    reactions: {
      none: { from: '정과장 어머니', text: '방송 봤다. 애 키우랴 일하랴. 주말에 반찬 해 간다.' },
      some: { from: '정과장네 아이', text: '우리 집 티비 나왔어! 선생님도 봤대!' },
      all: { from: '정과장 상무', text: '정 과장, 산책은 잘 봤네. 보고서는 언제 쓰나.' },
    },
  },
  lee: {
    id: 'lee',
    band: 4,
    program: '부장님 나가십니다',
    guest: '이부장',
    guestAge: 55,
    fromAge: 50,
    tape: ['오늘 편집할 원본.', '이부장, 쉰다섯. 어느 평범한 하루.'],
    orders: [
      { id: 'lee-water', from: '협찬사', text: '생수 협찬입니다. 약수터 장면 꼭 넣어 주세요.', kind: 'need', scenes: ['b4-s17'], met: '협찬사 만족', missed: '협찬 취소' },
      { id: 'lee-hr', from: '인사팀', text: '희망퇴직 얘기는 방송에 내지 마세요.', kind: 'forbid', scenes: ['b4-s18'], met: '인사팀 안심', missed: '인사팀 호출' },
    ],
    reactions: {
      none: { from: '이부장 딸', text: '방송 봤어요. 등록금은 제가 알바해서 보탤게요.' },
      some: { from: '이부장', text: '허허, 방송 잘 봤네. 부서 단톡방이 아주 시끄러워.' },
      all: { from: '이부장 사장', text: '이 부장, 회사에 약수 뜨러 다니나? 월요일에 보세.' },
    },
  },
};
