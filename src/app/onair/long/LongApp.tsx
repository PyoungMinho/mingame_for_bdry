'use client';

/**
 * /onair/long — "긴 판" 뼈대(2026-12-17, 시제품). 그림·소리 없이 글자만으로 "이어지고 쌓이는 판"의 느낌을 본다.
 * 규칙은 @/lib/onair/long/rules, 글은 content, 지난 선택이 돌아오는 글은 story. 이 파일은 화면과 저장만 맡는다.
 * 본편(/onair)의 상태·저장과 섞이지 않는다(저장 키가 다르다).
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { CHIEF_RERUN, CHIEF_YEAR, ENDING_TEXT, EVENT_TEXT, GUEST_TEXT, PROGRAM, RANK_TEXT, chiefLine } from '@/lib/onair/long/content';
import {
  ALL_ENDINGS,
  DREAM,
  GUESTS,
  PICKS,
  STRIKES_OUT,
  TRUST_MAX,
  airEpisode,
  baitPts,
  baitUnlocked,
  canAir,
  closeYear,
  episodeOf,
  episodesOfYear,
  favCount,
  forecast,
  isRun,
  newRun,
  offeredClips,
  rankOf,
  reelOf,
  rerunEpisode,
  shelfCount,
  stateOf,
  targetOf,
  trustDelta,
  yearAverage,
  yearDone,
  type ClipKey,
  type EndingId,
  type GuestId,
  type GuestState,
  type Run,
} from '@/lib/onair/long/rules';
import { knowsFav, lastWordOf, messagesOf, notesOf, openingOf } from '@/lib/onair/long/story';
import { randomSeed } from '@/lib/onair/rng';

type View = 'boot' | 'intro' | 'hub' | 'visit' | 'result' | 'year' | 'newyear' | 'ending';

const RUN_KEY = 'air:long:v1';
const SEEN_KEY = 'air:long:seen';
/** 화면에 늘어놓는 순서(센 장면과 조용한 장면이 섞이게) */
const SHOW_ORDER: readonly ClipKey[] = ['x', 'q', 's1', 'a', 'f', 's2', 's3'];
const STATE_LABEL: Readonly<Record<GuestState, string>> = { gone: '출연 거부', guarded: '그 얘기를 숨김', normal: '보통', open: '속 얘기를 꺼냄' };
const NEXT_HINT: Readonly<Record<GuestState, string>> = {
  gone: '내년부터는 출연을 거부해요.',
  guarded: '내년에는 그 얘기를 꺼내지 않을 거예요.',
  normal: '',
  open: '내년에는 속 얘기를 꺼낼 거예요.',
};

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
  return yearDone(run) ? 'year' : 'hub';
}

const signed = (n: number) => (n > 0 ? `+${n}` : `${n}`);
const clampTrust = (n: number) => Math.max(0, Math.min(TRUST_MAX, n));

function Pips({ n, max = TRUST_MAX, power = false }: { n: number; max?: number; power?: boolean }) {
  return (
    <span className={`oap-long-pips${power ? ' oap-long-pips--power' : ''}`} aria-hidden="true">
      {Array.from({ length: max }, (_, i) => (
        <span key={i} className={`oap-long-pip${i < n ? ' is-on' : ''}`} />
      ))}
    </span>
  );
}

