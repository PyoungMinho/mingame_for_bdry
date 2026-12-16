/**
 * b3-s13 16:20 — 캠퍼스 벤치, 장학금 탈락 문자. 오후의 기운 볕: 왼쪽(서쪽)에서 낮게 들어오는 따뜻한 흰빛, 그림자는 오른쪽으로 길게.
 * 구도(벤치에 앉아 무릎을 내려다보는 눈):
 *  뒤 = 위쪽 잔디밭과 나무 밑동(오른쪽으로 길게 누운 그림자), 발밑 보도블록과 떨어진 꽃잎, 무릎 너머로 보이는 흰 운동화 앞코.
 *  가운데 = 청바지 무릎과 허벅지, 양옆의 벤치 나무 판(꽃잎이 얹힘), 무릎 위에 눕힌 에코백(책이 삐져나옴).
 *  앞 = 왼손에 든 휴대폰 — 위쪽 문자 알림(글자는 줄), 아래는 알바 앱 목록(카드 넷, 시급 숫자는 흐리게).
 *  엄지가 목록 위에(손톱·마디), 나머지 손가락 끝은 휴대폰 오른쪽 모서리를 감쌈. 하늘색 후드 소매.
 * 움직임: 떨어지는 꽃잎 몇 장, 화면 빛 아주 약하게.
 */
import { P, useArtIds } from './palette';
import { BL, DE } from './palette.daeun';
import { Glow, GlowDef, Label, VGrad, Vignette, VignetteDef } from './parts';
import { EcoBag, FallenPetals, Petal, Petals } from './parts.daeun';

const T = {
  lawn: '#9DBB7C',
  lawnLit: '#CBD98F',
  lawnShade: '#6E8A66',
  pave: '#D2C0A8',
  paveLine: '#B39E86',
  paveShade: '#9C8C86',
  wood: '#A9784C',
  woodLit: '#D9A46C',
  woodDark: '#7A5434',
  sun: '#FFE6B4',
  screen: '#F6F7FA',
  app: '#FF8A3D',
} as const;

/** 알바 앱 카드 한 장(가운데 정렬, 폭 70). y = 위 */
function JobCard({ y, thumb, wide = 0.7 }: { y: number; thumb: string; wide?: number }) {
  return (
    <g>
      <rect x={-35} y={y} width={70} height={20} rx={3} fill="#FFFFFF" stroke="#E4E6EC" strokeWidth={0.5} />
      <rect x={-32} y={y + 3} width={14} height={14} rx={2.4} fill={thumb} />
      <path d={`M-14 ${y + 6.4}h${44 * wide}`} stroke="#3E4656" strokeWidth={1.6} strokeLinecap="round" />
      <path d={`M-14 ${y + 11}h22`} stroke="#A8AEBA" strokeWidth={1.1} strokeLinecap="round" />
      {/* 시급 — 흐리게 */}
      <Label x={-14} y={y + 17.6} size={4.2} c="#E46A1E" anchor="start" weight={800} o={0.35}>
        시급 10,320
      </Label>
      <circle cx={29} cy={y + 6} r={2} fill="none" stroke="#C9CDD6" strokeWidth={0.7} />
    </g>
  );
}

