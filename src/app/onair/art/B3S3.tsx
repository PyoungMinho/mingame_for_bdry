/**
 * b3-s03 12:30 — 식당 홀, 점심. 한낮 식당의 따뜻한 조명(위의 펜던트 등 + 뒤 주방 창구의 밝은 빛).
 * 구도: 뒤 = 주방 창구(밝은 불빛, 레일에 걸린 주문표)·메뉴판 벽·펜던트 등,
 * 가운데 = 길게 붙인 테이블 — 건너편 여섯은 주방 빛을 등진 역광 실루엣(고개 숙임·옆 사람 쪽 옆 뒤통수·국자·젓가락·기댐),
 * 테이블 위 김 오르는 냄비 넷, 이쪽에 등 여섯(머리 모양·어깨 높이·기울기가 제각각, 얼굴 없음),
 * 앞(크게) = 왼손에 든 주문서 — 종이가 길게 늘어져 아래로 말리고, 오른손 펜이 아직 쓰는 중(회색 후드 소매).
 * 빛은 위에서 아래로, 그림자는 아래로 짧게. 움직임: 냄비 김, 주방 불빛 떨림.
 */
import { P, useArtIds } from './palette';
import { HS, T3 } from './palette.b3';
import { Glow, GlowDef, Lines, Steam, VGrad, Vignette, VignetteDef } from './parts';

const T = T3.s3;

type FarPose = 'bow' | 'turnL' | 'turnR' | 'ladle' | 'chop' | 'lean';

/**
 * 건너편 손님 — 주방 창구 빛을 등진 역광 실루엣(대비를 낮춰 뒤로 물러남). 얼굴은 그리지 않는다.
 * bow = 냄비 쪽으로 고개 숙임(정수리), turnL/R = 옆 사람 쪽으로 돌린 옆 뒤통수, ladle = 국자 든 팔, chop = 젓가락 든 팔, lean = 옆으로 기댐.
 */
function FarGuest({ x, y, pose, tone, hair = '#4A3830', s = 1 }: { x: number; y: number; pose: FarPose; tone: string; hair?: string; s?: number }) {
  const rim = '#FFF0C8';
  const lean = pose === 'lean' ? -10 : pose === 'turnL' ? -4 : pose === 'turnR' ? 4 : 0;
  const head =
    pose === 'bow' ? { cx: 0, cy: 10, rx: 9.6, ry: 8 } : pose === 'turnL' ? { cx: -2, cy: 3, rx: 8.6, ry: 9.4 } : pose === 'turnR' ? { cx: 2, cy: 3, rx: 8.6, ry: 9.4 } : { cx: 0, cy: 4, rx: 9.2, ry: 9.2 };
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g transform={`rotate(${lean} 0 30)`}>
        {/* 어깨·몸 */}
        <path d={pose === 'bow' ? 'M-18 32Q-18 16 -6 14Q0 18 6 14Q18 16 18 32Z' : 'M-17 32Q-17 14 0 12Q17 14 17 32Z'} fill={tone} />
        {/* 팔 */}
        {pose === 'ladle' && (
          <g>
            <path d="M10 16Q22 18 28 30L22 34Q16 26 8 24Z" fill={tone} />
            <path d="M26 30L40 44" stroke="#6A5A50" strokeWidth={1.6} strokeLinecap="round" />
            <ellipse cx={41} cy={45} rx={3.4} ry={1.6} fill="#6A5A50" />
            <path d="M10 16Q22 18 28 30" stroke={rim} strokeWidth={1.2} fill="none" opacity={0.7} />
          </g>
        )}
        {pose === 'chop' && (
          <g>
            <path d="M-10 18Q-20 18 -22 28L-16 32Q-12 24 -6 24Z" fill={tone} />
            <path d="M-21 27L-12 42M-19 26L-9 40" stroke="#C9B48E" strokeWidth={1} strokeLinecap="round" />
          </g>
        )}
        {/* 머리 */}
        <ellipse cx={head.cx} cy={head.cy} rx={head.rx} ry={head.ry} fill={hair} />
        {pose === 'turnL' && <path d="M5 -2q6 2 6 9q-3 2 -6 0z" fill={hair} />}
        {pose === 'turnR' && <path d="M-5 -2q-6 2 -6 9q3 2 6 0z" fill={hair} />}
        {pose === 'lean' && <circle cx={6} cy={-5} r={4} fill={hair} />}
        {/* 역광 테두리(머리 위·어깨 위) */}
        <path d={`M${head.cx - head.rx * 0.8} ${head.cy - head.ry * 0.5}Q${head.cx} ${head.cy - head.ry * 1.3} ${head.cx + head.rx * 0.8} ${head.cy - head.ry * 0.5}`} stroke={rim} strokeWidth={1.4} fill="none" opacity={0.85} />
        <path d={pose === 'bow' ? 'M-16 20Q-12 15 -6 14M6 14Q12 15 16 20' : 'M-15 20Q-10 14 -4 13M4 13Q10 14 15 20'} stroke={rim} strokeWidth={1.2} fill="none" opacity={0.6} />
      </g>
    </g>
  );
}

