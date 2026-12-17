/**
 * /onair/slot — "편성·섭외" 뼈대의 글(2026-12-17, 시제품). 숫자·규칙은 ./rules.ts.
 *
 * 지킨 것: 연예인은 전부 지어낸 사람이다(직함 + 지어낸 별명, 실제 인물을 떠올리게 하는 이름 없음).
 * 프로그램 이름도 지어낸 것이다(실제 방송 프로그램 이름 없음). 조용한 프로의 주인공은 긴 판 뼈대의 세 사람.
 * 웃음은 방송국·국장·센 프로를 향한다. 메시지를 글로 말하지 않는다.
 */
import type { EndingId, EventId, Genre, Kind, Level, ProgId, SlotId, StarId, Tier } from './rules';

export const CHANNEL = '채널 13';

export const SLOT_TEXT: Readonly<Record<SlotId, { time: string; note: string; viewers: number }>> = {
  morning: { time: '아침 7시', note: '출근 준비하며 틀어 둔다', viewers: 40 },
  noon: { time: '낮 2시', note: '식당 텔레비전이 본다', viewers: 35 },
  prime: { time: '저녁 8시', note: '황금 시간대', viewers: 100 },
  late: { time: '밤 11시', note: '자기 전에 본다', viewers: 70 },
  dawn: { time: '새벽 3시', note: '거의 아무도 안 본다', viewers: 10 },
};

export const KIND_TEXT: Readonly<Record<Kind, string>> = { stim: '센 프로', quiet: '조용한 프로' };
export const GENRE_TEXT: Readonly<Record<Genre, string>> = { audition: '오디션', talk: '토크', food: '먹방', variety: '예능', love: '연애', docu: '다큐' };
/** '~을/를'을 붙인 꼴 */
export const GENRE_OBJ: Readonly<Record<Genre, string>> = { audition: '오디션을', talk: '토크를', food: '먹방을', variety: '예능을', love: '연애 프로를', docu: '다큐를' };

export const PROG_TEXT: Readonly<Record<ProgId, { name: string; desc: string }>> = {
  audition: { name: '전국 독설 오디션', desc: '심사위원이 참가자보다 말이 많다' },
  expose: { name: '다 말해 폭로 토크', desc: '녹화가 끝나면 다들 변호사를 찾는다' },
  spicy: { name: '매운맛 먹방 대결', desc: '지는 쪽이 한 그릇 더 먹는다' },
  prank: { name: '깜짝 속임수 대작전', desc: '속이는 쪽이 더 떤다' },
  dating: { name: '연애 서바이벌 마지막 문자', desc: '문자 한 통에 여덟 명이 운다' },
  walk: { name: '김대리의 세 정거장', desc: '퇴근길에 세 정거장 먼저 내려 걷는다. 그게 전부다' },
  garden: { name: '이부장의 옥상 텃밭', desc: '상추에 물을 준다. 가끔 토마토도 나온다' },
  table: { name: '남의 집 저녁 밥상', desc: '식구들이 둘러앉아 밥을 먹는다. 반찬은 세 가지' },
  eaves: { name: '하늘이의 처마 밑', desc: '비 오는 날 처마 밑에 서 있는다. 10분짜리' },
  radio: { name: '밤에 읽는 사연', desc: '사연을 읽고 한참 말이 없다' },
};

/** subj: '~이/가'를 붙인 꼴 */
export const STAR_TEXT: Readonly<Record<StarId, { name: string; subj: string; desc: string }>> = {
  mc: { name: '국민 MC 강산', subj: '국민 MC 강산이', desc: '어디에 앉혀도 본전은 한다' },
  judge: { name: '독설가 차 선생', subj: '독설가 차 선생이', desc: '칭찬을 하면 방송 사고로 친다' },
  idol: { name: '아이돌 루미', subj: '아이돌 루미가', desc: '팬들이 편성표를 외운다' },
  mukbang: { name: '먹방 유튜버 밥공기', subj: '먹방 유튜버 밥공기가', desc: '방송보다 댓글을 먼저 읽는다' },
  trot: { name: '트로트 신동 한별', subj: '트로트 신동 한별이', desc: '어르신들이 채널을 안 돌린다' },
  mom: { name: '국민 엄마 오 여사', subj: '국민 엄마 오 여사가', desc: '밥 먹었냐는 말로 시청률을 올린다' },
  rookie: { name: '무명 배우 은재', subj: '무명 배우 은재가', desc: '아직 아무도 모른다. 쓸수록 크게 자란다' },
  comic: { name: '신인 개그맨 도토리', subj: '신인 개그맨 도토리가', desc: '웃기려고 하면 안 웃기다' },
};

