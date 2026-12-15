import { describe, expect, it } from 'vitest';
import { MEMO_AT } from '../constants';
import type { ContentBundle, Scene } from '../types';
import { CONTENT, CONTENT_PLACEHOLDER, validateContent } from './index';

describe('진짜 콘텐츠', () => {
  it('임시 자료가 남아 있지 않다', () => {
    expect(CONTENT_PLACEHOLDER).toBe(false);
  });
  it('모든 규칙을 지킨다(글자 수·종류 배치·금칙어·댓글·국장·이야기 컷)', () => {
    expect(validateContent(CONTENT)).toEqual([]);
  });

  it('사람 눈 점검: 세 하루의 시각이 뒤로 가지 않는다(자정 넘김은 한 번까지)', () => {
    for (const band of [2, 3, 4] as const) {
      const day = CONTENT.scenes.filter((s) => s.band === band);
      const mins = day.map((s) => {
        const [h, m] = s.time.split(':').map(Number);
        return h * 60 + m;
      });
      let wraps = 0;
      for (let i = 1; i < mins.length; i++) {
        if (mins[i] < mins[i - 1]) wraps++;
        else expect(mins[i], `${day[i].id} ${day[i].time}`).toBeGreaterThan(mins[i - 1]);
      }
      expect(wraps, `나이대 ${band}`).toBeLessThanOrEqual(1);
      // 자정을 넘긴 뒤 장면은 새벽(06시 전)이어야 한다
      if (wraps) expect(mins[mins.length - 1]).toBeLessThan(6 * 60);
    }
  });

  it('사람 눈 점검: 국장 장면(다섯 번째)은 그 하루에서 점수가 가장 높은 자극 장면이다(정보)', () => {
    for (const band of [2, 3, 4] as const) {
      const day = CONTENT.scenes.filter((s) => s.band === band);
      const max = Math.max(...day.map((s) => s.points));
      expect(day[MEMO_AT].points).toBe(max);
    }
  });
});

/* ───────────── 검사기가 실제로 잡는가 ───────────── */

/** 진짜 콘텐츠의 깊은 사본(고칠 수 있게) */
const clone = (): ContentBundle => JSON.parse(JSON.stringify(CONTENT)) as ContentBundle;
type Mut = { -readonly [K in keyof Scene]: Scene[K] };
const scenesOf = (c: ContentBundle) => c.scenes as unknown as Mut[];
const at = (c: ContentBundle, id: string) => scenesOf(c).find((s) => s.id === id)!;
const errsOf = (f: (c: ContentBundle) => void): string[] => {
  const c = clone();
  f(c);
  return validateContent(c);
};
const expectErr = (f: (c: ContentBundle) => void, re: RegExp) => {
  const e = errsOf(f);
  expect(e.some((x) => re.test(x)), `잡지 못함: ${re}\n${e.join('\n')}`).toBe(true);
};

