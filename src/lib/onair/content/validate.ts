/**
 * 콘텐츠 규칙 검사기. content.test.ts 가 쓰고, 2단계 갤러리 API도 장면 존재 확인에 다시 쓸 수 있다. 3판(2026-12-16).
 * 돌려주는 값: 위반 사항 문장 목록(빈 배열 = 통과).
 */
import { AGE_MIN, KIND_PER_DAY, MEMO_AT, POINTS_RANGE, SCENES_PER_DAY } from '../constants';
import type { ContentBundle, DayId, Scene, SceneKind, StoryCut } from '../types';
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

/** 화면에 나가는 모든 글(장면·댓글·국장·출연자·주문·문자·이야기 컷) */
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
  c.chief.review.pass.forEach((t, i) => out.push({ where: `chief.review.pass[${i}]`, text: t }));
  c.chief.review.fail.forEach((t, i) => out.push({ where: `chief.review.fail[${i}]`, text: t }));
  out.push({ where: 'chief.review.turn.up', text: c.chief.review.turn.up }, { where: 'chief.review.turn.down', text: c.chief.review.turn.down });
  for (const d of Object.values(c.days)) {
    out.push({ where: `day ${d.id}.program`, text: d.program }, { where: `day ${d.id}.guest`, text: d.guest });
    d.tape.forEach((t, i) => out.push({ where: `day ${d.id}.tape[${i}]`, text: t }));
    d.orders.forEach((o) => out.push({ where: `order ${o.id}.from`, text: o.from }, { where: `order ${o.id}.text`, text: o.text }, { where: `order ${o.id}.met`, text: o.met }, { where: `order ${o.id}.missed`, text: o.missed }));
    for (const [k, r] of Object.entries(d.reactions)) out.push({ where: `day ${d.id}.reactions.${k}.from`, text: r.from }, { where: `day ${d.id}.reactions.${k}.text`, text: r.text });
  }
  for (const { where, cut } of storyCuts(c)) cut.lines.forEach((t, i) => out.push({ where: `${where}.lines[${i}]`, text: t }));
  for (const [rank, t] of Object.entries(c.story.finaleByRank)) out.push({ where: `story.finaleByRank.${rank}`, text: t });
  for (const [id, t] of Object.entries(c.baits ?? {})) out.push({ where: `bait ${id}`, text: t });
  for (const [d, r] of Object.entries(c.baitReactions ?? {})) out.push({ where: `baitReactions.${d}.from`, text: r.from }, { where: `baitReactions.${d}.text`, text: r.text });
  if (c.scandalReaction) out.push({ where: 'scandalReaction.from', text: c.scandalReaction.from }, { where: 'scandalReaction.text', text: c.scandalReaction.text });
  return out;
}

