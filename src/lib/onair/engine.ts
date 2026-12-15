/**
 * /onair — 게임 규칙: 나이 확인, 편성표, 시청률·풍선, 편 기록, 엔딩 갈래, 골라 넣기, 크레딧. 2판(2026-12-15).
 * 전부 순수 함수(입력을 바꾸지 않음, throw 하지 않음 — 이상한 입력은 안전한 기본값으로).
 * 편집 규칙(넣는다·넘긴다·국장 카톡)은 ./day.ts 에 있다.
 */
import type {
  AirCut,
  BandId,
  Branch,
  ChiefContent,
  ContentBundle,
  CreditsModel,
  CutResult,
  EditDraft,
  EndingPlan,
  EpisodeOrdinal,
  EpisodeRecord,
  EpisodeScore,
  PickEvent,
  PlayBand,
  ProgramRowModel,
  ReasonBalloon,
  Scene,
  SceneId,
  SceneView,
  Season,
} from './types';
import {
  AGE_MAX,
  AGE_MIN,
  BAND_AGE,
  CHIEF_BONUS,
  DEFAULT_NICKNAME,
  EPISODES_PER_SEASON,
  JITTER_TENTHS,
  NICK_MAX,
  PICK_MAX,
  PLAY_BANDS,
  SMALL_RATIO_THRESHOLD,
} from './constants';
import { airOrder, dayScenes, isReady, unairedOf } from './day';
import { charCount } from './format';
import { hash32, makeRng, mix } from './rng';

/* ───────────── 장면 찾기 ───────────── */

/** 장면 ID → 장면 */
export function indexScenes(scenes: readonly Scene[]): ReadonlyMap<SceneId, Scene> {
  return new Map(scenes.map((s) => [s.id, s] as const));
}

/** 화면에 넘기는 모양으로 줄인다(종류·점수·꼬리말·자막 제거) */
export function toSceneView(scene: Scene): SceneView {
  return { id: scene.id, band: scene.band, time: scene.time, title: scene.title, line: scene.line };
}

/* ───────────── 사원증 ───────────── */

/** 나이 → 나이대(0~9:1, 10~19:2, 20~29:3, 30~59:4, 60+:5). 음수·소수는 내림 후 0 이상으로 */
export function bandOfAge(age: number): BandId {
  const a = Number.isFinite(age) ? Math.max(0, Math.floor(age)) : 0;
  for (const b of [1, 2, 3, 4] as const) if (a <= BAND_AGE[b].max) return b;
  return 5;
}

export type AgeCheck =
  | { ok: true; age: number; band: PlayBand }
  | { ok: false; reason: 'empty' | 'notNumber' | 'range' };

/**
 * 나이 입력 확인. 앞뒤 공백 허용, 정수 숫자만(전각 숫자·소수점·부호는 'notNumber').
 * 범위 AGE_MIN(15)~AGE_MAX(59) 밖이면 'range'.
 */
export function checkAge(raw: string): AgeCheck {
  const t = typeof raw === 'string' ? raw.trim() : '';
  if (t === '') return { ok: false, reason: 'empty' };
  if (!/^[0-9]+$/.test(t)) return { ok: false, reason: 'notNumber' };
  const age = t.length > 6 ? Number.POSITIVE_INFINITY : parseInt(t, 10);
  if (!(age >= AGE_MIN && age <= AGE_MAX)) return { ok: false, reason: 'range' };
  return { ok: true, age, band: playBandOf(age) };
}

/** 15~59세 나이를 편성 나이대로(범위 밖이면 가장 가까운 편성 나이대) */
function playBandOf(age: number): PlayBand {
  const b = bandOfAge(age);
  return b <= 2 ? 2 : b >= 4 ? 4 : 3;
}

export type NicknameCheck = { ok: true; nickname: string } | { ok: false; reason: 'tooLong' };

/** 별명 확인. 앞뒤 공백 제거, 빈 값 허용(화면은 DEFAULT_NICKNAME). NICK_MAX(8)자 초과면 'tooLong' */
export function checkNickname(raw: string): NicknameCheck {
  const t = typeof raw === 'string' ? raw.trim() : '';
  if (charCount(t) > NICK_MAX) return { ok: false, reason: 'tooLong' };
  return { ok: true, nickname: t };
}

/**
 * 새 시즌. seed·issuedOn 은 호출하는 쪽(이벤트 핸들러)이 만든다 — 이 함수 안에서 난수·시계를 쓰지 않는다.
 */
export function newSeason(input: { age: number; nickname: string; seed: number; issuedOn: string; version: number }): Season {
  return {
    v: input.version,
    seed: input.seed >>> 0,
    age: input.age,
    nickname: input.nickname,
    band: playBandOf(input.age),
    issuedOn: input.issuedOn,
    episodes: [],
    screeningSeen: false,
    picks: null,
  };
}

