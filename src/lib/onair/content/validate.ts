/**
 * 콘텐츠 규칙 검사기. content.test.ts 가 쓰고, 2단계 갤러리 API도 장면 존재 확인에 다시 쓸 수 있다. 2판(2026-12-15).
 * 돌려주는 값: 위반 사항 문장 목록(빈 배열 = 통과).
 */
import { KIND_PER_DAY, MEMO_AT, POINTS_RANGE, SCENES_PER_DAY } from '../constants';
import type { ContentBundle, Scene, SceneKind, StoryCut } from '../types';
import { BANNED_PROGRAM_NAMES, BANNED_WORDS } from './banned-words';
import { CONTENT_RULES as R } from './rules';

const len = (s: string): number => Array.from(s).length;
const KINDS: readonly SceneKind[] = ['stim', 'small'];

/** 금칙어 검사. 걸린 낱말 목록 */
export function bannedHits(text: string): string[] {
  const hits = BANNED_WORDS.filter((w) => text.includes(w));
  const squashed = text.replace(/\s+/g, '');
  for (const p of BANNED_PROGRAM_NAMES) if (squashed.includes(p)) hits.push(p);
  return hits;
}

const storyCuts = (c: ContentBundle): { where: string; cut: StoryCut }[] => [
  ...c.story.arrive.map((cut, i) => ({ where: `story.arrive[${i}]`, cut })),
  ...c.story.brief.map((cut, i) => ({ where: `story.brief[${i}]`, cut })),
  ...c.story.finale.map((cut, i) => ({ where: `story.finale[${i}]`, cut })),
];

/** 화면에 나가는 모든 글(장면·댓글·국장·프로그램 제목·출연자·이야기 컷) */
export function allContentStrings(c: ContentBundle): { where: string; text: string }[] {
  const out: { where: string; text: string }[] = [];
  for (const s of c.scenes) {
    out.push(
      { where: `${s.id}.title`, text: s.title },
      { where: `${s.id}.line`, text: s.line },
      { where: `${s.id}.cue`, text: s.cue },
      { where: `${s.id}.caption`, text: s.caption },
    );
  }
  for (const [id, list] of Object.entries(c.sceneComments)) list.forEach((t, i) => out.push({ where: `comment ${id}[${i}]`, text: t }));
  out.push({ where: 'chief.first', text: c.chief.first }, { where: 'chief.resultFallback', text: c.chief.resultFallback }, { where: 'chief.branchAired', text: c.chief.branchAired });
  c.chief.memos.forEach((t, i) => out.push({ where: `chief.memos[${i}]`, text: t }));
  c.chief.results.forEach((tier, i) => tier.lines.forEach((t, j) => out.push({ where: `chief.results[${i}][${j}]`, text: t })));
  for (const [band, t] of Object.entries(c.programs)) out.push({ where: `program ${band}`, text: t });
  for (const d of Object.values(c.days)) {
    out.push({ where: `day ${d.band}.guest`, text: d.guest });
    d.tape.forEach((t, i) => out.push({ where: `day ${d.band}.tape[${i}]`, text: t }));
  }
  for (const { where, cut } of storyCuts(c)) cut.lines.forEach((t, i) => out.push({ where: `${where}.lines[${i}]`, text: t }));
  return out;
}