export const TIER_TEXT: Readonly<Record<Tier, string>> = { S: '특급', A: 'A급', B: 'B급', C: '신인' };
export const LIKES_TEXT: Readonly<Record<Kind | 'any', string>> = { stim: '센 프로에서 +2', quiet: '조용한 프로에서 +2', any: '어디서든 같음' };

export const LEVEL_TEXT: Readonly<Record<Level, { name: string; perk: string }>> = {
  1: { name: '동네 방송', perk: '섭외 2명까지 · 신인과 B급' },
  2: { name: '지역 방송', perk: '섭외 3명까지 · A급이 시장에 나온다' },
  3: { name: '전국 방송', perk: '섭외 3명까지 · 특급이 시장에 나온다' },
};

export const EVENT_TEXT: Readonly<Record<EventId, { title: string; effect: string }>> = {
  boom: { title: '광고 시장이 살아났다.', effect: '이번 개편 수입 1.5배' },
  bust: { title: '광고주들이 지갑을 닫았다.', effect: '이번 개편 수입 절반' },
  healing: { title: '잔잔한 방송이 유행이다.', effect: '이번 개편 조용한 프로 +4' },
  crackdown: { title: '자극적인 방송에 심의가 세졌다.', effect: '이번 개편 센 프로 −4' },
  heat: { title: '열대야로 다들 늦게 잔다.', effect: '이번 개편 밤 11시 시청자가 저녁 8시만큼' },
};

export const SEASON_NAME = (season: number): string => `${Math.ceil(season / 2)}년차 ${season % 2 === 1 ? '봄' : '가을'} 개편`;

export const ENDING_TEXT: Readonly<Record<EndingId, { title: string; lines: string[] }>> = {
  fired: { title: '해임', lines: ['편성 PD 자리에 새 사람이 왔다.', '국장: "자료실에 자리 하나 비었어."'] },
  top: { title: '시청률 1위', lines: ['마지막 해, 채널은 시청률 1위를 했다.', '당신은 편성국장이 됐다.', '간판이라고 부를 프로는 끝내 없었다.'] },
  signature: { title: '간판 프로그램', lines: ['시청률은 평범했다.', '그런데 사람들이 채널 이름 대신 「{name}」 하는 데라고 부른다.'] },
  legend: {
    title: '10년 갈 채널',
    lines: ['마지막 해, 채널은 시청률 1위를 했다.', '사람들은 채널 이름 대신 「{name}」 하는 데라고 부른다.', '국장은 이게 왜 되는지 아직 모른다.'],
  },
  plain: { title: '무난한 3년', lines: ['3년을 채웠다.', '국장: "본전은 했어."'] },
  scrape: { title: '턱걸이 3년', lines: ['경위서 한 장을 서랍에 넣고 3년을 채웠다.', '국장: "애매해. 나처럼."'] },
};

/** 방송 직후 국장 한마디(시청률 합계가 높은 순으로 찾는다) */
export const CHIEF_RESULT: readonly { min: number; line: string }[] = [
  { min: 68, line: '편성국 난리 났어! 내 꿈에 나온 숫자야.' },
  { min: 56, line: '자네 좀 하는구만. 내일 사장님께 자랑한다.' },
  { min: 46, line: '본전은 했어.' },
  { min: 38, line: '애매해. 나처럼.' },
  { min: 0, line: '졸려. 광고주가 잠들었어.' },
];
export const chiefLine = (total: number): string => (CHIEF_RESULT.find((c) => total >= c.min) ?? CHIEF_RESULT[CHIEF_RESULT.length - 1]).line;

export const CHIEF_YEAR = {
  pass: ['목표 넘겼네. 내년엔 더 올려.', '또 넘겼어. 자네가 우리 국 에이스야.', '3년 내내 넘겼구만. 자네 내 자리 넘보나?'],
  fail: '미달이야. 경위서 써 와. 한 장 더 쓰면 자리 뺀다.',
  failFinal: '마지막 해에 미달이라니. 경위서는 써 놓고 가.',
  failOut: '또 미달이야. 더는 못 봐줘.',
} as const;
