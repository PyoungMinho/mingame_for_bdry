/**
 * b3-s02 09:00 — 식당 뒷문 앞, 출근 직전. 겨울 아침의 차가운 흰빛(흐린 하늘, 왼쪽 위에서 고르게).
 * 구도: 뒤 = 흰 하늘과 뒷골목 벽, 철문 뒷문(작은 창·차양), 오른쪽에 쌓인 음식 상자와 양파 망(흐리게, 낮은 대비),
 * 가운데 = 내려다본 내 몸 — 열린 롱패딩 앞섶 사이 허리에 두른 앞치마 자락, 위에서 늘어진 겨자색 목도리 끝,
 * 앞(크게) = 장갑 낀 손에 든 휴대폰. 화면 위쪽 은행 알림 배너(숫자는 흐린 줄), 아래 장바구니 목록(물건 칸·빼기 표시),
 * 엄지가 '비우기' 쪽에. 손 위로 입김.
 * 움직임: 입김, 알림 배너가 살짝 내려옴.
 */
import { useArtIds } from './palette';
import { HS, T3 } from './palette.b3';
import { Glow, GlowDef, Label, VGrad, Vignette, VignetteDef } from './parts';
import { Breath } from './parts.b3';

const T = T3.s2;

/** 장바구니 한 줄. y = 줄 위, tone = 물건 칸 색, gone = 빼는 중 */
function CartRow({ y, tone, gone }: { y: number; tone: string; gone?: boolean }) {
  return (
    <g opacity={gone ? 0.45 : 1}>
      <rect x={160} y={y} width={84} height={22} rx={3} fill="#FFFFFF" />
      <rect x={164} y={y + 3} width={16} height={16} rx={2.5} fill={tone} />
      <path d={`M186 ${y + 8}h34M186 ${y + 14}h20`} stroke="#B9C1CC" strokeWidth={2.2} strokeLinecap="round" />
      <path d={`M233 ${y + 7}l6 6M239 ${y + 7}l-6 6`} stroke="#9AA4B2" strokeWidth={1.6} strokeLinecap="round" />
      {gone && <path d={`M164 ${y + 11}h76`} stroke="#E5383B" strokeWidth={1.4} />}
    </g>
  );
}

