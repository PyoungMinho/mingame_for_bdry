/**
 * d7 21:40 — 밤의 주택가 길. 가로등의 호박색.
 * 구도: 뒤 = 남색 하늘과 소실점 쪽으로 멀어지는 버스(불 켜진 뒷창·브레이크등), 가운데 = 양쪽 빌라·담장·전깃줄,
 * 가로등이 길에 그린 빛의 원 안을 걸어가는 작은 뒷모습과 앞으로 길게 뻗은 그림자, 앞 = 왼쪽 가로수(빛 받는 쪽이 호박색).
 * 움직임: 가로수 잎, 가로등 빛 숨쉬기, 멀어지는 버스 등.
 */
import { TIME, useArtIds } from './palette';
import { Glow, GlowDef, VGrad, Vignette, VignetteDef, Walker } from './parts';

const T = TIME.d7;

export function D7Art() {
  const ids = useArtIds('d7');
  return (
    <>
      <defs>
        <VGrad ids={ids} name="sky" stops={[[0, T.skyTop], [1, T.skyBot]]} />
        <GlowDef ids={ids} name="lamp" color={T.lamp} core={0.95} mid={0.4} />
        <GlowDef ids={ids} name="pool" color="#FFC478" core={0.6} mid={0.3} />
        <GlowDef ids={ids} name="red" color="#FF4A3A" core={0.8} mid={0.3} />
        <VGrad ids={ids} name="cone" stops={[[0, '#FFC27A', 0.32], [1, '#FFC27A', 0.04]]} />
        <VignetteDef ids={ids} color="#03050E" o={0.8} />
      </defs>

      {/* 뒤 — 하늘 · 별 */}
      <rect width={400} height={300} fill={ids.url('sky')} />
      <g fill="#DCE4FF">
        <circle className="oap-art-twinkle" cx={150} cy={24} r={1} />
        <circle className="oap-art-twinkle oap-art-d2" cx={236} cy={40} r={0.9} />
        <circle cx={196} cy={16} r={0.7} opacity={0.6} />
        <circle className="oap-art-twinkle oap-art-d3" cx={262} cy={22} r={0.8} />
      </g>

      {/* 가운데 — 양쪽 건물(소실점 205,160) */}
      <path d="M0 202L196 152V130L156 122V102L96 88V62L0 42Z" fill="#161A30" />
      <path d="M400 198L214 152V132L256 122V98L328 82V52L400 40Z" fill="#141829" />
      <g fill="#FFC673">
        <path d="M24 92l18 4v12l-18 -4zM60 100l14 3v10l-14 -3zM118 112l10 2v8l-10 -2z" opacity={0.85} />
        <path d="M352 86l-16 4v12l16 -4zM300 102l-12 3v9l12 -3z" opacity={0.75} />
        <path d="M244 128l-8 2v6l8 -2z" opacity={0.6} />
      </g>
      <path d="M24 136l18 4v12l-18 -4z" fill="#9FC2FF" opacity={0.4} />
      {/* 담장 */}
      <path d="M0 252L196 162V152L0 202Z" fill="#2A2430" />
      <path d="M400 250L214 162V152L400 198Z" fill="#241F2C" />
      <path d="M0 202L196 152" stroke="#4A3E48" strokeWidth={1.4} />
      {/* 길 · 보도 */}
      <path d="M0 300V252L196 162H214L400 250V300Z" fill="#1C1C28" />
      <path d="M198 162L212 162L380 300H40Z" fill={T.road} />
      <path d="M205 168v8M205 186v12M205 212v16M205 244v22" stroke="#4A4A58" strokeWidth={2} />
      <ellipse cx={170} cy={278} rx={22} ry={5} fill="#1A1A24" />
      <ellipse cx={170} cy={277} rx={18} ry={3.6} fill="none" stroke="#3A3A48" strokeWidth={1} />

      {/* 멀어지는 버스 */}
      <rect x={195} y={140} width={22} height={18} rx={2} fill="#2E4A44" />
      <rect x={197} y={142} width={18} height={7} rx={1} fill="#FFE2A0" opacity={0.85} />
      <g className="oap-art-pulse">
        <Glow ids={ids} name="red" cx={197} cy={154} rx={7} ry={5} />
        <Glow ids={ids} name="red" cx={215} cy={154} rx={7} ry={5} />
      </g>
      <circle cx={197.5} cy={154} r={1.4} fill="#FF5A4A" />
      <circle cx={214.5} cy={154} r={1.4} fill="#FF5A4A" />

      {/* 전봇대 · 전깃줄 */}
      <path d="M70 300V40" stroke="#0C0E1A" strokeWidth={5} />
      <path d="M58 52h24" stroke="#0C0E1A" strokeWidth={3} />
      <path d="M58 52Q200 92 342 50M82 52Q210 104 342 62" stroke="#0A0C16" strokeWidth={1} fill="none" />

      {/* 가로등 빛 — 빛기둥 · 길 위 원 */}
      <path d="M266 70L290 70L360 238L150 238Z" fill={ids.url('cone')} />
      <Glow ids={ids} name="pool" cx={248} cy={230} rx={118} ry={30} className="oap-art-breathe" />
      <ellipse cx={248} cy={230} rx={70} ry={15} fill="#FFD9A0" opacity={0.18} />

      {/* 걷는 사람 + 긴 그림자(가로등 반대쪽으로) */}
      <path d="M223 214L229 215L152 191L147 192Z" fill="#0A0A12" opacity={0.6} />
      <Walker x={226} y={214} h={34} c="#14151F" />
      <path d="M228.6 186.6c1.4 1 2 2.6 1.8 4M229.4 191.4l1.6 11" stroke="#FFB868" strokeWidth={1} fill="none" opacity={0.85} />

      {/* 가로등 */}
      <path d="M306 238V66" stroke="#151826" strokeWidth={4} />
      <path d="M306 66q0 -10 -14 -10h-12" stroke="#151826" strokeWidth={3} fill="none" />
      <path d="M266 58h22l-3 7h-16z" fill="#1E2232" />
      <Glow ids={ids} name="lamp" cx={277} cy={68} rx={46} ry={34} className="oap-art-breathe" />
      <ellipse cx={277} cy={66} rx={9} ry={2.4} fill="#FFF0CC" />
      <path d="M306 66V238" stroke="#B88A4A" strokeWidth={1} opacity={0.5} transform="translate(-1.4 0)" />

      {/* 오른쪽 뒤 가로수(어둠) */}
      <g fill="#0E1A1A">
        <circle cx={372} cy={118} r={30} />
        <circle cx={392} cy={92} r={26} />
        <circle cx={350} cy={96} r={20} />
      </g>
      <path d="M368 250V140" stroke="#0E1212" strokeWidth={5} />

      {/* 앞 — 왼쪽 가로수(빛 받는 오른쪽이 호박색) */}
      <path d="M100 300V160" stroke="#1A1414" strokeWidth={7} />
      <g transform="translate(104 156)">
        <g className="oap-art-leaf">
          <circle cx={-30} cy={-40} r={34} fill="#13241E" />
          <circle cx={8} cy={-64} r={34} fill="#172C24" />
          <circle cx={30} cy={-28} r={28} fill="#1A3026" />
          <circle cx={-6} cy={-12} r={24} fill="#122019" />
          <circle cx={40} cy={-40} r={14} fill="#7A6A34" opacity={0.75} />
          <circle cx={34} cy={-16} r={12} fill="#A8803C" opacity={0.6} />
          <circle cx={24} cy={-62} r={12} fill="#5E5A30" opacity={0.6} />
        </g>
      </g>
      <Vignette ids={ids} />
    </>
  );
}