/* ───────────── 편성표 ───────────── */

function bandLabelOf(band: PlayBand): string {
  const r = BAND_AGE[band];
  return `${r.min}~${r.max}세 편`;
}

/** 테이프 이름표 "김대리의 하루" */
export function tapeLabelOf(content: Pick<ContentBundle, 'days'>, band: PlayBand): string {
  return `${content.days[band].guest}의 하루`;
}

/** 그 편을 지금 열 수 있나: 아직 안 한 편이고, 첫 편은 내 나이대만(그 뒤로는 남은 편 모두) */
export function canOpenProgram(season: Season, band: PlayBand): boolean {
  if (!PLAY_BANDS.includes(band)) return false;
  if (season.episodes.some((e) => e.band === band)) return false;
  if (season.episodes.length >= EPISODES_PER_SEASON) return false;
  return season.episodes.length > 0 || band === season.band;
}

/**
 * 편성표 행 3개(PLAY_BANDS 순서 = 나이 오름차순).
 *  끝난 편 'done' + ratingTenths / 열 수 있는 편 'open' / 그 밖 'locked'(첫 편을 마치면 열린다)
 */
export function programRows(season: Season, content: Pick<ContentBundle, 'days' | 'programs' | 'scenes'>): ProgramRowModel[] {
  return PLAY_BANDS.map((band) => {
    const done = season.episodes.find((e) => e.band === band);
    const cover = dayScenes(content.scenes, band)[0];
    const base = {
      band,
      label: bandLabelOf(band),
      title: content.programs[band],
      tapeLabel: tapeLabelOf(content, band),
      coverSceneId: (cover ? cover.id : `b${band}-s01`) as SceneId,
    };
    if (done) return { ...base, status: 'done' as const, ratingTenths: done.ratingTenths };
    return { ...base, status: canOpenProgram(season, band) ? ('open' as const) : ('locked' as const), ratingTenths: null };
  });
}

/** 다음 편이 몇 번째 편인가(= 끝난 편 수). 3편 다 했으면 null */
export function nextOrdinal(season: Season): EpisodeOrdinal | null {
  const n = season.episodes.length;
  return n < EPISODES_PER_SEASON ? (n as EpisodeOrdinal) : null;
}

/** 3편을 다 했나(= 마지막 밤으로 넘어갈 수 있음) */
export function seasonComplete(season: Season): boolean {
  return season.episodes.length >= EPISODES_PER_SEASON;
}

/* ───────────── 국장 ───────────── */

const RESULT_LINE_SALT = 0x5ec01;

/** 그 편(몇 번째 편인가)의 국장 카톡 문장 */
export function chiefMemo(chief: ChiefContent, ordinal: EpisodeOrdinal): string {
  return chief.memos[ordinal] ?? chief.memos[0] ?? '';
}

/**
 * 편 결과 국장 한마디. results 에서 ratingTenths 가 들어가는 가장 높은 구간을 고르고, 그 안의 문장은
 * 결정론으로 하나(mix(seed, band)). 구간이 비었거나 못 고르면 chief.resultFallback.
 */
export function resultChiefLine(chief: ChiefContent, ratingTenths: number, seed: number, band: PlayBand): string {
  let tier: ChiefContent['results'][number] | null = null;
  for (const t of chief.results) if (ratingTenths >= t.minTenths && t.lines.length > 0) tier = t;
  if (!tier) return chief.resultFallback;
  const i = Math.floor(makeRng(mix(mix(seed >>> 0, band), RESULT_LINE_SALT))() * tier.lines.length);
  return tier.lines[i] ?? chief.resultFallback;
}

/* ───────────── 시청률 · 방송 ───────────── */

function jitterTenths(seed: number, band: PlayBand, sceneId: SceneId): number {
  const span = JITTER_TENTHS.max - JITTER_TENTHS.min + 1;
  return JITTER_TENTHS.min + Math.floor(makeRng(mix(mix(seed >>> 0, band), hash32(sceneId)))() * span);
}

/**
 * 시청률 풍선 문장.
 *  byChief → "+{반올림 정수} 국장 지시" / 아니면 "+{반올림 정수} {scene.cue}"
 *  delta > 0 → 'up', < 0 → 'down', 0 → null(풍선 없음)
 */
export function reasonFor(scene: Scene, deltaTenths: number, byChief: boolean): ReasonBalloon | null {
  if (!deltaTenths) return null;
  const up = deltaTenths > 0;
  const n = Math.max(1, Math.round(Math.abs(deltaTenths) / 10));
  const why = byChief ? '국장 지시' : scene.cue;
  return { tone: up ? 'up' : 'down', text: `${up ? '+' : '-'}${n} ${why}`.trim() };
}