type Hair = 'short' | 'bun' | 'tail' | 'cap' | 'long';

/** 이쪽 손님 — 등과 뒤통수. 펜던트 불빛을 등져 어둡고, 어깨·머리 위에만 빛 테두리. 머리 모양·어깨 높이·기울기를 달리한다 */
function NearGuest({ x, y, hair, cloth, s = 1, lean = 0, style = 'short', w = 1, hood }: { x: number; y: number; hair: string; cloth: string; s?: number; lean?: number; style?: Hair; w?: number; hood?: boolean }) {
  const body = `M${-34 * w} 90Q${-34 * w} 30 ${-22 * w} 22Q${-12 * w} 15 0 15Q${12 * w} 15 ${22 * w} 22Q${34 * w} 30 ${34 * w} 90Z`;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g transform={`rotate(${lean} 0 80)`}>
        <path d={body} fill={cloth} />
        <path d={body} fill="#2A1A12" opacity={0.3} />
        <path d={`M${-26 * w} 26Q${-12 * w} 15 0 15Q${12 * w} 15 ${26 * w} 26`} stroke="#FFD9A0" strokeWidth={1.6} fill="none" opacity={0.6} />
        {hood ? (
          <path d="M-14 18Q0 10 14 18Q14 30 0 32Q-14 30 -14 18Z" fill={cloth} stroke="#2A1A12" strokeOpacity={0.25} />
        ) : (
          <path d="M0 22V90" stroke="#000" strokeWidth={1} opacity={0.12} />
        )}
        {style !== 'long' && <path d="M-5 12h10v6h-10z" fill="#B9805D" opacity={0.7} />}
        {/* 머리 */}
        {style === 'long' ? (
          <path d="M-12 0Q-12 -13 0 -13Q12 -13 12 0L14 24Q0 28 -14 24Z" fill={hair} />
        ) : (
          <ellipse cx={0} cy={0} rx={12} ry={13} fill={hair} />
        )}
        {style === 'bun' && <circle cx={0} cy={-15} r={6} fill={hair} />}
        {style === 'tail' && <path d="M-3 4Q-4 16 -1 22Q3 16 3 4Z" fill={hair} />}
        {style === 'cap' && (
          <g>
            <path d="M-13 -1Q-13 -15 0 -15Q13 -15 13 -1Z" fill="#3E5A7A" />
            <path d="M-13 -1H13" stroke="#2A3E56" strokeWidth={2} />
          </g>
        )}
        <path d={style === 'bun' ? 'M-5 -19q5 -4 10 0' : 'M-9 -8q9 -7 18 0'} stroke="#FFE2A8" strokeWidth={1.6} fill="none" opacity={0.7} />
      </g>
    </g>
  );
}

