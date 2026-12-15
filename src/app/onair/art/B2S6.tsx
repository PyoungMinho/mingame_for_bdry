/**
 * b2-s06 16:40 — 소나기, 셔터 내린 문방구 처마 밑. 비 오는 날의 회청색, 멀리 구름 틈의 밝은 띠(오른쪽 위).
 * 구도: 뒤 = 회청색 하늘과 구름 틈의 밝은 띠, 건너편 담장 위 젖은 초록 나무·전봇대,
 * 가운데 = 빗줄기 속 젖은 골목 바닥(밝은 띠가 비친 물웅덩이와 동심원), 처마 밑에 선 교복 뒷모습(남색 백팩)과 옆에 세워 둔 자전거,
 * 앞 = 화면 위를 가로지르는 처마 밑면과 그 끝에서 떨어지는 물줄기, 왼쪽의 내린 셔터.
 * 움직임: 빗줄기, 물웅덩이 동심원, 처마 물방울.
 */
import { P, rng, useArtIds } from './palette';
import { B2, U } from './palette.b2';
import { Glow, GlowDef, Label, VGrad, Vignette, VignetteDef } from './parts';

const T = B2.s6;

/** 물웅덩이 동심원 — (x,y) 가운데 */
function Ripple({ x, y, r, d = '' }: { x: number; y: number; r: number; d?: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse className={`oap-art-b2-ripple ${d}`} cx={0} cy={0} rx={r} ry={r * 0.3} fill="none" stroke="#E6EEF4" strokeWidth={0.8} opacity={0.6} />
    </g>
  );
}