/**
 * 한 편의 시청률. 0.0%에서 시작해 **하루 순서**대로 세 컷을 더한다.
 *  delta(0.1 단위) = points × 10 + 흔들림 + (byChief ? CHIEF_BONUS × 10 : 0)
 *  흔들림 = JITTER_TENTHS 범위의 정수, 결정론: makeRng(mix(mix(seed, band), hash32(sceneId)))
 * 칸이 덜 찼으면(편집 중) 찬 칸만 계산하고 나머지는 변화 0인 빈 컷으로 채운다.
 */
export function scoreEpisode(draft: EditDraft, scenes: readonly Scene[], seed: number): EpisodeScore {
  const byId = indexScenes(scenes);
  const order = airOrder(draft);
  let total = 0;
  const cuts = [0, 1, 2].map((i): CutResult => {
    const entry = order[i];
    const sc = entry ? byId.get(entry.sceneId) : undefined;
    if (!entry || !sc) return { sceneId: `b${draft.band}-s00` as SceneId, byChief: false, deltaTenths: 0, ratingTenths: total, reason: null };
    const delta = sc.points * 10 + jitterTenths(seed, draft.band, entry.sceneId) + (entry.byChief ? CHIEF_BONUS * 10 : 0);
    total += delta;
    return { sceneId: entry.sceneId, byChief: entry.byChief, deltaTenths: delta, ratingTenths: total, reason: reasonFor(sc, delta, entry.byChief) };
  });
  return { cuts: cuts as unknown as EpisodeScore['cuts'], finalTenths: total };
}

/** 방송 화면이 그릴 컷 3개(계산 결과 + 시각·제목·자막·댓글). 모르는 장면은 빼고 돌려준다 */
export function buildAirCuts(score: EpisodeScore, content: Pick<ContentBundle, 'scenes' | 'sceneComments'>): AirCut[] {
  const byId = indexScenes(content.scenes);
  const out: AirCut[] = [];
  for (const cut of score.cuts) {
    const sc = byId.get(cut.sceneId);
    if (!sc) continue;
    out.push({ ...cut, time: sc.time, title: sc.title, caption: sc.caption, comments: (content.sceneComments[sc.id] ?? []).slice(0, 2) });
  }
  return out;
}

/**
 * 편 하나를 마친다(방송이 끝났을 때). 새 시즌을 돌려준다(입력 불변).
 *  aired = 방송된 3장(하루 순서), unaired = 넣지 않은 5장(하루 순서).
 *  chief = 국장 지시로 들어온 장면이 **끝까지 방송에 남았으면** 'accepted', 아니면 'ignored'
 *  (수락한 뒤 다른 장면으로 바꿔 빼냈으면 보너스도 기록도 없다).
 *  편집이 안 끝났거나(isReady 아님), 지금 열 수 없는 편이거나(이미 한 편·첫 편이 내 나이대가 아님·3편 끝),
 *  편 순서가 맞지 않으면 시즌을 그대로 돌려준다 — 저장 검사(storage.readSeason)와 같은 기준.
 */
export function finishEpisode(season: Season, draft: EditDraft, score: EpisodeScore): Season {
  if (!canOpenProgram(season, draft.band)) return season;
  if (draft.ordinal !== season.episodes.length) return season;
  if (!isReady(draft)) return season;
  const order = airOrder(draft);
  if (order.length !== 3) return season;
  const record: EpisodeRecord = {
    band: draft.band,
    ordinal: draft.ordinal,
    aired: [order[0].sceneId, order[1].sceneId, order[2].sceneId],
    unaired: unairedOf(draft),
    chief: order.some((e) => e.byChief) ? 'accepted' : 'ignored',
    ratingTenths: Math.max(0, score.finalTenths),
  };
  return { ...season, episodes: [...season.episodes, record] };
}

/* ───────────── 엔딩 ───────────── */

/** 나이대 오름차순(안정 정렬) → 같은 나이대 안에서는 기록 순서 */
function byBand(episodes: readonly EpisodeRecord[]): EpisodeRecord[] {
  return episodes
    .map((e, i) => ({ e, i }))
    .sort((x, y) => x.e.band - y.e.band || x.i - y.i)
    .map((x) => x.e);
}

