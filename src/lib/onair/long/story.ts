/**
 * /onair/long — 지난 선택이 글로 돌아오는 곳(2026-12-17, 시제품).
 * 규칙(./rules.ts)의 기록을 읽어 첫마디·방송 뒤 문자·수첩 메모를 고른다. 순수 함수.
 */
import { GUEST_TEXT, type Msg } from './content';
import { GUESTS, TEMPER, TRUST_OPEN, lastVisit, stateOf, type Episode, type GuestId, type Run } from './rules';

/** 찾아갔을 때 듣는 말: 지난해 방송이 돌아온 첫마디 + 올해의 태도 */
export function openingOf(run: Run, guest: GuestId): string[] {
  const t = GUEST_TEXT[guest];
  const visit = t.visits[run.year];
  const last = lastVisit(run, guest);
  const out: string[] = [];
  if (!last || !visit.back) out.push(t.first);
  else if (last.burned) out.push(visit.back.burned);
  else if (last.favAired) out.push(visit.back.fav);
  else if (!last.offered.includes('a')) out.push('"작년에는 서로 말을 아꼈지요."');
  else out.push(visit.back.kept);

  const state = stateOf(run.trust[guest]);
  if (state === 'guarded') out.push(t.mood.guarded);
  if (state === 'open' && run.year >= 2) out.push(t.mood.open);
  return out;
}

/** 방송 뒤에 오는 문자(많아야 둘) */
export function messagesOf(run: Run, ep: Episode): Msg[] {
  if (ep.rerun) return [];
  const t = GUEST_TEXT[ep.guest];
  // 약속을 어겼으면 그 말만 온다. 낚시 자막에 다쳤으면 고맙다는 말 대신 그 말이 온다.
  if (ep.burned) return [t.after.burned];
  const baitDelta = ep.bait ? TEMPER[ep.guest].bait + (run.events[ep.year] === 'watchdog' ? -1 : 0) : 0;
  if (ep.bait && baitDelta < 0) return [TEMPER[ep.guest].bait < 0 ? t.after.bait : (t.after.baitHurt ?? t.after.bait)];

  const out: Msg[] = [];
  const favBefore = run.episodes.some((e) => e.guest === ep.guest && e.favAired && e.year < ep.year);
  if (ep.favAired) out.push(favBefore ? t.after.favAgain : t.after.fav);
  else if (!ep.offered.includes('a')) out.push(t.after.quiet);
  else out.push(t.after.kept);
  if (ep.bait) out.push(t.after.bait);
  const firstVisit = !run.episodes.some((e) => e.guest === ep.guest && !e.rerun && e.year < ep.year);
  if (firstVisit && !ep.favAired && out.length < 2) out.push(t.after.favMiss);
  return out.slice(0, 2);
}

/** 수첩: 찍으면서 알게 된 것. 판이 이어질수록 늘어난다. */
export function notesOf(run: Run): { guest: GuestId | null; text: string }[] {
  const out: { guest: GuestId | null; text: string }[] = [];
  for (const guest of GUESTS) {
    const t = GUEST_TEXT[guest];
    const eps = run.episodes.filter((e) => e.guest === guest && !e.rerun);
    if (eps.length > 0) out.push({ guest, text: `${t.favName} 장면을 제일 좋아한다.` });
    if (eps.some((e) => e.burned)) out.push({ guest, text: t.notes.burn });
    if (eps.some((e) => e.bait)) out.push({ guest, text: t.notes.bait });
  }
  if (run.episodes.some((e) => !e.rerun && e.trustAfter >= TRUST_OPEN)) out.push({ guest: null, text: '신뢰가 4가 되면 이듬해에 속 얘기를 꺼낸다.' });
  if (run.episodes.some((e) => e.favAired)) out.push({ guest: null, text: '좋아하는 장면을 해마다 내보내면 그 장면에 팬이 붙는다.' });
  if (run.episodes.some((e) => e.buzzUp)) out.push({ guest: null, text: '38% 이상 나온 편은 화제가 된다. 화제성은 그 뒤 모든 편에 더해진다.' });
  return out;
}

/** 이 사람이 좋아하는 장면을 수첩으로 이미 아는가(한 번이라도 찾아갔으면 안다) */
export const knowsFav = (run: Run, guest: GuestId): boolean => run.episodes.some((e) => e.guest === guest && !e.rerun);

/** 마지막 인사: 끝났을 때의 신뢰로 갈린다 */
export function lastWordOf(run: Run, guest: GuestId): string {
  const t = GUEST_TEXT[guest];
  const trust = run.trust[guest];
  return trust >= TRUST_OPEN ? t.last.warm : trust >= 2 ? t.last.mid : t.last.cold;
}