/** 테이블 위 냄비(김은 따로) */
function Pot({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <g>
      <ellipse cx={x} cy={y + r * 0.5} rx={r * 1.1} ry={r * 0.32} fill="#6E4A2C" opacity={0.4} />
      <path d={`M${x - r} ${y - r * 0.1}Q${x - r} ${y + r * 0.45} ${x} ${y + r * 0.45}Q${x + r} ${y + r * 0.45} ${x + r} ${y - r * 0.1}Z`} fill="#3A3030" />
      <ellipse cx={x} cy={y - r * 0.1} rx={r} ry={r * 0.3} fill="#5A4A46" />
      <ellipse cx={x} cy={y - r * 0.08} rx={r * 0.84} ry={r * 0.22} fill="#C8462C" />
      <path d={`M${x - r * 0.4} ${y - r * 0.14}h${r * 0.2}M${x + r * 0.2} ${y - r * 0.04}h${r * 0.2}`} stroke="#FBF0DA" strokeWidth={r * 0.12} strokeLinecap="round" />
      <path d={`M${x - r * 1.25} ${y - r * 0.05}h${r * 0.25}M${x + r} ${y - r * 0.05}h${r * 0.25}`} stroke="#2A2222" strokeWidth={r * 0.14} strokeLinecap="round" />
    </g>
  );
}