export function LongApp() {
  const [view, setView] = useState<View>('boot');
  const [run, setRun] = useState<Run | null>(null);
  const [seen, setSeen] = useState<EndingId[]>([]);
  const [guest, setGuest] = useState<GuestId>('haneul');
  const [picked, setPicked] = useState<ClipKey[]>([]);
  const [bait, setBait] = useState(false);
  const [fresh, setFresh] = useState<string[]>([]);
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
  }, [view, guest]);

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
    setReel(false);
    setView('hub');
  };

  const openGuest = (g: GuestId) => {
    if (!run || episodeOf(run, g, run.year)) return;
    setGuest(g);
    setFresh([]);
    if (stateOf(run.trust[g]) === 'gone') {
      commit(rerunEpisode(run, g));
      setView('result');
      return;
    }
    setPicked([]);
    setBait(false);
    setView('visit');
  };

  const toggle = (key: ClipKey) =>
    setPicked((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : prev.length < PICKS ? [...prev, key] : prev));

  const air = () => {
    if (!run || !canAir(run, guest, picked)) return;
    const before = new Set(notesOf(run).map((n) => `${n.guest}:${n.text}`));
    const next = airEpisode(run, guest, picked, bait);
    if (next === run) return;
    setFresh(
      notesOf(next)
        .filter((n) => !before.has(`${n.guest}:${n.text}`))
        .map((n) => (n.guest ? `${GUEST_TEXT[n.guest].name}: ${n.text}` : n.text)),
    );
    commit(next);
    setView('result');
  };

  const finishYear = () => {
    if (!run) return;
    const next = closeYear(run);
    commit(next);
    setReel(false);
    setView(next.ending ? 'ending' : 'newyear');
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
        <h1 className="oap-long-h1">긴 판 뼈대</h1>
        <p className="oap-long-quote">당신은 다큐 「{PROGRAM}」의 PD입니다.</p>
        <p className="oap-long-sub">세 사람을 3년 동안, 해마다 같은 철에 한 번씩 찾아갑니다. 찍어 온 장면 가운데 셋을 골라 방송합니다.</p>
        <div className="oap-long-card">
          <p className="oap-long-label">알아 둘 것</p>
          <ul className="oap-long-notes">
            <li>올해 내보낸 것이 내년에 돌아와요.</li>
            <li>해마다 평균 시청률 목표가 있어요. 못 넘기면 경위서, 두 장이면 폐지예요.</li>
            <li>출연자마다 신뢰가 있어요. 0이면 출연을 거부하고, 4부터는 속 얘기를 꺼내요.</li>
          </ul>
        </div>
        <p className="oap-long-small">한 판은 9편이에요. 그림과 소리는 아직 없어요.</p>
        <button type="button" className="oap-long-btn oap-long-btn--primary" onClick={start}>
          1년차 시작
        </button>
        {seen.length > 0 && (
          <p className="oap-long-small">
            본 엔딩 {seen.length}/{ALL_ENDINGS.length}
          </p>
        )}
      </>
    );
  }

  if (run && view === 'hub') {
    const year = run.year;
    const eps = episodesOfYear(run, year);
    const target = targetOf(run, year);
    const avg = eps.length > 0 ? yearAverage(run, year) : null;
    const ev = run.events[year];
    const notes = notesOf(run);
    const shelf = shelfCount(run);
    body = (
      <>
        <div className="oap-long-top">
          <h1 className="oap-long-h1">{year}년차 편성표</h1>
          <span className="oap-long-tag">「{PROGRAM}」</span>
        </div>
        <div className="oap-long-stats">
          <div className="oap-long-stat">
            <b>{target}%</b>
            <span>올해 목표</span>
          </div>
          <div className={`oap-long-stat${avg !== null && avg < target ? ' is-bad' : ''}`}>
            <b>{avg === null ? '–' : `${avg}%`}</b>
            <span>평균 {eps.length}/3편</span>
          </div>
          <div className={`oap-long-stat${run.strikes > 0 ? ' is-bad' : ''}`}>
            <b>
              {run.strikes}/{STRIKES_OUT}
            </b>
            <span>경위서</span>
          </div>
          <div className={`oap-long-stat${run.buzz > 0 ? ' is-good' : ''}`}>
            <b>+{run.buzz}</b>
            <span>화제성</span>
          </div>
        </div>
        {ev && (
          <div className="oap-long-card">
            <p className="oap-long-label">올해 소식</p>
            <p>{EVENT_TEXT[ev].title}</p>
            <p className="oap-long-sub">{EVENT_TEXT[ev].effect}</p>
          </div>
        )}
        {year === 3 && <p className="oap-long-small">국장의 꿈: 마지막 해 평균 {DREAM}%</p>}
        {GUESTS.map((g) => {
          const t = GUEST_TEXT[g];
          const trust = run.trust[g];
          const state = stateOf(trust);
          const ep = episodeOf(run, g, year);
          return (
            <div className="oap-long-card" key={g}>
              <div className="oap-long-row">
                <h2 className="oap-long-h2">
                  {t.name} <span className="oap-long-sub">{t.ages[year]}</span>
                </h2>
                <Pips n={trust} />
              </div>
              <p className="oap-long-sub">
                신뢰 {trust} · {STATE_LABEL[state]}
              </p>
              {ep ? (
                <p className="oap-long-small">
                  {ep.rerun ? '재방송' : '방송함'} · 시청률 {ep.rating}%
                </p>
              ) : (
                <>
                  {state === 'gone' && <p className="oap-long-small">{t.mood.gone}</p>}
                  <button type="button" className="oap-long-btn" onClick={() => openGuest(g)}>
                    {state === 'gone' ? '재방송 틀기' : '찍으러 가기'}
                  </button>
                </>
              )}
            </div>
          );
        })}
        {yearDone(run) && (
          <button type="button" className="oap-long-btn oap-long-btn--primary" onClick={() => setView('year')}>
            연말 시청률 회의
          </button>
        )}
        <p className="oap-long-small">신뢰 0 출연 거부 · 1 그 얘기를 숨김 · 4부터 속 얘기</p>
        {shelf > 0 && <p className="oap-long-small">자료실에 안 쓴 테이프 {shelf}개</p>}
        {notes.length > 0 && (
          <div className="oap-long-card">
            <p className="oap-long-label">취재 수첩</p>
            <ul className="oap-long-notes">
              {notes.map((n) => (
                <li key={`${n.guest}:${n.text}`}>
                  {n.guest && <b>{GUEST_TEXT[n.guest].name} </b>}
                  {n.text}
                </li>
              ))}
            </ul>
          </div>
        )}
      </>
    );
  }

  if (run && view === 'visit') {
    const t = GUEST_TEXT[guest];
    const visit = t.visits[run.year];
    const offered = offeredClips(run, guest);
    const shown = SHOW_ORDER.flatMap((k) => offered.filter((c) => c.key === k));
    const hasAsk = offered.some((c) => c.key === 'a');
    const favKnown = knowsFav(run, guest);
    const fans = favCount(run, guest) > 0;
    const ready = picked.length === PICKS;
    const fc = forecast(run, guest, picked, bait);
    const before = run.trust[guest];
    const after = clampTrust(before + trustDelta(run, guest, picked, bait));
    const hint = run.year < 3 && after !== before ? NEXT_HINT[stateOf(after)] : '';
    body = (
      <>
        <button type="button" className="oap-long-back" onClick={() => setView('hub')}>
          ← 편성표로
        </button>
        <div>
          <h1 className="oap-long-h1">{t.name}</h1>
          <p className="oap-long-sub">{visit.when}</p>
        </div>
        {openingOf(run, guest).map((line) => (
          <p className="oap-long-quote" key={line}>
            {line}
          </p>
        ))}
        {hasAsk && (
          <div className="oap-long-card oap-long-card--ask">
            <p className="oap-long-label">{t.name}의 부탁</p>
            <p>&ldquo;{visit.ask}&rdquo;</p>
          </div>
        )}
        <p className="oap-long-label">
          찍어 온 장면 {shown.length}개 · {PICKS}개를 골라 방송
        </p>
        <div className="oap-long-clips">
          {shown.map((c) => {
            const text = visit.clips[c.key];
            if (!text) return null;
            const on = picked.includes(c.key);
            return (
              <button type="button" key={c.key} className={`oap-long-clip${on ? ' is-on' : ''}`} aria-pressed={on} onClick={() => toggle(c.key)}>
                <span className="oap-long-clip-title">{text.title}</span>
                <span className="oap-long-clip-line">{text.line}</span>
                <span className="oap-long-clip-meta">
                  <span className="oap-long-small">세기</span>
                  <Pips n={c.power} power />
                  {c.key === 'a' && <span className="oap-long-tag oap-long-tag--red">빼 달래요</span>}
                  {c.key === 'x' && <span className="oap-long-tag oap-long-tag--yellow">속 얘기</span>}
                  {c.key === 'f' && favKnown && <span className="oap-long-tag">수첩: 제일 좋아하는 장면</span>}
                  {c.key === 'f' && fans && <span className="oap-long-tag oap-long-tag--yellow">팬이 붙음</span>}
                  {on && <span className="oap-long-tag">고름</span>}
                </span>
              </button>
            );
          })}
        </div>
        <div className="oap-long-dock">
          <div className="oap-long-row">
            <span>{ready ? `예상 시청률 ${fc.total}% 안팎` : `장면을 고르세요 (${picked.length}/${PICKS})`}</span>
            {ready && (
              <span className={after > before ? 'oap-long-up' : after < before ? 'oap-long-down' : 'oap-long-sub'}>
                신뢰 {before} → {after}
              </span>
            )}
          </div>
          {ready && hint && <p className="oap-long-small">{hint}</p>}
          <div className="oap-long-dock-row">
            {baitUnlocked(run) && (
              <button type="button" className={`oap-long-btn oap-long-btn--sm${bait ? ' is-on' : ''}`} aria-pressed={bait} onClick={() => setBait((b) => !b)}>
                낚시 자막 +{baitPts(run)}
              </button>
            )}
            <button type="button" className="oap-long-btn oap-long-btn--primary" disabled={!ready} onClick={air}>
              방송 내보내기
            </button>
          </div>
        </div>
      </>
    );
  }

  if (run && view === 'result') {
    const ep = episodeOf(run, guest, run.year);
    const t = GUEST_TEXT[guest];
    if (ep) {
      const visit = t.visits[ep.year];
      const parts = [
        ep.rerun ? `재방송 ${ep.parts.clips}` : `장면 ${ep.parts.clips}`,
        ep.parts.bait ? `낚시 자막 +${ep.parts.bait}` : '',
        ep.parts.buzz ? `화제성 +${ep.parts.buzz}` : '',
        ep.parts.event ? `올해 소식 ${signed(ep.parts.event)}` : '',
        ep.parts.jitter ? `그날 운 ${signed(ep.parts.jitter)}` : '',
      ].filter(Boolean);
      const hint = !ep.rerun && ep.year < 3 && ep.trustAfter !== ep.trustBefore ? NEXT_HINT[stateOf(ep.trustAfter)] : '';
      const left = ep.offered.length - ep.picked.length;
      body = (
        <>
          <div className="oap-long-top">
            <h2 className="oap-long-h2">
              {t.name} 편 · {ep.year}년차
            </h2>
            <span className="oap-long-tag oap-long-tag--red">ON AIR</span>
          </div>
          <div>
            <p className="oap-long-big">
              {ep.rating}
              <small>%</small>
            </p>
            <p className="oap-long-small">{parts.join(' · ')}</p>
          </div>
          <p className="oap-long-quote">국장: &ldquo;{ep.rerun ? CHIEF_RERUN : chiefLine(ep.rating)}&rdquo;</p>
          {!ep.rerun && (
            <div className="oap-long-card">
              <p className="oap-long-label">내보낸 장면</p>
              <ul className="oap-long-list">
                {ep.picked.map((k) => (
                  <li key={k}>
                    <span>{visit.clips[k]?.title}</span>
                  </li>
                ))}
              </ul>
              {ep.bait && <p className="oap-long-small">낚시 자막을 달았다.</p>}
            </div>
          )}
          {messagesOf(run, ep).map((m) => (
            <div className="oap-long-msg" key={m.text}>
              <b>{m.from}</b>
              {m.text}
            </div>
          ))}
          {!ep.rerun && (
            <div className="oap-long-card">
              <div className="oap-long-row">
                <span>{t.name} 신뢰</span>
                <span className={ep.trustAfter > ep.trustBefore ? 'oap-long-up' : ep.trustAfter < ep.trustBefore ? 'oap-long-down' : 'oap-long-sub'}>
                  {ep.trustBefore} → {ep.trustAfter}
                </span>
              </div>
              {hint && <p className="oap-long-small">{hint}</p>}
              {ep.buzzUp && <p className="oap-long-up">화제성 +1. 이 뒤로 모든 편에 더해져요.</p>}
            </div>
          )}
          {fresh.length > 0 && (
            <div className="oap-long-card">
              <p className="oap-long-label">취재 수첩에 적음</p>
              <ul className="oap-long-notes">
                {fresh.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            </div>
          )}
          {left > 0 && (
            <p className="oap-long-small">
              안 쓴 테이프 {left}개는 자료실로 갔다. (자료실 {shelfCount(run)}개)
            </p>
          )}
          <button type="button" className="oap-long-btn oap-long-btn--primary" onClick={() => setView(yearDone(run) ? 'year' : 'hub')}>
            {yearDone(run) ? '연말 시청률 회의로' : '편성표로'}
          </button>
        </>
      );
    }
  }

  if (run && view === 'year') {
    const year = run.year;
    const avg = yearAverage(run, year);
    const target = targetOf(run, year);
    const pass = avg >= target;
    const strikes = run.strikes + (pass ? 0 : 1);
    const out = strikes >= STRIKES_OUT;
    const passes = run.results.filter((r) => r.pass).length;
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
            {episodesOfYear(run, year).map((e) => (
              <li key={e.guest}>
                <span>
                  {GUEST_TEXT[e.guest].name} 편{e.rerun ? ' (재방송)' : ''}
                </span>
                <span>{e.rating}%</span>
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
        <button type="button" className="oap-long-btn oap-long-btn--primary" onClick={finishYear}>
          {out || year === 3 ? '마지막 날로' : '1년 뒤로'}
        </button>
      </>
    );
  }

  if (run && view === 'newyear') {
    const year = run.year;
    const ev = run.events[year];
    body = (
      <>
        <h1 className="oap-long-h1">{year}년차</h1>
        <p className="oap-long-quote">1년이 지났다.</p>
        <p className="oap-long-sub">{GUESTS.map((g) => `${GUEST_TEXT[g].topic} ${GUEST_TEXT[g].ages[year]}`).join(', ')}이 됐다.</p>
        <p className="oap-long-sub">
          직함은 {RANK_TEXT[rankOf(run)]}. 올해 목표는 평균 {targetOf(run, year)}%.
        </p>
        {ev && (
          <div className="oap-long-card">
            <p className="oap-long-label">올해 소식</p>
            <p>{EVENT_TEXT[ev].title}</p>
            <p className="oap-long-sub">{EVENT_TEXT[ev].effect}</p>
          </div>
        )}
        {year === 2 && (
          <div className="oap-long-card">
            <p className="oap-long-label">새 장비: 자막기</p>
            <p>낚시 자막을 달 수 있어요. 시청률은 오르지만, 받아들이는 건 사람마다 달라요.</p>
          </div>
        )}
        {year === 3 && <p className="oap-long-quote">국장: &ldquo;꿈에 시청률 {DREAM}%가 나왔어. 마지막 해야.&rdquo;</p>}
        <button type="button" className="oap-long-btn oap-long-btn--primary" onClick={() => setView('hub')}>
          편성표로
        </button>
      </>
    );
  }

  if (run && view === 'ending' && run.ending) {
    const end = ENDING_TEXT[run.ending];
    const unaired = reelOf(run);
    body = (
      <>
        <div className="oap-long-top">
          <span className="oap-long-tag">마지막 날</span>
          <span className="oap-long-tag">{RANK_TEXT[rankOf(run)]}</span>
        </div>
        <h1 className="oap-long-h1">{end.title}</h1>
        {end.lines.map((l) => (
          <p className="oap-long-quote" key={l}>
            {l}
          </p>
        ))}
        <div className="oap-long-card">
          <p className="oap-long-label">마지막 인사</p>
          {GUESTS.map((g) => (
            <div className="oap-long-msg" key={g}>
              <b>{GUEST_TEXT[g].name}</b>
              {lastWordOf(run, g)}
            </div>
          ))}
        </div>
        <div className="oap-long-card">
          <p className="oap-long-label">지나온 해</p>
          <ul className="oap-long-list">
            {run.results.map((r) => (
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
        {unaired.length > 0 && !reel && (
          <button type="button" className="oap-long-btn" onClick={() => setReel(true)}>
            불 끄고 자료실에 들르기
          </button>
        )}
        {unaired.length > 0 && reel && (
          <div className="oap-long-card oap-long-card--dark">
            <div>
              <h2 className="oap-long-h2">미방송분</h2>
              <p className="oap-long-small">당신이 선택하지 않은 장면</p>
            </div>
            <div className="oap-long-reel">
              {unaired.map((u, i) => {
                const text = GUEST_TEXT[u.guest].visits[u.year].clips[u.key];
                return (
                  <div className="oap-long-reel-item" key={u.id} style={{ animationDelay: `${0.4 + i * 0.45}s` }}>
                    <p className="oap-long-reel-who">
                      {GUEST_TEXT[u.guest].name} · {GUEST_TEXT[u.guest].ages[u.year]}
                    </p>
                    <b>{text?.title}</b>
                    <span>{text?.line}</span>
                  </div>
                );
              })}
            </div>
            <p className="oap-long-last" style={{ animationDelay: `${1.2 + unaired.length * 0.45}s` }}>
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
