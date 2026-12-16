/** 콘텐츠(4판, 하루 6개 + 낚시 자막) — 진짜 묶음이 규칙을 지키는지 + 검사기가 위반을 실제로 잡는지 + 사람 눈 점검 목록. */
import { describe, expect, it } from 'vitest';
import { MEMO_AT } from '../constants';
import type { ContentBundle, DayId, DayMeta, Order, Scene } from '../types';
import { CONTENT, CONTENT_PLACEHOLDER, CONTENT_VERSION, baitOf, bannedHits, validateContent } from './index';
import { BAITS, BAIT_REACTIONS, SCANDAL_REACTION } from './tools';

const DAYS = CONTENT.dayOrder;
const dayOf = (d: DayId) => CONTENT.scenes.filter((s) => s.day === d);
const len = (s: string) => Array.from(s).length;

describe('진짜 콘텐츠', () => {
  it('임시 자료가 남아 있지 않다', () => {
    expect(CONTENT_PLACEHOLDER).toBe(false);
  });

  it('모든 규칙을 지킨다(글자 수·종류 배치·금칙어·댓글·국장·출연자·주문·문자·이야기 컷)', () => {
    expect(validateContent(CONTENT)).toEqual([]);
  });

  it('하루 6개 × 8장 = 48장, dayOrder 는 나이 오름차순', () => {
    expect(DAYS).toEqual(['haneul', 'daeun', 'hansol', 'kim', 'jung', 'lee']);
    expect(CONTENT.scenes).toHaveLength(48);
    expect(DAYS.map((d) => CONTENT.days[d].guestAge)).toEqual([17, 21, 26, 34, 43, 55]);
    expect(DAYS.map((d) => CONTENT.days[d].fromAge)).toEqual([15, 20, 24, 30, 40, 50]);
  });

  it('사람 눈 점검: 여섯 하루의 시각이 뒤로 가지 않는다(자정 넘김은 한 번까지, 넘긴 뒤는 새벽)', () => {
    const lines: string[] = [];
    for (const d of DAYS) {
      const day = dayOf(d);
      const mins = day.map((s) => {
        const [h, m] = s.time.split(':').map(Number);
        return h * 60 + m;
      });
      let wraps = 0;
      for (let i = 1; i < mins.length; i++) {
        if (mins[i] < mins[i - 1]) wraps++;
        else expect(mins[i], `${day[i].id} ${day[i].time}`).toBeGreaterThan(mins[i - 1]);
      }
      expect(wraps, d).toBeLessThanOrEqual(1);
      if (wraps) expect(mins[mins.length - 1], d).toBeLessThan(6 * 60);
      lines.push(`${d.padEnd(6)} ${day.map((s) => s.time).join(' ')}${wraps ? '  (자정 넘김)' : ''}`);
    }
    console.log(`[시각]\n${lines.join('\n')}`);
  });

  it('사람 눈 점검: 국장 장면(다섯 번째)은 그 하루에서 점수가 가장 높은 자극 장면이다(정보)', () => {
    for (const d of DAYS) {
      const day = dayOf(d);
      expect(day[MEMO_AT].points, d).toBe(Math.max(...day.map((s) => s.points)));
    }
  });

  it('사람 눈 점검: 주문이 가리키는 장면 목록(글과 맞는지 사람이 읽는다)', () => {
    const byId = new Map(CONTENT.scenes.map((s) => [s.id, s] as const));
    const rows: string[] = [];
    for (const d of DAYS)
      for (const o of CONTENT.days[d].orders) {
        const targets = o.scenes.map((id) => {
          const s = byId.get(id)!;
          return `${id} ${s.time} "${s.title}"(${s.kind}${CONTENT.scenes.filter((x) => x.day === d).indexOf(s) === MEMO_AT ? '·국장 장면' : ''})`;
        });
        rows.push(`${o.id.padEnd(15)} [${o.kind}] ${o.from}: "${o.text}" → ${targets.join(', ')}`);
      }
    console.log(`[주문]\n${rows.join('\n')}`);
    // 구조 사실(정보): 하루마다 need 하나·forbid 하나
    for (const d of DAYS) expect(CONTENT.days[d].orders.map((o) => o.kind).sort(), d).toEqual(['forbid', 'need']);
  });

  it('4판: 낚시 자막 48개가 다 있고(장면마다 하나, 남는 키 없음) 24자 이하·금칙어 없음, 묶음에 연결됨', () => {
    expect(CONTENT_VERSION).toBe(5);
    expect(CONTENT.version).toBe(5);
    expect(CONTENT.baits).toBe(BAITS);
    expect(CONTENT.baitReactions).toBe(BAIT_REACTIONS);
    expect(CONTENT.scandalReaction).toBe(SCANDAL_REACTION);
    expect(Object.keys(BAITS).sort()).toEqual(CONTENT.scenes.map((s) => s.id).sort());
    for (const sc of CONTENT.scenes) {
      const b = baitOf(sc.id);
      expect(len(b), sc.id).toBeGreaterThan(0);
      expect(len(b), `${sc.id} ${b}`).toBeLessThanOrEqual(24);
      expect(bannedHits(b), sc.id).toEqual([]);
      // 담백 자막과 다른 글이어야 고르는 의미가 있다
      expect(b).not.toBe(sc.caption);
    }
    expect(baitOf('b9-s99' as Parameters<typeof baitOf>[0])).toBe('');
    for (const d of DAYS) {
      const r = BAIT_REACTIONS[d];
      expect(len(r.text), d).toBeLessThanOrEqual(40);
      expect(len(r.from), d).toBeLessThanOrEqual(10);
      expect(bannedHits(r.text + r.from)).toEqual([]);
    }
    expect(len(SCANDAL_REACTION.text)).toBeLessThanOrEqual(40);
  });

  it('(정보) 주문 글 최대 길이 — types.ts 는 30자, rules 는 32자', () => {
    const longest = Math.max(...DAYS.flatMap((d) => CONTENT.days[d].orders.map((o) => len(o.text))));
    console.log('주문 글 최대 길이', longest);
    expect(longest).toBeLessThanOrEqual(32);
  });
});

