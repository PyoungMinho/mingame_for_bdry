'use client';

/**
 * /onair/cast — "섭외·현장·편집" 뼈대(2026-12-17, 시제품). 그림·소리 없이 글자만으로
 * "섭외한 사람들과 현장에서 부딪치고, 찍힌 것 중 무엇을 내보낼지 정하는 판"의 느낌을 본다.
 * 규칙은 @/lib/onair/cast/rules, 글은 content. 이 파일은 화면과 저장만 맡는다.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { randomSeed } from '@/lib/onair/rng';
import {
  ACT_TEXT,
  BOND_TEXT,
  CHANNEL,
  CHIEF_REVIEW,
  CLIP_KIND_TEXT,
  ENDING_TEXT,
  EVENT_TEXT,
  FILLER_TEXT,
  LEVEL_TEXT,
  PLACE_TEXT,
  SHOW,
  STAR_TEXT,
  STATUS_TEXT,
  TIER_TEXT,
  chiefLine,
  rumorName,
  type ClipText,
} from '@/lib/onair/cast/content';
import {
  AIDE_COST,
  AIR_SLOTS,
  ALL_ENDINGS,
  APOLOGY_COST,
  BOND_PTS,
  CREW_SIZE,
  DREAM,
  EPISODES,
  FIT_PTS,
  HIRE_CAP,
  HURT,
  LEVEL_AT,
  PAIRS,
  RUMOR_BAD,
  SECRET_SHOWS,
  STAR_IDS,
  STEPS,
  STRIKES_OUT,
  TARGETS,
  TRUST_LOYAL,
  TRUST_MAX,
  TRUST_WARY,
  actOn,
  advance,
  aired,
  airEpisode,
  apologize,
  beginShoot,
  blockAverage,
  blockOf,
  canAct,
  canApologize,
  canCast,
  canHireAide,
  clashOf,
  clipFor,
  clipsOf,
  currentEvent,
  cutOf,
  eventDef,
  feeOf,
  forecast,
  hireAide,
  isRun,
  lastRecord,
  loyalCount,
  newRun,
  placeOf,
  powerOf,
  reelOf,
  reviewDue,
  shootDone,
  starDef,
  statusOf,
  stepsLeft,
  tallyOf,
  targetOf,
  validPicks,
  type Act,
  type Clip,
  type EasyId,
  type EndingId,
  type EventId,
  type Run,
  type StarId,
} from '@/lib/onair/cast/rules';

type View = 'boot' | 'intro' | 'brief' | 'cast' | 'shoot' | 'edit' | 'air' | 'review' | 'ending';
type Tone = '' | 'red' | 'yellow';
type TagItem = { text: string; tone: Tone };

const RUN_KEY = 'air:cast:v1';
const SEEN_KEY = 'air:cast:seen';

function readStore(): { run: Run | null; seen: EndingId[] } {
  try {
    const raw = window.localStorage.getItem(RUN_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    const seenRaw: unknown = JSON.parse(window.localStorage.getItem(SEEN_KEY) ?? '[]');
    const seen = Array.isArray(seenRaw) ? ALL_ENDINGS.filter((e) => seenRaw.includes(e)) : [];
    return { run: isRun(parsed) ? parsed : null, seen };
  } catch {
    return { run: null, seen: [] };
  }
}

function writeStore(key: string, value: unknown): void {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* 저장이 막힌 브라우저에서는 그냥 이어 한다 */
  }
}

function viewFor(run: Run | null): View {
  if (!run) return 'intro';
  if (run.ending) return 'ending';
  if (run.shoot) return shootDone(run) ? 'edit' : 'shoot';
  return aired(run) ? 'air' : 'brief';
}

const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');
const nameOf = (id: StarId) => STAR_TEXT[id].name;
const namesOf = (ids: readonly StarId[]) => ids.map(nameOf).join(', ');
const placeName = (ep: number) => PLACE_TEXT[placeOf(ep).id].name;

function eventText(id: EventId) {
  return EVENT_TEXT[id as Exclude<EventId, EasyId>];
}

function clipText(c: Clip): ClipText {
  if (c.star && c.kind === 'base') return STAR_TEXT[c.star].base;
  if (c.star && c.kind === 'calm') return STAR_TEXT[c.star].calm[c.n % 3];
  if (c.star && c.kind === 'secret') return STAR_TEXT[c.star].secret;
  if (c.event) {
    const def = eventDef(c.event);
    if (def.kind === 'easy') return { title: `${nameOf(def.who[0])}의 무난한 하루`, line: STAR_TEXT[def.who[0]].easy };
    return c.kind === 'hot' ? eventText(c.event).hot : eventText(c.event).warm;
  }
  return FILLER_TEXT;
}

function Pips({ n }: { n: number }) {
  return (
    <span className="oap-long-pips" role="img" aria-label={`신뢰 ${n}/${TRUST_MAX}`}>
      {Array.from({ length: TRUST_MAX }, (_, i) => (
        <span key={i} className={`oap-long-pip${i < n ? ' is-on' : ''}`} />
      ))}
    </span>
  );
}

function Tags({ items }: { items: TagItem[] }) {
  if (items.length === 0) return null;
  return (
    <span className="oap-cast-tags">
      {items.map((t) => (
        <span key={t.text} className={`oap-long-tag${t.tone ? ` oap-long-tag--${t.tone}` : ''}`}>
          {t.text}
        </span>
      ))}
    </span>
  );
}

