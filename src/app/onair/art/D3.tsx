/**
 * d3 10:57 — 사무실 책상. 오전 형광등의 서늘한 흰빛 + 모니터 빛.
 * 구도: 뒤 = 천장 형광등·먼 칸막이·창, 가운데 = 벽시계(10:57)·칸막이·모니터(발표 슬라이드 막대그래프, 제목 끝 커서),
 * 앞 = 키보드 위 두 손(손등)·포스트잇 더미·종이컵.
 * 움직임: 커서 깜빡임, 모니터 빛 떨림.
 */
import { P, TIME, useArtIds } from './palette';
import { Glow, GlowDef, Label, Lines, PostIt, VGrad, Vignette, VignetteDef } from './parts';

const T = TIME.d3;

function Hand({ x, y, flip }: { x: number; y: number; flip?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 1)`}>
      <path d="M-20 8h38l12 64h-62z" fill="#EEF2F8" />
      <path d="M-20 8h38l1.6 6h-41z" fill="#C9D3E2" />
      <path d="M-17 6c-2 -12 6 -20 17 -20c11 0 19 7 18 18l-2 4h-31z" fill={P.skin} />
      <path d="M-15 -4c0 4 -1 8 -2 10M-7 -10q0 6 -1 10M2 -11q0 6 -1 10M10 -9q0 6 -1 9" stroke={P.skinDeep} strokeWidth={0.9} fill="none" opacity={0.6} />
      <path d="M-12 -10c6 -5 16 -5 22 0" stroke="#FFFFFF" strokeWidth={1.2} fill="none" opacity={0.6} />
      <path d="M12 -2c6 2 9 6 8 10l-6 -1z" fill={P.skinShade} />
    </g>
  );
}

export function D3Art() {
  const ids = useArtIds('d3');
  // 시계 10:57 — 분침 342°, 시침 328.5°
  const cx = 90;
  const cy = 50;
  return (
    <>
      <defs>
        <VGrad ids={ids} name="wall" stops={[[0, '#D6DEE2'], [1, T.wall]]} />
        <VGrad ids={ids} name="desk" stops={[[0, '#E6E1D6'], [1, '#BFB8AA']]} />
        <GlowDef ids={ids} name="tube" color="#F6FBFF" core={0.9} mid={0.35} />
        <GlowDef ids={ids} name="screen" color="#CFE6FF" core={0.7} mid={0.25} />
        <VignetteDef ids={ids} color="#56626C" o={0.4} />
      </defs>

      {/* 뒤 — 천장 · 형광등 · 벽 · 먼 칸막이 */}
      <rect width={400} height={190} fill={ids.url('wall')} />
      <path d="M0 0H400V28H0Z" fill={T.ceil} />
      <path d="M0 28H400" stroke="#C3CDD2" strokeWidth={1.2} />
      <path d="M70 6h92l-4 14h-84zM238 6h92l4 14h-100z" fill="#FFFFFF" />
      <Glow ids={ids} name="tube" cx={116} cy={22} rx={110} ry={34} />
      <Glow ids={ids} name="tube" cx={284} cy={22} rx={110} ry={34} />
      <path d="M340 40H400V140H340Z" fill="#F4F9FC" />
      <path d="M370 40v100M340 90h60" stroke="#C3CDD2" strokeWidth={2} />
      <path d="M0 128H400V160H0Z" fill="#C3CDD3" />
      <path d="M30 118h40v12h-40zM250 116h44v14h-44zM320 120h30v10h-30z" fill="#3A4250" opacity={0.7} />

      {/* 벽시계 10:57 */}
      <g transform="translate(0 8)">
      <circle cx={cx} cy={cy} r={24} fill="#3A4250" />
      <circle cx={cx} cy={cy} r={21} fill="#FBFCFD" />
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i * Math.PI) / 6;
        const r0 = i % 3 === 0 ? 15.5 : 17.5;
        return <path key={i} d={`M${(cx + Math.sin(a) * r0).toFixed(1)} ${(cy - Math.cos(a) * r0).toFixed(1)}L${(cx + Math.sin(a) * 19.5).toFixed(1)} ${(cy - Math.cos(a) * 19.5).toFixed(1)}`} stroke="#3A4250" strokeWidth={i % 3 === 0 ? 2 : 1} />;
      })}
      <path d={`M${cx} ${cy}L84.8 41.5`} stroke="#1E232C" strokeWidth={3} strokeLinecap="round" />
      <path d={`M${cx} ${cy}L85.1 34.8`} stroke="#1E232C" strokeWidth={2} strokeLinecap="round" />
      <path d={`M${cx} ${cy}L95.5 65.1`} stroke={P.red} strokeWidth={0.9} />
      <circle cx={cx} cy={cy} r={2} fill="#1E232C" />
      <path d="M72 36a24 24 0 0 1 20 -10" stroke="#FFFFFF" strokeWidth={2} fill="none" opacity={0.8} />
      </g>

      {/* 우리 칸막이 */}
      <path d="M0 96H400V190H0Z" fill={T.panel} />
      <path d="M0 96H400V100H0Z" fill="#8E9CA6" />
      <rect x={20} y={110} width={30} height={38} fill="#FFFFFF" transform="rotate(-3 35 129)" />
      <Lines x={25} y={118} w={20} rows={5} gap={5} c="#9AA3B5" />
      <PostIt x={316} y={112} w={14} r={4} c="#FFE07A" />
      <PostIt x={332} y={130} w={14} r={-6} c="#9FE0C8" />

      {/* 모니터 */}
      <Glow ids={ids} name="screen" cx={210} cy={122} rx={150} ry={80} o={0.55} className="oap-art-flicker" />
      <path d="M200 176h20v12h-20z" fill="#2A2E36" />
      <path d="M180 188h60l4 6h-68z" fill="#22262E" />
      <rect x={116} y={62} width={188} height={116} rx={4} fill="#1C1F26" />
      <rect x={121} y={67} width={178} height={104} fill="#F6F8FB" />
      <rect x={121} y={67} width={178} height={9} fill="#D9DEE6" />
      <rect x={124} y={69.5} width={20} height={4} rx={1} fill="#E8743A" />
      <Label x={296} y={74.2} size={6} c="#4A5262" anchor="end" weight={600} mono>
        10:57
      </Label>
      {[0, 1, 2, 3, 4].map((i) => (
        <rect key={i} x={124} y={80 + i * 17} width={22} height={13} rx={1} fill="#FFFFFF" stroke={i === 4 ? '#E8743A' : '#C9D0DA'} strokeWidth={i === 4 ? 1.6 : 0.8} />
      ))}
      <rect x={153} y={83} width={142} height={82} fill="#000000" opacity={0.08} transform="translate(1.5 2)" />
      <rect x={152} y={82} width={142} height={82} fill="#FFFFFF" />
      <path d="M162 94h60" stroke="#2A3448" strokeWidth={4} strokeLinecap="round" />
      <g className="oap-art-blink">
        <path d="M226 88v12" stroke="#1E232C" strokeWidth={1.4} />
      </g>
      <Lines x={162} y={106} w={40} rows={2} gap={5} c="#9AA3B5" />
      <path d="M164 158H286M164 158V112" stroke="#B9C2CE" strokeWidth={1} />
      {[
        [178, 22],
        [204, 34],
        [230, 28],
        [256, 46],
      ].map(([x, h], i) => (
        <rect key={i} x={x} y={158 - h} width={16} height={h} fill={i === 3 ? P.red : '#8FA9C8'} />
      ))}
      <path d="M182 134l26 -10l26 4l28 -18" stroke="#E8743A" strokeWidth={1.4} fill="none" strokeDasharray="3 2" />
      <path d="M121 67l70 0l-40 104h-30z" fill="#FFFFFF" opacity={0.08} />
      {/* 모니터 테두리 포스트잇 */}
      <PostIt x={300} y={66} w={12} r={8} c="#FFE07A" lines={1} />
      <PostIt x={302} y={82} w={12} r={-4} c="#FF9FB0" lines={1} />
      <PostIt x={299} y={98} w={12} r={6} c="#FFE07A" lines={1} />

      {/* 책상 */}
      <path d="M0 188H400V300H0Z" fill={ids.url('desk')} />
      <path d="M0 188H400" stroke="#F4F2EC" strokeWidth={1.4} />
      <Glow ids={ids} name="screen" cx={210} cy={198} rx={130} ry={18} o={0.5} />
      {/* 포스트잇 더미 */}
      <path d="M78 214h28l-2 -14h-28z" fill="#E8C64E" />
      <path d="M76 200h28l-1 -4h-28z" fill="#FFE07A" />
      <path d="M78 214h28" stroke="#B89A30" strokeWidth={1} />
      <path d="M78 205h27M78 209h27" stroke="#D2B040" strokeWidth={0.6} />
      {/* 종이컵 */}
      <path d="M318 212l-4 -26h22l-4 26z" fill="#FFFFFF" />
      <path d="M315 192h21l-0.6 5h-20z" fill="#8E5A3A" />
      <ellipse cx={325} cy={186} rx={11} ry={2.4} fill="#E6E2DA" />
      <path d="M328 188l-2 24h6l4 -24z" fill="#C9CED8" opacity={0.5} />
      {/* 키보드 */}
      <path d="M134 204H286L298 234H122Z" fill="#2A2E36" />
      <path d="M138 210h144M135 216h150M132 222h156M129 228h162" stroke="#4A505E" strokeWidth={3} strokeDasharray="7 1.6" />
      <path d="M134 204H286" stroke="#6A7282" strokeWidth={1} />
      {/* 두 손 */}
      <Hand x={178} y={232} />
      <Hand x={246} y={232} flip />
      <Vignette ids={ids} />
    </>
  );
}
