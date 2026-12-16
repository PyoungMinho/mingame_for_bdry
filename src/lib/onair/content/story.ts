/**
 * 이야기 컷 — 게임의 처음과 끝을 잇는 그림 + 한 줄 글.
 *  arrive: 타이틀 → 방송국 앞(첫 출근). 이 뒤에 사원증을 받는다.
 *  brief:  사원증 → 편집실 → 국장. 이 뒤에 편성표.
 *  finale: 마지막 편(2주차 금요일)이 끝난 밤. 이 뒤에 화면이 꺼지고 "미방송분"이 나온다.
 *
 * 규칙: 한 줄 22자 이하. 설명하지 않는다 — finale 는 "무엇이 남았는지"를 말하지 않고 보여 주기만 한다.
 * 금칙어(./banned-words.ts) 금지.
 */
import type { StoryContent } from '../types';

export const STORY: StoryContent = {
  arrive: [{ art: 'station', lines: ['월요일 아침 8시 52분.', '첫 출근이다.'] }],
  brief: [
    { art: 'suite', lines: ['편집실 3번 방.', '모니터 여섯 대가 나를 본다.'] },
    { art: 'chief', speaker: '국장', lines: ['신입, 방송은 시청률이야.', '잔잔한 건 빼. 사람들 채널 돌려.'] },
  ],
  finale: [
    { art: 'suite-night', lines: ['금요일 밤 11시 40분.', '모두 퇴근한 편집실.'] },
    { art: 'suite-night', lines: ['모니터 하나가 아직 켜져 있다.'] },
  ],
  finaleByRank: {
    main: '새 명패에는 메인 PD라고 적혀 있다.',
    pd: '새 명패에는 PD라고 적혀 있다.',
    trainee: '명패에는 아직 수습이라고 적혀 있다.',
    archive: '짐은 자료실로 옮겨 두었다.',
  },
};
