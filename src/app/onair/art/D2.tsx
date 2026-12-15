/**
 * d2 08:59 — 버스 안에서 본 앞유리. 아침의 푸른 흰빛과 줄지어 선 빨간 브레이크등.
 * 구도: 뒤 = 앞유리 너머 하늘·옅은 빌딩·소실점으로 모이는 세 차로의 차들, 가운데 = 어두운 버스 안 틀·운전석 계기판·
 * 위의 전광판 시계 08:59·손잡이 끈, 앞 = 앞좌석 손잡이를 쥔 김대리의 손(손등)과 소매.
 * 움직임: 브레이크등 맥박, 손잡이 끈 흔들림.
 */
import { P, TIME, useArtIds, type ArtIds } from './palette';
import { Glow, GlowDef, Label, VGrad, Vignette, VignetteDef } from './parts';

const T = TIME.d2;

function CarRear({ ids, cx, y, s, body }: { ids: ArtIds; cx: number; y: number; s: number; body: string }) {
  return (
    <g>
      <g transform={`translate(${cx} ${y}) scale(${s})`}>
        <path d="M-30 0V-14q0 -4 4 -6l6 -10q2 -3 6 -3h28q4 0 6 3l6 10q4 2 4 6V0z" fill={body} />
        <path d="M-17 -21l4 -8h26l4 8z" fill="#8FA4BA" />
        <path d="M-15 -22l3 -6h8l-5 6z" fill="#FFFFFF" opacity={0.35} />
        <rect x={-30} y={-5} width={60} height={5} rx={1.5} fill="#2A2F3A" />
        <rect x={-7} y={-10} width={14} height={5} rx={0.8} fill="#ECEBE3" />
        <rect x={-28} y={-15} width={10} height={4} rx={1} fill={T.brake} />
        <rect x={18} y={-15} width={10} height={4} rx={1} fill={T.brake} />
        <rect x={-26} y={0} width={8} height={3} fill="#1A1D24" />
        <rect x={18} y={0} width={8} height={3} fill="#1A1D24" />
      </g>
      <g className="oap-art-pulse">
        <Glow ids={ids} name="brake" cx={cx - 23 * s} cy={y - 13 * s} rx={16 * s} ry={10 * s} />
        <Glow ids={ids} name="brake" cx={cx + 23 * s} cy={y - 13 * s} rx={16 * s} ry={10 * s} />
      </g>
    </g>
  );
}

const lane = (xb: number, y: number) => 200 + (xb - 200) * ((y - 120) / 80);
const ROWS: [number, number][] = [
  [133, 0.2],
  [145, 0.36],
  [163, 0.62],
  [192, 1.15],
];
const BODIES = ['#5E6878', '#E9ECEF', '#3A4A66', '#B8BEC6', '#7A2E34', '#2E3440', '#C9CED6', '#4C5A70', '#DADDE2', '#6A7486', '#F2F2F0', '#38404E'];

