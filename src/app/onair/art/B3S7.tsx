/**
 * b3-s07 23:41 — 지하철역 계단을 옆 위에서 내려다본 구도. 역의 차가운 형광 흰빛(천장 등 줄 + 아래 승강장의 더 밝은 빛).
 * 구도: 뒤 = 타일 벽(노선 색 띠가 계단을 따라 내려감), 천장 형광등, 오른쪽 아래 승강장(밝은 빛, 승강장 문, 노란 점자블록),
 * 가운데 = 왼쪽 위에서 오른쪽 아래로 떨어지는 계단(단 윗면이 보임), 천장에 매달린 전광판 "막차 23:45",
 * 계단을 두 칸씩 뛰어 내려가는 뒷모습(오른쪽으로 몸을 기울임, 한 발은 공중, 롱패딩 자락과 목도리 끝이 뒤로 날림),
 * 앞 = 계단 옆면의 지그재그와 유리 난간·손잡이(사람 다리가 유리 너머로 비침).
 * 움직임: 전광판 깜빡임, 목도리 끝.
 */
import { useArtIds } from './palette';
import { HS, T3 } from './palette.b3';
import { Glow, GlowDef, Label, VGrad, Vignette, VignetteDef } from './parts';

const T = T3.s7;
const X0 = 52;
const Y0 = 124;
const N = 9;
const RUN = 27;
const RISE = 13;
const DX = 26;
const DY = -50;