/** 장면 낱장 검사 + 하루마다의 구성 검사(하루는 scene.day 로 묶는다) */
export function validateScenes(scenes: readonly Scene[], dayOrder?: readonly DayId[]): string[] {
  const errs: string[] = [];
  const seen = new Set<string>();
  for (const s of scenes) {
    if (!R.idPattern.test(s.id)) errs.push(`${s.id}: ID 형식(b{1~5}-s{두 자리}) 아님`);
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
  const dayIds = dayOrder ?? Array.from(new Set(scenes.map((s) => s.day)));
  for (const dayId of dayIds) {
    const day = scenes.filter((s) => s.day === dayId);
    if (day.length !== SCENES_PER_DAY) {
      errs.push(`하루 ${dayId}: 장면 ${day.length}장 (필요 ${SCENES_PER_DAY})`);
      continue;
    }
    const bands = new Set(day.map((s) => s.band));
    if (bands.size !== 1) errs.push(`하루 ${dayId}: 장면의 나이대가 섞여 있음`);
    // ID 는 이어진 8개 번호를 하루 순서대로
    const nums = day.map((s) => Number(s.id.slice(-2)));
    nums.forEach((n, i) => {
      if (i > 0 && n !== nums[i - 1] + 1) errs.push(`하루 ${dayId}: ${day[i].id} — ID 번호가 하루 순서대로 이어지지 않음`);
    });
    for (const k of KINDS) {
      const n = day.filter((s) => s.kind === k).length;
      if (n !== KIND_PER_DAY[k]) errs.push(`하루 ${dayId}: ${k} ${n}장 (필요 ${KIND_PER_DAY[k]})`);
    }
    if (day[0].kind !== 'small') errs.push(`하루 ${dayId}: 첫 장면은 작은 장면이어야 함`);
    if (day[day.length - 1].kind !== 'small') errs.push(`하루 ${dayId}: 마지막 장면은 작은 장면이어야 함`);
    if (day[MEMO_AT].kind !== 'stim') errs.push(`하루 ${dayId}: ${MEMO_AT + 1}번째 장면(국장 카톡)은 자극 장면이어야 함`);
    const avg = (k: SceneKind, f: (s: Scene) => string): number => {
      const xs = day.filter((s) => s.kind === k);
      return xs.length ? xs.reduce((a, s) => a + len(f(s)), 0) / xs.length : 0;
    };
    for (const f of [(s: Scene) => s.title, (s: Scene) => s.line]) {
      const avgs = KINDS.map((k) => avg(k, f)).filter((v) => v > 0);
      if (avgs.length > 1 && Math.max(...avgs) - Math.min(...avgs) > R.kindAvgLengthGap) {
        errs.push(`하루 ${dayId}: 종류별 평균 글 길이 차이 ${(Math.max(...avgs) - Math.min(...avgs)).toFixed(1)}자 > ${R.kindAvgLengthGap} (길이가 종류 힌트가 됨)`);
      }
    }
  }
  return errs;
}

export function validateContent(c: ContentBundle): string[] {
  const errs = validateScenes(c.scenes, c.dayOrder);
  const ids = new Set<string>(c.scenes.map((s) => s.id));
  for (const s of c.scenes) {
    const list = c.sceneComments[s.id];
    if (!list) errs.push(`${s.id}: 장면 댓글 없음`);
    else if (list.length !== R.sceneComments) errs.push(`${s.id}: 장면 댓글 ${list.length}개 (필요 ${R.sceneComments})`);
    if (!c.days[s.day]) errs.push(`${s.id}: 없는 하루 ${s.day}`);
  }
  for (const id of Object.keys(c.sceneComments)) if (!ids.has(id)) errs.push(`댓글 키 ${id}: 없는 장면`);
  for (const t of Object.values(c.sceneComments).flat()) if (len(t) === 0 || len(t) > R.commentMax) errs.push(`댓글 "${t}" ${len(t)}자 (1~${R.commentMax})`);

  const ch = c.chief;
  if (ch.memos.length !== R.chiefMemoCount) errs.push(`국장 카톡 ${ch.memos.length}개 (필요 ${R.chiefMemoCount})`);
  for (const t of ch.memos) if (len(t) === 0 || len(t) > R.chiefMemoMax) errs.push(`국장 카톡 "${t}" ${len(t)}자 (1~${R.chiefMemoMax})`);
  for (const t of [...ch.review.pass, ...ch.review.fail, ch.review.turn.up, ch.review.turn.down]) if (len(t) === 0 || len(t) > R.chiefReviewMax) errs.push(`주간 회의 "${t}" ${len(t)}자 (1~${R.chiefReviewMax})`);
  if (ch.review.pass.length !== 2 || ch.review.fail.length !== 2) errs.push('주간 회의 말은 pass·fail 각각 2개');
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

  if (c.dayOrder.length !== R.dayCount) errs.push(`하루 ${c.dayOrder.length}개 (필요 ${R.dayCount})`);
  if (new Set(c.dayOrder).size !== c.dayOrder.length) errs.push('dayOrder 에 같은 하루가 두 번');
  let prevFrom = -1;
  c.dayOrder.forEach((dayId, i) => {
    const d = c.days[dayId];
    if (!d) {
      errs.push(`출연자 ${dayId} 없음`);
      return;
    }
    if (d.id !== dayId) errs.push(`출연자 ${dayId}: id 값이 ${d.id}`);
    if (len(d.program) === 0 || len(d.program) > R.programMax) errs.push(`출연자 ${dayId}: 프로그램 제목 "${d.program}" ${len(d.program)}자 (1~${R.programMax})`);
    if (/[〈〉<>]/.test(d.program)) errs.push(`출연자 ${dayId}: 프로그램 제목은 괄호 없이`);
    if (len(d.guest) === 0 || len(d.guest) > R.guestMax) errs.push(`출연자 ${dayId}: 호칭 길이 ${len(d.guest)} (1~${R.guestMax})`);
    if (!Number.isInteger(d.guestAge)) errs.push(`출연자 ${dayId}: 나이가 정수가 아님`);
    if (!Number.isInteger(d.fromAge) || d.fromAge <= prevFrom) errs.push(`출연자 ${dayId}: fromAge(${d.fromAge})가 앞 하루보다 커야 함`);
    if (i === 0 && d.fromAge > AGE_MIN) errs.push(`출연자 ${dayId}: 가장 어린 하루의 fromAge 는 ${AGE_MIN} 이하(모든 플레이어에게 또래 편이 있어야 함)`);
    if (d.fromAge > d.guestAge) errs.push(`출연자 ${dayId}: fromAge(${d.fromAge}) > 나이(${d.guestAge})`);
    prevFrom = d.fromAge;
    if (d.tape.length === 0) errs.push(`출연자 ${dayId}: 테이프 컷 글 없음`);
    for (const t of d.tape) if (len(t) === 0 || len(t) > R.storyLineMax) errs.push(`출연자 ${dayId}: 테이프 컷 "${t}" ${len(t)}자 (1~${R.storyLineMax})`);
    const dayScenes = c.scenes.filter((s) => s.day === dayId);
    if (dayScenes.some((s) => s.band !== d.band)) errs.push(`출연자 ${dayId}: 장면의 band 가 출연자의 band(${d.band})와 다름`);
    const dayIds = new Set<string>(dayScenes.map((s) => s.id));
    if (d.orders.length !== R.ordersPerDay) errs.push(`출연자 ${dayId}: 주문 ${d.orders.length}개 (필요 ${R.ordersPerDay})`);
    for (const o of d.orders) {
      if (!o.id.startsWith(`${dayId}-`)) errs.push(`주문 ${o.id}: id 는 "${dayId}-"로 시작`);
      if (o.kind !== 'need' && o.kind !== 'forbid') errs.push(`주문 ${o.id}: kind 값`);
      if (o.scenes.length === 0) errs.push(`주문 ${o.id}: 가리키는 장면 없음`);
      for (const id of o.scenes) if (!dayIds.has(id)) errs.push(`주문 ${o.id}: ${id} 는 이 하루의 장면이 아님`);
      // 금지 주문이 그 하루의 장면을 6장 이상 막으면 방송 칸 3개를 채울 수 없다
      if (o.kind === 'forbid' && o.scenes.length > SCENES_PER_DAY - 3) errs.push(`주문 ${o.id}: 금지 장면이 너무 많음`);
      if (len(o.from) === 0 || len(o.from) > R.orderFromMax) errs.push(`주문 ${o.id}: 보낸 곳 ${len(o.from)}자 (1~${R.orderFromMax})`);
      if (len(o.text) === 0 || len(o.text) > R.orderTextMax) errs.push(`주문 ${o.id}: 글 ${len(o.text)}자 (1~${R.orderTextMax})`);
      for (const t of [o.met, o.missed]) if (len(t) === 0 || len(t) > R.orderResultMax) errs.push(`주문 ${o.id}: 결과 글 "${t}" ${len(t)}자 (1~${R.orderResultMax})`);
    }
    if (new Set(d.orders.map((o) => o.id)).size !== d.orders.length) errs.push(`출연자 ${dayId}: 주문 id 중복`);
    for (const [k, r] of Object.entries(d.reactions)) {
      if (len(r.from) === 0 || len(r.from) > R.reactionFromMax) errs.push(`출연자 ${dayId}: 문자(${k}) 보낸 사람 ${len(r.from)}자 (1~${R.reactionFromMax})`);
      if (len(r.text) === 0 || len(r.text) > R.reactionTextMax) errs.push(`출연자 ${dayId}: 문자(${k}) ${len(r.text)}자 (1~${R.reactionTextMax})`);
    }
  });
  for (const s of c.scenes) if (!c.dayOrder.includes(s.day)) errs.push(`${s.id}: dayOrder 에 없는 하루 ${s.day}`);

  for (const { where, cut } of storyCuts(c)) {
    if (cut.lines.length === 0) errs.push(`${where}: 글 없음`);
    for (const t of cut.lines) if (len(t) === 0 || len(t) > R.storyLineMax) errs.push(`${where}: "${t}" ${len(t)}자 (1~${R.storyLineMax})`);
  }
  if (c.story.arrive.length === 0 || c.story.brief.length === 0 || c.story.finale.length === 0) errs.push('이야기 컷: arrive·brief·finale 모두 한 장 이상');
  for (const [rank, t] of Object.entries(c.story.finaleByRank)) if (len(t) === 0 || len(t) > R.storyLineMax) errs.push(`story.finaleByRank.${rank}: "${t}" ${len(t)}자 (1~${R.storyLineMax})`);

  // 4판: 낚시 자막(장면마다 하나) · 낚시 문자(하루마다) · 논란 문자
  const baits = (c.baits ?? {}) as Readonly<Record<string, string>>;
  for (const s of c.scenes) {
    const b = baits[s.id];
    if (typeof b !== 'string' || len(b) === 0) errs.push(`${s.id}: 낚시 자막 없음`);
    else if (len(b) > R.baitMax) errs.push(`${s.id}: 낚시 자막 ${len(b)}자 > ${R.baitMax}`);
  }
  for (const id of Object.keys(baits)) if (!ids.has(id)) errs.push(`낚시 자막 키 ${id}: 없는 장면`);
  const checkReaction = (where: string, r: { from: string; text: string } | undefined) => {
    if (!r) {
      errs.push(`${where}: 없음`);
      return;
    }
    if (len(r.from) === 0 || len(r.from) > R.reactionFromMax) errs.push(`${where}: 보낸 사람 ${len(r.from)}자 (1~${R.reactionFromMax})`);
    if (len(r.text) === 0 || len(r.text) > R.reactionTextMax) errs.push(`${where}: ${len(r.text)}자 (1~${R.reactionTextMax})`);
  };
  for (const d of c.dayOrder) checkReaction(`낚시 문자 ${d}`, c.baitReactions?.[d]);
  checkReaction('논란 문자', c.scandalReaction);

  for (const { where, text } of allContentStrings(c)) {
    const hits = bannedHits(text);
    if (hits.length) errs.push(`${where}: 금칙어 ${hits.join(', ')} — "${text}"`);
  }
  return errs;
}
