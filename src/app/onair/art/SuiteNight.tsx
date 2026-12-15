/**
 * suite-night — 수요일 밤 11시 40분, 모두 퇴근한 편집실 3번 방. `Suite.tsx` 와 같은 방·같은 구도의 밤 버전.
 * 구도: 뒤 = 흡음판 벽과 문의 "3" 번호판, 문틈으로 새는 복도 비상등의 옅은 초록,
 * 가운데 = 모니터 여섯 대 중 오른쪽 아래 하나만 켜진 옅은 푸른 정지 화면(나머지는 꺼져 유리에 빛만 어림),
 * 책상 위 그 빛이 닿는 자리에 포개진 테이프 세 개(이름표는 글자 없이 줄), 식은 머그,
 * 앞 = 빈 편집 의자 등받이에 걸쳐 둔 겉옷. 빛은 켜진 모니터 하나 → 테이프와 책상에만 닿고 나머지는 어둠.
 * 움직임: 모니터 빛 떨림만.
 */
import type { ReactNode } from 'react';
import { P, TIME, useArtIds } from './palette';
import { Glow, GlowDef, Label, Lines, Mug, VGrad, Vignette, VignetteDef } from './parts';

const T = TIME.suite;
/** 켜진 모니터의 정지 화면 빛 */
const STILL = '#BFD8F4';

/** 꺼진 모니터 — 테두리 + 검은 유리, 켜진 화면 쪽 모서리에만 옅은 반사 */
function Bezel({ x, y, w = 86, h = 54, children, screen = '#06080E', glint = 0.04 }: { x: number; y: number; w?: number; h?: number; children?: ReactNode; screen?: string; glint?: number }) {
  return (
    <g>
      <rect x={x - 3} y={y - 3} width={w + 6} height={h + 6} rx={2.5} fill="#04050A" />
      <rect x={x} y={y} width={w} height={h} fill={screen} />
      {children}
      <path d={`M${x + w * 0.5} ${y}h${w * 0.5}v${h}h-${w * 0.1}z`} fill="#9CC8FF" opacity={glint} />
    </g>
  );
}