export function B3S7Art() {
  const ids = useArtIds('b3s7');
  let treads = '';
  let risers = '';
  let nose = '';
  let profile = `M-20 ${Y0}H${X0}`;
  let back = `M-20 ${Y0 + DY}H${X0 + DX}`;
  for (let k = 0; k < N; k++) {
    const xs = X0 + k * RUN;
    const xe = xs + RUN;
    const yt = Y0 + (k + 1) * RISE;
    const yp = Y0 + k * RISE;
    treads += `M${xs} ${yt}H${xe}l${DX} ${DY}H${xs + DX}Z`;
    risers += `M${xs} ${yp}V${yt}l${DX} ${DY}V${yp + DY}Z`;
    nose += `M${xs} ${yt}H${xe}`;
    profile += `V${yt}H${xe}`;
    back += `V${yt + DY}H${xe + DX}`;
  }
  const XE = X0 + N * RUN;
  const YE = Y0 + N * RISE;
  profile += `H420V300H-20Z`;
  back += `H420`;
  return (
    <>
      <defs>
        <VGrad ids={ids} name="wall" stops={[[0, '#C4D0D6'], [1, T.tile]]} />
        <VGrad ids={ids} name="side" stops={[[0, '#8E9AA2'], [1, '#6A767E']]} />
        <GlowDef ids={ids} name="plat" color={T.light} core={1} mid={0.5} />
        <GlowDef ids={ids} name="amber" color="#FFB54C" core={0.55} mid={0.2} />
        <VGrad ids={ids} name="coat" x2="1" y2="0" stops={[[0, HS.coatShade], [0.55, HS.coat], [1, '#2E3C62']]} />
        <VignetteDef ids={ids} color="#2E3A46" o={0.5} />
      </defs>

      {/* 뒤 — 타일 벽 */}
      <rect width={400} height={300} fill={ids.url('wall')} />
      <g stroke={T.tileLine} strokeWidth={0.8} opacity={0.9}>
        {Array.from({ length: 12 }, (_, i) => (
          <path key={`v${i}`} d={`M${i * 36} 14V300`} />
        ))}
        {Array.from({ length: 9 }, (_, i) => (
          <path key={`h${i}`} d={`M0 ${30 + i * 30}H400`} />
        ))}
      </g>
      {/* 노선 색 띠 — 계단을 따라 내려가다 승강장에서 수평 */}
      <path d={`M-20 ${Y0 - 70}H${X0 + DX}L${XE + DX} ${YE - 70}H420v8H${XE + DX}L${X0 + DX} ${Y0 - 62}H-20Z`} fill="#3AA06A" />
      {/* 천장 · 형광등 */}
      <path d="M0 0H400V14H0Z" fill="#8E9AA4" />
      <path d="M30 14h90M170 14h90M300 14h90" stroke="#FFFFFF" strokeWidth={4} strokeLinecap="round" />
      <path d="M30 18h90M170 18h90M300 18h90" stroke="#E8F6FF" strokeWidth={6} opacity={0.3} />

      {/* 오른쪽 아래 승강장 — 밝은 빛 · 승강장 문 */}
      <path d={`M${XE + DX} ${YE + DY - 70}H420V${YE + DY}H${XE + DX}Z`} fill="#EEF4F6" />
      <path d={`M${XE + DX + 8} ${YE + DY - 60}h38v60h-38zM${XE + DX + 52} ${YE + DY - 60}h38v60h-38z`} fill="#CFE0E8" />
      <path d={`M${XE + DX + 27} ${YE + DY - 60}v60M${XE + DX + 71} ${YE + DY - 60}v60`} stroke="#8EA2AE" strokeWidth={1.2} />
      <path d={`M${XE + DX + 8} ${YE + DY - 60}h82`} stroke="#3AA06A" strokeWidth={3} />
      <Glow ids={ids} name="plat" cx={XE + 50} cy={YE - 30} rx={120} ry={70} />

      {/* 계단 — 윗면 · 챌면 · 모서리 */}
      <path d={`M-20 ${Y0}H${X0}l${DX} ${DY}H-20Z`} fill="#B9C4CA" />
      <path d={`M${XE} ${YE}H420V${YE + DY}H${XE + DX}Z`} fill="#D2DCE0" />
      <path d={treads} fill={T.stairLit} />
      <path d={risers} fill={T.stair} />
      <path d={nose} stroke="#F4F8FA" strokeWidth={1.6} />
      <path d={back} stroke="#8E9AA2" strokeWidth={1} fill="none" />
      {/* 점자블록(위·아래) */}
      <path d={`M${X0 - 12} ${Y0}l${DX} ${DY}h8l${-DX} ${-DY}z`} fill="#F2C230" />
      <path d={`M${XE + 6} ${YE}l${DX} ${DY}h9l${-DX} ${-DY}z`} fill="#F2C230" />

      <g transform="translate(-14 0)">
      {/* 천장 전광판 "막차 23:45" */}
      <path d="M232 14v14M318 14v14" stroke="#5A646C" strokeWidth={1.6} />
      <Glow ids={ids} name="amber" cx={276} cy={42} rx={70} ry={24} o={0.5} />
      <rect x={210} y={26} width={124} height={30} rx={3} fill={T.board} />
      <rect x={210} y={26} width={124} height={30} rx={3} fill="none" stroke="#3A4250" strokeWidth={1.4} />
      <g className="oap-art-pulse">
        <Label x={244} y={47} size={13} c="#FFB54C" weight={800}>
          막차
        </Label>
        <Label x={298} y={47.4} size={14} c="#FFB54C" weight={800} mono>
          23:45
        </Label>
      </g>

      </g>

      {/* 가운데 — 두 칸씩 뛰어 내려가는 뒷모습 */}
      <ellipse cx={222} cy={184} rx={16} ry={4} fill="#5E6A74" opacity={0.35} />
      <g transform="translate(200 170) rotate(12) scale(1.02)">
        {/* 뒤로 접힌 다리 · 밑창 */}
        <path d="M-9 -26h8l-6 12l-10 -2l5 -8z" fill={HS.pants} />
        <path d="M-15 -16l-4 10l7 2l4 -10z" fill={HS.pants} />
        <path d="M-22 -8q-3 6 2 9q7 2 9 -4l-2 -5z" fill={HS.shoe} />
        <ellipse cx={-16} cy={-1.6} rx={4.4} ry={2.8} fill="#C9CED6" transform="rotate(-24 -16 -1.6)" />
        {/* 앞으로 내딛는 다리 */}
        <path d="M1 -26h8l7 22l-7 3z" fill={HS.pants} />
        <ellipse cx={14} cy={-1.6} rx={6} ry={2.4} fill={HS.shoe} transform="rotate(20 14 -1.6)" />
        {/* 롱패딩 — 자락이 뒤(왼쪽)로 벌어짐 */}
        <path d="M-12 -76Q-18 -72 -18 -62L-28 -30Q-30 -22 -22 -21Q-8 -18 0 -21Q10 -19 20 -22Q24 -24 22 -30L18 -62Q18 -72 12 -76Q0 -80 -12 -76Z" fill={ids.url('coat')} />
        <path d="M-17.8 -60q18 3 36 0M-21 -48q20 3 40 0M-25 -36q23 3 45 0" stroke={HS.coatLine} strokeWidth={1.4} fill="none" />
        <path d="M0 -76V-21" stroke={HS.coatShade} strokeWidth={1} opacity={0.6} />
        {/* 팔 — 왼팔은 뒤로, 오른팔은 앞으로 */}
        <path d="M-15 -70Q-26 -66 -32 -54L-34 -48Q-30 -44 -27 -48L-18 -60Z" fill={HS.coatShade} />
        <ellipse cx={-32} cy={-47} rx={3} ry={3.4} fill={HS.glove} />
        <path d="M15 -70Q24 -72 30 -64L34 -60Q34 -55 30 -56L18 -62Z" fill="#2A3656" />
        <ellipse cx={34} cy={-58} rx={3} ry={3.2} fill={HS.glove} />
        {/* 접힌 모자 */}
        <path d="M-10 -76Q0 -80 10 -76Q11 -68 0 -66Q-11 -68 -10 -76Z" fill={HS.coatLine} />
        {/* 목도리 — 감은 부분 + 뒤로 날리는 끝 */}
        <path d="M-9.5 -83Q0 -86 9.5 -83L10.5 -75Q0 -71.5 -10.5 -75Z" fill={HS.scarf} />
        <path d="M-9.5 -79Q0 -76 9.5 -79" stroke={HS.scarfShade} strokeWidth={1.2} fill="none" />
        <g transform="translate(-7 -79)">
          <g className="oap-art-b3-flutter">
            <path d="M0 0Q-10 -6 -18 -4Q-28 -2 -36 -10L-38 -4Q-28 4 -18 2Q-8 0 2 6Z" fill={HS.scarf} />
            <path d="M-18 -1Q-28 1 -37 -7" stroke={HS.scarfShade} strokeWidth={1} fill="none" />
            <path d="M-37 -10l-4 -2M-38 -7l-4 -1M-38 -4l-4 0" stroke={HS.scarf} strokeWidth={1.2} />
          </g>
        </g>
        {/* 머리 */}
        <circle cx={0} cy={-91} r={8.6} fill={HS.hair} />
        <path d="M-5 -98q5 -3 10 0" stroke="#E8F2F8" strokeWidth={1.2} fill="none" opacity={0.6} />
        {/* 형광 위쪽 빛 테두리 */}
        <path d="M-12 -76Q0 -80 12 -76" stroke="#E8F2F8" strokeWidth={1} fill="none" opacity={0.5} />
      </g>

      {/* 앞 — 계단 옆면 지그재그 · 유리 난간 · 손잡이 */}
      <path d={profile} fill={ids.url('side')} />
      <g stroke="#7E8A92" strokeWidth={1} opacity={0.7}>
        <path d="M0 260H420M0 280H420" />
        <path d="M40 140V300M110 190V300M180 230V300M250 260V300M320 260V300" />
      </g>
      <path d={profile.replace(/H420V300H-20Z$/, '')} stroke="#B9C6CC" strokeWidth={1.2} fill="none" />
      <path d={`M-20 ${Y0}H${X0}`} stroke="#C9D4DA" strokeWidth={1.4} />
      <path d={`M-20 ${Y0 - 40}H${X0 + 6}L${XE + 6} ${YE - 40}H420V${YE}H${XE}L${X0} ${Y0}H-20Z`} fill="#DDEEF4" opacity={0.18} />
      <path d={`M-20 ${Y0 - 40}H${X0 + 6}L${XE + 6} ${YE - 40}H420`} stroke="#E6EEF2" strokeWidth={3} fill="none" strokeLinejoin="round" />
      <path d={`M-20 ${Y0 - 38}H${X0 + 6}L${XE + 6} ${YE - 38}H420`} stroke="#7E8A92" strokeWidth={1.4} fill="none" strokeLinejoin="round" />
      <path d={`M${X0 + 6} ${Y0 - 40}V${Y0}M${X0 + 6 + RUN * 3} ${Y0 - 40 + RISE * 3}V${Y0 + RISE * 3}M${X0 + 6 + RUN * 6} ${Y0 - 40 + RISE * 6}V${Y0 + RISE * 6}M${XE + 6} ${YE - 40}V${YE}`} stroke="#9AA6AE" strokeWidth={1.4} />
      <path d={`M${X0 + 20} ${Y0 - 30}l30 14`} stroke="#FFFFFF" strokeWidth={2} opacity={0.35} />

      <Vignette ids={ids} />
    </>
  );
}