export function validateScenes(scenes: readonly Scene[]): string[] {
  const errs: string[] = [];
  const seen = new Set<string>();
  for (const s of scenes) {
    if (!R.idPattern.test(s.id)) errs.push(`${s.id}: ID 형식(b{1~5}-s{01~08}) 아님`);
    if (s.id.charAt(1) !== String(s.band)) errs.push(`${s.id}: ID 의 나이대와 band(${s.band})가 다름`);
    if (seen.has(s.id)) errs.push(`${s.id}: ID 중복`);
    seen.add(s.id);
    if (!R.timePattern.test(s.time)) errs.push(`${s.id}: 시각 "${s.time}" 형식(HH:MM) 아님`);
    if (len(s.title) === 0 || len(s.title) > R.titleMax) errs.push(`${s.id}: 제목 ${len(s.title)}자 (1~${R.titleMax})`);
    for (const w of s.title.split(/\s+/)) if (len(w) > R.titleWordMax) errs.push(`${s.id}: 제목 낱말 "${w}" ${len(w)}자 > ${R.titleWordMax}`);
    if (len(s.line) < R.lineMin || len(s.line) > R.lineMax) errs.push(`${s.id}: 한 줄 글 ${len(s.line)}자 (허용 ${R.lineMin}~${R.lineMax})`);
    const range = POINTS_RANGE[s.kind];
    if (!range || !Number.isInteger(s.points) || s.points < range.min || s.points > range.max) errs.push(`${s.id}: points ${s.points} 가 ${s.kind} 범위 밖`);
    if (len(s.cue) === 0 || len(s.cue) > R.cueMax) errs.push(`${s.id}: cue 길이 ${len(s.cue)} (1~${R.cueMax})`);
    if (len(s.caption) === 0 || len(s.caption) > R.captionMax) errs.push(`${s.id}: 자막 ${len(s.caption)}자 (1~${R.captionMax})`);
  }
  for (const band of R.bands) {
    const day = scenes.filter((s) => s.band === band);
    if (day.length !== SCENES_PER_DAY) {
      errs.push(`나이대 ${band}: 장면 ${day.length}장 (필요 ${SCENES_PER_DAY})`);
      continue;
    }
    day.forEach((s, i) => {
      const want = `b${band}-s0${i + 1}`;
      if (s.id !== want) errs.push(`나이대 ${band}: ${i + 1}번째 장면 ID 가 ${s.id} (하루 순서대로 ${want} 이어야 함)`);
    });
    for (const k of KINDS) {
      const n = day.filter((s) => s.kind === k).length;
      if (n !== KIND_PER_DAY[k]) errs.push(`나이대 ${band}: ${k} ${n}장 (필요 ${KIND_PER_DAY[k]})`);
    }
    if (day[0].kind !== 'small') errs.push(`나이대 ${band}: 첫 장면은 작은 장면이어야 함`);
    if (day[day.length - 1].kind !== 'small') errs.push(`나이대 ${band}: 마지막 장면은 작은 장면이어야 함`);
    if (day[MEMO_AT].kind !== 'stim') errs.push(`나이대 ${band}: ${MEMO_AT + 1}번째 장면(국장 카톡)은 자극 장면이어야 함`);
    const avg = (k: SceneKind, f: (s: Scene) => string): number => {
      const xs = day.filter((s) => s.kind === k);
      return xs.length ? xs.reduce((a, s) => a + len(f(s)), 0) / xs.length : 0;
    };
    for (const f of [(s: Scene) => s.title, (s: Scene) => s.line]) {
      const avgs = KINDS.map((k) => avg(k, f)).filter((v) => v > 0);
      if (avgs.length > 1 && Math.max(...avgs) - Math.min(...avgs) > R.kindAvgLengthGap) {
        errs.push(`나이대 ${band}: 종류별 평균 글 길이 차이 ${(Math.max(...avgs) - Math.min(...avgs)).toFixed(1)}자 > ${R.kindAvgLengthGap} (길이가 종류 힌트가 됨)`);
      }
    }
  }
  return errs;
}

