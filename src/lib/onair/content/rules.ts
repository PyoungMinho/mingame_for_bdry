/**
 * /onair 콘텐츠 규칙 — content.test.ts 가 이 값으로 검사한다. 3판(2026-12-16).
 * 글자 수는 공백 포함, Array.from(s).length 기준(format.charCount 와 같음).
 */
export const CONTENT_RULES = {
  /** 하루(출연자) 수 */
  dayCount: 6,
  /** 장면 ID 형식 */
  idPattern: /^b[1-5]-s\d{2}$/,
  /** 시각 'HH:MM' */
  timePattern: /^([01]\d|2[0-3]):[0-5]\d$/,
  /** 제목: 14자 이하, 띄어 쓴 한 낱말 7자 이하 */
  titleMax: 14,
  titleWordMax: 7,
  /** 한 줄 글: 14~22자(화면 폭 360에서 한 줄) */
  lineMin: 14,
  lineMax: 22,
  /** 종류별 평균 제목·한 줄 글 길이 차이 상한(글자) — 길이가 종류 힌트가 되면 안 된다 */
  kindAvgLengthGap: 3,
  /** 시청률 풍선 꼬리말 */
  cueMax: 12,
  /** 방송 자막 */
  captionMax: 26,
  /** 4판: 낚시 자막(장면마다 하나) */
  baitMax: 24,
  /** 장면별 댓글: 정확히 2개, 한 줄 20자 이하 */
  sceneComments: 2,
  commentMax: 20,
  /** 국장 카톡(2줄 안, 편마다 하나 = 6개) · 한마디(1줄) · 주간 회의 · 첫 카드 · 방송분 갈래 말풍선 */
  chiefMemoCount: 6,
  chiefMemoMax: 38,
  chiefResultMax: 17,
  chiefReviewMax: 34,
  chiefFirstMax: 38,
  chiefBranchMax: 24,
  chiefResultTiersMin: 3,
  chiefResultLinesMin: 2,
  /** 프로그램 제목(괄호 없이) · 출연자 호칭 · 이야기 컷 한 줄 */
  programMax: 10,
  guestMax: 6,
  storyLineMax: 22,
  /** 주문: 하루마다 2개. 보낸 곳 · 글 · 결과 풍선 글 */
  ordersPerDay: 2,
  orderFromMax: 6,
  orderTextMax: 32,
  orderResultMax: 10,
  /** 방송 뒤 문자: 보낸 사람 · 글 */
  reactionFromMax: 10,
  reactionTextMax: 40,
} as const;
