/**
 * /onair 경계 정적 검사 — 소스 글을 읽어 규칙 위반을 찾는다(실행하지 않음). 4판(2026-12-16).
 *  - 난수·시계·로그: Math.random / Date.now / console.log 금지(Date.now 는 OnairApp 의 입력 가드 두 곳만 허용 — 목록 고정)
 *  - 화면(screens/*)은 저장 함수·reducer·소리를 직접 쓰지 않는다
 *  - copy.ts 와 화면 파일의 글에 금칙어가 없다
 *  - 다른 게임 폴더를 import 하지 않는다
 *  - CSS 선택자는 모두 .oap- 로 시작(전역 누수 없음)
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { BANNED_PROGRAM_NAMES, BANNED_WORDS } from '@/lib/onair/content/banned-words';

const ROOT = path.resolve(__dirname);
const SRC = path.resolve(__dirname, '..', '..');

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const p = path.join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else out.push(p);
  }
  return out;
}

const isTestFile = (p: string) => /\.test\.tsx?$/.test(p) || /test-utils\.tsx?$/.test(p) || /testkit\.ts$/.test(p);
const rel = (p: string) => path.relative(ROOT, p).split(path.sep).join('/');
const ALL = walk(ROOT);
const CODE = ALL.filter((p) => /\.(ts|tsx)$/.test(p) && !isTestFile(p));
const CSS = ALL.filter((p) => p.endsWith('.css'));
const SCREENS = CODE.filter((p) => rel(p).startsWith('screens/'));

/** 주석을 지운다(문자열 안의 // 는 남기도록 간단히: 줄 머리·공백 뒤의 // 와 블록 주석만) */
function stripComments(src: string): string {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/(^|[^:'"`\w])\/\/.*$/gm, (_m, pre: string) => pre)
    .replace(/\{\s*\/\*[\s\S]*?\*\/\s*\}/g, '');
}

function countMatches(src: string, re: RegExp): { line: number; text: string }[] {
  const hits: { line: number; text: string }[] = [];
  src.split('\n').forEach((l, i) => {
    if (re.test(l)) hits.push({ line: i + 1, text: l.trim() });
  });
  return hits;
}

describe('난수·시계·로그', () => {
  it('src/app/onair 코드(테스트 제외)에 Math.random 이 없다', () => {
    const hits = CODE.flatMap((p) => countMatches(stripComments(readFileSync(p, 'utf8')), /Math\.random\s*\(/).map((h) => `${rel(p)}:${h.line} ${h.text}`));
    expect(hits).toEqual([]);
  });

  it('Date.now 는 OnairApp 의 입력 가드 두 곳에만(허용 목록 고정)', () => {
    const hits = CODE.flatMap((p) => countMatches(stripComments(readFileSync(p, 'utf8')), /Date\.now\s*\(/).map((h) => `${rel(p)}: ${h.text}`));
    expect(hits).toEqual(['OnairApp.tsx: phaseAt.current = Date.now();', 'OnairApp.tsx: const dt = Date.now() - phaseAt.current;']);
  });

  it('new Date() 는 OnairApp 의 localDate(발급일) 한 곳에만', () => {
    const hits = CODE.flatMap((p) => countMatches(stripComments(readFileSync(p, 'utf8')), /new Date\s*\(/).map((h) => `${rel(p)}: ${h.text}`));
    expect(hits).toEqual(['OnairApp.tsx: const d = new Date();']);
  });

  it('console.log 가 없다', () => {
    const hits = CODE.flatMap((p) => countMatches(stripComments(readFileSync(p, 'utf8')), /console\.log\s*\(/).map((h) => `${rel(p)}:${h.line}`));
    expect(hits).toEqual([]);
  });
});

describe('화면은 props 와 콜백만', () => {
  const STORAGE_FNS = ['saveSeason', 'loadSeason', 'clearSeason', 'savePrefs', 'loadPrefs', 'openStorage', 'memoryStorage', 'STORAGE_KEYS'];

  it('화면 파일이 12개 있다(3판에 ReviewScreen 추가 — 검사가 빈 목록을 훑지 않게)', () => {
    expect(SCREENS.filter((p) => p.endsWith('Screen.tsx')).map((p) => path.basename(p)).sort()).toEqual(
      ['AirScreen.tsx', 'CreditsScreen.tsx', 'EditScreen.tsx', 'IdCardScreen.tsx', 'PickScreen.tsx', 'PromptScreen.tsx', 'ResultScreen.tsx', 'ReviewScreen.tsx', 'ScheduleScreen.tsx', 'ScreeningScreen.tsx', 'StoryScreen.tsx', 'TitleScreen.tsx'],
    );
  });

  it('화면이 @/lib/onair 의 저장 함수·localStorage 를 직접 쓰지 않는다', () => {
    const hits: string[] = [];
    for (const p of SCREENS) {
      const src = stripComments(readFileSync(p, 'utf8'));
      for (const fn of STORAGE_FNS) if (new RegExp(`\\b${fn}\\b`).test(src)) hits.push(`${rel(p)}: ${fn}`);
      if (/\blocalStorage\b|\bsessionStorage\b/.test(src)) hits.push(`${rel(p)}: localStorage`);
      if (/@\/lib\/onair\/storage/.test(src)) hits.push(`${rel(p)}: imports storage`);
    }
    expect(hits).toEqual([]);
  });

  it('화면이 reducer·상태 기계를 값으로 import 하지 않는다(타입만 허용)', () => {
    const hits: string[] = [];
    for (const p of SCREENS) {
      const src = stripComments(readFileSync(p, 'utf8'));
      for (const m of Array.from(src.matchAll(/import\s+(type\s+)?[^;]*?from\s+['"]([^'"]+)['"]/g))) {
        const isType = Boolean(m[1]);
        const spec = m[2];
        if (/(^|\/)state$/.test(spec) && !isType) hits.push(`${rel(p)}: ${m[0]}`);
        if (/OnairApp$/.test(spec)) hits.push(`${rel(p)}: ${m[0]}`);
      }
      if (/\bdispatch\s*\(|\buseReducer\b/.test(src)) hits.push(`${rel(p)}: dispatch/useReducer`);
    }
    expect(hits).toEqual([]);
  });

  it('화면은 소리를 내지 않는다(useOnairSound·AudioContext·Audio·vibrate 없음)', () => {
    const hits: string[] = [];
    for (const p of SCREENS) {
      const src = stripComments(readFileSync(p, 'utf8'));
      if (/useOnairSound|AudioContext|new Audio\b|\.vibrate\s*\(/.test(src)) hits.push(rel(p));
    }
    expect(hits).toEqual([]);
  });

  it('화면이 장면 종류(kind)·점수(points)를 읽지 않는다', () => {
    const hits: string[] = [];
    for (const p of [...SCREENS, path.join(ROOT, 'ui.tsx')]) {
      const src = stripComments(readFileSync(p, 'utf8'));
      if (/\.kind\b|\bpoints\b|['"](stim|small)['"]/.test(src)) hits.push(rel(p));
    }
    expect(hits).toEqual([]);
  });
});

describe('금칙어', () => {
  const files = [path.join(ROOT, 'copy.ts'), path.join(ROOT, 'ui.tsx'), path.join(ROOT, 'OnairApp.tsx'), ...SCREENS];

  it('copy.ts·화면 파일의 글(주석 제외)에 BANNED_WORDS 가 없다', () => {
    const hits: string[] = [];
    for (const p of files) {
      const src = stripComments(readFileSync(p, 'utf8'));
      for (const w of BANNED_WORDS) countMatches(src, new RegExp(w)).forEach((h) => hits.push(`${rel(p)}:${h.line} "${w}" — ${h.text}`));
    }
    expect(hits).toEqual([]);
  });

  it('copy.ts·화면 파일의 글에 실제 방송 프로그램 이름이 없다(공백 무시)', () => {
    const hits: string[] = [];
    for (const p of files) {
      const squashed = stripComments(readFileSync(p, 'utf8')).replace(/\s+/g, '');
      for (const n of BANNED_PROGRAM_NAMES) if (squashed.includes(n.replace(/\s+/g, ''))) hits.push(`${rel(p)}: ${n}`);
    }
    expect(hits).toEqual([]);
  });

  it('검사 자체가 동작한다(금칙어 목록이 비어 있지 않고 주석 지우기가 글을 지우지 않는다)', () => {
    expect(BANNED_WORDS.length).toBeGreaterThan(5);
    expect(stripComments("const a = '행복'; // 후회")).toContain('행복');
    expect(stripComments("const a = '행복'; // 후회")).not.toContain('후회');
    expect(stripComments("x = 'http://a.b/c'")).toContain('http://a.b/c');
  });
});

describe('다른 게임과 묶이지 않음', () => {
  it('/onair 코드는 @/app/…·다른 @/lib/… 를 import 하지 않고, 상대 경로로 폴더 밖에 나가지 않는다', () => {
    const allowedBare = /^(react|react-dom|next(\/.*)?|lucide-react)$/;
    const hits: string[] = [];
    for (const p of CODE) {
      const src = stripComments(readFileSync(p, 'utf8'));
      const specs = [
        ...Array.from(src.matchAll(/(?:import|export)\s+(?:type\s+)?(?:[^'";]*?\s+from\s+)?['"]([^'"]+)['"]/g)).map((m) => m[1]),
        ...Array.from(src.matchAll(/import\(\s*['"]([^'"]+)['"]\s*\)/g)).map((m) => m[1]),
        ...Array.from(src.matchAll(/require\(\s*['"]([^'"]+)['"]\s*\)/g)).map((m) => m[1]),
      ];
      for (const spec of specs) {
        if (spec.startsWith('.')) {
          const target = path.resolve(path.dirname(p), spec);
          if (!target.startsWith(ROOT + path.sep) && target !== ROOT) hits.push(`${rel(p)}: ${spec}`);
        } else if (spec.startsWith('@/')) {
          if (!/^@\/lib\/onair(\/|$)/.test(spec)) hits.push(`${rel(p)}: ${spec}`);
        } else if (!allowedBare.test(spec)) hits.push(`${rel(p)}: ${spec}`);
      }
    }
    expect(hits).toEqual([]);
  });

  it('@/lib/onair 도 다른 게임을 import 하지 않는다', () => {
    const libRoot = path.join(SRC, 'lib', 'onair');
    const hits: string[] = [];
    for (const p of walk(libRoot).filter((x) => /\.tsx?$/.test(x) && !isTestFile(x))) {
      const src = stripComments(readFileSync(p, 'utf8'));
      for (const m of Array.from(src.matchAll(/from\s+['"]([^'"]+)['"]/g))) {
        const spec = m[1];
        if (spec.startsWith('@/') && !/^@\/lib\/onair(\/|$)/.test(spec)) hits.push(`${path.relative(libRoot, p)}: ${spec}`);
        if (spec.startsWith('.') && !path.resolve(path.dirname(p), spec).startsWith(libRoot)) hits.push(`${path.relative(libRoot, p)}: ${spec}`);
      }
    }
    expect(hits).toEqual([]);
  });
});

/* ───────────── CSS ───────────── */

/** 규칙의 선택자 목록을 뽑는다(@media·@supports 안까지, @keyframes·@font-face 안은 제외) */
function selectorsOf(css: string): string[] {
  const src = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const out: string[] = [];
  let i = 0;
  const stack: ('rule' | 'group' | 'skip')[] = [];
  let buf = '';
  while (i < src.length) {
    const ch = src[i];
    if (ch === '{') {
      const prelude = buf.trim();
      buf = '';
      const inSkip = stack.includes('skip') || stack.includes('rule');
      if (inSkip) stack.push('skip');
      else if (/^@(media|supports|layer|container)\b/.test(prelude)) stack.push('group');
      else if (prelude.startsWith('@')) stack.push('skip');
      else {
        stack.push('rule');
        out.push(prelude);
      }
    } else if (ch === '}') {
      stack.pop();
      buf = '';
    } else if (ch === ';' && (stack.length === 0 || stack[stack.length - 1] === 'group')) {
      buf = ''; // @import 등
    } else buf += ch;
    i++;
  }
  return out;
}

describe('CSS 는 .oap- 범위 안', () => {
  it('검사할 CSS 가 있다(onair.css · onair.ending.css · onair.review.css · onair.desk.css · art/*.css — 3·4판의 새 그림 CSS 포함)', () => {
    const names = CSS.map(rel).sort();
    expect(names).toEqual(
      expect.arrayContaining(['onair.css', 'onair.ending.css', 'onair.review.css', 'onair.desk.css', 'art/art.css', 'art/art.b2.css', 'art/art.b3.css', 'art/art.daeun.css', 'art/art.jung.css', 'art/art.lee.css']),
    );
  });

  it('layout.tsx 가 화면 CSS 네 개를, art/index.tsx 가 그림 CSS 를 모두 불러온다(빠지면 화면이 맨 모양으로 나온다)', () => {
    const layout = readFileSync(path.join(ROOT, 'layout.tsx'), 'utf8');
    for (const f of ['onair.css', 'onair.ending.css', 'onair.review.css', 'onair.desk.css']) expect(layout, f).toContain(`'./${f}'`);
    const art = readFileSync(path.join(ROOT, 'art', 'index.tsx'), 'utf8');
    for (const f of CSS.map(rel).filter((n) => n.startsWith('art/'))) expect(art, f).toContain(`'./${f.slice(4)}'`);
  });

  it('모든 선택자의 맨 앞 칸(compound)에 .oap- 클래스가 있다 — 전역 요소(body·button·:root…)를 건드리지 않는다', () => {
    // 'button.oap-tape' 처럼 태그가 앞에 붙은 것은 .oap- 클래스로 범위가 묶여 있어 누수가 아니다(보고서에 문체 차이로만 적음)
    const bad: string[] = [];
    for (const p of CSS) {
      for (const prelude of selectorsOf(readFileSync(p, 'utf8'))) {
        for (const sel of prelude.split(',').map((s) => s.trim()).filter(Boolean)) {
          const first = sel.split(/\s*[\s>+~]\s*/)[0];
          if (!/(^|[a-z*\]])\.oap-[\w-]+/.test(first)) bad.push(`${rel(p)}: ${sel}`);
        }
      }
    }
    expect(bad).toEqual([]);
  });

  it('(참고) 태그가 앞에 붙은 선택자(button.oap-…)는 알려진 세 곳뿐 — .oap- 클래스로 묶여 있어 누수 아님', () => {
    const odd: string[] = [];
    for (const p of CSS) {
      for (const prelude of selectorsOf(readFileSync(p, 'utf8'))) {
        for (const sel of prelude.split(',').map((s) => s.trim()).filter(Boolean)) if (/^[a-z]/i.test(sel)) odd.push(`${rel(p)}: ${sel}`);
      }
    }
    expect(odd).toEqual(['onair.css: button.oap-tape', 'onair.css: button.oap-slot', 'onair.css: button.oap-cell']);
  });

  it('선택자 검사기 자체가 동작한다', () => {
    expect(selectorsOf('.oap-a{x:1} @media (x){.oap-b, body{y:2}} @keyframes k{from{a:1}to{a:2}}')).toEqual(['.oap-a', '.oap-b, body']);
  });

  it('@keyframes 이름도 oap- 로 시작한다(전역 이름 충돌 없음)', () => {
    const bad: string[] = [];
    for (const p of CSS) {
      for (const m of Array.from(readFileSync(p, 'utf8').matchAll(/@keyframes\s+([\w-]+)/g))) if (!m[1].startsWith('oap-')) bad.push(`${rel(p)}: ${m[1]}`);
    }
    expect(bad).toEqual([]);
  });
});