export function B3S2Art() {
  const ids = useArtIds('b3s2');
  return (
    <>
      <defs>
        <VGrad ids={ids} name="sky" stops={[[0, T.skyTop], [1, T.skyBot]]} />
        <VGrad ids={ids} name="wall" stops={[[0, '#D4D9E0'], [1, '#B3BAC5']]} />
        <VGrad ids={ids} name="ground" stops={[[0, '#A7ADB8'], [1, '#868D9A']]} />
        <GlowDef ids={ids} name="screen" color="#F4F8FF" core={0.85} mid={0.3} />
        <GlowDef ids={ids} name="cold" color="#FFFFFF" core={0.7} mid={0.25} />
        <VGrad ids={ids} name="phone" x2="1" y2="0" stops={[[0, '#2A2F3A'], [1, '#14171E']]} />
        <VGrad ids={ids} name="apron" stops={[[0, HS.apron], [1, '#3E2F25']]} />
        <VignetteDef ids={ids} color="#4A5266" o={0.45} />
      </defs>

      {/* 뒤 — 흰 하늘 · 뒷골목 벽 */}
      <rect width={400} height={300} fill={ids.url('ground')} />
      <rect width={400} height={70} fill={ids.url('sky')} />
      <Glow ids={ids} name="cold" cx={60} cy={10} rx={160} ry={70} />
      <path d="M0 60H400V196H0Z" fill={ids.url('wall')} />
      <path d="M0 60H400V64H0Z" fill="#8E97A6" />
      <path d="M0 96H400M0 130H400M0 164H400" stroke="#A6AEBA" strokeWidth={1} opacity={0.6} />
      {/* 벽의 배관 */}
      <path d="M140 60V196M146 60V196" stroke="#9AA3B0" strokeWidth={2.2} />
      <path d="M140 108h6" stroke="#7E8794" strokeWidth={4} />
      {/* 뒷문 — 철문 · 작은 창 · 차양 */}
      <path d="M24 70h108l-6 -10h-96z" fill="#5E6A7C" />
      <path d="M36 84H120V200H36Z" fill={T.door} />
      <path d="M36 84H120V88H36Z" fill="#596476" />
      <rect x={50} y={98} width={26} height={18} rx={1.5} fill="#DCE6F0" />
      <path d="M50 98l14 18h12v-18z" fill="#FFFFFF" opacity={0.45} />
      <path d="M40 176H116V196H40Z" fill="#5E6A7C" />
      <rect x={104} y={136} width={10} height={4} rx={2} fill="#C9D0DA" />
      <path d="M36 84v116" stroke="#E8EEF6" strokeWidth={1.2} opacity={0.6} />
      {/* 오른쪽 — 쌓인 음식 상자 · 양파 망 */}
      <path d="M272 134H342V196H272Z" fill={T.box} />
      <path d="M272 134H342V142H272Z" fill="#D9BC96" />
      <path d="M306 134V196" stroke="#A88660" strokeWidth={1.2} />
      <path d="M284 96H332V134H284Z" fill="#D3B48C" />
      <path d="M284 96H332V102H284Z" fill="#E6CDA8" />
      <path d="M292 112h16M292 118h10" stroke="#9E7E58" strokeWidth={1.6} opacity={0.7} />
      <path d="M350 160q-6 -30 14 -40q20 10 14 40q-14 6 -28 0z" fill="#C58A4E" />
      <path d="M352 150l24 -6M354 140l20 -8M350 160l26 -10" stroke="#E0B070" strokeWidth={1} opacity={0.6} />
      <path d="M362 120l2 -8" stroke="#7A5A30" strokeWidth={1.6} />
      {/* 바닥(콘크리트, 잔설) */}
      <path d="M0 196H400" stroke="#7C8492" strokeWidth={1.4} />
      <path d="M150 204q30 -4 60 2q-30 6 -60 -2zM250 200q24 -2 40 2q-20 4 -40 -2z" fill="#EEF2F6" opacity={0.6} />

      {/* 가운데 — 내려다본 몸: 열린 패딩 앞섶 · 앞치마 · 목도리 끝 */}
      <path d="M40 300Q60 250 110 232L140 300Z" fill={HS.coat} />
      <path d="M360 300Q344 250 290 232L262 300Z" fill={HS.coat} />
      <path d="M58 270q30 -14 60 -18M330 266q-28 -12 -52 -16" stroke={HS.coatLine} strokeWidth={2} fill="none" />
      <path d="M110 232Q200 222 290 232L262 300H140Z" fill={ids.url('apron')} />
      <path d="M128 250Q200 240 272 250" stroke="#2E2219" strokeWidth={3} fill="none" />
      <path d="M118 236Q200 226 282 236" stroke="#8A7260" strokeWidth={1} fill="none" opacity={0.6} />
      {/* 목도리 끝(위에서 늘어짐, 가깝고 흐릿하게) */}
      <g opacity={0.95}>
        <path d="M60 0h44q-2 30 -10 62q-12 4 -26 -2q-6 -30 -8 -60z" fill={HS.scarf} />
        <path d="M60 0q4 34 8 60q-8 -2 -12 -6q-2 -26 4 -54z" fill={HS.scarfShade} />
        <path d="M82 0q-1 32 -2 62" stroke={HS.scarfShade} strokeWidth={1.4} opacity={0.7} />
        <path d="M70 62l-1 9M76 63v9M82 63v9M88 63l1 8M93 61l2 8" stroke={HS.scarf} strokeWidth={2} strokeLinecap="round" />
        <path d="M102 0q-2 30 -8 56" stroke={HS.scarfLit} strokeWidth={1.6} fill="none" opacity={0.8} />
      </g>

      {/* 앞 — 휴대폰(살짝 기울여) */}
      <Glow ids={ids} name="screen" cx={202} cy={140} rx={110} ry={110} o={0.5} />
      <g transform="rotate(-4 202 150)">
        <rect x={148} y={34} width={108} height={214} rx={14} fill={ids.url('phone')} />
        <rect x={153} y={39} width={98} height={204} rx={10} fill="#EEF1F5" />
        {/* 상태줄 — 시계 */}
        <Label x={166} y={52} size={7} c="#2A2F3A" anchor="start" weight={700}>
          9:00
        </Label>
        <path d="M232 47h12v5h-12z" fill="#2A2F3A" rx={1} />
        <rect x={190} y={44} width={24} height={7} rx={3.5} fill="#14171E" />
        {/* 은행 알림 배너(숫자는 흐린 줄) */}
        <g className="oap-art-b3-drop">
          <rect x={157} y={58} width={90} height={34} rx={7} fill="#FFFFFF" />
          <rect x={157} y={58} width={90} height={34} rx={7} fill="none" stroke="#D5DBE4" strokeWidth={0.8} />
          <rect x={163} y={64} width={12} height={12} rx={3} fill="#4C7BD9" />
          <path d="M166 70h6M169 67v6" stroke="#FFFFFF" strokeWidth={1.4} />
          <path d="M180 67h40" stroke="#5A6272" strokeWidth={2.4} strokeLinecap="round" />
          <path d="M180 74h28" stroke="#B5BDC8" strokeWidth={2} strokeLinecap="round" />
          <path d="M163 84h22" stroke="#E5383B" strokeWidth={3} strokeLinecap="round" opacity={0.7} />
          <path d="M190 84h30" stroke="#C9D0DA" strokeWidth={3} strokeLinecap="round" />
        </g>
        {/* 장바구니 — 제목줄 · 물건 칸 · 비우기 */}
        <path d="M159 104h7l2 9h12l2 -6h-14" stroke="#2A2F3A" strokeWidth={1.4} fill="none" strokeLinejoin="round" />
        <circle cx={170} cy={116} r={1.3} fill="#2A2F3A" />
        <circle cx={178} cy={116} r={1.3} fill="#2A2F3A" />
        <path d="M188 108h28" stroke="#5A6272" strokeWidth={2.4} strokeLinecap="round" />
        <CartRow y={124} tone="#E7A86A" gone />
        <CartRow y={150} tone="#9CC58A" gone />
        <CartRow y={176} tone="#E9A0B4" />
        <CartRow y={202} tone="#A9B8E2" />
      </g>

      {/* 장갑 낀 손 — 오른쪽 아래에서 받쳐 쥐고, 손가락 끝이 왼쪽 가장자리에, 엄지가 화면 위 */}
      <g>
        {/* 패딩 소매 */}
        <path d="M246 300L262 250Q276 236 300 240L346 262L360 300Z" fill={HS.coat} />
        <path d="M262 250Q276 236 300 240" stroke={HS.coatLine} strokeWidth={2} fill="none" />
        <path d="M290 262l40 14" stroke={HS.coatLine} strokeWidth={1.6} />
        {/* 손등·손바닥(폰 뒤에서 오른쪽 아래로) */}
        <path d="M150 248Q150 262 166 268L232 276Q262 274 270 252L276 214Q276 198 262 196L252 200L250 246Z" fill={HS.glove} />
        <path d="M252 200l10 -4q14 2 14 18l-6 38" stroke="#5E6579" strokeWidth={1.4} fill="none" opacity={0.8} />
        {/* 시보리 */}
        <path d="M262 258l20 -18" stroke="#3A3F50" strokeWidth={14} />
        <path d="M257 250l12 12M262 245l12 12M267 240l12 12M272 236l10 10" stroke="#2C3040" strokeWidth={1} />
        {/* 왼쪽 가장자리의 손가락 끝 셋 */}
        <path d="M154 176q-10 0 -10 8q0 7 10 8zM152 198q-10 0 -10 8q0 7 10 8zM152 220q-9 0 -9 7q0 7 9 7z" fill={HS.glove} />
        <path d="M146 180q-2 3 0 6M144 202q-2 3 0 6M145 224q-2 3 0 6" stroke="#6A7186" strokeWidth={1} fill="none" />
        {/* 엄지 — 화면 위 '빼기' 칸으로 */}
        <path d="M272 236Q262 222 250 212Q236 202 228 196Q220 190 224 184Q228 180 236 184Q254 194 274 210Z" fill="#474D61" />
        <path d="M226 186q4 -4 9 -1" stroke="#7A8298" strokeWidth={1.2} fill="none" />
        <path d="M240 196l6 6l6 -6M252 206l6 6" stroke="#5A6074" strokeWidth={1} fill="none" />
      </g>

      {/* 입김(위에서 손 위로) */}
      <Breath x={276} y={150} s={1.5} c="#FFFFFF" o={0.75} dir={-1} />
      <Breath x={290} y={136} s={1} c="#FFFFFF" o={0.5} dir={-1} delay />

      <Vignette ids={ids} />
    </>
  );
}
