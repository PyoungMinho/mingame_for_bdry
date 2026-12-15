/**
 * d5 15:40 — 비상계단 창가. 오후의 희고 납작한 빛.
 * 구도: 뒤 = 흰 하늘과 옅은 건물들이 보이는 계단창, 가운데 = 두 톤으로 칠한 계단 벽·대각선 난간·비상구 표시,
 * 앞 = 손에 든 휴대폰(은행 앱, 금액은 흐리게, 위에 D-3 알림)과 엄지. 화면 빛이 손에 닿는다.
 * 움직임: 알림 카드 숨쉬기, 창밖 구름 흐름.
 */
import { P, TIME, useArtIds } from './palette';
import { Glow, GlowDef, Label, Lines, VGrad, Vignette, VignetteDef } from './parts';

const T = TIME.d5;

export function D5Art() {
  const ids = useArtIds('d5');
  return (
    <>
      <defs>
        <VGrad ids={ids} name="wall" stops={[[0, '#C8CEC7'], [1, T.wallTop]]} />
        <GlowDef ids={ids} name="win" color="#FFFFFF" core={0.7} mid={0.25} />
        <GlowDef ids={ids} name="screen" color="#DCE8FF" core={0.7} mid={0.25} />
        <filter id={ids.id('soft')} x="-20%" y="-50%" width="140%" height="200%">
          <feGaussianBlur stdDeviation="2" />
        </filter>
        <VignetteDef ids={ids} color="#5E6862" o={0.45} />
      </defs>

      {/* 벽(위 밝은 칠 · 아래 짙은 칠) */}
      <rect width={400} height={174} fill={ids.url('wall')} />
      <path d="M0 174H400V300H0Z" fill={T.wallBot} />
      <path d="M0 172H400V176H0Z" fill="#7E8A82" />

      {/* 뒤 — 계단창 */}
      <Glow ids={ids} name="win" cx={150} cy={100} rx={170} ry={110} o={0.8} />
      <rect x={50} y={22} width={200} height={156} fill="#8A948C" />
      <rect x={55} y={27} width={190} height={146} fill={T.sky} />
      <g className="oap-art-drift" fill="#FFFFFF" opacity={0.9}>
        <path d="M80 58q8 -10 20 -6q10 -8 22 -2q12 0 12 10h-58q-2 -2 4 -2z" />
        <path d="M170 44q6 -6 14 -3q8 -6 16 0q8 0 8 6h-40z" opacity={0.7} />
      </g>
      <path d="M55 173V118h18v-14h22v20h16V96h26v30h14v-16h24v20h18V102h22v20h30v51z" fill="#D7DAD6" />
      <path d="M55 173V136h30v-8h26v14h40v-10h30v12h22v-6h42v35z" fill="#C7CCC8" />
      <path d="M196 96V50M196 52h40M232 52v14" stroke="#B8BEB9" strokeWidth={1.4} fill="none" />
      <path d="M148 27h4v146h-4zM55 104h190v4H55z" fill="#8A948C" />
      <path d="M55 108h93v65H55zM152 108h93v65h-93z" fill="#FFFFFF" opacity={0.18} />
      <path d="M50 178H250V184H50Z" fill="#9AA49C" />
      {/* 비상구 표시 */}
      <rect x={296} y={30} width={38} height={15} rx={2} fill="#2E9A5E" />
      <path d="M304 37.5h18M316 33l6 4.5l-6 4.5" stroke="#FFFFFF" strokeWidth={2} fill="none" strokeLinecap="round" />

      {/* 가운데 — 계단 · 난간 */}
      <path d="M0 300V270h26v-12h26v-12h26v-12h26v-12h26v-12h26v-12h26V300Z" fill="#8E9A92" />
      <path d="M0 270h26M26 258h26M52 246h26M78 234h26M104 222h26M130 210h26M156 198h26" stroke="#B9C3BC" strokeWidth={1.6} />
      <path d="M0 226L400 112" stroke="#5A645E" strokeWidth={4} strokeLinecap="round" />
      <path d="M0 224L400 110" stroke="#C9D1CB" strokeWidth={1} opacity={0.7} />
      <path d="M40 215v60M110 195v60M330 132v60" stroke="#5A645E" strokeWidth={2.4} />

      {/* 앞 — 손바닥(폰 뒤) */}
      <path d="M252 196C292 198 314 236 306 300H206C214 266 226 226 252 196Z" fill={P.skinShade} />
      <Glow ids={ids} name="screen" cx={232} cy={170} rx={90} ry={100} o={0.55} className="oap-art-breathe" />

      {/* 휴대폰 */}
      <g transform="rotate(-8 232 170)">
        <rect x={193} y={95} width={78} height={150} rx={12} fill="#1E2128" />
        <rect x={194.5} y={96.5} width={75} height={147} rx={11} fill="none" stroke="#5A606C" strokeWidth={1} />
        <rect x={198} y={100} width={68} height={140} rx={9} fill={T.screen} />
        <path d="M204 106h12M250 106h10" stroke="#7A8294" strokeWidth={1.6} strokeLinecap="round" />
        {/* D-3 알림 */}
        <g className="oap-art-breathe">
          <rect x={202} y={112} width={60} height={22} rx={5} fill="#FFFFFF" />
          <rect x={202} y={112} width={60} height={22} rx={5} fill="none" stroke="#D9DEE8" strokeWidth={0.8} />
          <circle cx={210} cy={123} r={3.6} fill={P.red} />
          <Label x={216} y={127} size={10} c={P.red} anchor="start" weight={800}>
            D-3
          </Label>
          <Lines x={239} y={119} w={19} rows={3} gap={4} c="#9AA3B5" th={1.4} />
        </g>
        {/* 계좌 카드(금액 흐림) */}
        <rect x={204} y={140} width={56} height={40} rx={6} fill="#3D74D6" />
        <path d="M209 149h18" stroke="#BFD4FF" strokeWidth={1.6} strokeLinecap="round" />
        <g filter={ids.url('soft')}>
          <Label x={232} y={170} size={13} c="#FFFFFF" weight={800}>
            2,481,300
          </Label>
        </g>
        {/* 목록 */}
        {[188, 202, 216].map((y) => (
          <g key={y}>
            <circle cx={208} cy={y} r={3.4} fill="#D3DCEC" />
            <path d={`M215 ${y - 1.5}h26M215 ${y + 2}h16`} stroke="#AEB6C6" strokeWidth={1.4} strokeLinecap="round" />
            <path d={`M248 ${y}h10`} stroke="#C2C9D6" strokeWidth={1.8} strokeLinecap="round" />
          </g>
        ))}
        <rect x={204} y={226} width={26} height={9} rx={4.5} fill="#E6ECF6" />
        <rect x={234} y={226} width={26} height={9} rx={4.5} fill="#3D74D6" />
        <path d="M198 100h30l-26 140h-4z" fill="#FFFFFF" opacity={0.18} />
      </g>

      {/* 손가락 끝(왼쪽 모서리) · 엄지 · 소매 */}
      <ellipse cx={186.5} cy={150} rx={5} ry={6} fill={P.skin} />
      <ellipse cx={189.5} cy={172} rx={5} ry={6} fill={P.skin} />
      <ellipse cx={192.5} cy={194} rx={5} ry={6} fill={P.skinShade} />
      <path d="M296 238c-12 -16 -30 -30 -44 -34c-7 -1 -10 6 -5 11c12 8 26 20 34 34z" fill={P.skin} />
      <path d="M248 205c2 -2 6 -2 8 1" stroke="#F7E2D0" strokeWidth={2} strokeLinecap="round" />
      <path d="M262 214q10 6 18 16" stroke="#F4F8FF" strokeWidth={1.2} fill="none" opacity={0.6} />
      <path d="M222 300L262 262H330L342 300Z" fill="#5A6478" />
      <path d="M262 262H330l2 6H258z" fill="#7A8498" />
      <Vignette ids={ids} />
    </>
  );
}