describe('validateContent 가 규칙 위반을 잡는다', () => {
  it('사본은 통과(기준선)', () => {
    expect(validateContent(clone())).toEqual([]);
  });

  it('장면 수', () => {
    expectErr((c) => ((c as unknown as { scenes: Scene[] }).scenes = c.scenes.filter((s) => s.id !== 'b3-s04')), /나이대 3: 장면 7장/);
    expectErr((c) => ((c as unknown as { scenes: Scene[] }).scenes = [...c.scenes, { ...c.scenes[0], id: 'b2-s09' as Scene['id'] }]), /나이대 2: 장면 9장|ID 형식/);
  });

  it('종류 4/4', () => {
    // 작은 장면 하나를 자극으로(점수도 맞춰서) → 자극 5 · 작은 3
    expectErr((c) => Object.assign(at(c, 'b4-s04'), { kind: 'stim', points: 9 }), /나이대 4: stim 5장/);
    expectErr((c) => Object.assign(at(c, 'b4-s04'), { kind: 'stim', points: 9 }), /나이대 4: small 3장/);
  });

  it('첫 장·마지막 장은 작은 장면', () => {
    expectErr((c) => Object.assign(at(c, 'b2-s01'), { kind: 'stim', points: 9 }), /나이대 2: 첫 장면은 작은 장면/);
    expectErr((c) => Object.assign(at(c, 'b2-s08'), { kind: 'stim', points: 9 }), /나이대 2: 마지막 장면은 작은 장면/);
  });

  it('MEMO_AT 번째가 자극', () => {
    expectErr((c) => Object.assign(at(c, 'b3-s05'), { kind: 'small', points: 1 }), /나이대 3: 5번째 장면\(국장 카톡\)은 자극/);
  });

  it('점수 범위', () => {
    expectErr((c) => Object.assign(at(c, 'b3-s05'), { points: 13 }), /b3-s05: points 13/);
    expectErr((c) => Object.assign(at(c, 'b3-s04'), { points: 3 }), /b3-s04: points 3/);
    expectErr((c) => Object.assign(at(c, 'b3-s04'), { points: 1.5 }), /b3-s04: points 1.5/);
  });

  it('ID 순서·형식·중복·band 불일치', () => {
    expectErr((c) => {
      const s = scenesOf(c);
      const i = s.findIndex((x) => x.id === 'b4-s02');
      [s[i], s[i + 1]] = [s[i + 1], s[i]];
    }, /나이대 4: 2번째 장면 ID 가 b4-s03/);
    expectErr((c) => (at(c, 'b4-s02').id = 'b4-s2' as Scene['id']), /b4-s2: ID 형식/);
    expectErr((c) => (at(c, 'b4-s03').id = 'b4-s02'), /b4-s02: ID 중복/);
    expectErr((c) => (at(c, 'b4-s03').band = 3), /b4-s03: ID 의 나이대와 band/);
  });

  it('글자 수: 제목·제목 낱말·한 줄·cue·자막·시각 형식', () => {
    expectErr((c) => (at(c, 'b2-s02').title = '가'.repeat(15)), /b2-s02: 제목 15자/);
    expectErr((c) => (at(c, 'b2-s02').title = '가나다라마바사아'), /제목 낱말 "가나다라마바사아" 8자/);
    expectErr((c) => (at(c, 'b2-s02').line = '짧은 글'), /b2-s02: 한 줄 글 4자/);
    expectErr((c) => (at(c, 'b2-s02').line = '가'.repeat(23)), /b2-s02: 한 줄 글 23자/);
    expectErr((c) => (at(c, 'b2-s02').cue = '가'.repeat(13)), /b2-s02: cue 길이 13/);
    expectErr((c) => (at(c, 'b2-s02').caption = '가'.repeat(27)), /b2-s02: 자막 27자/);
    expectErr((c) => (at(c, 'b2-s02').time = '24:00'), /시각 "24:00"/);
    expectErr((c) => (at(c, 'b2-s02').time = '9:00'), /시각 "9:00"/);
  });

  it('종류별 평균 길이 차이(길이가 힌트가 되면 안 됨)', () => {
    expectErr((c) => {
      for (const s of scenesOf(c).filter((x) => x.band === 2 && x.kind === 'stim')) s.line = '가'.repeat(22);
      for (const s of scenesOf(c).filter((x) => x.band === 2 && x.kind === 'small')) s.line = '가'.repeat(14);
    }, /나이대 2: 종류별 평균 글 길이 차이/);
  });

  it('댓글 2개·모르는 키·길이', () => {
    expectErr((c) => ((c.sceneComments as Record<string, string[]>)['b2-s01'] = ['하나']), /b2-s01: 장면 댓글 1개/);
    expectErr((c) => delete (c.sceneComments as Record<string, string[]>)['b2-s01'], /b2-s01: 장면 댓글 없음/);
    expectErr((c) => ((c.sceneComments as Record<string, string[]>)['b2-s01'] = ['하나', '둘', '셋']), /장면 댓글 3개/);
    expectErr((c) => ((c.sceneComments as Record<string, string[]>)['b9-s01'] = ['a', 'b']), /댓글 키 b9-s01: 없는 장면/);
    expectErr((c) => ((c.sceneComments as Record<string, string[]>)['b2-s01'] = ['가'.repeat(21), '둘']), /21자/);
  });

  it('국장 카톡 3개·길이·결과 구간', () => {
    expectErr((c) => ((c.chief as unknown as { memos: string[] }).memos = ['a', 'b']), /국장 카톡 2개/);
    expectErr((c) => ((c.chief as unknown as { memos: string[] }).memos = ['a', 'b', 'c', 'd']), /국장 카톡 4개/);
    expectErr((c) => ((c.chief as unknown as { memos: string[] }).memos = ['a', 'b', '가'.repeat(39)]), /국장 카톡 ".*" 39자/);
    expectErr((c) => ((c.chief as unknown as { results: unknown[] }).results = c.chief.results.slice(0, 2)), /구간 2개 < 3/);
    expectErr((c) => ((c.chief.results[0] as unknown as { minTenths: number }).minTenths = 10), /첫 구간 minTenths 는 0/);
    expectErr((c) => ((c.chief.results[2] as unknown as { minTenths: number }).minTenths = 100), /구간 2: minTenths 오름차순 아님/);
    expectErr((c) => ((c.chief.results[1] as unknown as { lines: string[] }).lines = ['하나']), /구간 1: 문장 1개/);
  });

  it('금칙어(부분 일치) · 프로그램 이름(공백 무시)', () => {
    expectErr((c) => (at(c, 'b2-s02').line = '오늘은 행복한 날이라 좋다요'), /b2-s02.line: 금칙어 행복/);
    expectErr((c) => (at(c, 'b2-s02').caption = '버스를 놓친다'), /금칙어 놓친/);
    expectErr((c) => ((c.sceneComments as Record<string, string[]>)['b2-s01'] = ['나 혼자 산다 같음', '둘']), /금칙어 나혼자산다/);
    expectErr((c) => ((c.chief as unknown as { memos: string[] }).memos = ['치열하게 가', 'b', 'c']), /chief.memos\[0\]: 금칙어 치열/);
    expectErr((c) => ((c.story.finale[0] as unknown as { lines: string[] }).lines = ['보관함을 연다']), /story.finale\[0\].lines\[0\]: 금칙어 보관함/);
    expectErr((c) => ((c.days[3] as unknown as { tape: string[] }).tape = ['여유로운 하루']), /day 3.tape\[0\]: 금칙어 여유/);
  });

  it('프로그램 제목·출연자·이야기 컷', () => {
    expectErr((c) => ((c.programs as Record<number, string>)[5] = ''), /프로그램 제목 5 없음/);
    expectErr((c) => ((c.programs as Record<number, string>)[2] = '〈제목〉'), /괄호 없이/);
    expectErr((c) => ((c.days[4] as unknown as { guest: string }).guest = '가'.repeat(7)), /출연자 4: 호칭 길이 7/);
    expectErr((c) => ((c.days[4] as unknown as { band: number }).band = 3), /출연자 4: band 값이 3/);
    expectErr((c) => ((c.story as unknown as { brief: unknown[] }).brief = []), /arrive·brief·finale 모두/);
  });
});