export function B2S6Art() {
  const ids = useArtIds('b2s6');
  // 빗줄기: 세로 14px 주기로 반복(움직임이 이어지게), 열마다 시작 위치·길이를 다르게
  const rand = rng(61);
  let rain = '';
  for (let i = 0; i < 70; i++) {
    const x = Math.round(rand() * 400 * 10) / 10;
    const y0 = 30 + Math.round(rand() * 14);
    const len = 5 + Math.round(rand() * 5);
    for (let y = y0; y < 262; y += 14 * (2 + Math.floor(rand() * 3))) {
      rain += `M${x} ${y}l-1 ${len}`;
    }
  }
  return (
    <>
      <defs>
        <VGrad ids={ids} name="sky" stops={[[0, '#5E6D7E'], [0.6, T.skyTop], [1, T.skyBot]]} />
        <VGrad ids={ids} name="band" x2="1" y2="0" stops={[[0, T.band, 0], [0.6, T.band, 0.9], [1, T.band, 0.4]]} />
        <VGrad ids={ids} name="ground" stops={[[0, '#7C8A96'], [0.3, T.wet], [1, '#3A444E']]} />
        <VGrad ids={ids} name="shutter" x2="1" y2="0" stops={[[0, '#5C6670'], [1, '#8A949C']]} />
        <VGrad ids={ids} name="eave" stops={[[0, '#2A3138'], [1, '#3E4850']]} />
        <GlowDef ids={ids} name="band" color="#FFF4D8" core={0.6} mid={0.2} />
        <GlowDef ids={ids} name="puddle" color="#F4EED8" core={0.7} mid={0.25} />
        <VignetteDef ids={ids} color="#1A2028" o={0.65} />
      </defs>

      {/* 뒤 — 회청색 하늘 · 구름 틈의 밝은 띠 */}
      <rect width={400} height={300} fill={ids.url('sky')} />
      <path d="M0 70q60 -14 130 -6q70 -14 150 -2q60 -8 120 4V40H0Z" fill="#56636F" opacity={0.7} />
      <path d="M60 100q80 -12 170 -8q50 2 80 10q-60 6 -140 6q-60 0 -110 -8z" fill={ids.url('band')} />
      <path d="M80 92q60 -10 140 -6" stroke="#FFF8E4" strokeWidth={1.4} fill="none" opacity={0.6} />
      <Glow ids={ids} name="band" cx={190} cy={98} rx={150} ry={26} />

      {/* 건너편 — 젖은 초록 나무 · 담장 · 전봇대 */}
      <g>
        <circle cx={272} cy={110} r={26} fill="#3E5E46" />
        <circle cx={310} cy={100} r={32} fill="#476A4C" />
        <circle cx={350} cy={110} r={26} fill="#3A5842" />
        <circle cx={236} cy={118} r={16} fill="#3A5842" />
        <circle cx={130} cy={120} r={12} fill="#44644A" />
        <circle cx={104} cy={124} r={9} fill="#3A5842" />
        <circle cx={318} cy={84} r={12} fill="#6E9068" opacity={0.8} />
        <circle cx={280} cy={92} r={9} fill="#6E9068" opacity={0.7} />
        <circle cx={292} cy={78} r={6} fill="#8EAE82" opacity={0.7} />
      </g>
      <path d="M0 126H400V172H0Z" fill="#8A929A" />
      <path d="M0 126H400V130H0Z" fill="#A9B2BA" />
      <path d="M0 140H400M0 156H400" stroke="#7A828A" strokeWidth={0.8} />
      <g stroke="#7A828A" strokeWidth={0.8}>
        {Array.from({ length: 20 }, (_, i) => (
          <path key={i} d={`M${i * 22 + (i % 2) * 11} 130v10M${i * 22 + 11} 140v16`} />
        ))}
      </g>
      <path d="M0 168H400V172H0Z" fill="#5E666E" />
      <rect x={0} y={60} width={400} height={112} fill="#DDE6EC" opacity={0.14} />
      <path d="M364 172V20" stroke="#4A525A" strokeWidth={5} />
      <path d="M352 34h24" stroke="#4A525A" strokeWidth={3} />
      <path d="M352 34Q250 70 120 46" stroke="#3E464E" strokeWidth={0.9} fill="none" />

      {/* 가운데 — 젖은 골목 바닥 · 비친 밝은 띠 · 물웅덩이 */}
      <path d="M0 172H400V300H0Z" fill={ids.url('ground')} />
      <path d="M70 176q120 4 250 0V200q-120 6 -250 0z" fill={T.band} opacity={0.16} />
      <g stroke={T.band} strokeLinecap="round" opacity={0.3}>
        <path d="M110 180v22M140 178v30M172 180v18M204 178v26M236 180v16" strokeWidth={2} />
      </g>
      <path d="M0 172H400" stroke="#9AA6B0" strokeWidth={1} opacity={0.6} />
      {/* 담장·나무가 바닥에 비침 */}
      <path d="M0 174H400V188H0Z" fill="#6E7880" opacity={0.35} />
      <ellipse cx={132} cy={212} rx={56} ry={9} fill="#5A6672" />
      <ellipse cx={132} cy={212} rx={48} ry={6} fill="#A6B4BE" opacity={0.6} />
      <Glow ids={ids} name="puddle" cx={140} cy={211} rx={30} ry={4} o={0.8} />
      <ellipse cx={316} cy={236} rx={40} ry={7} fill="#5A6672" />
      <ellipse cx={316} cy={236} rx={34} ry={4.6} fill="#B9C4CC" opacity={0.55} />
      <Ripple x={118} y={211} r={10} />
      <Ripple x={150} y={213} r={8} d="oap-art-d2" />
      <Ripple x={132} y={209} r={12} d="oap-art-d3" />
      <Ripple x={306} y={236} r={9} d="oap-art-d2" />
      <Ripple x={330} y={237} r={7} />
      <Ripple x={64} y={190} r={6} d="oap-art-d3" />
      <Ripple x={246} y={196} r={7} />

      {/* 빗줄기(처마 밖) */}
      <g stroke={T.rain} strokeWidth={0.9} strokeLinecap="round" opacity={0.55}>
        <path className="oap-art-b2-rain" d={rain} />
      </g>

      {/* 처마 밑 마른 바닥(그늘) + 낙숫물 선 */}
      <path d="M0 248Q200 238 400 246V300H0Z" fill="#323A42" />
      <path d="M0 248Q200 238 400 246" stroke="#8C9AA6" strokeWidth={1} fill="none" opacity={0.7} />

      {/* 세워 둔 자전거(오른쪽, 옆모습) */}
      <g>
        <ellipse cx={288} cy={252} rx={56} ry={4} fill="#1E242A" opacity={0.5} />
        <g fill="none" stroke="#1E242A" strokeWidth={3}>
          <circle cx={254} cy={228} r={21} />
          <circle cx={322} cy={228} r={21} />
        </g>
        <g fill="none" stroke="#9AA6B0" strokeWidth={0.8} opacity={0.6}>
          <circle cx={254} cy={228} r={17} />
          <circle cx={322} cy={228} r={17} />
        </g>
        <path d="M254 228L280 228L302 196H268ZM280 228L264 188M302 196L322 228M300 190L304 200" fill="none" stroke="#5E8A8E" strokeWidth={3} strokeLinejoin="round" />
        <path d="M258 186h14" stroke="#1E242A" strokeWidth={4} strokeLinecap="round" />
        <path d="M300 190l-4 -8h12" stroke="#1E242A" strokeWidth={2.4} fill="none" strokeLinecap="round" />
        <path d="M304 176h22l-3 14h-17z" fill="none" stroke="#C9D0D6" strokeWidth={1.4} />
        <path d="M306 181h18M305 186h18" stroke="#C9D0D6" strokeWidth={0.8} />
        <path d="M268 196h32" stroke="#A9D4D6" strokeWidth={0.9} opacity={0.6} />
      </g>

      {/* 처마 밑에 선 하늘이(뒷모습) */}
      <g>
        <ellipse cx={192} cy={250} rx={26} ry={4} fill="#1E242A" opacity={0.55} />
        {/* 다리(남색) */}
        <path d="M178 198h28l-2 50h-9l-2 -40l-3 40h-9z" fill={U.navy} />
        <path d="M193 208l-1 40h-1" stroke={U.navyDeep} strokeWidth={1.4} />
        <path d="M180 246h10v4h-11zM195 246h10l1 4h-11z" fill={U.shoe} />
        {/* 셔츠 · 팔 */}
        <path d="M172 158q0 -6 8 -8h24q8 2 8 8l2 42h-44z" fill={U.shirt} />
        <path d="M202 152q10 2 10 8l2 40h-10z" fill={U.shirtShade} />
        <path d="M170 160l-4 18l8 2l4 -16z" fill={U.shirt} />
        <path d="M214 160l4 18l-8 2l-4 -16z" fill={U.shirtShade} />
        <path d="M167 178l-1 22q0 4 4 4l2 -4l1 -20z" fill={P.skin} />
        <path d="M217 178l1 22q0 4 -4 4l-2 -4l-1 -20z" fill={P.skinShade} />
        {/* 남색 백팩 */}
        <path d="M178 160q0 -6 6 -6h16q6 0 6 6v32q0 4 -4 4h-20q-4 0 -4 -4z" fill={U.bag} />
        <path d="M181 174h22v16q0 3 -3 3h-16q-3 0 -3 -3z" fill={U.bagDeep} />
        <path d="M180 160q0 -4 4 -4h8" stroke={U.bagLit} strokeWidth={1.4} fill="none" />
        <path d="M206 160v30" stroke="#E6EEF4" strokeWidth={0.8} opacity={0.6} />
        {/* 목 · 뒷머리 */}
        <path d="M188 146h8v6h-8z" fill={P.skinShade} />
        <path d="M181 138q0 -14 11 -14q11 0 11 14q0 6 -3 9l-2 -2l-1 3l-3 -2l-2 2l-2 -2l-2 2l-2 -2l-2 2q-3 -3 -3 -10z" fill={U.hair} />
        <path d="M186 130q5 -4 11 -2" stroke="#5A5464" strokeWidth={1.2} fill="none" />
      </g>

      {/* 앞 — 왼쪽 내린 셔터 */}
      <path d="M0 26L84 40V244L0 258Z" fill={ids.url('shutter')} />
      <g stroke="#4A545E" strokeWidth={1}>
        {Array.from({ length: 22 }, (_, i) => {
          const t = i / 21;
          return <path key={i} d={`M0 ${(30 + t * 224).toFixed(1)}L84 ${(44 + t * 196).toFixed(1)}`} />;
        })}
      </g>
      <path d="M84 40V244" stroke="#A9B2BA" strokeWidth={2} />
      <path d="M0 240L84 232V244L0 258Z" fill="#3A424A" />
      <path d="M36 236l12 -2v4l-12 2z" fill="#C9CED2" />

      {/* 앞 — 처마 밑면(화면 위) · 앞 간판 · 끝에서 떨어지는 물 */}
      <path d="M0 0H400V30L0 40Z" fill={ids.url('eave')} />
      <path d="M0 40L400 30V36L0 46Z" fill="#B8463C" />
      <path d="M0 46L400 36V38L0 48Z" fill="#7A2E28" />
      <g fill="#E8DCC4">
        {Array.from({ length: 14 }, (_, i) => (
          <path key={i} d={`M${i * 30} ${40 - i * 0.75}h14v6h-14z`} opacity={0.85} />
        ))}
      </g>
      <rect x={128} y={8} width={44} height={20} rx={2} fill="#E8E4D8" />
      <Label x={150} y={23} size={12} c="#2E4A80" weight={800} spacing={2}>
        문구
      </Label>
      {/* 처마 끝 물줄기 + 떨어지는 물방울 */}
      <g stroke="#E6EEF4" strokeWidth={1.2} strokeLinecap="round" opacity={0.75}>
        {[96, 148, 214, 262, 330, 372].map((x, i) => (
          <path key={x} d={`M${x} ${46 - x * 0.025}v${10 + (i % 3) * 5}`} />
        ))}
      </g>
      <g fill="#EEF4F8">
        {[96, 148, 214, 262, 330, 372].map((x, i) => (
          <ellipse key={x} className={i % 3 === 0 ? 'oap-art-b2-drip' : i % 3 === 1 ? 'oap-art-b2-drip oap-art-d2' : 'oap-art-b2-drip oap-art-d3'} cx={x} cy={64 - x * 0.025} rx={1.3} ry={2} />
        ))}
      </g>
      <Vignette ids={ids} />
    </>
  );
}
