'use client';

/**
 * /onair/pd — 통합 뼈대(2026-12-22, 시제품). 설계는 docs/planning/onair-unified-onepage.md.
 * 섭외 뼈대의 흐름(섭외 → 현장 → 편집)에 3시즌, 시간대 사다리, 1년 뒤의 사람들, PD 특기, 구 PD, 생방송 특집,
 * 낚시 자막을 얹었다. 그림·소리 없이 글자만. 규칙은 @/lib/onair/pd/rules, 글은 content. 이 파일은 화면과 저장만 맡는다.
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
  LIVE_TEXT,
  OFFER_NONE,
  OFFER_TEXT,
  OFFER_TOP,
  PERK_TEXT,
  PLACE_TEXT,
  RIVAL,
  RIVAL_TEXT,
  SHOW,
  STAR_TEXT,
  STATUS_TEXT,
  STAY_LINE,
  TIER_TEXT,
  YEAR_TEXT,
  baitTitle,
  chiefLine,
  rumorName,
  type ClipText,
} from '@/lib/onair/pd/content';
import {
  ALL_ENDINGS,
  APOLOGY_COST,
  BOND_PTS,
  CREW_SIZE,
  DREAM,
  ECHO,
  END_HOT,
  EPISODES,
  FIT_PTS,
  HURT,
  LIVE_OFF,
  OUTBID_COST,
  PAIRS,
  PERKS,
  RIVAL_BONUS,
  RUMOR_BAD,
  SEASONS,
  SECRET_SHOWS,
  STAR_IDS,
  STAY_PTS,
  STAY_TARGET,
  STRIKES_OUT,
  TRUST_MAX,
  TRUST_WARY,
  actOn,
  advance,
  aired,
  airEpisode,
  airLive,
  airSlots,
  apologize,
  baitPts,
  beginShoot,
  blockAverage,
  blockOf,
  canAct,
  canApologize,
  canCast,
  canOutbid,
  clashOf,
  clipFor,
  clipsOf,
  closeBreak,
  currentEvent,
  cutOf,
  defectors,
  eventDef,
  feeOf,
  forecast,
  goalOf,
  hasPerk,
  hireCap,
  isLive,
  isLoyal,
  isRun,
  lastRecord,
  liveForecast,
  loyalCount,
  newRun,
  outbid,
  placeOf,
  powerOf,
  reelOf,
  reviewDue,
  rivalAverage,
  seasonOf,
  shootDone,
  starDef,
  statusOf,
  stepsFor,
  stepsLeft,
  tallyOf,
  validPicks,
  type Act,
  type Clip,
  type EasyId,
  type EndingId,
  type EventId,
  type Level,
  type Perk,
  type Run,
  type StarId,
} from '@/lib/onair/pd/rules';

type View = 'boot' | 'intro' | 'brief' | 'cast' | 'shoot' | 'edit' | 'air' | 'review' | 'break' | 'ending';
type Tone = '' | 'red' | 'yellow';
type TagItem = { text: string; tone: Tone };

const RUN_KEY = 'air:pd:v1';
const SEEN_KEY = 'air:pd:seen';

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
  if (run.break) return 'break';
  if (run.shoot) return shootDone(run) && !isLive(run.ep) ? 'edit' : 'shoot';
  return aired(run) ? 'air' : 'brief';
}

const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');
const nameOf = (id: StarId) => STAR_TEXT[id].name;
const namesOf = (ids: readonly StarId[]) => ids.map(nameOf).join(', ');
const placeName = (ep: number) => PLACE_TEXT[placeOf(ep).id].name;
const yearName = (ep: number) => `${seasonOf(ep)}년 차`;

function eventText(id: EventId) {
  return EVENT_TEXT[id as Exclude<EventId, EasyId>];
}

function clipText(c: Clip): ClipText {
  if (c.star && c.kind === 'base') return STAR_TEXT[c.star].base;
  if (c.star && c.kind === 'calm') return STAR_TEXT[c.star].calm[c.n % 3];
  if (c.star && c.kind === 'bait') {
    const calm = STAR_TEXT[c.star].calm[c.n % 3];
    return { title: baitTitle(nameOf(c.star), c.n), line: `원래 장면: ${calm.title}. ${calm.line}` };
  }
  if (c.star && c.kind === 'secret') return STAR_TEXT[c.star].secret;
  if (c.kind === 'filler' && c.event) return LIVE_TEXT.cutaway;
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

function clipTags(c: Clip): TagItem[] {
  const out: TagItem[] = [{ text: CLIP_KIND_TEXT[c.kind], tone: c.kind === 'hot' || c.kind === 'bait' ? 'red' : c.kind === 'secret' || c.kind === 'calm' ? 'yellow' : '' }];
  if ((c.kind === 'hot' || c.kind === 'bait') && c.hurt) out.push({ text: `내보내면 ${nameOf(c.hurt)} 신뢰 ${signed(HURT)} · 소문 +1`, tone: 'red' });
  if (c.kind === 'hot' && !c.hurt) out.push({ text: '내보내면 소문 +1', tone: 'red' });
  if (c.kind === 'calm' && c.star) out.push({ text: `내보내면 ${nameOf(c.star)} 신뢰 +1 · 팬이 붙음`, tone: '' });
  if (c.kind === 'secret' && c.star) out.push({ text: `${STAR_TEXT[c.star].subj} 먼저 꺼낸 얘기 · 신뢰 +1`, tone: '' });
  return out;
}

export function PdApp() {
  const [view, setView] = useState<View>('boot');
  const [run, setRun] = useState<Run | null>(null);
  const [seen, setSeen] = useState<EndingId[]>([]);
  const [picks, setPicks] = useState<StarId[]>([]);
  const [chosen, setChosen] = useState<string[]>([]);
  const [baits, setBaits] = useState<string[]>([]);
  const [shown, setShown] = useState<{ event: EventId; act: Act } | null>(null);
  const [promote, setPromote] = useState<boolean | null>(null);
  const [perk, setPerk] = useState<Perk | null>(null);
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

  const clearLocal = () => {
    setPicks([]);
    setChosen([]);
    setBaits([]);
    setShown(null);
    setPromote(null);
    setPerk(null);
    setReel(false);
  };

  const start = () => {
    commit(newRun(randomSeed()));
    clearLocal();
    setView('brief');
  };

  const togglePick = (id: StarId) => {
    if (!run) return;
    setPicks((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : canCast(run, [...prev, id]) ? [...prev, id] : prev));
  };

  const spend = (next: Run) => {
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
    setBaits([]);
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

  const goLive = () => {
    if (!run) return;
    const next = airLive(run);
    if (next === run) return;
    commit(next);
    setShown(null);
    setView('air');
  };

  const afterShown = () => {
    if (run && shootDone(run)) {
      if (isLive(run.ep)) {
        goLive();
        return;
      }
      setShown(null);
      setChosen([]);
      setBaits([]);
      setView('edit');
      return;
    }
    setShown(null);
  };

  const toggleClip = (key: string) => {
    if (!run) return;
    const n = airSlots(run);
    setChosen((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : prev.length < n ? [...prev, key] : prev));
  };

  const toggleBait = (key: string) => {
    setBaits((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  };

  const onAir = () => {
    if (!run) return;
    const used = baits.filter((k) => chosen.includes(k));
    if (!validPicks(run, chosen, used)) return;
    const next = airEpisode(run, chosen, used);
    if (next === run) return;
    commit(next);
    setView('air');
  };

  const goOn = () => {
    if (!run) return;
    const next = advance(run);
    commit(next);
    clearLocal();
    setView(viewFor(next));
  };

  const endBreak = () => {
    if (!run || !run.break || !perk) return;
    const next = closeBreak(run, promote === true, perk);
    if (next === run) return;
    commit(next);
    clearLocal();
    setView('brief');
  };

  const restart = () => {
    commit(null);
    clearLocal();
    setView('intro');
  };

  let body: ReactNode = null;

  if (view === 'intro') {
    body = (
      <>
        <div className="oap-long-top">
          <span className="oap-long-tag">시제품 · 글자만</span>
        </div>
        <h1 className="oap-long-h1">통합 뼈대</h1>
        <p className="oap-long-quote">
          당신은 {CHANNEL} 야외 예능 「{SHOW}」의 PD입니다.
        </p>
        <p className="oap-long-sub">
          프로그램은 새벽 3시에서 시작해요. {SEASONS}년 동안 해마다 4회, 모두 {EPISODES}회를 만듭니다.
        </p>
        <div className="oap-long-card">
          <p className="oap-long-label">한 회</p>
          <ul className="oap-long-notes">
            <li>
              <b>섭외</b>: 예산 안에서 사람을 고릅니다. 누구를 부르느냐에 따라 현장이 달라져요.
            </li>
            <li>
              <b>촬영</b>: 일이 터지면 그대로 찍거나, 끼어들거나(촬영마다 한 번), 카메라를 꺼요.
            </li>
            <li>
              <b>편집</b>: 찍힌 장면을 방송 순서대로 올려요. 조용한 순간에는 낚시 자막을 붙일 수 있어요.
            </li>
            <li>
              <b>방송 뒤</b>: 출연자들은 당신이 뭘 내보냈는지 기억해요.
            </li>
          </ul>
        </div>
        <div className="oap-long-card">
          <p className="oap-long-label">한 해</p>
          <ul className="oap-long-notes">
            <li>두 회마다 시청률 회의가 있어요. 목표를 못 넘기면 경위서, 두 장이면 폐지예요.</li>
            <li>해마다 마지막 회는 생방송이에요. 편집이 없어요.</li>
            <li>해가 바뀌면 개편이에요. 더 좋은 시간대, PD 특기, 1년 사이 달라진 사람들.</li>
            <li>
              옆 방송국 {RIVAL.channel}의 {RIVAL.name}가 같은 사람을 노려요.
            </li>
          </ul>
        </div>
        <p className="oap-long-small">한 판에 30~40분쯤 걸려요. 중간에 나가도 이어서 할 수 있어요. 그림과 소리는 아직 없어요.</p>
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
    const live = isLive(run.ep);
    body = (
      <>
        <div className="oap-long-top">
          <h1 className="oap-long-h1">
            {run.ep}회 · {PLACE_TEXT[place.id].name}
          </h1>
          <span className="oap-long-tag">
            {yearName(run.ep)} · {LEVEL_TEXT[run.level].name}
          </span>
        </div>
        <p className="oap-long-quote">{PLACE_TEXT[place.id].intro}</p>
        <div className="oap-long-stats">
          <div className="oap-long-stat">
            <b>{run.budget}억</b>
            <span>예산</span>
          </div>
          <div className="oap-long-stat">
            <b>{goalOf(run, block)}%</b>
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
          {block === EPISODES / 2 && run.level === 3 ? ` 국장의 꿈은 마지막 두 회 평균 ${DREAM}%.` : ''}
        </p>
        {run.bailed && <p className="oap-long-down">예산이 바닥나서 국장이 혀를 차며 {run.budget}억까지 채워 줬다.</p>}
        {live && (
          <div className="oap-long-card oap-long-card--ask">
            <p className="oap-long-label">{LIVE_TEXT.tag}</p>
            <p>{LIVE_TEXT.intro}</p>
          </div>
        )}
        {(run.echo > 0 || run.stays > 0) && (
          <p className="oap-long-up">
            {run.echo > 0 ? `지난 회를 조용하게 끝냈다. 이번 회 여운 +${run.echo}. ` : ''}
            {run.stays > 0 ? `새벽을 지킨 덕에 고정 시청자 +${run.stays * STAY_PTS}.` : ''}
          </p>
        )}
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
                const note = st.trust <= 0 ? `${RIVAL.channel}로 감` : isLoyal(run, id) ? '의리' : st.trust <= TRUST_WARY ? '서운해함' : '';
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
          {run.perks.length > 0 ? ` · 특기: ${run.perks.map((p) => PERK_TEXT[p].name).join(', ')}` : ''}
        </p>
        <button type="button" className="oap-long-btn oap-long-btn--primary" onClick={() => setView('cast')}>
          섭외하러 가기
        </button>
      </>
    );
  }

  if (run && view === 'cast') {
    const cap = hireCap(run);
    const spent = picks.reduce((sum, id) => sum + feeOf(run, id), 0);
    const place = placeOf(run.ep);
    const rank = { ok: 0, poached: 1, shun: 2, refuse: 3, locked: 4, unmet: 5 } as const;
    const order = STAR_IDS.filter((id) => statusOf(run, id) !== 'unmet').sort((a, b) => rank[statusOf(run, a)] - rank[statusOf(run, b)]);
    body = (
      <>
        <button type="button" className="oap-long-back" onClick={() => setView('brief')}>
          ← {run.ep}회 소식 다시 보기
        </button>
        <div>
          <h1 className="oap-long-h1">섭외</h1>
          <p className="oap-long-sub">
            {run.ep}회 · {PLACE_TEXT[place.id].name}
            {isLive(run.ep) ? ' · 생방송' : ''}에 함께 갈 사람을 고르세요.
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
            <b>{stepsFor(run)}번</b>
            <span>끼어들기</span>
          </div>
        </div>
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
            tags.push({ text: `분량 +${powerOf(run, id) + (hasPerk(run, 'cast') ? 2 : 0)}`, tone: 'yellow' });
            if (place.fits.includes(id)) tags.push({ text: `이 장소와 잘 맞음 +${FIT_PTS}`, tone: 'yellow' });
            if (st.shows === 0 && starDef(id).from === seasonOf(run.ep) && starDef(id).from > 1) tags.push({ text: '새 얼굴', tone: 'yellow' });
            if (isLoyal(run, id)) tags.push({ text: '의리 · 섭외료 −1', tone: 'yellow' });
            if (st.trust <= TRUST_WARY) tags.push({ text: '서운해함 · 섭외료 +2', tone: 'red' });
            if (run.rumor >= RUMOR_BAD) tags.push({ text: '소문 때문에 +1억', tone: 'red' });
            if (st.grown > 0) tags.push({ text: `자람 +${st.grown}`, tone: '' });
            if (isLoyal(run, id) && st.shows >= SECRET_SHOWS && !st.secret) tags.push({ text: '할 얘기가 있는 눈치다', tone: 'yellow' });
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
          const reason = status === 'refuse' ? text.refuse : status === 'ok' || status === 'unmet' ? '' : STATUS_TEXT[status];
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
              {status === 'poached' && (
                <button type="button" className="oap-long-btn oap-cast-sorry" disabled={!canOutbid(run) || run.budget - spent < OUTBID_COST} onClick={() => spend(outbid(run))}>
                  웃돈을 얹어 데려온다 · {OUTBID_COST}억
                </button>
              )}
              {canApologize(run, id) && (
                <button type="button" className="oap-long-btn oap-cast-sorry" disabled={run.budget - spent < APOLOGY_COST} onClick={() => spend(apologize(run, id))}>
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
              {picks.length === 0 ? '출연자 없이 촬영하러 가기' : isLive(run.ep) ? '생방송 들어가기' : '촬영하러 가기'}
            </button>
          </div>
        </div>
      </>
    );
  }

  if (run && view === 'shoot' && run.shoot) {
    const shoot = run.shoot;
    const total = shoot.events.length;
    const live = isLive(run.ep);
    const head = (
      <div className="oap-long-top">
        <h2 className="oap-long-h2">
          {run.ep}회 {live ? '생방송' : '촬영'} · {placeName(run.ep)}
        </h2>
        <span className="oap-long-tag oap-long-tag--red">{live ? 'LIVE' : 'REC'}</span>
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
            {def.kind === 'easy' ? '별일 없는 촬영' : `${live && shown.act === 'off' && def.kind !== 'place' ? '카메라를 다른 데로 돌린다' : ACT_TEXT[shown.act]} · ${eventText(shown.event)[shown.act].label}`}
          </p>
          <p className="oap-long-quote">{result}</p>
          {clip ? (
            <div className="oap-long-card">
              <p className="oap-long-label">{live ? '그대로 나간 장면' : '찍힌 장면'}</p>
              <div className="oap-long-row">
                <span className="oap-long-clip-title">{clipText(clip).title}</span>
                <span className="oap-cast-num">+{clip.pts}</span>
              </div>
              <p className="oap-long-clip-line">{clipText(clip).line}</p>
              <Tags items={live ? [{ text: CLIP_KIND_TEXT[clip.kind], tone: clip.kind === 'hot' ? 'red' : '' }] : clipTags(clip)} />
            </div>
          ) : (
            <div className="oap-long-card">
              <p className="oap-long-label">{live ? '그대로 나간 장면' : '찍힌 장면'}</p>
              <p className="oap-long-sub">{live ? `${LIVE_TEXT.cutaway.line} +${LIVE_OFF}` : '없음. 카메라는 꺼져 있었다.'}</p>
            </div>
          )}
          {live && def.hurt && shown.act === 'roll' && <p className="oap-long-down">{nameOf(def.hurt)} 신뢰 {signed(HURT)}. 생방송이라 무를 수 없다.</p>}
          {def.kind !== 'easy' && def.kind !== 'place' && shown.act !== 'roll' && <p className="oap-long-up">{namesOf(def.who)} 신뢰 +1</p>}
          {def.kind === 'pair' && shown.act === 'step' && <p className="oap-long-up">{BOND_TEXT[shown.event as keyof typeof BOND_TEXT].good} 같이 방송에 나오면 +{BOND_PTS}.</p>}
          {def.kind === 'place' && shown.act === 'off' && <p className="oap-long-up">스태프가 숨을 돌렸다. 다음 촬영에 끼어들기 +1.</p>}
          <button type="button" className="oap-long-btn oap-long-btn--primary" onClick={afterShown}>
            {left > 0 ? '다음 장면으로' : live ? '생방송을 마친다' : '편집실로'}
          </button>
        </>
      );
    } else {
      const event = currentEvent(run);
      if (!event) {
        body = (
          <>
            {head}
            <p className="oap-long-quote">생방송이 끝나 간다.</p>
            <button type="button" className="oap-long-btn oap-long-btn--primary" onClick={goLive}>
              생방송을 마친다
            </button>
          </>
        );
      } else {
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
              <p className="oap-long-sub">오늘은 정할 게 없다.{clip ? ` 무난한 장면(+${clip.pts})이 ${live ? '나간다' : '찍힌다'}.` : ''}</p>
              <button type="button" className="oap-long-btn oap-long-btn--primary" onClick={() => choose('roll')}>
                {live ? '내보낸다' : '찍는다'}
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
          if (hot) hints.roll.push({ text: live ? `센 장면 +${hot.pts}이 그대로 나감` : `센 장면 +${hot.pts} 확보`, tone: 'yellow' });
          if (live) hints.roll.push(def.hurt ? { text: `${nameOf(def.hurt)} 신뢰 ${signed(HURT)} · 소문 +1`, tone: 'red' } : { text: '소문 +1', tone: 'red' });
          else hints.roll.push(def.hurt ? { text: `내보내면 ${nameOf(def.hurt)} 신뢰 ${signed(HURT)} · 소문 +1`, tone: 'red' } : { text: '내보내면 소문 +1', tone: 'red' });
          hints.step.push({ text: steps > 0 ? `끼어들기 ${steps}번 남음` : '끼어들기를 다 썼어요', tone: steps > 0 ? '' : 'red' });
          if (warm) hints.step.push({ text: `살린 장면 +${warm.pts}`, tone: 'yellow' });
          if (who) hints.step.push({ text: `${who} 신뢰 +1`, tone: '' });
          if (def.kind === 'pair') hints.step.push({ text: '둘이 콤비가 된다', tone: '' });
          hints.off.push({ text: live ? `화면 전환 +${LIVE_OFF}` : '장면 없음', tone: '' });
          hints.off.push(who ? { text: `${who} 신뢰 +1`, tone: '' } : { text: '다음 촬영에 끼어들기 +1', tone: '' });
          const offLabel = live && def.kind !== 'place' ? '카메라를 다른 데로 돌린다' : ACT_TEXT.off;
          body = (
            <>
              {head}
              <div className="oap-long-row">
                <p className="oap-long-label">
                  장면 {n}/{total} · {def.kind === 'place' ? '국장과 방송국' : who}
                </p>
                <span className="oap-long-tag">끼어들기 {steps}번</span>
              </div>
              {live && n === 1 && <p className="oap-long-down">{LIVE_TEXT.intro}</p>}
              <h1 className="oap-long-h1">{text.title}</h1>
              {text.setup.map((line) => (
                <p className="oap-long-quote" key={line}>
                  {line}
                </p>
              ))}
              <div className="oap-long-clips">
                {(['roll', 'step', 'off'] as const).map((act) => (
                  <button type="button" key={act} className="oap-cast-choice" disabled={!canAct(run, act)} onClick={() => choose(act)}>
                    <span className="oap-long-label">{act === 'off' ? offLabel : ACT_TEXT[act]}</span>
                    <span className="oap-long-clip-title">{text[act].label}</span>
                    <Tags items={hints[act]} />
                  </button>
                ))}
              </div>
              {live && <p className="oap-long-small">지금까지 나간 것으로 예상 시청률 {liveForecast(run)}%</p>}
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
    const slots = airSlots(run);
    const used = baits.filter((k) => chosen.includes(k));
    const clips = clipsOf(run, baits);
    const ready = validPicks(run, chosen, used);
    const expect = forecast(run, chosen, used);
    const block = blockOf(run.ep);
    const target = goalOf(run, block);
    const prev = run.ep % 2 === 0 ? lastRecord(run) : undefined;
    const need = prev ? Math.max(0, target * 2 - prev.rating) : target;
    const cut = chosen.length === slots ? cutOf(run, chosen) : [];
    const lastKey = chosen.length === slots ? chosen[chosen.length - 1] : '';
    const lastClip = clips.find((c) => c.key === lastKey);
    const lastNote = !lastClip
      ? `누른 순서가 방송 순서예요. 마지막 칸이 센 장면이면 화제 +${END_HOT}, 조용한 순간이나 속 얘기면 다음 회에 여운 +${ECHO}.`
      : lastClip.kind === 'hot' || lastClip.kind === 'bait'
        ? `마지막 칸이 센 장면: 화제 +${END_HOT}.`
        : lastClip.kind === 'calm' || lastClip.kind === 'secret'
          ? `조용하게 끝난다: 다음 회에 여운 +${ECHO}.`
          : '마지막 칸 효과 없음. 바꾸려면 뺐다가 다시 올리세요.';
    body = (
      <>
        <div className="oap-long-top">
          <h1 className="oap-long-h1">편집 책상</h1>
          <span className="oap-long-tag">
            {run.ep}회 · {placeName(run.ep)}
          </span>
        </div>
        <p className="oap-long-sub">
          찍힌 장면 {clips.length}개 중 {slots}개를 방송 순서대로 올리세요. 나머지는 어디에도 안 나가요.
        </p>
        <div className="oap-long-clips">
          {clips.map((c) => {
            const order = chosen.indexOf(c.key);
            const on = order >= 0;
            const text = clipText(c);
            const plea = c.kind === 'hot' && c.event && c.hurt ? eventText(c.event).plea : undefined;
            const baitable = (c.kind === 'calm' || c.kind === 'bait') && !!c.star;
            const tags: TagItem[] = [...clipTags(c), ...(on ? [{ text: `방송 ${order + 1}번째${order === slots - 1 ? ' · 마지막 칸' : ''}`, tone: 'yellow' as const }] : [])];
            return (
              <div key={c.key} className="oap-pd-clip">
                <button type="button" className={`oap-long-clip${on ? ' is-on' : ''}`} aria-pressed={on} onClick={() => toggleClip(c.key)}>
                  <span className="oap-long-row">
                    <span className="oap-long-clip-title">{text.title}</span>
                    <span className="oap-cast-num">+{c.pts}</span>
                  </span>
                  <span className="oap-long-clip-line">{text.line}</span>
                  {plea && <span className="oap-cast-plea">{plea}</span>}
                  <Tags items={tags} />
                </button>
                {baitable && c.star && (
                  <button type="button" className={`oap-long-btn oap-pd-bait${c.kind === 'bait' ? ' is-on' : ''}`} aria-pressed={c.kind === 'bait'} onClick={() => toggleBait(c.key)}>
                    {c.kind === 'bait' ? '낚시 자막 떼기' : `낚시 자막 붙이기 · +${baitPts(run, c.star)}점이 되지만 ${nameOf(c.star)} 신뢰 ${signed(HURT)}`}
                  </button>
                )}
              </div>
            );
          })}
        </div>
        {shoot.cast.length > 0 && <p className="oap-long-small">한 장면도 못 나온 사람은 서운해해요(신뢰 −1). 장소 장면에는 모두가 나와요.</p>}
        <div className="oap-long-dock">
          <div className="oap-long-row">
            <span>{ready ? `예상 시청률 ${expect}%` : `${slots}개를 올리세요 (${chosen.length}/${slots})`}</span>
            <span className={ready && expect < need ? 'oap-long-down' : 'oap-long-sub'}>{prev ? `${need}% 넘기면 목표 달성` : `이번 목표 평균 ${target}%`}</span>
          </div>
          <p className="oap-long-small">{lastNote}</p>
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
      const airedClips = rec.aired.map((k) => rec.clips.find((c) => c.key === k)).filter((c): c is Clip => !!c);
      const shelved = rec.clips.filter((c) => !rec.aired.includes(c.key) && c.kind !== 'filler').length;
      const p = rec.parts;
      const bits = [
        `장면 ${p.clips}`,
        p.names ? `출연진 이름값 +${p.names}` : '',
        p.fit ? `장소와 잘 맞음 +${p.fit}` : '',
        p.bond ? `콤비 +${p.bond}` : '',
        p.end ? `마지막 칸 화제 +${p.end}` : '',
        p.echo ? `지난 회 여운 +${p.echo}` : '',
        p.stay ? `고정 시청자 +${p.stay}` : '',
        p.jitter ? `그날 운 ${signed(p.jitter)}` : '',
      ].filter(Boolean);
      const due = reviewDue(run);
      const goal = goalOf(run, blockOf(rec.ep));
      body = (
        <>
          <div className="oap-long-top">
            <h2 className="oap-long-h2">
              {rec.ep}회 · {placeName(rec.ep)}
            </h2>
            <span className="oap-long-tag oap-long-tag--red">{rec.live ? 'LIVE' : 'ON AIR'}</span>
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
          <p className="oap-long-quote">국장: &ldquo;{chiefLine(rec.rating, goal)}&rdquo;</p>
          <div className="oap-long-card">
            <p className="oap-long-label">{rec.live ? '생방송으로 나간 것' : '방송된 장면'}</p>
            <ul className="oap-cast-air">
              {airedClips.map((c, i) => (
                <li key={c.key}>
                  <span>
                    {i + 1}. {clipText(c).title} <span className="oap-long-small">{c.kind === 'filler' ? '' : CLIP_KIND_TEXT[c.kind]}</span>
                  </span>
                  <span>+{c.pts}</span>
                </li>
              ))}
            </ul>
            {!rec.live && <p className="oap-long-small">방송되지 않은 장면 {shelved}개</p>}
          </div>
          {rec.notes.length > 0 && (
            <div className="oap-long-card">
              <p className="oap-long-label">방송이 나간 뒤</p>
              {rec.notes.map((note) => {
                const lines = STAR_TEXT[note.id].mood[note.mood];
                return (
                  <div className="oap-long-msg" key={note.id}>
                    <b className="oap-cast-msg-head">
                      <span>
                        {nameOf(note.id)}
                        {note.delta !== 0 && <span className={note.delta > 0 ? ' oap-long-up' : ' oap-long-down'}> 신뢰 {signed(note.delta)}</span>}
                      </span>
                      <Pips n={note.trust} />
                    </b>
                    {lines[rec.ep % lines.length]}
                    {note.trust <= 0 && <p className="oap-long-down">이제 {nameOf(note.id)} 쪽은 전화를 받지 않는다.</p>}
                  </div>
                );
              })}
            </div>
          )}
          {(rec.bonds.length > 0 || rec.harsh > 0 || rec.rumor < rec.rumorWas || rec.rest || rec.healed.length > 0 || rec.echoNext > 0) && (
            <div className="oap-long-card">
              <p className="oap-long-label">이번 회에 생긴 일</p>
              <ul className="oap-long-notes">
                {rec.bonds.map((b) => (
                  <li key={b.id}>{BOND_TEXT[b.id][b.bond]}</li>
                ))}
                {rec.harsh > 0 && (
                  <li>
                    센 장면이 나갔다. PD 소문: <b>{rumorName(rec.rumor)}</b>. 다음부터 센 장면마다 −{rec.rumor}.
                  </li>
                )}
                {rec.harsh === 0 && rec.rumor < rec.rumorWas && <li>센 장면 없이 한 회를 내보냈다. 소문이 한 칸 가라앉았다.</li>}
                {rec.echoNext > 0 && <li>조용하게 끝냈다. 다음 회에 여운 +{rec.echoNext}.</li>}
                {rec.rest && <li>스태프가 숨을 돌렸다. 다음 촬영에 끼어들기 +1.</li>}
                {rec.healed.length > 0 && <li>이번 회를 쉬면서 서운함이 조금 풀린 사람: {namesOf(rec.healed)}</li>}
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
    const target = goalOf(run, block);
    const pass = avg >= target;
    const strikes = run.strikes + (pass ? 0 : 1);
    const out = strikes >= STRIKES_OUT;
    const passes = run.reviews.filter((r) => r.pass).length;
    const final = run.ep >= EPISODES;
    const seasonEnd = isLive(run.ep) && !final;
    const chief = pass ? CHIEF_REVIEW.pass[Math.min(passes, CHIEF_REVIEW.pass.length - 1)] : out ? CHIEF_REVIEW.failOut : final ? CHIEF_REVIEW.failFinal : CHIEF_REVIEW.fail;
    const rival = rivalAverage(run, block);
    const win = avg > rival;
    const rivalLines = win ? RIVAL_TEXT.win : RIVAL_TEXT.lose;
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
                    {r.live ? ' (생방송)' : ''}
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
        <div className="oap-long-card">
          <div className="oap-long-row">
            <p className="oap-long-label">
              {RIVAL.channel} {RIVAL.name}
            </p>
            <span className={`oap-long-tag${win ? ' oap-long-tag--yellow' : ' oap-long-tag--red'}`}>
              {rival}% · {win ? '이겼다' : '졌다'}
            </span>
          </div>
          <p>{rivalLines[block % rivalLines.length]}</p>
          {win && <p className="oap-long-up">광고 한 편이 우리 쪽으로 넘어왔다. 예산 +{RIVAL_BONUS}억.</p>}
          {defectors(run).length > 0 && <p className="oap-long-small">구 PD 쪽으로 건너간 사람: {namesOf(defectors(run))}. 한 명마다 구 PD 시청률 +2.</p>}
        </div>
        <button type="button" className="oap-long-btn oap-long-btn--primary" onClick={goOn}>
          {out || final ? '마지막 날로' : seasonEnd ? '개편으로' : '다음 회로'}
        </button>
      </>
    );
  }

  if (run && view === 'break' && run.break) {
    const br = run.break;
    const nextLevel = (run.level + 1) as Level;
    const offerLine = br.offer ? OFFER_TEXT[nextLevel as 2 | 3] : run.level === 3 ? OFFER_TOP : OFFER_NONE;
    const ready = perk !== null && (!br.offer || promote !== null);
    body = (
      <>
        <div className="oap-long-top">
          <h1 className="oap-long-h1">개편</h1>
          <span className="oap-long-tag">
            {br.season}년 차를 마치고
          </span>
        </div>
        <p className="oap-long-quote">1년이 지났다.</p>
        {br.notes.length > 0 && (
          <div className="oap-long-card">
            <p className="oap-long-label">1년 뒤의 사람들</p>
            <ul className="oap-cast-book">
              {br.notes.map((x) => (
                <li key={x.id} className="oap-pd-year">
                  <span>
                    <b>{nameOf(x.id)}</b> <span className={`oap-long-sub${x.note === 'gone' ? ' oap-long-down' : ''}`}>{YEAR_TEXT[x.note]}</span>
                    {x.gain > 0 && <span className="oap-long-up"> 분량 +{x.gain}</span>}
                  </span>
                  <Pips n={run.stars[x.id].trust} />
                </li>
              ))}
            </ul>
          </div>
        )}
        {br.fresh.length > 0 && (
          <div className="oap-long-card">
            <p className="oap-long-label">새 얼굴</p>
            {br.fresh.map((id) => (
              <p key={id}>
                <b>{nameOf(id)}</b> <span className="oap-long-small">{STAR_TEXT[id].job}</span>
                <br />
                <span className="oap-long-sub">{STAR_TEXT[id].desc}</span>
              </p>
            ))}
          </div>
        )}
        <div className="oap-long-card">
          <div className="oap-long-row">
            <p className="oap-long-label">시간대</p>
            <span className="oap-long-tag">지금 {LEVEL_TEXT[run.level].name}</span>
          </div>
          <p>{br.offer ? `국장: "${offerLine}"` : offerLine}</p>
          {br.offer && (
            <>
              <button type="button" className={`oap-pd-opt${promote === true ? ' is-on' : ''}`} aria-pressed={promote === true} onClick={() => setPromote(true)}>
                <b>{LEVEL_TEXT[nextLevel].name} 자리로 올라간다</b>
                <span className="oap-long-sub">
                  {LEVEL_TEXT[nextLevel].perk} · 회당 제작비 +2억 · 목표 평균 {goalOf({ ...run, level: nextLevel }, blockOf(run.ep + 1))}%부터
                </span>
              </button>
              <button type="button" className={`oap-pd-opt${promote === false ? ' is-on' : ''}`} aria-pressed={promote === false} onClick={() => setPromote(false)}>
                <b>사양하고 {LEVEL_TEXT[run.level].name} 자리를 지킨다</b>
                <span className="oap-long-sub">
                  고정 시청자 +{STAY_PTS}(끝까지) · 대신 목표 +{STAY_TARGET}: 평균 {goalOf({ ...run, stays: run.stays + 1 }, blockOf(run.ep + 1))}%부터
                </span>
              </button>
              {promote === false && <p className="oap-long-small">{STAY_LINE}</p>}
            </>
          )}
        </div>
        <div className="oap-long-card">
          <p className="oap-long-label">PD 특기 하나</p>
          <p className="oap-long-sub">1년 동안 손에 익은 것. 한 번 고르면 끝까지 간다.</p>
          {PERKS.map((p) => {
            const have = hasPerk(run, p);
            return (
              <button type="button" key={p} className={`oap-pd-opt${perk === p ? ' is-on' : ''}`} aria-pressed={perk === p} disabled={have} onClick={() => setPerk(p)}>
                <b>
                  {PERK_TEXT[p].name}
                  {have ? ' · 이미 있음' : ''}
                </b>
                <span className="oap-long-sub">{PERK_TEXT[p].desc}</span>
              </button>
            );
          })}
        </div>
        <button type="button" className="oap-long-btn oap-long-btn--primary" disabled={!ready} onClick={endBreak}>
          {ready ? `${br.season + 1}년 차 시작` : br.offer && promote === null ? '시간대와 특기를 고르세요' : '특기를 고르세요'}
        </button>
      </>
    );
  }

  if (run && view === 'ending' && run.ending) {
    const end = ENDING_TEXT[run.ending];
    const tally = tallyOf(run);
    const items = reelOf(run);
    const met = STAR_IDS.filter((id) => run.stars[id].shows > 0);
    const loyal = loyalCount(run);
    body = (
      <>
        <div className="oap-long-top">
          <span className="oap-long-tag">마지막 날</span>
          <span className="oap-long-tag">
            {CHANNEL} · 「{SHOW}」 · {LEVEL_TEXT[run.level].name}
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
            방송한 장면: 센 장면 {tally.hot} · 낚시 자막 {tally.bait} · 살린 장면 {tally.warm} · 분량 {tally.base} · 조용한 순간 {tally.calm} · 속 얘기 {tally.secret}
          </p>
          <p className="oap-long-small">
            카메라를 끈 횟수 {tally.off}번 · {RIVAL.name}를 이긴 회의 {run.rivalWins}/{run.reviews.length}번 · 끝까지 의리로 남은 사람 {loyal}명
            {loyal < CREW_SIZE ? ` (사단은 ${CREW_SIZE}명부터)` : ''}
          </p>
          {run.perks.length > 0 && <p className="oap-long-small">PD 특기: {run.perks.map((p) => PERK_TEXT[p].name).join(', ')}</p>}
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
                  {isLoyal(run, id) ? last.warm : st.trust <= TRUST_WARY ? last.cold : last.mid}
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
                <span>찍혔지만 제 모습으로는 한 번도 나가지 않은 순간들</span>
              </div>
              {items.length === 0 && (
                <div className="oap-long-reel-item" style={{ animationDelay: '0.9s' }}>
                  <span>테이프 선반이 비어 있다. 조용한 순간은 전부 방송에 나갔다.</span>
                </div>
              )}
              {items.map((x, i) => {
                const c = STAR_TEXT[x.star].calm[x.n % 3];
                return (
                  <div className="oap-long-reel-item" key={`${x.ep}-${x.star}-${x.n}`} style={{ animationDelay: `${0.9 + i * 0.4}s` }}>
                    <p className="oap-long-reel-who">
                      {x.ep}회 · {placeName(x.ep)} · {nameOf(x.star)}
                      {x.baited ? ' · 자막을 바꿔 내보냄' : ''}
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