export function B3S3Art() {
  const ids = useArtIds('b3s3');
  const tickets = [212, 232, 254, 276, 300, 322];
  return (
    <>
      <defs>
        <VGrad ids={ids} name="wall" stops={[[0, T.wall], [1, T.wallLow]]} />
        <VGrad ids={ids} name="table" stops={[[0, T.woodLit], [1, T.wood]]} />
        <GlowDef ids={ids} name="kitchen" color={T.kitchen} core={0.95} mid={0.45} />
        <GlowDef ids={ids} name="lamp" color={T.lamp} core={0.75} mid={0.28} />
        <VGrad ids={ids} name="paper" stops={[[0, P.paper], [0.8, '#F3ECDD'], [1, '#D9CDB8']]} />
        <VignetteDef ids={ids} color="#5A3A22" o={0.45} />
      </defs>

      {/* 뒤 — 벽 · 메뉴판 */}
      <rect width={400} height={300} fill={ids.url('wall')} />
      <path d="M0 112H400V300H0Z" fill="#C99A68" />
      <g>
        {[24, 72, 120].map((x) => (
          <g key={x}>
            <rect x={x} y={24} width={40} height={30} rx={2} fill="#7A5236" />
            <rect x={x + 3} y={27} width={34} height={24} rx={1} fill="#F6E6C6" />
            <Lines x={x + 7} y={33} w={22} rows={4} gap={4.6} c="#8A6440" th={1.4} />
          </g>
        ))}
      </g>

      {/* 주방 창구 — 밝은 불빛, 레일의 주문표 */}
      <path d="M196 20H366V100H196Z" fill="#8A5E3C" />
      <rect x={202} y={30} width={158} height={66} fill="#FFF3D4" />
      <Glow ids={ids} name="kitchen" cx={281} cy={64} rx={110} ry={56} className="oap-art-flicker" />
      {/* 주방 안 — 후드 · 냄비 실루엣 */}
      <path d="M232 30h70l-8 14h-54z" fill="#C9B79A" opacity={0.7} />
      <path d="M224 80q0 -12 16 -12q16 0 16 12zM300 82q0 -10 12 -10q12 0 12 10z" fill="#B49A7C" opacity={0.8} />
      <Steam x={240} y={66} s={0.8} c="#FFFFFF" o={0.6} />
      <path d="M196 96H366V104H196Z" fill="#6E4A30" />
      <path d="M196 96H366" stroke="#E6C08A" strokeWidth={1} />
      {/* 레일 · 주문표 */}
      <path d="M204 24H358" stroke="#B9B4AC" strokeWidth={2.4} />
      {tickets.map((x, i) => (
        <g key={x} transform={`rotate(${(i % 3) - 1} ${x} 24)`}>
          <rect x={x - 7} y={24} width={14} height={i % 2 ? 22 : 18} fill="#FFFDF6" />
          <Lines x={x - 4} y={30} w={8} rows={i % 2 ? 4 : 3} gap={3.6} c="#9A8A70" th={1} />
        </g>
      ))}

      {/* 펜던트 등 */}
      {[96, 196].map((x) => (
        <g key={x}>
          <path d={`M${x} 0v52`} stroke="#4A3424" strokeWidth={1.2} />
          <path d={`M${x - 14} 64q14 -18 28 0z`} fill="#3A2A20" />
          <ellipse cx={x} cy={64} rx={10} ry={2.4} fill="#FFF0C8" />
          <Glow ids={ids} name="lamp" cx={x} cy={86} rx={70} ry={50} o={0.8} />
        </g>
      ))}

      {/* 가운데 — 건너편 손님 여섯(주방 창구 빛을 등진 역광, 자세가 제각각) */}
      <FarGuest x={58} y={104} pose="turnR" tone="#9A7A68" hair="#7A6052" />
      <FarGuest x={100} y={102} pose="ladle" tone="#A47A6A" hair="#6E5648" />
      <FarGuest x={146} y={104} pose="bow" tone="#8E7C6A" hair="#72604F" />
      <FarGuest x={186} y={101} pose="lean" tone="#A88E78" hair="#8A7670" />
      <FarGuest x={228} y={104} pose="chop" tone="#8A7666" hair="#6E5648" />
      <FarGuest x={270} y={103} pose="turnL" tone="#9C7E74" hair="#7A6052" />
      {/* 창구 빛이 사람들 사이로 번져 대비를 낮춤 */}
      <Glow ids={ids} name="kitchen" cx={240} cy={112} rx={150} ry={22} o={0.35} />

      {/* 길게 붙인 테이블 */}
      <path d="M0 132H400V170H0Z" fill={ids.url('table')} />
      <path d="M0 132H400" stroke="#F2C890" strokeWidth={1.4} />
      <path d="M0 168H400V174H0Z" fill="#7A522E" />
      <path d="M134 132v38M268 132v38" stroke="#8E6038" strokeWidth={1.2} opacity={0.7} />
      {/* 반찬 접시 · 컵 */}
      <g>
        {[30, 128, 208, 286, 360].map((x, i) => (
          <g key={x}>
            <ellipse cx={x} cy={160} rx={9} ry={3.2} fill="#F4EFE6" />
            <ellipse cx={x} cy={159.6} rx={5} ry={1.8} fill={i % 2 ? '#C8452E' : '#6E9A4A'} />
          </g>
        ))}
        {[66, 172, 250, 330].map((x) => (
          <path key={x} d={`M${x - 4} 158l-1 -10h10l-1 10z`} fill="#D6DCE2" />
        ))}
      </g>
      {/* 냄비 넷 + 김 */}
      <Pot x={46} y={146} r={17} />
      <Pot x={146} y={146} r={18} />
      <Pot x={240} y={146} r={18} />
      <Pot x={336} y={146} r={17} />
      <Steam x={42} y={138} s={1.1} c="#FFFFFF" o={0.65} />
      <Steam x={146} y={137} s={1.3} c="#FFFFFF" o={0.7} />
      <Steam x={240} y={137} s={1.2} c="#FFFFFF" o={0.65} />
      <Steam x={338} y={138} s={1.1} c="#FFFFFF" o={0.55} />

      {/* 이쪽 손님 여섯(등) — 머리 모양·어깨 높이·기울기를 달리 */}
      <NearGuest x={26} y={198} hair="#2A2630" cloth="#3E4A5E" lean={-6} style="cap" />
      <NearGuest x={88} y={204} hair="#5A4636" cloth="#A8784A" s={0.92} style="long" w={0.9} />
      <NearGuest x={150} y={194} hair="#2E2A33" cloth="#7A8A6E" lean={8} w={1.08} hood />
      <NearGuest x={212} y={202} hair="#3A3036" cloth="#9A4A44" s={0.94} style="bun" w={0.92} />
      <NearGuest x={276} y={196} hair="#8E8A94" cloth="#5A6680" lean={-4} />
      <NearGuest x={340} y={200} hair="#2A2630" cloth="#C9B48E" s={0.96} style="tail" lean={5} />

      {/* 앞 — 주문서(길게 늘어져 아래로 말림) + 두 손 */}
      <g transform="translate(-24 0)">
      <g transform="rotate(6 300 150)">
        <path d="M270 148l-6 152h40l14 -152z" fill="#5A3A22" opacity={0.25} />
        {/* 받침 */}
        <rect x={262} y={112} width={70} height={52} rx={3} fill="#3A4A6A" />
        {/* 종이 — 받침 위에서 아래로 길게 */}
        <path d="M266 116H328V262H266Z" fill={ids.url('paper')} />
        {/* 끝이 앞으로 말린 두루마리 */}
        <rect x={262} y={258} width={70} height={16} rx={8} fill="#E8DDC8" />
        <rect x={262} y={258} width={70} height={6} rx={3} fill="#FBF6EA" />
        <ellipse cx={329} cy={266} rx={4} ry={8} fill="#CDBFA6" />
        <ellipse cx={329} cy={266} rx={2} ry={4} fill="#E8DDC8" />
        <path d="M262 272h68" stroke="#B9AA92" strokeWidth={1} />
        <Lines x={272} y={126} w={48} rows={12} gap={9.6} c="#6A6458" th={1.6} />
        <path d="M272 124h4v4h-4zM272 133.6h4v4h-4zM272 143.2h4v4h-4z" fill="none" stroke="#6A6458" strokeWidth={0.8} />
        <path d="M266 116H328" stroke="#FFFFFF" strokeWidth={1.4} />
        <path d="M262 112h70v6h-70z" fill="#B8BFC9" />
        <path d="M290 110h14v4h-14z" fill="#8E96A2" />
      </g>
      {/* 왼손 — 받침 왼쪽을 쥠(회색 후드 소매) */}
      <g>
        <path d="M206 300L226 196Q236 178 252 182L266 196L250 300Z" fill={HS.hoodie} />
        <path d="M226 196Q236 178 252 182" stroke={HS.hoodieLit} strokeWidth={1.6} fill="none" />
        <path d="M252 168q10 -4 18 2l2 30q-4 8 -14 6q-10 -4 -12 -14z" fill={P.skin} />
        <path d="M264 172q8 2 10 8q0 4 -4 4" fill={P.skin} />
        <path d="M262 178l8 0M262 186l8 0M262 194l7 0" stroke={P.skinShade} strokeWidth={1} />
        <path d="M252 170q8 -6 16 -2" stroke="#FFFFFF" strokeWidth={1} fill="none" opacity={0.6} />
      </g>
      {/* 오른손 — 펜 */}
      <g>
        <path d="M400 300V214Q376 206 352 216L332 238L350 300Z" fill={HS.hoodie} />
        <path d="M352 216Q376 206 400 214" stroke={HS.hoodieLit} strokeWidth={1.6} fill="none" />
        <path d="M336 214q-12 4 -10 16q4 10 16 8q10 -2 12 -12q0 -12 -18 -12z" fill={P.skin} />
        <path d="M296 238L334 214" stroke="#1E2A44" strokeWidth={3.4} strokeLinecap="round" />
        <path d="M296 238l-4 2.4" stroke="#1B1F2B" strokeWidth={1.6} strokeLinecap="round" />
        <path d="M326 220q4 -2 8 0q2 4 -2 6" fill={P.skin} />
        <path d="M330 216q6 -2 10 2" stroke={P.skinShade} strokeWidth={1.2} fill="none" />
      </g>
      </g>

      <Vignette ids={ids} />
    </>
  );
}