/* ───────────── 검사기가 실제로 잡는가 ───────────── */

/** 진짜 콘텐츠의 깊은 사본(고칠 수 있게). 정규식은 JSON 에 안 들어가므로 묶음에 없다 */
const clone = (): ContentBundle => JSON.parse(JSON.stringify(CONTENT)) as ContentBundle;
type Mut = { -readonly [K in keyof Scene]: Scene[K] };
type MutDay = { -readonly [K in keyof DayMeta]: DayMeta[K] };
type MutOrder = { -readonly [K in keyof Order]: Order[K] };
const scenesOf = (c: ContentBundle) => c.scenes as unknown as Mut[];
const at = (c: ContentBundle, id: string) => scenesOf(c).find((s) => s.id === id)!;
const day = (c: ContentBundle, d: DayId) => c.days[d] as unknown as MutDay;
const order = (c: ContentBundle, d: DayId, i: 0 | 1) => (c.days[d].orders as unknown as MutOrder[])[i];
const setScenes = (c: ContentBundle, xs: Scene[]) => ((c as unknown as { scenes: Scene[] }).scenes = xs);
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

  it('하루 6개(dayOrder 에서 하나 빼기 / 같은 하루 두 번)', () => {
    expectErr((c) => ((c as unknown as { dayOrder: DayId[] }).dayOrder = DAYS.filter((d) => d !== 'lee')), /하루 5개 \(필요 6\)/);
    expectErr((c) => ((c as unknown as { dayOrder: DayId[] }).dayOrder = DAYS.filter((d) => d !== 'lee')), /b4-s17: dayOrder 에 없는 하루 lee/);
    expectErr((c) => ((c as unknown as { dayOrder: DayId[] }).dayOrder = [...DAYS.slice(0, 5), 'kim']), /dayOrder 에 같은 하루가 두 번/);
  });

  it('하루 8장', () => {
    expectErr((c) => setScenes(c, c.scenes.filter((s) => s.id !== 'b3-s04')), /하루 hansol: 장면 7장/);
    expectErr((c) => setScenes(c, [...c.scenes, { ...c.scenes.find((s) => s.id === 'b4-s24')!, id: 'b4-s25' }]), /하루 lee: 장면 9장/);
  });

  it('종류 4/4', () => {
    expectErr((c) => Object.assign(at(c, 'b4-s04'), { kind: 'stim', points: 9 }), /하루 kim: stim 5장/);
    expectErr((c) => Object.assign(at(c, 'b4-s04'), { kind: 'stim', points: 9 }), /하루 kim: small 3장/);
  });

  it('첫 장·마지막 장은 작은 장면, 다섯 번째는 자극', () => {
    expectErr((c) => Object.assign(at(c, 'b3-s09'), { kind: 'stim', points: 9 }), /하루 daeun: 첫 장면은 작은 장면/);
    expectErr((c) => Object.assign(at(c, 'b4-s24'), { kind: 'stim', points: 9 }), /하루 lee: 마지막 장면은 작은 장면/);
    expectErr((c) => Object.assign(at(c, 'b4-s13'), { kind: 'small', points: 1 }), /하루 jung: 5번째 장면\(국장 카톡\)은 자극/);
  });

  it('점수 범위', () => {
    expectErr((c) => Object.assign(at(c, 'b3-s13'), { points: 13 }), /b3-s13: points 13/);
    expectErr((c) => Object.assign(at(c, 'b3-s14'), { points: 3 }), /b3-s14: points 3/);
    expectErr((c) => Object.assign(at(c, 'b3-s14'), { points: 1.5 }), /b3-s14: points 1.5/);
  });

  it('ID 연속·형식·중복·band 불일치', () => {
    expectErr((c) => {
      const s = scenesOf(c);
      const i = s.findIndex((x) => x.id === 'b4-s10');
      [s[i], s[i + 1]] = [s[i + 1], s[i]];
    }, /하루 jung: b4-s\d\d — ID 번호가 하루 순서대로 이어지지 않음/);
    // 하루 안에서 번호를 건너뜀(b4-s20 → b4-s30)
    expectErr((c) => (at(c, 'b4-s24').id = 'b4-s30'), /하루 lee: b4-s30 — ID 번호가/);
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
      for (const s of scenesOf(c).filter((x) => x.day === 'jung' && x.kind === 'stim')) s.line = '가'.repeat(22);
      for (const s of scenesOf(c).filter((x) => x.day === 'jung' && x.kind === 'small')) s.line = '가'.repeat(14);
    }, /하루 jung: 종류별 평균 글 길이 차이/);
  });

  it('댓글 2개·모르는 키·길이', () => {
    const cm = (c: ContentBundle) => c.sceneComments as Record<string, string[]>;
    expectErr((c) => (cm(c)['b4-s20'] = ['하나']), /b4-s20: 장면 댓글 1개/);
    expectErr((c) => delete cm(c)['b4-s20'], /b4-s20: 장면 댓글 없음/);
    expectErr((c) => (cm(c)['b4-s20'] = ['하나', '둘', '셋']), /장면 댓글 3개/);
    expectErr((c) => (cm(c)['b9-s01'] = ['a', 'b']), /댓글 키 b9-s01: 없는 장면/);
    expectErr((c) => (cm(c)['b4-s20'] = ['가'.repeat(21), '둘']), /21자/);
  });

  it('국장 카톡 6개·길이·결과 구간·주간 회의 말', () => {
    const ch = (c: ContentBundle) => c.chief as unknown as { memos: string[]; results: { minTenths: number; lines: string[] }[]; review: { pass: string[]; fail: string[] }; branchAired: string };
    expectErr((c) => (ch(c).memos = ch(c).memos.slice(0, 5)), /국장 카톡 5개 \(필요 6\)/);
    expectErr((c) => (ch(c).memos = [...ch(c).memos, '하나 더']), /국장 카톡 7개/);
    expectErr((c) => (ch(c).memos[5] = '가'.repeat(39)), /국장 카톡 ".*" 39자/);
    expectErr((c) => (ch(c).results = ch(c).results.slice(0, 2)), /구간 2개 < 3/);
    expectErr((c) => (ch(c).results[0].minTenths = 10), /첫 구간 minTenths 는 0/);
    expectErr((c) => (ch(c).results[2].minTenths = 100), /구간 2: minTenths 오름차순 아님/);
    expectErr((c) => (ch(c).results[1].lines = ['하나']), /구간 1: 문장 1개/);
    expectErr((c) => (ch(c).review.pass = [ch(c).review.pass[0]]), /주간 회의 말은 pass·fail 각각 2개/);
    expectErr((c) => (ch(c).review.fail[1] = '가'.repeat(35)), /주간 회의 ".*" 35자/);
    expectErr((c) => (ch(c).review.fail[0] = ''), /주간 회의 "" 0자/);
    expectErr((c) => (ch(c).branchAired = '가'.repeat(25)), /방송분 갈래 말풍선 25자/);
  });

  it('주문: 하루 2개 · 그 하루의 장면만 · id 머리 · 금지 장면 수 · 글자 수', () => {
    expectErr((c) => (day(c, 'kim').orders = [c.days.kim.orders[0]] as unknown as DayMeta['orders']), /출연자 kim: 주문 1개 \(필요 2\)/);
    expectErr((c) => (order(c, 'kim', 0).scenes = ['b4-s09']), /주문 kim-coffee: b4-s09 는 이 하루의 장면이 아님/);
    expectErr((c) => (order(c, 'haneul', 0).scenes = ['b3-s01']), /주문 haneul-ramen: b3-s01 는 이 하루의 장면이 아님/);
    expectErr((c) => (order(c, 'kim', 0).scenes = []), /주문 kim-coffee: 가리키는 장면 없음/);
    expectErr((c) => (order(c, 'kim', 0).id = 'lee-coffee'), /주문 lee-coffee: id 는 "kim-"로 시작/);
    expectErr((c) => (order(c, 'kim', 1).id = 'kim-coffee'), /출연자 kim: 주문 id 중복/);
    expectErr((c) => (order(c, 'kim', 1).scenes = ['b4-s01', 'b4-s02', 'b4-s03', 'b4-s04', 'b4-s05', 'b4-s06']), /주문 kim-bank: 금지 장면이 너무 많음/);
    expectErr((c) => (order(c, 'kim', 1).kind = 'maybe' as Order['kind']), /주문 kim-bank: kind 값/);
    expectErr((c) => (order(c, 'kim', 0).from = '가'.repeat(7)), /주문 kim-coffee: 보낸 곳 7자/);
    expectErr((c) => (order(c, 'kim', 0).text = '가'.repeat(33)), /주문 kim-coffee: 글 33자/);
    expectErr((c) => (order(c, 'kim', 0).met = '가'.repeat(11)), /주문 kim-coffee: 결과 글 ".*" 11자/);
    expectErr((c) => (order(c, 'kim', 0).missed = ''), /주문 kim-coffee: 결과 글 "" 0자/);
  });

  it('출연자: fromAge 순서 · 가장 어린 하루는 15 이하 · 나이보다 크면 안 됨 · 호칭·제목·테이프', () => {
    expectErr((c) => (day(c, 'daeun').fromAge = 15), /출연자 daeun: fromAge\(15\)가 앞 하루보다 커야 함/);
    expectErr((c) => (day(c, 'jung').fromAge = 30), /출연자 jung: fromAge\(30\)가 앞 하루보다 커야 함/);
    expectErr((c) => (day(c, 'haneul').fromAge = 16), /가장 어린 하루의 fromAge 는 15 이하/);
    expectErr((c) => (day(c, 'lee').fromAge = 56), /출연자 lee: fromAge\(56\) > 나이\(55\)/);
    expectErr((c) => (day(c, 'kim').guest = '가'.repeat(7)), /출연자 kim: 호칭 길이 7/);
    expectErr((c) => (day(c, 'kim').program = '〈평일 생방송〉'), /괄호 없이/);
    expectErr((c) => (day(c, 'kim').program = '가'.repeat(11)), /출연자 kim: 프로그램 제목 ".*" 11자/);
    expectErr((c) => (day(c, 'kim').tape = []), /출연자 kim: 테이프 컷 글 없음/);
    expectErr((c) => (day(c, 'kim').id = 'jung'), /출연자 kim: id 값이 jung/);
    expectErr((c) => (day(c, 'kim').band = 3), /출연자 kim: 장면의 band 가 출연자의 band\(3\)와 다름/);
    expectErr((c) => delete (c.days as unknown as Record<string, unknown>).jung, /출연자 jung 없음/);
  });

  it('방송 뒤 문자 길이', () => {
    expectErr((c) => ((day(c, 'lee').reactions as unknown as Record<string, { from: string; text: string }>).all.text = '가'.repeat(41)), /출연자 lee: 문자\(all\) 41자/);
    expectErr((c) => ((day(c, 'lee').reactions as unknown as Record<string, { from: string; text: string }>).none.from = '가'.repeat(11)), /출연자 lee: 문자\(none\) 보낸 사람 11자/);
    expectErr((c) => ((day(c, 'lee').reactions as unknown as Record<string, { from: string; text: string }>).some.text = ''), /출연자 lee: 문자\(some\) 0자/);
  });

  it('금칙어(부분 일치) · 프로그램 이름(공백 무시) — 장면·댓글·국장·주문·문자·테이프·이야기 컷', () => {
    expectErr((c) => (at(c, 'b2-s02').line = '오늘은 행복한 날이라 좋다요'), /b2-s02.line: 금칙어 행복/);
    expectErr((c) => (at(c, 'b2-s02').caption = '버스를 놓친다'), /금칙어 놓친/);
    expectErr((c) => ((c.sceneComments as Record<string, string[]>)['b2-s01'] = ['나 혼자 산다 같음', '둘']), /금칙어 나혼자산다/);
    expectErr((c) => ((c.chief as unknown as { memos: string[] }).memos[0] = '치열하게 가'), /chief.memos\[0\]: 금칙어 치열/);
    expectErr((c) => ((c.chief as unknown as { review: { pass: string[] } }).review.pass[1] = '후회 없지?'), /chief.review.pass\[1\]: 금칙어 후회/);
    expectErr((c) => (order(c, 'jung', 0).text = '여유로운 공부 장면 꼭.'), /order jung-study.text: 금칙어 여유/);
    expectErr((c) => ((day(c, 'hansol').reactions as unknown as Record<string, { text: string }>).some.text = '방황하는 중'), /day hansol.reactions.some.text: 금칙어 방황/);
    expectErr((c) => ((c.story.finale[0] as unknown as { lines: string[] }).lines = ['보관함을 연다']), /story.finale\[0\].lines\[0\]: 금칙어 보관함/);
    expectErr((c) => (day(c, 'kim').tape = ['여유로운 하루']), /day kim.tape\[0\]: 금칙어 여유/);
  });

  it('4판: 낚시 자막 없음·길이·남는 키·금칙어, 낚시 문자·논란 문자', () => {
    const bt = (c: ContentBundle) => c.baits as Record<string, string>;
    expectErr((c) => delete bt(c)['b4-s05'], /b4-s05: 낚시 자막 없음/);
    expectErr((c) => (bt(c)['b4-s05'] = ''), /b4-s05: 낚시 자막 없음/);
    expectErr((c) => (bt(c)['b4-s05'] = '가'.repeat(25)), /b4-s05: 낚시 자막 25자 > 24/);
    expectErr((c) => (bt(c)['b9-s01'] = '없는 장면'), /낚시 자막 키 b9-s01: 없는 장면/);
    expectErr((c) => (bt(c)['b4-s05'] = '[충격] 행복한 대리'), /bait b4-s05: 금칙어 행복/);
    const br = (c: ContentBundle) => c.baitReactions as unknown as Record<string, { from: string; text: string }>;
    expectErr((c) => delete br(c).kim, /낚시 문자 kim: 없음/);
    expectErr((c) => (br(c).kim.text = '가'.repeat(41)), /낚시 문자 kim: 41자/);
    expectErr((c) => (br(c).lee.text = '후회되는 자막'), /baitReactions.lee.text: 금칙어 후회/);
    expectErr((c) => ((c.scandalReaction as { from: string }).from = '가'.repeat(11)), /논란 문자: 보낸 사람 11자/);
  });

  it('이야기 컷', () => {
    expectErr((c) => ((c.story as unknown as { brief: unknown[] }).brief = []), /arrive·brief·finale 모두/);
    expectErr((c) => ((c.story.arrive[0] as unknown as { lines: string[] }).lines = ['가'.repeat(23)]), /story.arrive\[0\]: ".*" 23자/);
  });
});
