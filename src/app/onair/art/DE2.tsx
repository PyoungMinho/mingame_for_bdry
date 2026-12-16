/**
 * b3-s10 10:50 — 도서관 스터디룸, 조별 과제. 오전 실내: 왼쪽 창의 흰 낮빛 + 천장 등 + 노트북 화면의 푸른 흰빛.
 * 구도: 뒤 = 유리 칸막이 너머 서가(흐리게), 왼쪽 창에서 들어오는 흰 볕,
 * 가운데 = 책상 건너편의 빈 의자 둘(등받이만 책상 너머로), 오른쪽 옆의 빈 의자 하나, 가운데 노트북 —
 * 화면은 단체 대화방: 말풍선이 전부 오른쪽(내 것)만 줄줄이, 파일 말풍선 여럿, 옆에 안 읽은 수 3, 왼쪽은 비어 있음,
 * 앞 = 키보드 위 두 손(손가락·마디·손톱)과 하늘색 후드 소매, 왼쪽 프린트 더미, 오른쪽 식은 커피 컵과 컵 자국.
 * 움직임: 입력 커서 깜빡임, 화면 빛 떨림.
 */
import { P, useArtIds } from './palette';
import { DE } from './palette.daeun';
import { Glow, GlowDef, Label, Lines, VGrad, Vignette, VignetteDef } from './parts';

const T = {
  wall: '#E4E8EA',
  wallLow: '#CDD3D6',
  glass: '#D5E0E4',
  shelf: '#A9B4B8',
  window: '#F7FAFB',
  desk: '#DCCDB4',
  deskFar: '#CBBBA2',
  deskEdge: '#A89478',
  chair: '#6F7F8E',
  chairShade: '#55626F',
  chairLit: '#93A2B0',
  screen: '#EEF3F8',
  screenGlow: '#DCEBFF',
  laptop: '#B8BEC6',
  laptopDark: '#8A929C',
  key: '#9AA2AC',
  bubble: '#CFE3F7',
  bubbleEdge: '#A9C6E4',
} as const;