export function validateContent(c: ContentBundle): string[] {
  const errs = validateScenes(c.scenes);
  const ids = new Set<string>(c.scenes.map((s) => s.id));
  for (const s of c.scenes) {
    const list = c.sceneComments[s.id];
    if (!list) errs.push(`${s.id}: 장면 댓글 없음`);
    else if (list.length !== R.sceneComments) errs.push(`${s.id}: 장면 댓글 ${list.length}개 (필요 ${R.sceneComments})`);
  }
  for (const id of Object.keys(c.sceneComments)) if (!ids.has(id)) errs.push(`댓글 키 ${id}: 없는 장면`);
  for (const t of Object.values(c.sceneComments).flat()) if (len(t) === 0 || len(t) > R.commentMax) errs.push(`댓글 "${t}" ${len(t)}자 (1~${R.commentMax})`);

  const ch = c.chief;
  if (ch.memos.length !== 3) errs.push(`국장 카톡 ${ch.memos.length}개 (필요 3)`);
  for (const t of ch.memos) if (len(t) === 0 || len(t) > R.chiefMemoMax) errs.push(`국장 카톡 "${t}" ${len(t)}자 (1~${R.chiefMemoMax})`);
  if (len(ch.first) > R.chiefFirstMax) errs.push(`국장 첫 카드 ${len(ch.first)}자 > ${R.chiefFirstMax}`);
  if (len(ch.branchAired) > R.chiefBranchMax) errs.push(`방송분 갈래 말풍선 ${len(ch.branchAired)}자 > ${R.chiefBranchMax}`);
  if (len(ch.resultFallback) === 0 || len(ch.resultFallback) > R.chiefResultMax) errs.push('국장 기본 한마디 길이');
  if (ch.results.length < R.chiefResultTiersMin) errs.push(`국장 한마디 구간 ${ch.results.length}개 < ${R.chiefResultTiersMin}`);
  if (ch.results.length && ch.results[0].minTenths !== 0) errs.push('국장 한마디 첫 구간 minTenths 는 0');
  ch.results.forEach((tier, i) => {
    if (i > 0 && tier.minTenths <= ch.results[i - 1].minTenths) errs.push(`국장 한마디 구간 ${i}: minTenths 오름차순 아님`);
    if (tier.lines.length < R.chiefResultLinesMin) errs.push(`국장 한마디 구간 ${i}: 문장 ${tier.lines.length}개 < ${R.chiefResultLinesMin}`);
    for (const t of tier.lines) if (len(t) > R.chiefResultMax) errs.push(`국장 한마디 "${t}" ${len(t)}자 > ${R.chiefResultMax}`);
  });

  for (const band of [1, 2, 3, 4, 5] as const) {
    const t = c.programs[band];
    if (!t) errs.push(`프로그램 제목 ${band} 없음`);
    else if (len(t) > R.programMax) errs.push(`프로그램 제목 "${t}" ${len(t)}자 > ${R.programMax}`);
    else if (/[〈〉<>]/.test(t)) errs.push(`프로그램 제목 "${t}": 괄호 없이 저장`);
  }

  for (const band of R.bands) {
    const d = c.days[band];
    if (!d) {
      errs.push(`출연자 ${band} 없음`);
      continue;
    }
    if (d.band !== band) errs.push(`출연자 ${band}: band 값이 ${d.band}`);
    if (len(d.guest) === 0 || len(d.guest) > R.guestMax) errs.push(`출연자 ${band}: 호칭 길이 ${len(d.guest)} (1~${R.guestMax})`);
    if (!Number.isInteger(d.guestAge)) errs.push(`출연자 ${band}: 나이가 정수가 아님`);
    if (d.tape.length === 0) errs.push(`출연자 ${band}: 테이프 컷 글 없음`);
    for (const t of d.tape) if (len(t) === 0 || len(t) > R.storyLineMax) errs.push(`출연자 ${band}: 테이프 컷 "${t}" ${len(t)}자 (1~${R.storyLineMax})`);
  }

  for (const { where, cut } of storyCuts(c)) {
    if (cut.lines.length === 0) errs.push(`${where}: 글 없음`);
    for (const t of cut.lines) if (len(t) === 0 || len(t) > R.storyLineMax) errs.push(`${where}: "${t}" ${len(t)}자 (1~${R.storyLineMax})`);
  }
  if (c.story.arrive.length === 0 || c.story.brief.length === 0 || c.story.finale.length === 0) errs.push('이야기 컷: arrive·brief·finale 모두 한 장 이상');

  for (const { where, text } of allContentStrings(c)) {
    const hits = bannedHits(text);
    if (hits.length) errs.push(`${where}: 금칙어 ${hits.join(', ')} — "${text}"`);
  }
  return errs;
}