/** 테이프 하나(위에서 비스듬히 본 케이스 + 이름표 줄) */
function Tape({ x, y, r = 0, label = P.paper }: { x: number; y: number; r?: number; label?: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r})`}>
      <rect x={-30} y={-4} width={60} height={12} rx={2} fill="#0C0D12" />
      <rect x={-30} y={-8} width={60} height={12} rx={2} fill="#2A2D38" />
      <path d="M-28 -7.4h56" stroke="#9CB4DA" strokeWidth={0.8} opacity={0.7} />
      <rect x={-22} y={-6.4} width={40} height={8} rx={1} fill={label} />
      <path d="M-22 -6.4h40v1.6h-40z" fill={P.red} opacity={0.9} />
      <path d="M-18 -1.4h22" stroke="#8C94A8" strokeWidth={1} />
      <path d="M22 -2h5" stroke="#4A5068" strokeWidth={2.4} strokeLinecap="round" />
    </g>
  );
}

export function SuiteNightArt() {
  const ids = useArtIds('suitenight');
  return (
    <>
      <defs>
        <VGrad ids={ids} name="wall" stops={[[0, '#05070C'], [0.55, '#0B0F1A'], [1, '#070A12']]} />
        <GlowDef ids={ids} name="still" color={STILL} core={0.7} mid={0.22} />
        <GlowDef ids={ids} name="exit" color="#5EE0A0" core={0.6} mid={0.2} />
        <VGrad ids={ids} name="desk" stops={[[0, '#1A2030'], [0.25, '#121724'], [1, '#07090F']]} />
        <VGrad ids={ids} name="frame" stops={[[0, '#DCE8F6'], [0.55, STILL], [1, '#8FA8C6']]} />
        <VGrad ids={ids} name="coat" x2="1" y2="0" stops={[[0, '#2A2420'], [0.7, '#4A3A30'], [1, '#7A6050']]} />
        <VignetteDef ids={ids} color="#020306" o={0.9} />
      </defs>

      {/* 원경 — 불 꺼진 벽 · 흡음판 · 문 */}
      <rect width={400} height={300} fill={ids.url('wall')} />
      <g fill="#0E1322" opacity={0.9}>
        {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
          <rect key={i} x={4 + i * 44} y={10} width={40} height={30} rx={2} />
        ))}
      </g>
      <g fill="#0B101C">
        {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
          <rect key={i} x={26 + i * 44 - 22} y={180} width={40} height={10} rx={2} />
        ))}
      </g>
      {/* 문(왼쪽) + 번호판 3 + 문틈의 비상등 초록 */}
      <path d="M0 40H34V200H0Z" fill="#070A12" />
      <rect x={8} y={60} width={18} height={14} rx={2} fill="#151B2C" />
      <Label x={17} y={71} size={11} c="#5A6680" weight={800}>
        3
      </Label>
      <circle cx={28} cy={128} r={2} fill="#1E2436" />
      <path d="M34.5 42V200" stroke="#7CF0B4" strokeWidth={1.4} opacity={0.75} />
      <Glow ids={ids} name="exit" cx={38} cy={120} rx={22} ry={90} o={0.45} />
      <Glow ids={ids} name="exit" cx={40} cy={198} rx={30} ry={8} o={0.5} />

      {/* 켜진 모니터 하나의 빛이 벽에 번짐(오른쪽 아래) */}
      <Glow ids={ids} name="still" cx={295} cy={140} rx={130} ry={80} o={0.35} className="oap-art-flicker" />

      {/* 중경 — 모니터 여섯 대(꺼짐 5 + 정지 화면 1) */}
      <Bezel x={62} y={52} glint={0.02} />
      <Bezel x={157} y={52} glint={0.04} />
      <Bezel x={252} y={52} glint={0.07} />
      <Bezel x={62} y={114} glint={0.02} />
      <Bezel x={157} y={114} glint={0.06} />
      {/* 오른쪽 아래 — 옅은 푸른 정지 화면 */}
      <g className="oap-art-flicker">
        <Bezel x={252} y={114} screen={STILL} glint={0}>
          <rect x={252} y={114} width={86} height={54} fill={ids.url('frame')} />
          {/* 멈춘 장면: 창가의 옅은 볕과 빈 책상 */}
          <rect x={262} y={120} width={22} height={26} fill="#EEF4FC" opacity={0.85} />
          <path d="M273 120v26M262 133h22" stroke="#9AB2D2" strokeWidth={1.2} />
          <path d="M284 122L338 150V168H300Z" fill="#FFFFFF" opacity={0.3} />
          <path d="M300 152h30v3h-30z" fill="#7A92B4" />
          {/* 일시정지 표시 */}
          <path d="M318 122h2.6v8h-2.6zM323 122h2.6v8h-2.6z" fill="#FFFFFF" opacity={0.85} />
          <path d="M256 162h78" stroke="#7A92B4" strokeWidth={1.2} opacity={0.7} />
          <path d="M256 162h40" stroke="#FFFFFF" strokeWidth={1.2} opacity={0.9} />
        </Bezel>
      </g>

      {/* 책상 */}
      <path d="M0 186H400V300H0Z" fill={ids.url('desk')} />
      <path d="M0 186H400" stroke="#3A4868" strokeWidth={1.2} opacity={0.5} />
      <Glow ids={ids} name="still" cx={292} cy={198} rx={110} ry={26} o={0.7} className="oap-art-flicker" />
      {/* 키보드·조그 다이얼(어둠 속 윤곽만) */}
      <path d="M150 204h96l6 14h-108z" fill="#0C0F18" />
      <path d="M154 207h88M152 211h92M150 215h96" stroke="#1A2034" strokeWidth={1.4} strokeDasharray="4 1.6" />
      <path d="M236 206h10l4 10" stroke="#6E86AE" strokeWidth={0.8} fill="none" opacity={0.6} />
      {/* 식은 머그(김 없음) */}
      <Mug x={92} y={210} s={0.9} body="#262A36" shade="#161922" rim="#363C4C" light={1} coffee="#0C0806" />
      {/* 큐시트 종이(빛 가장자리) */}
      <path d="M318 222l40 -2l4 20l-42 4z" fill="#5E6A80" opacity={0.6} />
      <Lines x={324} y={228} w={28} rows={3} gap={4} th={0.9} c="#8A98B4" o={0.6} />

      {/* 포개진 테이프 세 개 — 그림자(왼쪽 아래) → 테이프 */}
      <path d="M244 222h64l-8 10h-70z" fill="#000000" opacity={0.45} />
      <Tape x={278} y={218} r={-2} />
      <Tape x={281} y={207} r={3} label="#F4EEDF" />
      <Tape x={276} y={196} r={-4} label="#FFF8EA" />
      {/* 테이프 윗면에 닿은 화면 빛 */}
      <path d="M248 190l56 -4" stroke={STILL} strokeWidth={1.2} opacity={0.6} />

      {/* 근경 — 빈 편집 의자 + 등받이에 걸친 겉옷 */}
      <g>
        <ellipse cx={200} cy={298} rx={70} ry={8} fill="#000000" opacity={0.4} />
        <path d="M156 200q0 -14 14 -14h60q14 0 14 14v74q0 10 -10 10h-72q-10 0 -10 -10z" fill="#0B0E16" />
        <path d="M228 190q12 0 14 10" stroke={STILL} strokeWidth={1.4} fill="none" opacity={0.6} />
        <path d="M168 230h64M168 250h64M168 270h64" stroke="#121624" strokeWidth={2} />
        {/* 팔걸이 */}
        <path d="M138 248h22v8h-22zM240 248h22v8h-22z" fill="#090B12" />
        <path d="M142 256v44M258 256v44" stroke="#090B12" strokeWidth={5} />
        <path d="M240 248h22" stroke="#6E8CC6" strokeWidth={1} opacity={0.5} />
        {/* 겉옷 — 등받이 위로 걸쳐 반쯤 늘어짐, 소매 하나가 옆으로 */}
        <path d="M160 194q2 -12 14 -12h52q12 0 14 12l2 38q-12 10 -28 4q-14 8 -28 2q-14 6 -28 -4z" fill={ids.url('coat')} />
        <path d="M176 183q24 14 48 0l-3 9q-21 9 -42 0z" fill="#1E1814" />
        <path d="M200 192v44" stroke="#1E1814" strokeWidth={1.4} />
        <path d="M172 226h14M214 226h14" stroke="#2A221C" strokeWidth={1.2} opacity={0.8} />
        <path d="M226 183q12 0 14 11l2 38" stroke="#D8C6B4" strokeWidth={1.2} fill="none" opacity={0.6} />
        <path d="M240 202q12 6 12 30q0 14 -4 24h-8q2 -20 -6 -34z" fill="#5A4638" />
        <path d="M248 214q6 12 2 40" stroke="#C6D6EC" strokeWidth={1} fill="none" opacity={0.55} />
        <path d="M240 254h8v4h-8z" fill="#3A2E26" />
      </g>
      <Vignette ids={ids} />
    </>
  );
}