/** 편집실에서 이 장면에 붙는 꼬리표 */
function clipTags(c: Clip): TagItem[] {
  const out: TagItem[] = [{ text: CLIP_KIND_TEXT[c.kind], tone: c.kind === 'hot' ? 'red' : c.kind === 'secret' || c.kind === 'calm' ? 'yellow' : '' }];
  if (c.kind === 'hot' && c.hurt) out.push({ text: `내보내면 ${nameOf(c.hurt)} 신뢰 ${signed(HURT)} · 소문 +1`, tone: 'red' });
  if (c.kind === 'hot' && !c.hurt) out.push({ text: '내보내면 소문 +1', tone: 'red' });
  if (c.kind === 'calm' && c.star) out.push({ text: `내보내면 ${nameOf(c.star)} 신뢰 +1 · 팬이 붙음`, tone: '' });
  if (c.kind === 'secret' && c.star) out.push({ text: `${STAR_TEXT[c.star].subj} 먼저 꺼낸 얘기 · 신뢰 +1`, tone: '' });
  return out;
}

export function CastApp() {
  const [view, setView] = useState<View>('boot');
  const [run, setRun] = useState<Run | null>(null);
  const [seen, setSeen] = useState<EndingId[]>([]);
  const [picks, setPicks] = useState<StarId[]>([]);
  const [chosen, setChosen] = useState<string[]>([]);
  const [shown, setShown] = useState<{ event: EventId; act: Act } | null>(null);
  const [reel, setReel] = useState(false);
  const col = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const s = readStore();
    setRun(s.run);
    setSeen(s.seen);
    setView(viewFor(s.run));
  }, []);

  useEffect(() => {
    if (col.current) col.current.scrollTop = 0;
  }, [view, shown, run?.shoot?.acts.length]);

  useEffect(() => {
    const id = run?.ending;
    if (!id) return;
    setSeen((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      writeStore(SEEN_KEY, next);
      return next;
    });
  }, [run?.ending]);

  const commit = (next: Run | null) => {
    setRun(next);
    writeStore(RUN_KEY, next);
  };

  const start = () => {
    commit(newRun(randomSeed()));
    setPicks([]);
    setChosen([]);
    setShown(null);
    setReel(false);
    setView('brief');
  };

  const togglePick = (id: StarId) => {
    if (!run) return;
    setPicks((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : canCast(run, [...prev, id]) ? [...prev, id] : prev));
  };

  const buyAide = () => {
    if (!run) return;
    const next = hireAide(run);
    if (next === run) return;
    commit(next);
    setPicks((prev) => (canCast(next, prev) ? prev : []));
  };

  const saySorry = (id: StarId) => {
    if (!run) return;
    const next = apologize(run, id);
    if (next === run) return;
    commit(next);
    setPicks((prev) => (canCast(next, prev) ? prev : []));
  };

  const toShoot = () => {
    if (!run) return;
    const next = beginShoot(run, picks);
    if (next === run) return;
    commit(next);
    setShown(null);
    setChosen([]);
    setView('shoot');
  };

  const choose = (act: Act) => {
    if (!run) return;
    const event = currentEvent(run);
    if (!event) return;
    const next = actOn(run, act);
    if (next === run) return;
    commit(next);
    setShown({ event, act });
  };

  const afterShown = () => {
    setShown(null);
    if (run && shootDone(run)) {
      setChosen([]);
      setView('edit');
    }
  };

  const toggleClip = (key: string) => {
    setChosen((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : prev.length < AIR_SLOTS ? [...prev, key] : prev));
  };

  const onAir = () => {
    if (!run || !validPicks(run, chosen)) return;
    const next = airEpisode(run, chosen);
    if (next === run) return;
    commit(next);
    setView('air');
  };

  const goOn = () => {
    if (!run) return;
    const next = advance(run);
    commit(next);
    setPicks([]);
    setChosen([]);
    setShown(null);
    setReel(false);
    setView(next.ending ? 'ending' : 'brief');
  };

  const restart = () => {
    commit(null);
    setView('intro');
  };

  let body: ReactNode = null;

  if (view === 'intro') {
    body = (
      <>
        <div className="oap-long-top">
          <span className="oap-long-tag">시제품 · 글자만</span>
        </div>
        <h1 className="oap-long-h1">섭외 뼈대</h1>
        <p className="oap-long-quote">
          당신은 {CHANNEL} 야외 예능 「{SHOW}」의 PD입니다.
        </p>
        <p className="oap-long-sub">출연자들과 아무 정류장에 내려 하루를 찍는 프로그램이에요. 한 시즌 {EPISODES}회를 만듭니다.</p>
        <div className="oap-long-card">
          <p className="oap-long-label">한 회는 이렇게 돌아요</p>
          <ul className="oap-long-notes">
            <li>
              <b>섭외</b>: 예산 안에서 사람을 고릅니다. 누구를 부르느냐에 따라 현장에서 생기는 일이 달라져요.
            </li>
            <li>
              <b>촬영</b>: 일이 터지면 셋 중 하나를 합니다. 그대로 찍는다, 끼어든다(촬영마다 한 번), 카메라를 끈다.
            </li>
            <li>
              <b>편집</b>: 찍힌 장면 중 {AIR_SLOTS}개만 방송됩니다.
            </li>
            <li>
              <b>방송 뒤</b>: 시청률이 다음 예산이 되고, 출연자들은 당신이 뭘 내보냈는지 기억해요.
            </li>
          </ul>
        </div>
        <p className="oap-long-small">두 회마다 평균 시청률이 목표를 못 넘기면 경위서, 두 장이면 폐지예요. 그림과 소리는 아직 없어요.</p>
        <button type="button" className="oap-long-btn oap-long-btn--primary" onClick={start}>
          첫 회 준비하기
        </button>
        {seen.length > 0 && (
          <p className="oap-long-small">
            본 엔딩 {seen.length}/{ALL_ENDINGS.length}
          </p>
        )}
      </>
    );
  }

  if (run && view === 'brief') {
    const place = placeOf(run.ep);
    const block = blockOf(run.ep);
    const prev = run.ep % 2 === 0 ? lastRecord(run) : undefined;
    const met = STAR_IDS.filter((id) => run.stars[id].shows > 0);
    const nextLevel = run.level < 3 ? ((run.level + 1) as 2 | 3) : null;
    body = (
      <>
        <div className="oap-long-top">
          <h1 className="oap-long-h1">
            {run.ep}회 · {PLACE_TEXT[place.id].name}
          </h1>
          <span className="oap-long-tag">{LEVEL_TEXT[run.level].name}</span>
        </div>
        <p className="oap-long-quote">{PLACE_TEXT[place.id].intro}</p>
        <div className="oap-long-stats">
          <div className="oap-long-stat">
            <b>{run.budget}억</b>
            <span>예산</span>
          </div>
          <div className="oap-long-stat">
            <b>{targetOf(block)}%</b>
            <span>이번 목표</span>
          </div>
          <div className={`oap-long-stat${run.strikes > 0 ? ' is-bad' : ''}`}>
            <b>
              {run.strikes}/{STRIKES_OUT}
            </b>
            <span>경위서</span>
          </div>
          <div className="oap-long-stat">
            <b>
              {run.ep}/{EPISODES}
            </b>
            <span>회차</span>
          </div>
        </div>
        <p className="oap-long-small">
          목표는 {block * 2 - 1}·{block * 2}회 평균이에요.{prev ? ` ${prev.ep}회는 ${prev.rating}%였어요.` : ''}
          {block === TARGETS.length ? ` 국장의 꿈은 마지막 두 회 평균 ${DREAM}%.` : ''}
        </p>
        {run.bailed && <p className="oap-long-down">예산이 바닥나서 국장이 혀를 차며 {run.budget}억까지 채워 줬다.</p>}
        <div className="oap-long-card">
          <p className="oap-long-label">이 장소와 잘 맞는 사람</p>
          <p>
            {namesOf(place.fits)} <span className="oap-long-sub">· 방송에 나오면 한 사람에 +{FIT_PTS}</span>
          </p>
        </div>
        <div className="oap-long-card">
          <div className="oap-long-row">
            <p className="oap-long-label">PD 소문</p>
            <span className={`oap-long-tag${run.rumor >= RUMOR_BAD ? ' oap-long-tag--red' : ''}`}>{rumorName(run.rumor)}</span>
          </div>
          <p className="oap-long-sub">
            {run.rumor === 0 ? '센 장면이 제값을 한다.' : `센 장면을 자주 내보내서 덜 먹힌다(센 장면마다 −${run.rumor}).`}
            {run.rumor >= RUMOR_BAD ? ' 모두의 섭외료 +1억.' : ''} 한 회를 센 장면 없이 내보내면 한 칸 가라앉는다.
          </p>
        </div>
        {met.length > 0 && (
          <div className="oap-long-card">
            <p className="oap-long-label">섭외 수첩</p>
            <ul className="oap-cast-book">
              {met.map((id) => {
                const st = run.stars[id];
                const note = st.trust <= 0 ? '전화를 안 받음' : st.trust >= TRUST_LOYAL ? '의리' : st.trust <= TRUST_WARY ? '서운해함' : '';
                return (
                  <li key={id}>
                    <span>
                      {nameOf(id)} <span className="oap-long-small">{st.shows}번 같이 찍음{st.grown > 0 ? ` · 자람 +${st.grown}` : ''}</span>
                    </span>
                    <span className="oap-cast-trust">
                      {note && <span className={`oap-long-small${st.trust <= TRUST_WARY ? ' oap-long-down' : ' oap-long-up'}`}>{note}</span>}
                      <Pips n={st.trust} />
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
        <p className="oap-long-small">
          {LEVEL_TEXT[run.level].name}: {LEVEL_TEXT[run.level].perk}
          {nextLevel ? ` · 누적 시청률 ${run.fame}/${LEVEL_AT[nextLevel]}%에서 ${LEVEL_TEXT[nextLevel].name}` : ''}
        </p>
        <button type="button" className="oap-long-btn oap-long-btn--primary" onClick={() => setView('cast')}>
          섭외하러 가기
        </button>
      </>
    );
  }

  if (run && view === 'cast') {
    const cap = HIRE_CAP[run.level];
    const spent = picks.reduce((sum, id) => sum + feeOf(run, id), 0);
    const place = placeOf(run.ep);
    const rank = { ok: 0, busy: 1, shun: 2, refuse: 3, locked: 4 } as const;
    const order = [...STAR_IDS].sort((a, b) => rank[statusOf(run, a)] - rank[statusOf(run, b)]);
    const stepsNext = STEPS + (run.aide ? 1 : 0) + (run.rest ? 1 : 0);
    body = (
      <>
        <button type="button" className="oap-long-back" onClick={() => setView('brief')}>
          ← {run.ep}회 소식 다시 보기
        </button>
        <div>
          <h1 className="oap-long-h1">섭외</h1>
          <p className="oap-long-sub">
            {run.ep}회 · {PLACE_TEXT[place.id].name}에 함께 갈 사람을 고르세요.
          </p>
        </div>
        <div className="oap-long-stats">
          <div className="oap-long-stat">
            <b>{run.budget - spent}억</b>
            <span>남는 예산</span>
          </div>
          <div className="oap-long-stat">
            <b>
              {picks.length}/{cap}
            </b>
            <span>섭외 인원</span>
          </div>
          <div className="oap-long-stat">
            <b>{spent}억</b>
            <span>섭외료</span>
          </div>
          <div className="oap-long-stat">
            <b>{stepsNext}번</b>
            <span>끼어들기</span>
          </div>
        </div>
        {!run.aide && (
          <div className="oap-long-card">
            <div className="oap-long-row">
              <span>
                <b>조연출 붙이기</b> <span className="oap-long-sub">· 촬영마다 끼어들기 +1, 끝까지</span>
              </span>
              <button type="button" className="oap-long-btn oap-long-btn--sm" disabled={!canHireAide(run) || run.budget - spent < AIDE_COST} onClick={buyAide}>
                {AIDE_COST}억
              </button>
            </div>
          </div>
        )}
        {order.map((id) => {
          const status = statusOf(run, id);
          const st = run.stars[id];
          const text = STAR_TEXT[id];
          const on = picks.includes(id);
          const able = status === 'ok' && (on || canCast(run, [...picks, id]));
          const clash = status === 'ok' && !on ? clashOf(run, [...picks, id]) : undefined;
          const why = status !== 'ok' || able ? '' : clash ? `${nameOf(clash.who.find((w) => w !== id) as StarId)}와는 같이 안 나가요` : picks.length >= cap ? '인원이 찼어요' : '예산이 모자라요';
          const tags: TagItem[] = [];
          if (status === 'ok') {
            tags.push({ text: `분량 +${powerOf(run, id)}`, tone: 'yellow' });
            if (place.fits.includes(id)) tags.push({ text: `이 장소와 잘 맞음 +${FIT_PTS}`, tone: 'yellow' });
            if (st.trust >= TRUST_LOYAL) tags.push({ text: '의리 · 섭외료 −1', tone: 'yellow' });
            if (st.trust <= TRUST_WARY) tags.push({ text: '서운해함 · 섭외료 +2', tone: 'red' });
            if (run.rumor >= RUMOR_BAD) tags.push({ text: '소문 때문에 +1억', tone: 'red' });
            if (st.grown > 0) tags.push({ text: `자람 +${st.grown}`, tone: '' });
            if (st.trust >= TRUST_LOYAL && st.shows >= SECRET_SHOWS && !st.secret) tags.push({ text: '할 얘기가 있는 눈치다', tone: 'yellow' });
            for (const p of PAIRS) {
              if (!p.who.includes(id)) continue;
              const other = p.who.find((w) => w !== id) as StarId;
              if (!picks.includes(other)) continue;
              if (run.bonds[p.id] === 'good') tags.push({ text: `${nameOf(other)}와 콤비 +${BOND_PTS}`, tone: 'yellow' });
              else if (!run.bonds[p.id] && !run.used.includes(p.id)) tags.push({ text: `${nameOf(other)}와 같이 부르면 일이 생긴다`, tone: '' });
            }
            if (on) tags.push({ text: '섭외함', tone: 'yellow' });
            if (why) tags.push({ text: why, tone: 'red' });
          } else {
            tags.push({ text: TIER_TEXT[starDef(id).tier], tone: '' });
          }
          const reason = status === 'refuse' ? text.refuse : status === 'ok' ? '' : STATUS_TEXT[status];
          return (
            <div key={id} className={`oap-cast-star${on ? ' is-on' : ''}${status !== 'ok' ? ' is-out' : ''}`}>
              <button type="button" className="oap-cast-star-main" aria-pressed={on} disabled={!able} onClick={() => togglePick(id)}>
                <span className="oap-long-row">
                  <span>
                    <span className="oap-cast-star-name">{text.name}</span> <span className="oap-long-small">{text.job}</span>
                  </span>
                  <span className="oap-cast-num">{status === 'ok' ? `${feeOf(run, id)}억` : '–'}</span>
                </span>
                <span className="oap-long-sub">{text.desc}</span>
                {st.shows > 0 && (
                  <span className="oap-cast-trust">
                    <span className="oap-long-small">신뢰</span>
                    <Pips n={st.trust} />
                  </span>
                )}
                <Tags items={tags} />
                {reason && <span className="oap-long-down oap-cast-reason">{reason}</span>}
              </button>
              {canApologize(run, id) && (
                <button type="button" className="oap-long-btn oap-cast-sorry" disabled={run.budget - spent < APOLOGY_COST} onClick={() => saySorry(id)}>
                  사과하러 간다 · {APOLOGY_COST}억 (신뢰 +1, 한 번만)
                </button>
              )}
            </div>
          );
        })}
        <div className="oap-long-dock">
          <div className="oap-long-row">
            <span>{picks.length === 0 ? '아직 아무도 안 불렀어요' : namesOf(picks)}</span>
            <span className="oap-long-sub">남는 예산 {run.budget - spent}억</span>
          </div>
          <div className="oap-long-dock-row">
            <button type="button" className="oap-long-btn oap-long-btn--primary" onClick={toShoot}>
              {picks.length === 0 ? '출연자 없이 촬영하러 가기' : '촬영하러 가기'}
            </button>
          </div>
        </div>
      </>
    );
  }

  if (run && view === 'shoot' && run.shoot) {
    const shoot = run.shoot;
    const total = shoot.events.length;
    const head = (
      <div className="oap-long-top">
        <h2 className="oap-long-h2">
          {run.ep}회 촬영 · {placeName(run.ep)}
        </h2>
        <span className="oap-long-tag oap-long-tag--red">REC</span>
      </div>
    );
    const people =
      shoot.cast.length > 0 ? (
        <ul className="oap-cast-book">
          {shoot.cast.map((id) => (
            <li key={id}>
              <span>
                {nameOf(id)} <span className="oap-long-small">{STAR_TEXT[id].job}</span>
              </span>
              <Pips n={run.stars[id].trust} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="oap-long-sub">오늘은 출연자 없이 스태프끼리 왔다.</p>
      );

    if (shown) {
      const def = eventDef(shown.event);
      const clip = clipFor(run, shoot.cast, shown.event, shown.act);
      const result = def.kind === 'easy' ? STAR_TEXT[def.who[0]].easy : eventText(shown.event)[shown.act].result;
      const left = total - shoot.acts.length;
      body = (
        <>
          {head}
          <p className="oap-long-label">
            {def.kind === 'easy' ? '별일 없는 촬영' : `${ACT_TEXT[shown.act]} · ${eventText(shown.event)[shown.act].label}`}
          </p>
          <p className="oap-long-quote">{result}</p>
          {clip ? (
            <div className="oap-long-card">
              <p className="oap-long-label">찍힌 장면</p>
              <div className="oap-long-row">
                <span className="oap-long-clip-title">{clipText(clip).title}</span>
                <span className="oap-cast-num">+{clip.pts}</span>
              </div>
              <p className="oap-long-clip-line">{clipText(clip).line}</p>
              <Tags items={clipTags(clip)} />
            </div>
          ) : (
            <div className="oap-long-card">
              <p className="oap-long-label">찍힌 장면</p>
              <p className="oap-long-sub">없음. 카메라는 꺼져 있었다.</p>
            </div>
          )}
          {def.kind !== 'easy' && def.kind !== 'place' && shown.act !== 'roll' && <p className="oap-long-up">{namesOf(def.who)} 신뢰 +1</p>}
          {def.kind === 'pair' && shown.act === 'step' && <p className="oap-long-up">{BOND_TEXT[shown.event as keyof typeof BOND_TEXT].good} 같이 방송에 나오면 +{BOND_PTS}.</p>}
          {def.kind === 'place' && shown.act === 'off' && <p className="oap-long-up">스태프가 쉬었다. 다음 촬영에 끼어들기 +1.</p>}
          <button type="button" className="oap-long-btn oap-long-btn--primary" onClick={afterShown}>
            {left > 0 ? '다음 장면으로' : '편집실로'}
          </button>
        </>
      );
    } else {
      const event = currentEvent(run);
      if (event) {
        const def = eventDef(event);
        const n = shoot.acts.length + 1;
        if (def.kind === 'easy') {
          const clip = clipFor(run, shoot.cast, event, 'roll');
          body = (
            <>
              {head}
              <p className="oap-long-label">
                장면 {n}/{total} · {nameOf(def.who[0])}
              </p>
              <p className="oap-long-quote">{STAR_TEXT[def.who[0]].easy}</p>
              <p className="oap-long-sub">오늘은 정할 게 없다.{clip ? ` 무난한 장면(+${clip.pts})이 찍힌다.` : ''}</p>
              <button type="button" className="oap-long-btn oap-long-btn--primary" onClick={() => choose('roll')}>
                찍는다
              </button>
            </>
          );
        } else {
          const text = eventText(event);
          const steps = stepsLeft(run);
          const who = def.kind === 'place' ? '' : namesOf(def.who);
          const hints: Record<Act, TagItem[]> = { roll: [], step: [], off: [] };
          const hot = clipFor(run, shoot.cast, event, 'roll');
          const warm = clipFor(run, shoot.cast, event, 'step');
          if (hot) hints.roll.push({ text: `센 장면 +${hot.pts} 확보`, tone: 'yellow' });
          hints.roll.push(def.hurt ? { text: `내보내면 ${nameOf(def.hurt)} 신뢰 ${signed(HURT)} · 소문 +1`, tone: 'red' } : { text: '내보내면 소문 +1', tone: 'red' });
          hints.step.push({ text: steps > 0 ? `끼어들기 ${steps}번 남음` : '끼어들기를 다 썼어요', tone: steps > 0 ? '' : 'red' });
          if (warm) hints.step.push({ text: `살린 장면 +${warm.pts}`, tone: 'yellow' });
          if (who) hints.step.push({ text: `${who} 신뢰 +1`, tone: '' });
          if (def.kind === 'pair') hints.step.push({ text: '둘이 콤비가 된다', tone: '' });
          hints.off.push({ text: '장면 없음', tone: '' });
          hints.off.push(who ? { text: `${who} 신뢰 +1`, tone: '' } : { text: '다음 촬영에 끼어들기 +1', tone: '' });
          body = (
            <>
              {head}
              <div className="oap-long-row">
                <p className="oap-long-label">
                  장면 {n}/{total} · {def.kind === 'place' ? '국장과 방송국' : who}
                </p>
                <span className="oap-long-tag">끼어들기 {steps}번</span>
              </div>
              <h1 className="oap-long-h1">{text.title}</h1>
              {text.setup.map((line) => (
                <p className="oap-long-quote" key={line}>
                  {line}
                </p>
              ))}
              <div className="oap-long-clips">
                {(['roll', 'step', 'off'] as const).map((act) => (
                  <button type="button" key={act} className="oap-cast-choice" disabled={!canAct(run, act)} onClick={() => choose(act)}>
                    <span className="oap-long-label">{ACT_TEXT[act]}</span>
                    <span className="oap-long-clip-title">{text[act].label}</span>
                    <Tags items={hints[act]} />
                  </button>
                ))}
              </div>
              <div className="oap-long-card">
                <p className="oap-long-label">오늘 온 사람</p>
                {people}
              </div>
            </>
          );
        }
      }
    }
  }

  if (run && view === 'edit' && run.shoot) {
    const shoot = run.shoot;
    const clips = clipsOf(run);
    const ready = validPicks(run, chosen);
    const expect = forecast(run, chosen);
    const block = blockOf(run.ep);
    const target = targetOf(block);
    const prev = run.ep % 2 === 0 ? lastRecord(run) : undefined;
    const need = prev ? Math.max(0, target * 2 - prev.rating) : target;
    const cut = chosen.length === AIR_SLOTS ? cutOf(run, chosen) : [];
    body = (
      <>
        <div className="oap-long-top">
          <h1 className="oap-long-h1">편집실</h1>
          <span className="oap-long-tag">
            {run.ep}회 · {placeName(run.ep)}
          </span>
        </div>
        <p className="oap-long-sub">
          찍힌 장면 {clips.length}개 중 {AIR_SLOTS}개만 방송돼요. 나머지는 어디에도 안 나가요.
        </p>
        <div className="oap-long-clips">
          {clips.map((c) => {
            const on = chosen.includes(c.key);
            const text = clipText(c);
            const plea = c.kind === 'hot' && c.event && c.hurt ? eventText(c.event).plea : undefined;
            return (
              <button type="button" key={c.key} className={`oap-long-clip${on ? ' is-on' : ''}`} aria-pressed={on} onClick={() => toggleClip(c.key)}>
                <span className="oap-long-row">
                  <span className="oap-long-clip-title">{text.title}</span>
                  <span className="oap-cast-num">+{c.pts}</span>
                </span>
                <span className="oap-long-clip-line">{text.line}</span>
                {plea && <span className="oap-cast-plea">{plea}</span>}
                <Tags items={[...clipTags(c), ...(on ? [{ text: '방송', tone: 'yellow' as const }] : [])]} />
              </button>
            );
          })}
        </div>
        {shoot.cast.length > 0 && <p className="oap-long-small">한 장면도 못 나온 사람은 서운해해요(신뢰 −1). 장소 장면에는 모두가 나와요.</p>}
        <div className="oap-long-dock">
          <div className="oap-long-row">
            <span>{ready ? `예상 시청률 ${expect}%` : `${AIR_SLOTS}개를 고르세요 (${chosen.length}/${AIR_SLOTS})`}</span>
            <span className={ready && expect < need ? 'oap-long-down' : 'oap-long-sub'}>{prev ? `${need}% 넘기면 목표 달성` : `이번 목표 평균 ${target}%`}</span>
          </div>
          {cut.length > 0 && <p className="oap-long-down">이대로면 분량 없음: {namesOf(cut)}</p>}
          <div className="oap-long-dock-row">
            <button type="button" className="oap-long-btn oap-long-btn--primary" disabled={!ready} onClick={onAir}>
              방송 내보내기
            </button>
          </div>
        </div>
      </>
    );
  }

  if (run && view === 'air') {
    const rec = lastRecord(run);
    if (rec) {
      const airedClips = rec.clips.filter((c) => rec.aired.includes(c.key));
      const shelved = rec.clips.filter((c) => !rec.aired.includes(c.key) && c.kind !== 'filler').length;
      const bits = [`장면 ${rec.parts.clips}`, rec.parts.fit ? `장소와 잘 맞음 +${rec.parts.fit}` : '', rec.parts.bond ? `콤비 +${rec.parts.bond}` : '', rec.parts.jitter ? `그날 운 ${signed(rec.parts.jitter)}` : ''].filter(Boolean);
      const due = reviewDue(run);
      body = (
        <>
          <div className="oap-long-top">
            <h2 className="oap-long-h2">
              {rec.ep}회 · {placeName(rec.ep)}
            </h2>
            <span className="oap-long-tag oap-long-tag--red">ON AIR</span>
          </div>
          <div>
            <p className="oap-long-big">
              {rec.rating}
              <small>%</small>
            </p>
            <p className="oap-long-small">
              {bits.join(' · ')} · 수입 +{rec.income}억 · 남은 예산 {run.budget}억
            </p>
          </div>
          <p className="oap-long-quote">국장: &ldquo;{chiefLine(rec.rating, targetOf(blockOf(rec.ep)))}&rdquo;</p>
          <div className="oap-long-card">
            <p className="oap-long-label">방송된 장면</p>
            <ul className="oap-cast-air">
              {airedClips.map((c) => (
                <li key={c.key}>
                  <span>
                    {clipText(c).title} <span className="oap-long-small">{CLIP_KIND_TEXT[c.kind]}</span>
                  </span>
                  <span>+{c.pts}</span>
                </li>
              ))}
            </ul>
            <p className="oap-long-small">방송되지 않은 장면 {shelved}개</p>
          </div>
          {rec.notes.length > 0 && (
            <div className="oap-long-card">
              <p className="oap-long-label">방송이 나간 뒤</p>
              {rec.notes.map((note) => (
                <div className="oap-long-msg" key={note.id}>
                  <b className="oap-cast-msg-head">
                    <span>
                      {nameOf(note.id)}
                      {note.delta !== 0 && <span className={note.delta > 0 ? ' oap-long-up' : ' oap-long-down'}> 신뢰 {signed(note.delta)}</span>}
                    </span>
                    <Pips n={note.trust} />
                  </b>
                  {STAR_TEXT[note.id].mood[note.mood][rec.ep % STAR_TEXT[note.id].mood[note.mood].length]}
                  {note.trust <= 0 && <p className="oap-long-down">이제 {nameOf(note.id)} 쪽은 전화를 받지 않는다.</p>}
                </div>
              ))}
            </div>
          )}
          {(rec.grew.length > 0 || rec.bonds.length > 0 || rec.levelUp || rec.harsh > 0 || rec.rumor < rec.rumorWas || rec.rest || rec.healed.length > 0) && (
            <div className="oap-long-card">
              <p className="oap-long-label">이번 회에 생긴 일</p>
              <ul className="oap-long-notes">
                {rec.grew.length > 0 && <li>얼굴을 알린 사람: {rec.grew.map((id) => `${nameOf(id)}(분량 +${powerOf(run, id)})`).join(', ')}</li>}
                {rec.bonds.map((b) => (
                  <li key={b.id}>{BOND_TEXT[b.id][b.bond]}</li>
                ))}
                {rec.harsh > 0 && (
                  <li>
                    센 장면이 나갔다. PD 소문: <b>{rumorName(rec.rumor)}</b>. 다음부터 센 장면마다 −{rec.rumor}.
                  </li>
                )}
                {rec.harsh === 0 && rec.rumor < rec.rumorWas && <li>센 장면 없이 한 회를 내보냈다. 소문이 한 칸 가라앉았다.</li>}
                {rec.rest && <li>스태프가 쉬었다. 다음 촬영에 끼어들기 +1.</li>}
                {rec.healed.length > 0 && <li>이번 회를 쉬면서 서운함이 조금 풀린 사람: {namesOf(rec.healed)}</li>}
                {rec.levelUp && (
                  <li>
                    <b>프로그램 급이 올랐다: {LEVEL_TEXT[rec.levelUp].name}.</b> {LEVEL_TEXT[rec.levelUp].perk}.
                  </li>
                )}
              </ul>
            </div>
          )}
          <button type="button" className="oap-long-btn oap-long-btn--primary" onClick={due ? () => setView('review') : goOn}>
            {due ? '시청률 회의로' : '다음 회로'}
          </button>
        </>
      );
    }
  }

  if (run && view === 'review') {
    const block = run.ep / 2;
    const avg = blockAverage(run, block);
    const target = targetOf(block);
    const pass = avg >= target;
    const strikes = run.strikes + (pass ? 0 : 1);
    const out = strikes >= STRIKES_OUT;
    const passes = run.reviews.filter((r) => r.pass).length;
    const final = run.ep >= EPISODES;
    const chief = pass ? CHIEF_REVIEW.pass[Math.min(passes, CHIEF_REVIEW.pass.length - 1)] : out ? CHIEF_REVIEW.failOut : final ? CHIEF_REVIEW.failFinal : CHIEF_REVIEW.fail;
    body = (
      <>
        <h1 className="oap-long-h1">
          {run.ep - 1}·{run.ep}회 시청률 회의
        </h1>
        <div>
          <p className={`oap-long-big${pass ? '' : ' oap-long-down'}`}>
            {avg}
            <small>%</small>
          </p>
          <p className="oap-long-sub">
            목표 평균 {target}% · {pass ? '넘겼다' : '못 넘겼다'}
          </p>
        </div>
        <div className="oap-long-card">
          <ul className="oap-long-list">
            {run.history
              .filter((r) => blockOf(r.ep) === block)
              .map((r) => (
                <li key={r.ep}>
                  <span>
                    {r.ep}회 · {placeName(r.ep)}
                  </span>
                  <span>{r.rating}%</span>
                </li>
              ))}
          </ul>
        </div>
        <p className="oap-long-quote">국장: &ldquo;{chief}&rdquo;</p>
        {!pass && (
          <p className="oap-long-down">
            경위서 {strikes}/{STRIKES_OUT}
          </p>
        )}
        {pass && !final && <p className="oap-long-small">다음 목표는 평균 {targetOf(block + 1)}%.</p>}
        <button type="button" className="oap-long-btn oap-long-btn--primary" onClick={goOn}>
          {out || final ? '마지막 날로' : '다음 회로'}
        </button>
      </>
    );
  }

  if (run && view === 'ending' && run.ending) {
    const end = ENDING_TEXT[run.ending];
    const tally = tallyOf(run);
    const items = reelOf(run);
    const met = STAR_IDS.filter((id) => run.stars[id].shows > 0);
    body = (
      <>
        <div className="oap-long-top">
          <span className="oap-long-tag">마지막 날</span>
          <span className="oap-long-tag">
            {CHANNEL} · 「{SHOW}」
          </span>
        </div>
        <h1 className="oap-long-h1">{end.title}</h1>
        {end.lines.map((l) => (
          <p className="oap-long-quote" key={l}>
            {l}
          </p>
        ))}
        <div className="oap-long-card">
          <p className="oap-long-label">지나온 회의</p>
          <ul className="oap-long-list">
            {run.reviews.map((r) => (
              <li key={r.block}>
                <span>
                  {r.block * 2 - 1}·{r.block * 2}회 · 목표 {r.target}%
                </span>
                <span className={r.pass ? '' : 'oap-long-down'}>
                  {r.avg}% {r.pass ? '통과' : '미달'}
                </span>
              </li>
            ))}
          </ul>
          <p className="oap-long-small">
            방송한 장면: 센 장면 {tally.hot} · 살린 장면 {tally.warm} · 분량 {tally.base} · 조용한 순간 {tally.calm} · 속 얘기 {tally.secret}
          </p>
          <p className="oap-long-small">
            카메라를 끈 횟수 {tally.off}번 · 끝까지 의리로 남은 사람 {loyalCount(run)}명{loyalCount(run) < CREW_SIZE ? ` (사단은 ${CREW_SIZE}명부터)` : ''}
          </p>
        </div>
        {met.length > 0 && (
          <div className="oap-long-card">
            <p className="oap-long-label">그 뒤의 사람들</p>
            {met.map((id) => {
              const st = run.stars[id];
              const last = STAR_TEXT[id].last;
              return (
                <div className="oap-long-msg" key={id}>
                  <b className="oap-cast-msg-head">
                    <span>{nameOf(id)}</span>
                    <Pips n={st.trust} />
                  </b>
                  {st.trust >= TRUST_LOYAL ? last.warm : st.trust <= TRUST_WARY ? last.cold : last.mid}
                </div>
              );
            })}
          </div>
        )}
        {!reel && (
          <button type="button" className="oap-long-btn" onClick={() => setReel(true)}>
            불 끄고 자료실에 들르기
          </button>
        )}
        {reel && (
          <div className="oap-long-card oap-long-card--dark">
            <div className="oap-long-reel">
              <div className="oap-long-reel-item" style={{ animationDelay: '0.3s' }}>
                <h2 className="oap-long-h2">미방송분</h2>
                <span>찍혔지만 한 번도 나가지 않은 장면 {tally.shelved}개</span>
              </div>
              {items.length === 0 && (
                <div className="oap-long-reel-item" style={{ animationDelay: '0.9s' }}>
                  <span>테이프 선반이 비어 있다. 조용한 장면은 전부 방송에 나갔다.</span>
                </div>
              )}
              {items.map((x, i) => {
                const c = STAR_TEXT[x.star].calm[x.n % 3];
                return (
                  <div className="oap-long-reel-item" key={`${x.ep}-${x.star}`} style={{ animationDelay: `${0.9 + i * 0.4}s` }}>
                    <p className="oap-long-reel-who">
                      {x.ep}회 · {placeName(x.ep)} · {nameOf(x.star)}
                    </p>
                    <b>{c.title}</b>
                    <span>{c.line}</span>
                  </div>
                );
              })}
            </div>
            <p className="oap-long-last" style={{ animationDelay: `${1.6 + items.length * 0.4}s` }}>
              당신의 인생에도 미방송분이 있지 않나요?
            </p>
          </div>
        )}
        <div className="oap-long-card">
          <p className="oap-long-label">
            본 엔딩 {seen.length}/{ALL_ENDINGS.length}
          </p>
          <p className="oap-long-sub">{ALL_ENDINGS.map((e) => (seen.includes(e) ? ENDING_TEXT[e].title : '???')).join(' · ')}</p>
        </div>
        <button type="button" className="oap-long-btn oap-long-btn--primary" onClick={restart}>
          처음부터 다시
        </button>
      </>
    );
  }

  return (
    <div className="oap-root">
      <div className="oap-long-col" ref={col}>
        {body}
      </div>
    </div>
  );
}