export function DE5Art() {
  const ids = useArtIds('de5');
  return (
    <>
      <defs>
        <VGrad ids={ids} name="pave" stops={[[0, '#C9B8A2'], [1, T.pave]]} />
        <VGrad ids={ids} name="jeans" stops={[[0, '#55638A'], [0.5, DE.pants], [1, DE.pantsShade]]} />
        <VGrad ids={ids} name="sleeve" x2="1" y2="0" stops={[[0, DE.hoodieLit], [0.5, DE.hoodie], [1, DE.hoodieShade]]} />
        <GlowDef ids={ids} name="sun" color={T.sun} core={0.8} mid={0.3} />
        <GlowDef ids={ids} name="screen" color="#FFFFFF" core={0.4} mid={0.12} />
        <VignetteDef ids={ids} color="#3A2A1E" o={0.5} />
      </defs>

      {/* 뒤 — 잔디밭(위) · 나무 밑동과 오른쪽으로 누운 그림자 */}
      <rect width={400} height={300} fill={T.lawn} />
      <path d="M0 0H400V60H0Z" fill={T.lawnLit} opacity={0.6} />
      <g fill={T.lawnShade} opacity={0.75}>
        <path d="M62 30L400 6V22L70 40Z" />
        <path d="M250 50L400 40V52L256 58Z" />
      </g>
      <path d="M52 0V36Q52 42 60 42H70Q76 42 76 36V0Z" fill="#5E4A44" />
      <path d="M52 0V36Q52 42 56 42V0Z" fill="#8E7064" />
      <path d="M244 0V48Q244 52 250 52H256Q260 52 260 48V0Z" fill="#5E4A44" />
      <path d="M244 0V48Q244 52 247 52V0Z" fill="#8E7064" />
      <FallenPetals seed={1620} n={30} x0={0} y0={0} x1={400} y1={60} s={0.9} />
      <Glow ids={ids} name="sun" cx={0} cy={20} rx={180} ry={90} o={0.8} />

      {/* 발밑 보도블록 */}
      <path d="M0 60H400V170H0Z" fill={ids.url('pave')} />
      <path d="M0 60H400" stroke="#E9DCC6" strokeWidth={1.2} />
      <g stroke={T.paveLine} strokeWidth={0.8} opacity={0.7}>
        <path d="M0 84H400M0 112H400M0 144H400" />
        {Array.from({ length: 12 }, (_, i) => (
          <path key={i} d={`M${i * 36 + (i % 2) * 18} 60v24M${i * 36 + 9} 84v28M${i * 36 + (i % 2) * 18 + 4} 112v32`} />
        ))}
      </g>
      <FallenPetals seed={1621} n={34} x0={0} y0={64} x1={400} y1={168} s={1.4} />

      {/* 무릎 너머 흰 운동화 앞코 */}
      <g>
        <path d="M150 128Q148 112 160 108Q172 108 172 124L170 134H152Z" fill={DE.shoe} />
        <path d="M150 128Q148 112 160 108Q164 108 167 110Q156 114 156 132Z" fill="#FFFFFF" />
        <path d="M152 126h18" stroke={DE.shoeShade} strokeWidth={1.4} />
        <path d="M156 116l8 0M155 120l10 0" stroke="#C9C5BE" strokeWidth={0.8} />
        <path d="M232 130Q230 114 242 110Q254 110 254 126L252 136H234Z" fill={DE.shoe} />
        <path d="M238 118l8 0M237 122l10 0" stroke="#C9C5BE" strokeWidth={0.8} />
        <path d="M234 128h18" stroke={DE.shoeShade} strokeWidth={1.4} />
      </g>

      {/* 벤치 나무 판(양옆) */}
      {[0, 1, 2, 3].map((i) => {
        const y = 168 + i * 32;
        return (
          <g key={i}>
            <path d={`M-10 ${y}H120V${y + 24}H-10Z`} fill={T.wood} />
            <path d={`M-10 ${y}H120V${y + 4}H-10Z`} fill={T.woodLit} />
            <path d={`M280 ${y}H410V${y + 24}H280Z`} fill={T.wood} />
            <path d={`M280 ${y}H410V${y + 4}H280Z`} fill={T.woodLit} opacity={0.8} />
            <path d={`M-10 ${y + 24}H410`} stroke={T.woodDark} strokeWidth={6} opacity={0.6} />
          </g>
        );
      })}
      <FallenPetals seed={1622} n={10} x0={0} y0={170} x1={110} y1={250} s={1.8} />
      <FallenPetals seed={1623} n={8} x0={292} y0={170} x1={400} y1={250} s={1.8} />

      {/* 가운데 — 청바지 무릎 · 허벅지 */}
      <path d="M118 300L124 160Q126 140 154 138Q182 140 196 156L200 166L204 156Q218 140 246 138Q274 140 276 160L282 300Z" fill={ids.url('jeans')} />
      <path d="M200 166V300" stroke={DE.pantsShade} strokeWidth={2} />
      <path d="M130 156Q148 142 176 146" stroke="#7A88AE" strokeWidth={1.6} fill="none" strokeLinecap="round" />
      <path d="M210 152Q232 142 258 146" stroke="#6A789E" strokeWidth={1.4} fill="none" strokeLinecap="round" />
      <path d="M262 150Q276 160 280 200" stroke={DE.pantsShade} strokeWidth={4} fill="none" opacity={0.5} />

      {/* 무릎 위 에코백(눕힘) */}
      <g>
        <ellipse cx={204} cy={250} rx={74} ry={10} fill="#1E2436" opacity={0.3} />
        <EcoBag x={204} y={252} w={140} h={82} r={-3} strap={false} light={-1} petals={3} />
        <path d="M140 178Q180 166 226 168" stroke={DE.bagShade} strokeWidth={4} fill="none" strokeLinecap="round" />
      </g>

      {/* 폰이 에코백 위에 떨군 흐린 그림자(볕이 왼쪽이라 오른쪽 아래로) */}
      <ellipse cx={252} cy={214} rx={40} ry={18} fill="#3A2A1E" opacity={0.16} />
      <ellipse cx={252} cy={214} rx={26} ry={11} fill="#3A2A1E" opacity={0.12} />

      {/* 앞 — 휴대폰과 왼손(조금 기울임) */}
      <g transform="translate(206 118) rotate(-6)">
        {/* 손바닥 · 손목 — 폰 뒤에 깔려 왼쪽 모서리 밖으로 엄지 두덩만 보이고, 손목은 왼쪽 아래 소매로 */}
        <path d="M-40 6Q-56 18 -58 44Q-60 70 -52 88Q-48 100 -46 112L-24 120Q-22 106 -16 96L-10 86L-40 80Z" fill={P.skin} stroke="#B4805F" strokeWidth={0.7} strokeLinejoin="round" />
        <path d="M-55 36Q-58 62 -50 84" stroke="#FFE6C8" strokeWidth={2.2} fill="none" opacity={0.85} strokeLinecap="round" />
        <path d="M-48 100Q-36 104 -24 104" stroke={P.skinShade} strokeWidth={1.2} fill="none" opacity={0.5} />
        {/* 몸체 · 화면 */}
        <rect x={-44} y={-86} width={88} height={172} rx={12} fill="#1E2028" />
        <path d="M-44 -74Q-44 -86 -32 -86H32" stroke="#6A6E7A" strokeWidth={1.4} fill="none" />
        <g className="oap-art-flicker">
          <rect x={-40} y={-82} width={80} height={164} rx={9} fill={T.screen} />
          {/* 상태 줄 */}
          <Label x={-32} y={-74} size={5} c="#2A2E38" anchor="start" weight={700}>
            16:20
          </Label>
          <rect x={24} y={-78.4} width={9} height={4.4} rx={1} fill="none" stroke="#2A2E38" strokeWidth={0.7} />
          <rect x={25} y={-77.4} width={4} height={2.4} fill="#2A2E38" />
          {/* 알바 앱 머리 · 검색창 */}
          <rect x={-40} y={-44} width={80} height={14} fill={T.app} />
          <Label x={-33} y={-34} size={7} c="#FFFFFF" anchor="start" weight={900}>
            알바
          </Label>
          <path d="M22 -40l4 4M18 -37a3.4 3.4 0 1 0 0.1 0" stroke="#FFFFFF" strokeWidth={1.2} fill="none" />
          <rect x={-35} y={-26} width={70} height={8} rx={4} fill="#ECEEF2" />
          <path d="M-30 -22h20" stroke="#B5BAC4" strokeWidth={1} strokeLinecap="round" />
          <JobCard y={-14} thumb="#8EC5A8" />
          <JobCard y={9} thumb="#F2C46A" wide={0.55} />
          <JobCard y={32} thumb="#9EB6E8" wide={0.8} />
          <JobCard y={55} thumb="#E8A0A0" wide={0.6} />
          {/* 문자 알림(위에서 내려와 덮음) */}
          <g>
            <rect x={-37} y={-70} width={74} height={22} rx={6} fill="#2E323C" opacity={0.12} transform="translate(0 1.4)" />
            <rect x={-37} y={-70} width={74} height={22} rx={6} fill="#FFFFFF" stroke="#DDE0E6" strokeWidth={0.5} />
            <rect x={-33} y={-66} width={9} height={9} rx={2.4} fill="#57C26B" />
            <path d="M-31 -63.4h5v3.4h-2.4l-1.2 1.4v-1.4h-1.4z" fill="#FFFFFF" />
            <path d="M-20 -63h26" stroke="#1E222C" strokeWidth={1.6} strokeLinecap="round" />
            <path d="M-20 -58.6h50M-20 -54.4h36" stroke="#8A909C" strokeWidth={1.1} strokeLinecap="round" />
            <path d="M26 -63h6" stroke="#B5BAC4" strokeWidth={1} strokeLinecap="round" />
          </g>
        </g>
        {/* 화면 반사(왼쪽 볕) */}
        <path d="M-40 -60L-14 -82H-2L-40 -26Z" fill="#FFFFFF" opacity={0.12} />

        {/* 왼손 — 폰 뒤로 돌아 오른쪽 모서리를 감싼 손가락 끝 셋(손톱이 모서리 위로) */}
        <g strokeLinecap="round" fill="none">
          {[8, 25, 42].map((y, i) => (
            <path key={`e${i}`} d={`M40 ${y + i * 0.6}L${49.4 - i * 0.6} ${y - 1 + i * 0.6}`} stroke="#A8745A" strokeWidth={8.6 - i * 0.5} />
          ))}
          {[8, 25, 42].map((y, i) => (
            <path key={`f${i}`} d={`M40 ${y + i * 0.6}L${49.4 - i * 0.6} ${y - 1 + i * 0.6}`} stroke={P.skinShade} strokeWidth={7.2 - i * 0.5} />
          ))}
        </g>
        <g fill="#EEC3A2" stroke="#B98A6C" strokeWidth={0.4}>
          {[8, 25, 42].map((y, i) => (
            <ellipse key={i} cx={48.6 - i * 0.6} cy={y - 1 + i * 0.6} rx={2} ry={2.6 - i * 0.2} />
          ))}
        </g>
        <path d="M45 4.6q3 -0.6 5 1M45.4 21.6q3 -0.6 5 1M45 38.8q2.8 -0.6 4.6 1" stroke="#FFE2C6" strokeWidth={0.9} fill="none" strokeLinecap="round" />
        {/* 새끼손가락 — 아래 모서리를 받침 */}
        <path d="M14 86Q14 91 20 91.4Q30 91.6 34 88L34 86Z" fill={P.skinShade} stroke="#A8745A" strokeWidth={0.7} />
        {/* 엄지 — 엄지 두덩(왼쪽 모서리)에서 나와 목록 위로 비스듬히 눕고, 끝마디가 살짝 굽음 */}
        <path d="M-47 20Q-36 10 -18 1Q-9 -3.4 -4.4 -0.6Q-1.4 2.6 -4.4 6.6Q-8 9.6 -16 13Q-30 22 -40 34Q-44 40 -45 46Z" fill={P.skin} stroke="#B4805F" strokeWidth={0.7} strokeLinejoin="round" />
        <ellipse cx={-7.6} cy={2} rx={2.8} ry={3.6} transform="rotate(-62 -7.6 2)" fill="#FCEBDD" stroke="#D6A586" strokeWidth={0.45} />
        <path d="M-19 4.6q1 2.8 3.4 3.8M-22.4 7q1 2.6 3.2 3.4" stroke={P.skinShade} strokeWidth={0.7} fill="none" />
        <path d="M-45 18Q-34 9 -18 1.4" stroke="#FFE6C8" strokeWidth={1.6} fill="none" opacity={0.9} strokeLinecap="round" />
        <path d="M-40 32Q-28 20 -12 11" stroke={P.skinShade} strokeWidth={1.4} fill="none" opacity={0.45} />
        {/* 엄지 그림자(화면 위) */}
        <path d="M-34 36Q-22 22 -4 10L-2 15Q-18 26 -28 40Z" fill="#30343E" opacity={0.12} />
      </g>
      {/* 소매(왼쪽 아래 모서리로) */}
      <path d="M100 300L146 236Q160 226 180 232L196 246L156 300Z" fill={ids.url('sleeve')} />
      <path d="M118 280q14 -8 30 -6M134 258q12 -6 26 -4" stroke={DE.hoodieShade} strokeWidth={1.4} fill="none" strokeLinecap="round" />
      <path d="M144 240Q160 226 182 232L190 244Q170 236 154 252Z" fill={DE.hoodieShade} />
      <path d="M146 238Q162 226 182 232" stroke={DE.hoodieLit} strokeWidth={1.2} fill="none" />

      {/* 볕 — 왼쪽 위에서 비스듬히 */}
      <Glow ids={ids} name="sun" cx={60} cy={140} rx={160} ry={140} o={0.35} />
      {/* 떨어지는 꽃잎(몇 장만) */}
      <Petals seed={1624} n={6} x0={60} y0={20} x1={360} y1={200} sMin={1.6} sMax={2.2} />
      <Petal x={300} y={84} s={1.6} r={40} c={BL.lit} />
      <Vignette ids={ids} />
    </>
  );
}
