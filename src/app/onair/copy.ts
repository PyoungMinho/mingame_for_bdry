/**
 * /onair 화면 문구(화면이 직접 쓰는 고정 글). 2판(2026-12-15).
 * 이 파일에 없는 글: 장면·댓글·국장·프로그램 제목·이야기 컷(= src/lib/onair/content), 크레딧(= engine.buildCredits).
 * 금칙어(불행·후회·방황·놓친·행복·치열·여유·보관함, 실제 방송 프로그램 이름)를 쓰지 않는다 — 테스트가 이 파일도 훑는다.
 * 화면을 만드는 사람은 필요한 문구를 자기 구역에 **추가**할 수 있다(있는 문구의 뜻은 바꾸지 않는다).
 */
export const COPY = {
  game: '오늘도 방송은 나갑니다',
  beta: '베타',
  sound: { on: '소리 켜짐', off: '소리 꺼짐' },
  /** 가로로 돌린 낮은 화면에서만 보이는 안내 한 줄 */
  rotate: '세로로 돌려 주세요',
  cancel: '취소',

  title: {
    sub: '편집실 3번 방. 오늘 편집할 원본은 한 사람의 하루입니다.',
    start: '첫 출근하기',
    resume: '이어 하기',
    startOver: '새로 시작',
    startOverSheet: '지금까지 만든 편이 사라져요',
    startOverConfirm: '새로 시작',
    /** 저장 요약. 예) "화요일 · 1편 방송함" */
    saveSummary: (weekday: string, n: number) => `${weekday} · ${n}편 방송함`,
    saveComplete: '세 편 모두 방송함',
    corrupt: '이어 하던 방송을 읽지 못했어요. 새로 시작해요.',
    /** 낭독기용 그림 설명 */
    artLabel: '아침의 방송국 건물',
  },

  story: {
    skip: '건너뛰기',
    next: '화면을 눌러 다음',
    toIdcard: '화면을 눌러 사원증 받기',
    toSchedule: '화면을 눌러 편성표 보기',
    toEdit: '화면을 눌러 편집 시작',
    back: '편성표로 돌아가기',
    cut: (n: number, total: number) => `컷 ${n} / ${total}`,
  },

  idcard: {
    lead: '로비에서 사원증을 만든다.',
    /** 낭독기용 */
    badgeLabel: '사원증',
    ageLabel: '나이',
    ageUnit: '세',
    nickLabel: '별명 (선택)',
    agePlaceholder: '숫자만 적어 주세요',
    nickPlaceholder: '신입 PD',
    note: '나이는 이 기기에만 저장돼요.',
    errRange: '베타는 15~59세만 받아요.',
    errNumber: '나이를 숫자로 적어 주세요.',
    errNick: '8자까지 쓸 수 있어요.',
    issue: '사원증 받기',
    issuedTitle: '사원증이 나왔어요',
    cardCompany: '오늘도 방송국',
    cardRole: '편집 PD',
    cardDept: '편집실 3번 방',
    cardIssued: '발급',
    go: '편집실로',
  },

  schedule: {
    title: '편성표',
    lead: (weekday: string) => `${weekday} 아침. 오늘 편집할 원본을 고르세요.`,
    progress: (n: number) => `이번 주 · 3편 중 ${n}편 방송`,
    open: '편집하기',
    locked: '첫 편을 마치면 열려요',
    done: '방송 완료',
    chiefName: '국장',
    storageNotice: '이 브라우저에서는 나갔다 오면 처음부터 시작해요.',
    noticeClose: '닫기',
  },

  edit: {
    keep: '넣는다',
    pass: '넘긴다',
    slotsLabel: '방송 칸',
    emptySlot: '빈 칸',
    swapAsk: '어느 장면과 바꿀까요?',
    swapCancel: '취소',
    swapWith: (title: string) => `${title}과(와) 바꾸기`,
    mustKeep: '방송 시간이 비어요. 남은 장면은 넣어야 해요.',
    done: '편집 끝. 방송 나갑니다.',
    memoFrom: '국장',
    memoMeta: '카톡 · 방금',
    memoAccept: '수락',
    memoIgnore: '무시',
    memoHint: '수락하면 지금 장면이 방송에 들어가요 (시청률 +3)',
    back: '편성표로 돌아가기',
    backSheet: '이 편의 편집이 처음으로 돌아가요',
    backConfirm: '나가기',
    backCancel: '계속 편집',
    head: (program: string, tape: string) => `${program} · ${tape}`,
    clock: (time: string) => `지금 장면의 시각 ${time}`,
    progress: (n: number, total: number) => `장면 ${n} / ${total}`,
    /** 화면 낭독기 안내(보이지 않는 알림 영역) */
    srKept: (slot: number, title: string, left: number) => `${slot}번 칸에 ${title}을(를) 넣었습니다. ${left === 0 ? '칸이 모두 찼습니다.' : `${left}칸 남았습니다.`}`,
    srSwapped: (slot: number, title: string, out: string) => `${slot}번 칸의 ${out}을(를) 빼고 ${title}을(를) 넣었습니다.`,
    srPassed: (title: string) => `${title}을(를) 넘겼습니다.`,
    srChief: (slot: number, title: string) => `국장 지시로 ${slot}번 칸에 ${title}이(가) 들어갔습니다.`,
  },

  air: {
    onair: 'ON AIR',
    rating: '시청률',
    comments: '댓글',
    sr: (n: number, title: string, caption: string) => `방송 ${n}번째 장면: ${title}. 자막 ${caption}`,
  },

  result: {
    label: '오늘의 시청률',
    aired: '오늘 방송된 장면',
    chiefName: '국장',
    leave: '퇴근하기',
  },

  screening: {
    captionUnaired: '미방송분',
    captionUpcoming: '아직 오지 않은 장면',
    sr: (n: number, total: number, title: string, line: string) => `장면 ${n} / ${total}: ${title}. ${line}`,
  },

  prompt: {
    line: '당신의 인생에도 미방송분이 있지 않나요?',
    button: '장면 고르기',
    lineAired: '당신 인생의 방송분을 골라 주세요',
    buttonAired: '방송분 고르기',
    chiefName: '국장',
  },

  pick: {
    titleUnaired: '미방송분',
    titleAired: '방송분',
    hint: '3장까지 골라 주세요',
    chip: (n: number) => `${n} / 3`,
    limit: '3장까지 고를 수 있어요',
    upcoming: (n: number) => `아직 오지 않은 장면 ${n}장`,
    off: '한 장 이상 골라 주세요',
    make: '크레딧 만들기',
    empty: '고를 장면이 없어요',
    emptyMake: '그대로 크레딧 보기',
  },

  credits: {
    newSeason: '새 시즌 시작',
  },
} as const;