/**
 * 엔딩 계획.
 *  - screening: band ≤ season.band 인 편의 unaired, 나이대 오름차순 → 편 안에서는 하루 순서
 *  - upcoming: band > season.band 인 편의 unaired, 같은 정렬
 *  - smallRatio: screening 중 작은 장면 비율(screening 이 비면 0)
 *  - branch: smallRatio < SMALL_RATIO_THRESHOLD(0.3) → 'aired', 아니면 'unaired'. 단 screening 이 비면 'unaired'
 *  - selectable: 'unaired' → screening 그대로 / 'aired' → band ≤ season.band 인 편의 aired(같은 정렬)
 *  - 모르는 장면 ID(콘텐츠에서 사라짐)는 조용히 뺀다.
 */
export function planEnding(season: Season, scenes: readonly Scene[]): EndingPlan {
  const byId = indexScenes(scenes);
  const known = (ids: readonly SceneId[]) => ids.filter((id) => byId.has(id));
  const sorted = byBand(season.episodes);
  const mine = sorted.filter((e) => e.band <= season.band);
  const above = sorted.filter((e) => e.band > season.band);
  const screening = mine.flatMap((e) => known(e.unaired));
  const upcoming = above.flatMap((e) => known(e.unaired));
  const small = screening.filter((id) => byId.get(id)?.kind === 'small').length;
  const smallRatio = screening.length === 0 ? 0 : small / screening.length;
  const branch: Branch = screening.length === 0 || smallRatio >= SMALL_RATIO_THRESHOLD ? 'unaired' : 'aired';
  const selectable = branch === 'unaired' ? screening : mine.flatMap((e) => known(e.aired));
  return { branch, screening, upcoming, selectable, smallRatio };
}

/**
 * 골라 넣기 토글.
 *  이미 고른 것 → 빼고 'removed' / 안 고른 것 + PICK_MAX(3) 미만 → 뒤에 붙이고 'added'
 *  안 고른 것 + 꽉 참, 또는 selectable 에 없는 ID → 그대로 'limit'
 */
export function togglePick(picks: readonly SceneId[], sceneId: SceneId, selectable: readonly SceneId[]): { picks: SceneId[]; event: PickEvent } {
  if (picks.includes(sceneId)) return { picks: picks.filter((id) => id !== sceneId), event: 'removed' };
  if (!selectable.includes(sceneId) || picks.length >= PICK_MAX) return { picks: picks.slice(), event: 'limit' };
  return { picks: [...picks, sceneId], event: 'added' };
}

const CREDITS_SHOW = '오늘도 방송은 나갑니다';
const CREDITS_CLOSING = '이 방송은 아직 끝나지 않았습니다.';

/**
 * 크레딧 화면 모델.
 *  heading: "{age}세의 미방송분" | "{age}세의 방송분"
 *  roles: 출연 "나" / 연출 {별명 또는 DEFAULT_NICKNAME} / 편집 {같은 값} / 제작 "{age}년의 하루들"
 *  scenes: season.picks 의 장면(고른 순서). picks 가 null 이면 []
 */
export function buildCredits(season: Season, branch: Branch, scenes: readonly Scene[]): CreditsModel {
  const byId = indexScenes(scenes);
  const name = season.nickname.trim() || DEFAULT_NICKNAME;
  const picked: { id: SceneId; title: string }[] = [];
  for (const id of season.picks ?? []) {
    const sc = byId.get(id);
    if (sc) picked.push({ id: sc.id, title: sc.title });
  }
  return {
    show: CREDITS_SHOW,
    heading: `${season.age}세의 ${branch === 'unaired' ? '미방송분' : '방송분'}`,
    scenes: picked,
    roles: [
      { label: '출연', value: '나' },
      { label: '연출', value: name },
      { label: '편집', value: name },
      { label: '제작', value: `${season.age}년의 하루들` },
    ],
    closing: CREDITS_CLOSING,
  };
}

/**
 * 진행자 기록 한 줄(`?host=1`일 때만 크레딧 맨 아래).
 * 예) "작은 장면 남음 7 / 15 · 국장 수락 2 / 3 · 갈래 미방송분"
 */
export function hostLine(season: Season, plan: EndingPlan, scenes: readonly Scene[]): string {
  const byId = indexScenes(scenes);
  const shown = [...plan.screening, ...plan.upcoming];
  const small = shown.filter((id) => byId.get(id)?.kind === 'small').length;
  const accepted = season.episodes.filter((e) => e.chief === 'accepted').length;
  return `작은 장면 남음 ${small} / ${shown.length} · 국장 수락 ${accepted} / ${season.episodes.length} · 갈래 ${plan.branch === 'unaired' ? '미방송분' : '방송분'}`;
}

/** 기록 하나에서 장면 ID 모두(검증·저장 손상 검사에 씀) */
export function sceneIdsOf(record: EpisodeRecord): SceneId[] {
  return [...record.aired, ...record.unaired];
}
