'use client';

/**
 * /onair/slot — "편성·섭외" 뼈대(2026-12-17, 시제품). 그림·소리 없이 글자만으로
 * "연예인을 섭외하고 시간대에 편성하는 판"의 느낌을 본다. 긴 판 뼈대(/onair/long)와 비교용.
 * 규칙은 @/lib/onair/slot/rules, 글은 content. 이 파일은 화면과 저장만 맡는다.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { randomSeed } from '@/lib/onair/rng';
import {
  CHANNEL,
  CHIEF_YEAR,
  ENDING_TEXT,
  EVENT_TEXT,
  GENRE_OBJ,
  GENRE_TEXT,
  KIND_TEXT,
  LEVEL_TEXT,
  LIKES_TEXT,
  PROG_TEXT,
  SEASON_NAME,
  SLOT_TEXT,
  STAR_TEXT,
  TIER_TEXT,
  chiefLine,
} from '@/lib/onair/slot/content';
import {
  ALL_ENDINGS,
  DREAM,
  HIRE_CAP,
  LOYAL_MAX,
  LOYAL_STEP,
  SEASONS,
  SLOTS,
  STRIKES_OUT,
  advance,
  aired,
  airSeason,
  appealParts,
  arrivalOf,
  canHire,
  carryPlan,
  emptyPlan,
  eventOf,
  feeOf,
  forecast,
  isRun,
  lastRecord,
  libraryOf,
  marketOf,
  mirrorOf,
  multOf,
  newRun,
  powerOf,
  progDef,
  rivalOf,
  signatureOf,
  starBonus,
  starDef,
  targetOf,
  validPlan,
  yearAverage,
  yearOf,
  type EndingId,
  type Parts,
  type Plan,
  type ProgId,
  type Run,
  type SlotId,
  type StarId,
} from '@/lib/onair/slot/rules';

type View = 'boot' | 'intro' | 'brief' | 'market' | 'plan' | 'air' | 'year' | 'ending';
type Open = { slot: SlotId; what: 'prog' | 'star' } | null;

const RUN_KEY = 'air:slot:v1';
const SEEN_KEY = 'air:slot:seen';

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
  return aired(run) ? 'air' : 'brief';
}

const signed = (n: number) => (n > 0 ? `+${n}` : `${n}`);
const progName = (id: ProgId) => `「${PROG_TEXT[id].name}」`;
const kindLine = (id: ProgId) => `${KIND_TEXT[progDef(id).kind]} · ${GENRE_TEXT[progDef(id).genre]}`;

/** 이 프로를 이 시간대에 넣었을 때 붙는 꼬리표 */
function tagsOf(parts: Omit<Parts, 'star'>): { text: string; tone: '' | 'red' | 'yellow' }[] {
  const out: { text: string; tone: '' | 'red' | 'yellow' }[] = [];
  if (parts.loyal > 0) out.push({ text: `고정 시청자 +${parts.loyal}`, tone: 'yellow' });
  if (parts.fit > 0) out.push({ text: `잘 맞는 시간 +${parts.fit}`, tone: '' });
  if (parts.wear < 0) out.push({ text: `식상함 ${parts.wear}`, tone: 'red' });
  if (parts.event !== 0) out.push({ text: `소식 ${signed(parts.event)}`, tone: parts.event > 0 ? 'yellow' : 'red' });
  if (parts.rival < 0) out.push({ text: `경쟁사와 겹침 ${parts.rival}`, tone: 'red' });
  return out;
}

function Tags({ items }: { items: { text: string; tone: '' | 'red' | 'yellow' }[] }) {
  if (items.length === 0) return null;
  return (
    <span className="oap-slot-tags">
      {items.map((t) => (
        <span key={t.text} className={`oap-long-tag${t.tone ? ` oap-long-tag--${t.tone}` : ''}`}>
          {t.text}
        </span>
      ))}
    </span>
  );
}