/** 빈 의자 등받이(책상 너머). x = 가운데, y = 등받이 위 */
function ChairBack({ x, y, s = 1, tilt = 0 }: { x: number; y: number; s?: number; tilt?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${tilt}) scale(${s})`}>
      <path d="M-22 4Q-22 -2 -16 -2H16Q22 -2 22 4V40H-22Z" fill={T.chair} />
      <path d="M-22 4Q-22 -2 -16 -2H16Q22 -2 22 4V8H-22Z" fill={T.chairLit} opacity={0.6} />
      <path d="M8 -2H16Q22 -2 22 4V40H8Z" fill={T.chairShade} opacity={0.6} />
      <path d="M-16 40v12M16 40v12" stroke={T.chairShade} strokeWidth={3} />
    </g>
  );
}

/**
 * 타자 치는 손 — 위에서 내려다본 손등. 손가락은 화면 쪽으로 뻗었다가 키 위로 굽어서 짧아 보이고, 끝에 손톱이 보인다.
 * side = -1 왼손(엄지가 오른쪽) / 1 오른손. 손끝이 안쪽(가운데 키)으로 모이게 rot 만큼 기운다. x,y = 손등 가운데.
 */
const FINGERS: [number, number, number, number, number][] = [
  // 밑(x,y) → 끝(x,y), 굵기 — 새끼 · 약지 · 중지 · 검지
  [-12.4, -0.6, -13.2, -7, 4.4],
  [-7, -2.6, -7.2, -10.4, 5],
  [-0.8, -3.2, -0.6, -11.6, 5.2],
  [5.2, -2.2, 5.8, -9.8, 5],
];
function TypingHand({ x, y, side, s = 1, rot = 12 }: { x: number; y: number; side: -1 | 1; s?: number; rot?: number }) {
  const skin = P.skin;
  const edge = '#B4805F';
  return (
    <g transform={`translate(${x} ${y}) scale(${-side * s} ${s}) rotate(${rot})`}>
      {/* 손 그림자(키 위로, 앞쪽) */}
      <path d="M-15 -2Q-2 -6 10 -2L9 16H-8Z" fill="#3E4652" opacity={0.22} transform="translate(2.4 4)" />
      {/* 손가락 — 윤곽선 굵게 한 번, 살색 한 번(둥근 끝) */}
      <g strokeLinecap="round" fill="none">
        {FINGERS.map(([x0, y0, x1, y1, w], i) => (
          <path key={`e${i}`} d={`M${x0} ${y0}L${x1} ${y1}`} stroke={edge} strokeWidth={w + 1.3} />
        ))}
        {FINGERS.map(([x0, y0, x1, y1, w], i) => (
          <path key={`f${i}`} d={`M${x0} ${y0}L${x1} ${y1}`} stroke={skin} strokeWidth={w} />
        ))}
      </g>
      {/* 엄지 — 검지 뿌리 옆에서 안쪽 앞으로, 끝은 스페이스바 위(손가락 끝보다 앞) */}
      <path d="M5.6 8Q9 4 11 -0.4Q12.4 -2.6 14.2 -1.6Q15.4 -0.4 14.4 2Q12.8 7 9.6 13Z" fill="#EBBD98" stroke={edge} strokeWidth={0.7} strokeLinejoin="round" />
      {/* 손등 — 손가락 쪽이 넓고 손목 쪽이 좁은 사다리꼴 */}
      <path d="M-6.6 24L-7.8 15Q-12.6 9 -15 0.6Q-8 -3.8 -1 -4.2Q5 -3.8 8.8 -0.6Q9.8 6 7 15L6.8 24Z" fill={skin} stroke={edge} strokeWidth={0.7} strokeLinejoin="round" />
      {/* 손톱(손끝의 밝은 면) */}
      <g fill="#FCEBDD" stroke="#D6A586" strokeWidth={0.45}>
        {FINGERS.map(([x0, y0, x1, y1, w], i) => {
          const t = 0.82;
          const nx = x0 + (x1 - x0) * t;
          const ny = y0 + (y1 - y0) * t;
          const ang = (Math.atan2(x1 - x0, -(y1 - y0)) * 180) / Math.PI;
          return <ellipse key={i} cx={nx} cy={ny} rx={w * 0.32} ry={w * 0.4} transform={`rotate(${ang.toFixed(1)} ${nx.toFixed(2)} ${ny.toFixed(2)})`} />;
        })}
        <ellipse cx={12.8} cy={-0.2} rx={1.2} ry={1.5} transform="rotate(30 12.8 -0.2)" />
      </g>
      {/* 굽은 둘째 마디 주름 */}
      <path d="M-14.4 -4.2q1.4 0.7 3 0M-9 -6.8q1.8 0.8 3.6 0M-2.8 -7.8q1.9 0.8 3.8 0M3.6 -6.4q1.8 0.8 3.6 0.2" stroke={P.skinShade} strokeWidth={0.7} fill="none" />
      {/* 손등 마디 뼈(밝은 둔덕) */}
      <g fill="#F8DCC6">
        <ellipse cx={-12.2} cy={-0.4} rx={1.9} ry={1.3} />
        <ellipse cx={-7} cy={-2.4} rx={2.3} ry={1.4} />
        <ellipse cx={-0.8} cy={-3} rx={2.5} ry={1.5} />
        <ellipse cx={5} cy={-1.8} rx={2.2} ry={1.3} />
      </g>
      {/* 힘줄 · 손목 쪽 그늘 */}
      <path d="M-7 1.4l-1.6 11M-0.8 0.8l-0.4 12M4.6 1l-1.2 10" stroke={P.skinShade} strokeWidth={0.6} opacity={0.4} fill="none" />
      <path d="M-7.4 17Q0 20 7 17" stroke={P.skinShade} strokeWidth={2.2} opacity={0.35} fill="none" />
      {/* 화면 쪽(위)에서 오는 푸른 흰빛이 손가락 끝에 */}
      {FINGERS.map(([x0, y0, x1, y1, w], i) => (
        <path key={i} d={`M${(x1 - w * 0.3).toFixed(1)} ${(y1 + 0.4).toFixed(1)}Q${x1} ${(y1 - w * 0.5).toFixed(1)} ${(x1 + w * 0.3).toFixed(1)} ${(y1 + 0.4).toFixed(1)}`} stroke="#EEF5FF" strokeWidth={0.9} fill="none" opacity={0.9} strokeLinecap="round" />
      ))}
    </g>
  );
}

/** 내 말풍선(오른쪽 정렬). 오른쪽 끝 = rx, 위 = y. file = 파일 말풍선 */
function MyBubble({ rx, y, w, h = 9, file, unread = true }: { rx: number; y: number; w: number; h?: number; file?: boolean; unread?: boolean }) {
  return (
    <g>
      <rect x={rx - w} y={y} width={w} height={h} rx={3} fill={file ? '#FFFFFF' : T.bubble} stroke={file ? '#C9D4DE' : T.bubbleEdge} strokeWidth={0.5} />
      {file ? (
        <g>
          <path d={`M${rx - w + 3} ${y + 2.4}h4.4l2 2v${h - 6.4}h-6.4z`} fill="#6B9BD6" />
          <path d={`M${rx - w + 7.4} ${y + 2.4}v2h2`} fill="#BCD4F0" />
          <path d={`M${rx - w + 12} ${y + 3.6}h${w - 16}M${rx - w + 12} ${y + 6.4}h${(w - 16) * 0.5}`} stroke="#8A97A6" strokeWidth={1} strokeLinecap="round" />
        </g>
      ) : (
        <path d={`M${rx - w + 3.6} ${y + h / 2}h${w - 7.2}`} stroke="#6E8AA8" strokeWidth={1.1} strokeLinecap="round" />
      )}
      {unread && (
        <Label x={rx - w - 2.4} y={y + h - 1} size={4} c="#E0A21E" anchor="end" weight={800}>
          3
        </Label>
      )}
    </g>
  );
}

export function DE2Art() {
  const ids = useArtIds('de2');
  // 화면 영역
  const sx = 134;
  const sy = 30;
  const sw = 132;
  const sh = 122;
  const R = sx + sw - 6;
  return (
    <>
      <defs>
        <VGrad ids={ids} name="wall" stops={[[0, T.wall], [1, T.wallLow]]} />
        <VGrad ids={ids} name="desk" stops={[[0, T.deskFar], [0.4, T.desk], [1, '#C9B89E']]} />
        <VGrad ids={ids} name="window" x2="1" y2="0" stops={[[0, '#FFFFFF', 0.9], [1, '#FFFFFF', 0]]} />
        <VGrad ids={ids} name="sleeveL" x2="1" y2="0" stops={[[0, DE.hoodieShade], [0.6, DE.hoodie], [1, DE.hoodieLit]]} />
        <VGrad ids={ids} name="sleeveR" x2="1" y2="0" stops={[[0, DE.hoodieLit], [0.4, DE.hoodie], [1, DE.hoodieShade]]} />
        <GlowDef ids={ids} name="screen" color={T.screenGlow} core={0.85} mid={0.32} />
        <GlowDef ids={ids} name="day" color="#FFFFFF" core={0.7} mid={0.25} />
        <VignetteDef ids={ids} color="#3A4450" o={0.5} />
      </defs>

      {/* 뒤 — 벽 · 유리 칸막이 너머 서가 */}
      <rect width={400} height={300} fill={ids.url('wall')} />
      <path d="M70 10H400V146H70Z" fill={T.glass} />
      <g opacity={0.55}>
        {[34, 70, 106].map((y) => (
          <g key={y}>
            <path d={`M70 ${y + 22}H400`} stroke={T.shelf} strokeWidth={2} />
            {Array.from({ length: 40 }, (_, i) => {
              const h = 14 + ((i * 7) % 6);
              return <rect key={i} x={74 + i * 8.2} y={y + 22 - h} width={5.6} height={h} fill={['#9EAAB4', '#B5A898', '#8FA2A0', '#B9B2BE'][i % 4]} />;
            })}
          </g>
        ))}
      </g>
      {/* 유리의 젖빛 띠 · 반사 · 칸막이 틀 */}
      <path d="M70 62H400V74H70Z" fill="#F2F6F7" opacity={0.85} />
      <path d="M120 10L160 10L110 146H70Z" fill="#FFFFFF" opacity={0.18} />
      <path d="M70 10H400" stroke="#9AA6AC" strokeWidth={3} />
      <path d="M70 10V146M236 10V146" stroke="#9AA6AC" strokeWidth={2.4} />
      {/* 왼쪽 창 — 흰 낮빛 */}
      <path d="M0 0H66V146H0Z" fill="#C9D3D8" />
      <path d="M6 8H60V140H6Z" fill={T.window} />
      <path d="M33 8V140M6 74H60" stroke="#C9D3D8" strokeWidth={2} />
      <Glow ids={ids} name="day" cx={40} cy={90} rx={120} ry={90} o={0.8} />

      {/* 가운데 — 책상 건너편 빈 의자 둘 · 오른쪽 옆 빈 의자 */}
      <ChairBack x={98} y={96} />
      <ChairBack x={302} y={96} tilt={4} />
      <ChairBack x={372} y={120} s={1.25} tilt={-14} />

      {/* 책상 */}
      <path d="M-10 146H410V300H-10Z" fill={ids.url('desk')} />
      <path d="M-10 146H410" stroke="#F0E4CE" strokeWidth={1.4} />
      {/* 창에서 책상 위로 눕는 낮빛 */}
      <path d="M0 150L120 150L60 300H0Z" fill="#FFFFFF" opacity={0.22} />

      {/* 왼쪽 — 쌓인 프린트(조금씩 어긋남) + 집게 */}
      <g>
        <path d="M42 214L108 206L116 246L48 254Z" fill="#8A7860" opacity={0.25} />
        {[0, 1, 2, 3, 4].map((i) => (
          <path key={i} d={`M${40 + i * 1.4} ${206 - i * 3}L${104 + i * 0.8} ${198 - i * 3.4}L${112 + i * 0.6} ${240 - i * 3.2}L${46 + i * 1.2} ${248 - i * 3}Z`} fill={i % 2 ? P.paperShade : P.paper} />
        ))}
        <Lines x={56} y={198} w={44} rows={6} gap={5} c="#9A9488" th={1.2} />
        <path d="M70 186l10 -1.4v6l-10 1.4z" fill="#2E3440" />
        <path d="M72 185.6v-4h6v3.4" stroke="#8A929C" strokeWidth={0.9} fill="none" />
      </g>

      {/* 오른쪽 — 식은 커피(김 없음) · 컵 자국 */}
      <ellipse cx={320} cy={232} rx={12} ry={3.4} fill="none" stroke="#9A7A56" strokeWidth={1} opacity={0.45} />
      <g>
        <ellipse cx={296} cy={224} rx={14} ry={3.6} fill="#7A6448" opacity={0.3} />
        <path d="M284 188L286 222Q296 226 306 222L308 188Z" fill="#F6F1E8" />
        <path d="M285.4 200L306.6 200L306 214L286 214Z" fill="#A87A4E" />
        <path d="M300 188L308 188L306 222Q303 224 300 224Z" fill="#000" opacity={0.08} />
        <path d="M282 184h28l-1 5h-26z" fill="#E6E2DA" />
        <path d="M284 182h24v2h-24z" fill="#FFFFFF" />
        <path d="M300 182.6h4" stroke="#8A8680" strokeWidth={1} />
      </g>

      {/* 노트북 — 화면 빛이 책상에 */}
      <Glow ids={ids} name="screen" cx={200} cy={190} rx={150} ry={50} o={0.55} className="oap-art-flicker" />
      <path d="M120 156H280L298 210H102Z" fill={T.laptop} />
      <path d="M102 210H298V214H102Z" fill={T.laptopDark} />
      <path d="M134 162H266L272 190H128Z" fill={T.key} opacity={0.55} />
      <g stroke={T.laptop} strokeWidth={0.8}>
        <path d="M133 169H267M131 176H269M130 183H270" />
        {Array.from({ length: 13 }, (_, i) => (
          <path key={i} d={`M${136 + i * 10} 162L${131 + i * 10.6} 190`} />
        ))}
      </g>
      <path d="M178 194H222L224 207H176Z" fill="#AEB4BC" />
      {/* 화면 뚜껑 */}
      <path d={`M${sx - 6} ${sy - 6}H${sx + sw + 6}V${sy + sh + 4}H${sx - 6}Z`} fill="#3A4048" />
      <path d={`M${sx - 6} ${sy + sh + 4}H${sx + sw + 6}V${sy + sh + 6}H${sx - 6}Z`} fill={T.laptopDark} />
      <g className="oap-art-flicker">
        <rect x={sx} y={sy} width={sw} height={sh} fill={T.screen} />
        {/* 대화방 머리 */}
        <rect x={sx} y={sy} width={sw} height={13} fill="#DDE6EF" />
        <path d={`M${sx + 5} ${sy + 6.5}l3 -3M${sx + 5} ${sy + 6.5}l3 3`} stroke="#5A6878" strokeWidth={1.1} strokeLinecap="round" />
        <Label x={sx + 13} y={sy + 9} size={6} c="#2E3A48" anchor="start" weight={800}>
          조별과제 4
        </Label>
        <path d={`M${sx + sw - 8} ${sy + 4}v0.2M${sx + sw - 8} ${sy + 6.5}v0.2M${sx + sw - 8} ${sy + 9}v0.2`} stroke="#5A6878" strokeWidth={1.4} strokeLinecap="round" />
        {/* 날짜 구분선 */}
        <path d={`M${sx + 14} ${sy + 20}h40M${sx + sw - 54} ${sy + 20}h40`} stroke="#C9D2DC" strokeWidth={0.6} />
        <rect x={sx + 56} y={sy + 17.6} width={20} height={5} rx={2.5} fill="#DDE4EC" />
        {/* 왼쪽 — 아무도 없음. 오른쪽 — 내 말풍선만 */}
        <MyBubble rx={R} y={sy + 27} w={56} />
        <MyBubble rx={R} y={sy + 38} w={70} h={11} file />
        <MyBubble rx={R} y={sy + 51} w={70} h={11} file />
        <MyBubble rx={R} y={sy + 64} w={44} />
        <MyBubble rx={R} y={sy + 75} w={70} h={11} file />
        <MyBubble rx={R} y={sy + 88} w={62} />
        <MyBubble rx={R} y={sy + 99} w={30} />
        {/* 입력창 + 커서 */}
        <rect x={sx} y={sy + sh - 13} width={sw} height={13} fill="#FFFFFF" />
        <path d={`M${sx} ${sy + sh - 13}h${sw}`} stroke="#D3DAE2" strokeWidth={0.6} />
        <rect x={sx + 6} y={sy + sh - 10} width={sw - 26} height={7} rx={3.5} fill="#F0F3F6" />
        <path className="oap-art-blink" d={`M${sx + 10} ${sy + sh - 9}v5`} stroke="#2E3A48" strokeWidth={0.9} />
        <rect x={sx + sw - 17} y={sy + sh - 10} width={12} height={7} rx={2} fill="#9DB8D6" />
      </g>
      {/* 화면 반사 */}
      <path d={`M${sx} ${sy}L${sx + 30} ${sy}L${sx} ${sy + 40}Z`} fill="#FFFFFF" opacity={0.14} />

      {/* 앞 — 소매 · 두 손 */}
      {/* 왼팔 소매 — 화면 아래 왼쪽 모서리에서 손목까지(가까울수록 굵게), 접힌 주름 */}
      <path d="M80 300Q112 250 146 216Q156 206 170 212L180 224Q150 260 134 300Z" fill={ids.url('sleeveL')} />
      <path d="M102 290q20 -10 36 -6M118 262q16 -8 30 -4M134 240q12 -6 24 -2" stroke={DE.hoodieShade} strokeWidth={1.4} fill="none" strokeLinecap="round" />
      <path d="M80 300Q112 250 146 216" stroke={DE.hoodieDeep} strokeWidth={1.2} fill="none" opacity={0.6} />
      {/* 오른팔 소매 */}
      <path d="M320 300Q288 250 254 216Q244 206 230 212L220 224Q250 260 266 300Z" fill={ids.url('sleeveR')} />
      <path d="M298 290q-20 -10 -36 -6M282 262q-16 -8 -30 -4M266 240q-12 -6 -24 -2" stroke={DE.hoodieShade} strokeWidth={1.4} fill="none" strokeLinecap="round" />
      <path d="M320 300Q288 250 254 216" stroke={DE.hoodieDeep} strokeWidth={1.2} fill="none" opacity={0.6} />
      {/* 두 손 — 손끝이 안쪽(가운데 키)으로 모임 */}
      <TypingHand x={168} y={190} side={-1} s={1.15} rot={14} />
      <TypingHand x={232} y={190} side={1} s={1.15} rot={14} />
      {/* 소매 끝 고무단(손목을 덮음) */}
      <path d="M146 222Q158 210 174 216L178 226Q164 220 152 232Z" fill={DE.hoodieShade} />
      <path d="M148 220Q159 211 173 216" stroke={DE.hoodieLit} strokeWidth={1.2} fill="none" />
      <path d="M254 222Q242 210 226 216L222 226Q236 220 248 232Z" fill={DE.hoodieShade} />
      <path d="M252 220Q241 211 227 216" stroke={DE.hoodieLit} strokeWidth={1.2} fill="none" />

      <Vignette ids={ids} />
    </>
  );
}