export function D2Art() {
  const ids = useArtIds('d2');
  return (
    <>
      <defs>
        <VGrad ids={ids} name="sky" stops={[[0, T.skyTop], [1, T.skyBot]]} />
        <VGrad ids={ids} name="road" stops={[[0, '#B4BCC6'], [1, T.road]]} />
        <GlowDef ids={ids} name="brake" color={T.brake} core={0.75} mid={0.3} />
        <GlowDef ids={ids} name="led" color="#FF6A3D" core={0.6} mid={0.2} />
        <GlowDef ids={ids} name="day" color="#F4F8FF" core={0.6} mid={0.2} />
        <VGrad ids={ids} name="cabin" stops={[[0, '#1A202C'], [0.5, T.cabin], [1, '#161B26']]} />
        <clipPath id={ids.id('win')}>
          <rect x={24} y={44} width={352} height={150} rx={14} />
        </clipPath>
        <VignetteDef ids={ids} color="#0A0E16" o={0.6} />
      </defs>

      {/* 원경 — 앞유리 너머 */}
      <g clipPath={ids.url('win')}>
        <rect x={0} y={40} width={400} height={160} fill={ids.url('sky')} />
        <path d="M24 122V84h22v-12h16v12h20V96h18V70h24v52zM270 122V76h20v-8h22v18h18V60h26v24h20v38z" fill={T.far} />
        <path d="M150 122V102h16v-6h18v26zM218 122V98h14v6h18v18z" fill="#C6D4E2" />
        <path d="M24 122V84h22v38z" fill="#FFFFFF" opacity={0.2} />
        <path d="M0 200L186 120H214L400 200Z" fill={ids.url('road')} />
        <path d="M195.3 120L133 200M204.7 120L267 200" stroke="#F2F2EC" strokeWidth={1.6} strokeDasharray="7 7" opacity={0.85} />
        <path d="M188 120L30 200M212 120L370 200" stroke="#E2E4E0" strokeWidth={1.2} opacity={0.7} />
        {ROWS.map(([y, s], r) =>
          [62, 200, 338].map((xb, i) => <CarRear key={`${r}${i}`} ids={ids} cx={lane(xb, y)} y={y} s={s} body={BODIES[r * 3 + i]} />),
        )}
        <Glow ids={ids} name="day" cx={200} cy={80} rx={200} ry={60} o={0.6} />
        {/* 유리 반사 */}
        <path d="M40 46L110 46L60 192H24V120Z" fill="#FFFFFF" opacity={0.07} />
        <path d="M290 46h20L262 192h-14z" fill="#FFFFFF" opacity={0.06} />
      </g>

      {/* 가운데 — 버스 안 틀 */}
      <path fillRule="evenodd" d="M0 0H400V300H0Z M38 44H362Q376 44 376 58V180Q376 194 362 194H38Q24 194 24 180V58Q24 44 38 44Z" fill={ids.url('cabin')} />
      <rect x={24} y={44} width={352} height={150} rx={14} fill="none" stroke="#B8CCE0" strokeWidth={1.4} opacity={0.45} />
      {/* 전광판 시계 */}
      <rect x={146} y={8} width={108} height={30} rx={3} fill="#07090D" />
      <Glow ids={ids} name="led" cx={200} cy={23} rx={56} ry={18} />
      <Label x={200} y={30.5} size={20} c="#FF7445" mono weight={800} spacing={1}>
        08:59
      </Label>
      {/* 손잡이 끈(천장 레일에서) */}
      <path d="M0 5H400" stroke="#3A4456" strokeWidth={4} />
      {[78, 124, 276, 322].map((x, i) => (
        <g key={x} transform={`translate(${x} 5)`}>
          <g className={i % 2 ? 'oap-art-leaf oap-art-d2' : 'oap-art-leaf'}>
            <path d="M-2 0h4v30h-4z" fill="#5A6478" />
            <path d="M0 30l-9 16h18z" fill="none" stroke="#E8ECF2" strokeWidth={3.4} strokeLinejoin="round" />
          </g>
        </g>
      ))}
      {/* 계기판 + 운전대(왼쪽) */}
      <path d="M24 192H376L396 224H4Z" fill="#1A1F2B" />
      <path d="M24 192H376" stroke="#9FB4CC" strokeWidth={1.2} opacity={0.6} />
      <ellipse cx={74} cy={214} rx={40} ry={12} fill="none" stroke="#0E1118" strokeWidth={6} />
      <path d="M40 210q34 -10 68 0" stroke="#6C7C94" strokeWidth={1.2} fill="none" opacity={0.6} />
      {/* 세로 봉(오른쪽) */}
      <rect x={346} y={0} width={8} height={300} fill="#D9A93E" />
      <rect x={347.5} y={0} width={2} height={300} fill="#FFE6A0" opacity={0.8} />

      {/* 앞 — 앞좌석 등받이 · 손잡이 · 손 */}
      <path d="M92 300V246q0 -16 16 -16h184q16 0 16 16V300Z" fill="#33507E" />
      <path d="M100 240q0 -6 8 -6h184q8 0 8 6" stroke="#7C9CC8" strokeWidth={2} fill="none" opacity={0.7} />
      <path d="M92 262h216" stroke="#2A4268" strokeWidth={2} />
      <path d="M150 234q0 -18 18 -18h64q18 0 18 18" stroke="#AEB8C6" strokeWidth={6} fill="none" strokeLinecap="round" />
      <path d="M152 230q0 -12 16 -12h64" stroke="#FFFFFF" strokeWidth={1.4} fill="none" opacity={0.6} />
      {/* 소매 */}
      <path d="M238 240L258 222L344 300H262Z" fill="#2A3246" />
      <path d="M238 240L258 222L264 228L244 246Z" fill="#E4E8EE" />
      {/* 손등(바를 쥠) */}
      <path d="M204 214c4 -8 22 -11 34 -5c8 4 13 12 11 20c-2 8 -12 12 -24 12c-12 0 -23 -6 -23 -14z" fill={P.skin} />
      <path d="M226 238c10 0 20 -4 23 -10c1 6 -2 10 -8 13c-6 2 -12 1 -15 -3z" fill={P.skinShade} />
      <path d="M210 214q5 -3 10 0M221 212q5 -3 10 0M232 213q5 -2 9 1" stroke={P.skinDeep} strokeWidth={1.1} fill="none" opacity={0.7} />
      <path d="M208 211c6 -6 22 -9 32 -4" stroke="#F2F6FF" strokeWidth={1.4} fill="none" opacity={0.8} strokeLinecap="round" />
      <path d="M206 224q3 5 8 2M216 226q3 5 8 2M226 226q3 5 8 2" fill={P.skinShade} stroke={P.skinDeep} strokeWidth={0.8} />
      <Vignette ids={ids} />
    </>
  );
}