export function SlotApp() {
  const [view, setView] = useState<View>('boot');
  const [run, setRun] = useState<Run | null>(null);
  const [seen, setSeen] = useState<EndingId[]>([]);
  const [hired, setHired] = useState<StarId[]>([]);
  const [plan, setPlan] = useState<Plan>(emptyPlan);
  const [open, setOpen] = useState<Open>(null);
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
  }, [view]);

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
    setHired([]);
    setPlan(emptyPlan());
    setReel(false);
    setView('brief');
  };

  const toggleHire = (id: StarId) => {
    if (!run) return;
    setHired((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : canHire(run, [...prev, id]) ? [...prev, id] : prev));
  };

  const toPlan = () => {
    if (!run) return;
    setPlan(carryPlan(run, hired));
    setOpen(null);
    setView('plan');
  };

  const setProg = (slot: SlotId, id: ProgId) => {
    setPlan((prev) => {
      const next: Plan = { ...prev };
      const from = SLOTS.find((s) => prev[s].prog === id);
      if (from && from !== slot) next[from] = { ...prev[from], prog: prev[slot].prog };
      next[slot] = { ...prev[slot], prog: id };
      return next;
    });
    setOpen(null);
  };

  const setStar = (slot: SlotId, id: StarId | null) => {
    setPlan((prev) => {
      const next: Plan = { ...prev };
      if (id) for (const s of SLOTS) if (prev[s].star === id) next[s] = { ...prev[s], star: null };
      next[slot] = { ...next[slot], star: id };
      return next;
    });
    setOpen(null);
  };

  const confirm = () => {
    if (!run || !validPlan(run, plan, hired)) return;
    const next = airSeason(run, plan, hired);
    if (next === run) return;
    commit(next);
    setView('air');
  };

  const goOn = () => {
    if (!run) return;
    const next = advance(run);
    commit(next);
    setHired([]);
    setPlan(emptyPlan());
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
        <h1 className="oap-long-h1">편성 뼈대</h1>
        <p className="oap-long-quote">당신은 작은 방송국 {CHANNEL}의 편성 PD입니다.</p>
        <p className="oap-long-sub">3년 동안 봄·가을 개편을 여섯 번 합니다. 개편마다 연예인을 섭외하고, 프로그램을 다섯 시간대에 넣습니다.</p>
        <div className="oap-long-card">
          <p className="oap-long-label">알아 둘 것</p>
          <ul className="oap-long-notes">
            <li>저녁 8시가 황금 시간대예요. 새벽 3시는 거의 아무도 안 봐요.</li>
            <li>센 프로는 처음엔 잘 나오지만 틀수록 식상해져요. 한 개편 쉬면 조금 풀려요.</li>
            <li>조용한 프로는 같은 시간대에 둘수록 고정 시청자가 붙어요. 옮기면 흩어져요.</li>
            <li>시청률이 다음 개편 예산이 돼요. 해마다 목표를 못 넘기면 경위서, 두 장이면 해임이에요.</li>
          </ul>
        </div>
        <p className="oap-long-small">한 판은 개편 {SEASONS}번이에요. 그림과 소리는 아직 없어요.</p>
        <button type="button" className="oap-long-btn oap-long-btn--primary" onClick={start}>
          첫 개편 시작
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
    const ev = eventOf(run);
    const arrival = arrivalOf(run);
    const year = yearOf(run.season);
    const prev = run.season % 2 === 0 ? lastRecord(run) : undefined;
    body = (
      <>
        <div className="oap-long-top">
          <h1 className="oap-long-h1">{SEASON_NAME(run.season)}</h1>
          <span className="oap-long-tag">
            {CHANNEL} · {LEVEL_TEXT[run.level].name}
          </span>
        </div>
        {run.season > 1 && <p className="oap-long-quote">반년이 지났다.</p>}
        <div className="oap-long-stats">
          <div className="oap-long-stat">
            <b>{run.budget}억</b>
            <span>섭외 예산</span>
          </div>
          <div className="oap-long-stat">
            <b>{targetOf(year)}%</b>
            <span>올해 목표</span>
          </div>
          <div className={`oap-long-stat${run.strikes > 0 ? ' is-bad' : ''}`}>
            <b>
              {run.strikes}/{STRIKES_OUT}
            </b>
            <span>경위서</span>
          </div>
          <div className="oap-long-stat">
            <b>
              {run.season}/{SEASONS}
            </b>
            <span>개편</span>
          </div>
        </div>
        <p className="oap-long-small">
          올해 목표는 개편 두 번의 시청률 합계 평균이에요.{prev ? ` 봄 개편은 ${prev.total}%였어요.` : ''}
          {year === 3 ? ` 국장의 꿈은 마지막 해 평균 ${DREAM}%.` : ''}
        </p>
        {ev && (
          <div className="oap-long-card">
            <p className="oap-long-label">이번 개편 소식</p>
            <p>{EVENT_TEXT[ev].title}</p>
            <p className="oap-long-sub">{EVENT_TEXT[ev].effect}</p>
          </div>
        )}
        <div className="oap-long-card">
          <p className="oap-long-label">경쟁사 예고</p>
          <p>경쟁사는 저녁 8시에 {GENRE_OBJ[rivalOf(run)]} 붙인다.</p>
          <p className="oap-long-sub">저녁 8시에 같은 장르로 맞붙으면 −5</p>
        </div>
        {arrival && (
          <div className="oap-long-card">
            <p className="oap-long-label">새 기획안이 들어왔다</p>
            <p>
              <b>{progName(arrival.id)}</b>
            </p>
            <p className="oap-long-sub">
              {kindLine(arrival.id)} · {PROG_TEXT[arrival.id].desc}
            </p>
          </div>
        )}
        <p className="oap-long-small">
          채널 등급 {LEVEL_TEXT[run.level].name}: {LEVEL_TEXT[run.level].perk}
        </p>
        <button type="button" className="oap-long-btn oap-long-btn--primary" onClick={() => setView('market')}>
          섭외하러 가기
        </button>
      </>
    );
  }

  if (run && view === 'market') {
    const market = marketOf(run);
    const back = lastRecord(run)?.hired ?? [];
    const cap = HIRE_CAP[run.level];
    const spent = hired.reduce((sum, id) => sum + feeOf(run, id), 0);
    body = (
      <>
        <button type="button" className="oap-long-back" onClick={() => setView('brief')}>
          ← 소식 다시 보기
        </button>
        <div>
          <h1 className="oap-long-h1">섭외</h1>
          <p className="oap-long-sub">이번 개편에 함께할 사람을 고르세요. 계약은 개편 한 번이에요.</p>
        </div>
        <div className="oap-long-stats">
          <div className="oap-long-stat">
            <b>{run.budget - spent}억</b>
            <span>남는 예산</span>
          </div>
          <div className="oap-long-stat">
            <b>
              {hired.length}/{cap}
            </b>
            <span>섭외 인원</span>
          </div>
          <div className="oap-long-stat">
            <b>{spent}억</b>
            <span>섭외료</span>
          </div>
          <div className="oap-long-stat">
            <b>{LEVEL_TEXT[run.level].name.replace(' 방송', '')}</b>
            <span>채널 등급</span>
          </div>
        </div>
        {market.map((id) => {
          const on = hired.includes(id);
          const fee = feeOf(run, id);
          const able = on || canHire(run, [...hired, id]);
          const why = able ? '' : hired.length >= cap ? '인원이 찼어요' : '예산이 모자라요';
          return (
            <button type="button" key={id} className={`oap-slot-star${on ? ' is-on' : ''}`} aria-pressed={on} disabled={!able} onClick={() => toggleHire(id)}>
              <span className="oap-long-row">
                <span className="oap-slot-star-name">{STAR_TEXT[id].name}</span>
                <span className="oap-slot-num">{fee}억</span>
              </span>
              <span className="oap-long-sub">{STAR_TEXT[id].desc}</span>
              <span className="oap-slot-tags">
                <span className="oap-long-tag oap-long-tag--yellow">시청률 +{powerOf(run, id)}</span>
                <span className="oap-long-tag">{LIKES_TEXT[starDef(id).likes]}</span>
                <span className="oap-long-tag">{TIER_TEXT[starDef(id).tier]}</span>
                {back.includes(id) && <span className="oap-long-tag">재계약</span>}
                {run.stars[id].grown > 0 && <span className="oap-long-tag oap-long-tag--yellow">자람 +{run.stars[id].grown}</span>}
                {on && <span className="oap-long-tag oap-long-tag--yellow">섭외함</span>}
                {why && <span className="oap-long-tag oap-long-tag--red">{why}</span>}
              </span>
            </button>
          );
        })}
        <p className="oap-long-small">+숫자는 저녁 8시에 넣었을 때 기준이에요. 보는 사람이 적은 시간대에서는 그만큼 줄어요.</p>
        <button type="button" className="oap-long-btn oap-long-btn--primary" onClick={toPlan}>
          {hired.length === 0 ? '섭외 없이 편성하러 가기' : '편성하러 가기'}
        </button>
      </>
    );
  }

  if (run && view === 'plan') {
    const fc = forecast(run, plan);
    const lib = libraryOf(run);
    const placed = new Set(SLOTS.map((s) => plan[s].prog));
    const bench = lib.filter((p) => !placed.has(p.id));
    const ready = validPlan(run, plan, hired);
    const year = yearOf(run.season);
    const prev = run.season % 2 === 0 ? lastRecord(run) : undefined;
    const need = prev ? Math.max(0, targetOf(year) * 2 - prev.total) : targetOf(year);
    const ev = eventOf(run);
    body = (
      <>
        <button type="button" className="oap-long-back" onClick={() => setView('market')}>
          ← 섭외 다시 하기
        </button>
        <div>
          <h1 className="oap-long-h1">편성표</h1>
          <p className="oap-long-sub">
            {SEASON_NAME(run.season)} · 경쟁사 저녁 8시는 {GENRE_TEXT[rivalOf(run)]}
            {ev ? ` · ${EVENT_TEXT[ev].effect}` : ''}
          </p>
        </div>
        {SLOTS.map((slot) => {
          const cell = plan[slot];
          const info = SLOT_TEXT[slot];
          const f = fc.slots.find((x) => x.slot === slot);
          const isOpenProg = open?.slot === slot && open.what === 'prog';
          const isOpenStar = open?.slot === slot && open.what === 'star';
          return (
            <div key={slot} className={`oap-long-card oap-slot-row${slot === 'prime' ? ' is-prime' : ''}${slot === 'dawn' ? ' is-dawn' : ''}`}>
              <div className="oap-long-row">
                <span>
                  <span className="oap-slot-time">{info.time}</span> <span className="oap-long-small">{info.note} · 보는 사람 {Math.round(multOf(run, slot) * 100)}</span>
                </span>
                <span className={`oap-slot-num${cell.prog ? '' : ' is-empty'}`}>{cell.prog && f ? `${f.rating}%` : '–'}</span>
              </div>
              <button
                type="button"
                className={`oap-slot-pick${cell.prog ? '' : ' is-empty'}${isOpenProg ? ' is-open' : ''}`}
                aria-expanded={isOpenProg}
                onClick={() => setOpen(isOpenProg ? null : { slot, what: 'prog' })}
              >
                {cell.prog ? (
                  <>
                    <span>{progName(cell.prog)}</span>
                    <span className="oap-long-small">{kindLine(cell.prog)}</span>
                    <Tags items={tagsOf(appealParts(run, cell.prog, slot))} />
                  </>
                ) : (
                  <span>프로그램 넣기</span>
                )}
              </button>
              {isOpenProg && (
                <div className="oap-slot-menu">
                  {lib.map((p) => {
                    const parts = appealParts(run, p.id, slot);
                    const star = cell.star ? starBonus(run, cell.star, p.id) : 0;
                    const rating = Math.max(0, Math.round((parts.base + parts.wear + parts.loyal + parts.fit + parts.event + parts.rival + star) * parts.mult));
                    const where = SLOTS.find((s) => plan[s].prog === p.id);
                    const st = run.progs[p.id];
                    const loses = p.kind === 'quiet' && st.streak > 0 && st.lastSlot !== null && st.lastSlot !== 'dawn' && st.lastSlot !== slot;
                    return (
                      <button type="button" key={p.id} className={`oap-slot-opt${cell.prog === p.id ? ' is-on' : ''}`} onClick={() => setProg(slot, p.id)}>
                        <span className="oap-slot-opt-top">
                          <span>{progName(p.id)}</span>
                          <span>{rating}%</span>
                        </span>
                        <span className="oap-long-small">
                          {kindLine(p.id)} · {where ? `지금 ${SLOT_TEXT[where].time}` : '편성 안 됨'}
                        </span>
                        <span className="oap-long-small">{PROG_TEXT[p.id].desc}</span>
                        <Tags items={[...tagsOf(parts), ...(loses ? [{ text: '옮기면 고정 시청자가 흩어짐', tone: 'red' as const }] : [])]} />
                      </button>
                    );
                  })}
                </div>
              )}
              {cell.prog && hired.length > 0 && (
                <button
                  type="button"
                  className={`oap-slot-pick oap-slot-pick--star${cell.star ? ' is-set' : ''}${isOpenStar ? ' is-open' : ''}`}
                  aria-expanded={isOpenStar}
                  onClick={() => setOpen(isOpenStar ? null : { slot, what: 'star' })}
                >
                  {cell.star ? `출연: ${STAR_TEXT[cell.star].name} (+${starBonus(run, cell.star, cell.prog)})` : '출연자 없음 · 눌러서 넣기'}
                </button>
              )}
              {isOpenStar && cell.prog && (
                <div className="oap-slot-menu">
                  <button type="button" className={`oap-slot-opt${cell.star === null ? ' is-on' : ''}`} onClick={() => setStar(slot, null)}>
                    <span className="oap-slot-opt-top">
                      <span>출연자 없음</span>
                      <span />
                    </span>
                  </button>
                  {hired.map((id) => {
                    const where = SLOTS.find((s) => plan[s].star === id);
                    return (
                      <button type="button" key={id} className={`oap-slot-opt${cell.star === id ? ' is-on' : ''}`} onClick={() => setStar(slot, id)}>
                        <span className="oap-slot-opt-top">
                          <span>{STAR_TEXT[id].name}</span>
                          <span>+{starBonus(run, id, cell.prog as ProgId)}</span>
                        </span>
                        <span className="oap-long-small">
                          {LIKES_TEXT[starDef(id).likes]} · {where ? `지금 ${SLOT_TEXT[where].time}` : '아직 안 넣음'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
        {bench.length > 0 && (
          <p className="oap-long-small">편성에서 빠진 프로: {bench.map((p) => progName(p.id)).join(' ')}</p>
        )}
        {hired.some((id) => !SLOTS.some((s) => plan[s].star === id)) && (
          <p className="oap-long-down">아직 프로에 안 넣은 사람: {hired.filter((id) => !SLOTS.some((s) => plan[s].star === id)).map((id) => STAR_TEXT[id].name).join(', ')}</p>
        )}
        <div className="oap-long-dock">
          <div className="oap-long-row">
            <span>{ready ? `예상 시청률 합계 ${fc.total}%` : '다섯 시간대를 모두 채우세요'}</span>
            <span className={ready && fc.total < need ? 'oap-long-down' : 'oap-long-sub'}>
              {prev ? `${need}% 넘기면 올해 목표 달성` : `올해 목표 평균 ${need}%`}
            </span>
          </div>
          <div className="oap-long-dock-row">
            <button type="button" className="oap-long-btn oap-long-btn--primary" disabled={!ready} onClick={confirm}>
              개편 확정
            </button>
          </div>
        </div>
      </>
    );
  }

  if (run && view === 'air') {
    const rec = lastRecord(run);
    if (rec) {
      const loyalUp = rec.slots.filter((r) => progDef(r.prog).kind === 'quiet' && r.slot !== 'dawn' && run.progs[r.prog].streak >= 2);
      const worn = rec.slots.filter((r) => progDef(r.prog).kind === 'stim' && r.slot !== 'dawn' && run.progs[r.prog].aired >= 2);
      const last = run.season % 2 === 0;
      body = (
        <>
          <div className="oap-long-top">
            <h2 className="oap-long-h2">{SEASON_NAME(rec.season)}</h2>
            <span className="oap-long-tag oap-long-tag--red">ON AIR</span>
          </div>
          <div>
            <p className="oap-long-big">
              {rec.total}
              <small>%</small>
            </p>
            <p className="oap-long-small">
              시청률 합계 · 섭외료 −{rec.fees}억 · 수입 +{rec.income}억 · 남은 예산 {run.budget}억
            </p>
          </div>
          <p className="oap-long-quote">국장: &ldquo;{chiefLine(rec.total)}&rdquo;</p>
          <div className="oap-long-card">
            <ul className="oap-slot-air">
              {rec.slots.map((r) => {
                const p = r.parts;
                const bits = [
                  `기본 ${p.base}`,
                  p.wear ? `식상함 ${p.wear}` : '',
                  p.loyal ? `고정 시청자 +${p.loyal}` : '',
                  p.fit ? `잘 맞는 시간 +${p.fit}` : '',
                  p.event ? `소식 ${signed(p.event)}` : '',
                  p.rival ? `경쟁사와 겹침 ${p.rival}` : '',
                  r.star ? (r.scandal ? '출연 효과 없음(논란)' : `출연 +${p.star}`) : '',
                ].filter(Boolean);
                return (
                  <li key={r.slot}>
                    <span className="oap-slot-air-top">
                      <span>
                        <b>{SLOT_TEXT[r.slot].time}</b> {progName(r.prog)}
                      </span>
                      <span>{r.rating}%</span>
                    </span>
                    <span className="oap-long-small">
                      {r.star ? `${STAR_TEXT[r.star].name} · ` : ''}
                      {bits.join(' · ')} · 보는 사람 {Math.round(p.mult * 100)}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
          {(rec.scandal || rec.grew.length > 0 || rec.levelUp || loyalUp.length > 0 || worn.length > 0) && (
            <div className="oap-long-card">
              <p className="oap-long-label">이번 개편에 생긴 일</p>
              <ul className="oap-long-notes">
                {rec.scandal && <li>{STAR_TEXT[rec.scandal].subj} 논란에 휘말려 통째로 편집됐다. 섭외료는 그대로 나갔다.</li>}
                {rec.grew.map((id) => (
                  <li key={id}>
                    {STAR_TEXT[id].subj} 얼굴을 더 알렸다. 다음부터 시청률 +{powerOf(run, id)}, 섭외료 {feeOf(run, id)}억.
                  </li>
                ))}
                {loyalUp.map((r) => (
                  <li key={r.prog}>
                    {progName(r.prog)}에 고정 시청자가 붙고 있다. {SLOT_TEXT[r.slot].time}에 그대로 두면 다음엔 +{Math.min(LOYAL_MAX, run.progs[r.prog].streak * LOYAL_STEP)}.
                  </li>
                ))}
                {worn.length > 0 && <li>식상해지는 프로: {worn.map((r) => progName(r.prog)).join(' ')}. 한 개편 쉬게 하면 조금 풀린다.</li>}
                {rec.levelUp && (
                  <li>
                    <b>채널 등급이 올랐다: {LEVEL_TEXT[rec.levelUp].name}.</b> {LEVEL_TEXT[rec.levelUp].perk}
                  </li>
                )}
              </ul>
            </div>
          )}
          {rec.bench.length > 0 && <p className="oap-long-small">편성에서 빠진 프로: {rec.bench.map((id) => progName(id)).join(' ')}</p>}
          <button type="button" className="oap-long-btn oap-long-btn--primary" onClick={last ? () => setView('year') : goOn}>
            {last ? '연말 시청률 회의로' : '반년 뒤로'}
          </button>
        </>
      );
    }
  }

  if (run && view === 'year') {
    const year = yearOf(run.season);
    const avg = yearAverage(run, year);
    const target = targetOf(year);
    const pass = avg >= target;
    const strikes = run.strikes + (pass ? 0 : 1);
    const out = strikes >= STRIKES_OUT;
    const passes = run.reviews.filter((r) => r.pass).length;
    const chief = pass ? CHIEF_YEAR.pass[Math.min(passes, CHIEF_YEAR.pass.length - 1)] : out ? CHIEF_YEAR.failOut : year === 3 ? CHIEF_YEAR.failFinal : CHIEF_YEAR.fail;
    body = (
      <>
        <h1 className="oap-long-h1">{year}년차 시청률 회의</h1>
        <div>
          <p className={`oap-long-big${pass ? '' : ' oap-long-down'}`}>
            {avg}
            <small>%</small>
          </p>
          <p className="oap-long-sub">
            올해 목표 {target}% · {pass ? '넘겼다' : '못 넘겼다'}
          </p>
        </div>
        <div className="oap-long-card">
          <ul className="oap-long-list">
            {run.history
              .filter((r) => yearOf(r.season) === year)
              .map((r) => (
                <li key={r.season}>
                  <span>{SEASON_NAME(r.season)}</span>
                  <span>{r.total}%</span>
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
        <button type="button" className="oap-long-btn oap-long-btn--primary" onClick={goOn}>
          {out || run.season === SEASONS ? '마지막 날로' : '다음 해로'}
        </button>
      </>
    );
  }

  if (run && view === 'ending' && run.ending) {
    const end = ENDING_TEXT[run.ending];
    const sig = signatureOf(run);
    const mirror = mirrorOf(run);
    const pushed = mirror.pushed.filter((x) => progDef(x.id).kind === 'quiet');
    const rested = mirror.pushed.filter((x) => progDef(x.id).kind === 'stim');
    body = (
      <>
        <div className="oap-long-top">
          <span className="oap-long-tag">마지막 날</span>
          <span className="oap-long-tag">
            {CHANNEL} · {LEVEL_TEXT[run.level].name}
          </span>
        </div>
        <h1 className="oap-long-h1">{end.title}</h1>
        {end.lines.map((l) => (
          <p className="oap-long-quote" key={l}>
            {l.replace('{name}', sig ? PROG_TEXT[sig.id].name : '')}
          </p>
        ))}
        <div className="oap-long-card">
          <p className="oap-long-label">지나온 해</p>
          <ul className="oap-long-list">
            {run.reviews.map((r) => (
              <li key={r.year}>
                <span>
                  {r.year}년차 · 목표 {r.target}%
                </span>
                <span className={r.pass ? '' : 'oap-long-down'}>
                  {r.avg}% {r.pass ? '통과' : '미달'}
                </span>
              </li>
            ))}
          </ul>
        </div>
        {!reel && (
          <button type="button" className="oap-long-btn" onClick={() => setReel(true)}>
            불 끄고 3년 치 편성표 다시 보기
          </button>
        )}
        {reel && (
          <div className="oap-long-card oap-long-card--dark">
            <div className="oap-long-reel">
              <div className="oap-long-reel-item" style={{ animationDelay: '0.3s' }}>
                <h2 className="oap-long-h2">저녁 8시에 나간 것</h2>
              </div>
              {mirror.prime.map((x, i) => (
                <div className="oap-long-reel-item" key={x.id} style={{ animationDelay: `${0.7 + i * 0.35}s` }}>
                  <b>
                    {PROG_TEXT[x.id].name} · {x.times}번
                  </b>
                  <span>{PROG_TEXT[x.id].desc}</span>
                </div>
              ))}
              <div className="oap-long-reel-item" style={{ animationDelay: `${1.4 + mirror.prime.length * 0.35}s` }}>
                <h2 className="oap-long-h2">새벽 3시로 밀리거나 편성에서 빠진 것</h2>
              </div>
              {pushed.map((x, i) => (
                <div className="oap-long-reel-item" key={x.id} style={{ animationDelay: `${1.9 + (mirror.prime.length + i) * 0.35}s` }}>
                  <b>{PROG_TEXT[x.id].name}</b>
                  <span>{PROG_TEXT[x.id].desc}</span>
                  <p className="oap-long-reel-who">
                    {[x.dawn ? `새벽 3시 ${x.dawn}번` : '', x.bench ? `편성 제외 ${x.bench}번` : ''].filter(Boolean).join(' · ')}
                  </p>
                </div>
              ))}
            </div>
            {rested.length > 0 && (
              <p className="oap-long-reel-item oap-long-small" style={{ animationDelay: `${2.2 + (mirror.prime.length + pushed.length) * 0.35}s` }}>
                쉬었다 돌아온 센 프로: {rested.map((x) => PROG_TEXT[x.id].name).join(', ')}
              </p>
            )}
            <p className="oap-long-last" style={{ animationDelay: `${3 + (mirror.prime.length + pushed.length) * 0.35}s` }}>
              당신 인생의 황금 시간대에는 무엇이 편성되어 있나요?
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
