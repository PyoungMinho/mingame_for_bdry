/**
 * b2-s04 13:40 — 5교시, 책상 밑에서 몰래 든 휴대폰. 바깥은 한낮이지만 책상 밑은 그늘, 빛은 휴대폰 화면의 찬 흰빛 하나.
 * 구도: 뒤 = 책상 밑 그늘 너머로 보이는 볕 든 교실 바닥과 앞자리 의자 다리,
 * 가운데 = 두 손에 쥔 휴대폰(말풍선들 — 글자는 줄, 맨 아래 내 말풍선 하나, 그 아래 텅 빈 대화창과 입력 커서),
 * 앞 = 위쪽 책상 밑판과 서랍 속 교과서 모서리, 아래쪽 남색 교복 무릎. 화면 빛이 엄지·손등·무릎 윗면에만 닿는다.
 * 움직임: 입력 커서 깜빡임, 화면 빛 떨림.
 */
import { useArtIds } from './palette';
import { B2, U } from './palette.b2';
import { Glow, GlowDef, Lines, VGrad, Vignette, VignetteDef } from './parts';

const T = B2.s4;
/** 화면 빛을 받은 손(찬빛 쪽은 밝고 푸르게, 반대쪽은 어둡게) */
const HAND = { lit: '#E6CFC4', mid: '#B99A92', dark: '#5E4A50', nail: '#F2E2DC' };

export function B2S4Art() {
  const ids = useArtIds('b2s4');
  return (
    <>
      <defs>
        <VGrad ids={ids} name="under" stops={[[0, '#10151E'], [0.5, T.under], [1, '#121722']]} />
        <VGrad ids={ids} name="floor" stops={[[0, '#7C756A'], [1, '#A89C86']]} />
        <VGrad ids={ids} name="screen" stops={[[0, '#F4F8FF'], [1, T.screen]]} />
        <VGrad ids={ids} name="knee" stops={[[0, '#4A5A8E'], [0.35, U.navy], [1, '#121830']]} />
        <GlowDef ids={ids} name="cold" color={T.glow} core={0.75} mid={0.25} />
        <GlowDef ids={ids} name="day" color="#FFE9BE" core={0.55} mid={0.2} />
        <VignetteDef ids={ids} color="#05070C" o={0.85} />
      </defs>

      {/* 뒤 — 책상 밑 그늘, 그 너머 볕 든 교실 바닥 */}
      <rect width={400} height={300} fill={ids.url('under')} />
      <path d="M0 64H400V128H0Z" fill={ids.url('floor')} opacity={0.5} />
      <Glow ids={ids} name="day" cx={70} cy={100} rx={110} ry={34} o={0.8} />
      <Glow ids={ids} name="day" cx={350} cy={96} rx={70} ry={22} o={0.5} />
      {/* 앞자리 의자 다리 · 남의 운동화 */}
      <path d="M44 64v62M92 64v58M318 64v60M360 64v58" stroke="#2E3440" strokeWidth={3.4} />
      <path d="M40 124h56M314 122h50" stroke="#2E3440" strokeWidth={2} />
      <path d="M118 118q0 -8 10 -8h14q6 0 8 6v4h-32z" fill="#C9CDD4" opacity={0.75} />
      <path d="M278 116q0 -8 10 -8h14q6 0 8 6v4h-32z" fill="#B9BEC8" opacity={0.6} />
      <rect x={0} y={60} width={400} height={74} fill="#0E121A" opacity={0.35} />

      {/* 앞 위 — 책상 밑판 · 서랍 속 교과서 모서리 */}
      <path d="M0 0H400V40H0Z" fill="#1B1714" />
      <path d="M0 40H400V52H0Z" fill="#26201C" />
      <path d="M0 52H400" stroke="#4A3E34" strokeWidth={1.4} />
      <g>
        <path d="M54 40h66v8h-66z" fill="#3E5C86" />
        <path d="M120 40h52v6h-52z" fill="#8E3E3A" />
        <path d="M172 40h40v9h-40z" fill="#C9B07A" />
        <path d="M212 40h30v5h-30z" fill="#4E7A5E" />
        <path d="M54 48h66M172 49h40" stroke="#E6EEF8" strokeWidth={0.8} opacity={0.4} />
        <path d="M60 46h20M178 47h18" stroke="#FFFFFF" strokeWidth={1} opacity={0.35} />
      </g>

      {/* 화면 빛이 둘레에 번짐 */}
      <Glow ids={ids} name="cold" cx={200} cy={150} rx={190} ry={130} o={0.55} className="oap-art-flicker" />

      {/* 앞 아래 — 교복 무릎 두 개(윗면에 화면 빛) · 사이로 보이는 바닥 그늘 */}
      <path d="M52 300V246q0 -48 66 -52q60 -2 76 40q4 12 4 26V300Z" fill={ids.url('knee')} />
      <path d="M348 300V246q0 -48 -66 -52q-60 -2 -76 40q-4 12 -4 26V300Z" fill={ids.url('knee')} />
      <path d="M78 214q36 -18 88 -6M322 214q-36 -18 -88 -6" stroke="#9AAEE6" strokeWidth={2} fill="none" opacity={0.6} />
      <path d="M150 220q14 10 20 28M250 220q-14 10 -20 28M92 236q10 -6 24 -6M308 236q-10 -6 -24 -6" stroke="#10152A" strokeWidth={1.6} fill="none" opacity={0.8} />
      {/* 무릎 위로 떨어지는 화면 빛 */}
      <Glow ids={ids} name="cold" cx={200} cy={222} rx={120} ry={30} o={0.45} />

      {/* 가운데 — 휴대폰(살짝 기울어짐) */}
      <g transform="rotate(-5 200 150)">
        {/* 몸체 · 화면 */}
        <rect x={152} y={58} width={96} height={180} rx={12} fill="#0B0D12" />
        <rect x={154} y={60} width={92} height={176} rx={10.5} fill="none" stroke="#5A6478" strokeWidth={0.8} opacity={0.6} />
        <g className="oap-art-flicker">
          <rect x={158} y={64} width={84} height={168} rx={7} fill={ids.url('screen')} />
        </g>
        {/* 대화방 머리줄 */}
        <rect x={158} y={64} width={84} height={18} rx={7} fill="#DCE6F4" />
        <path d="M158 76h84v6h-84z" fill="#DCE6F4" />
        <path d="M164 74l3 -3M164 74l3 3" stroke="#6A7890" strokeWidth={1.2} strokeLinecap="round" />
        <path d="M184 74h30" stroke="#6A7890" strokeWidth={2} strokeLinecap="round" />
        <path d="M218 74h6" stroke="#9AA6BA" strokeWidth={2} strokeLinecap="round" />
        {/* 남들의 말풍선(왼쪽) — 동그란 사진 + 줄 글자 */}
        {[
          [88, 40, 1],
          [104, 30, 1],
          [120, 48, 2],
        ].map(([y, w, rows], i) => (
          <g key={i}>
            <circle cx={167} cy={y + 4} r={4.6} fill={['#9FB8D8', '#C9A6B8', '#A8C4A0'][i]} />
            <rect x={175} y={y} width={w} height={rows === 2 ? 17 : 11} rx={5} fill="#FFFFFF" />
            <Lines x={179} y={y + 5.5} w={w - 10} rows={rows} gap={6} th={1.6} c="#8A96AA" o={0.9} />
          </g>
        ))}
        {/* 내 말풍선(오른쪽, 맨 아래) */}
        <rect x={194} y={146} width={42} height={17} rx={5} fill="#BFD6FF" />
        <Lines x={198} y={151.5} w={32} rows={2} gap={6} th={1.6} c="#4E6898" o={0.9} />
        <path d="M184 160h7" stroke="#9AA6BA" strokeWidth={1.2} strokeLinecap="round" />
        {/* 그 아래 — 텅 빈 대화창 */}
        {/* 입력창 + 깜빡이는 커서 */}
        <rect x={162} y={212} width={64} height={14} rx={7} fill="#FFFFFF" stroke="#C6D2E4" strokeWidth={0.8} />
        <path className="oap-art-blink" d="M168 215.4v7.2" stroke="#2E5AD0" strokeWidth={1.4} strokeLinecap="round" />
        <circle cx={234} cy={219} r={6} fill="#C6D2E4" />
        <path d="M231.6 219h4.8M234 216.6l2.4 2.4l-2.4 2.4" stroke="#FFFFFF" strokeWidth={1.2} fill="none" strokeLinecap="round" />
        {/* 유리 반사 */}
        <path d="M158 64h30l-30 60z" fill="#FFFFFF" opacity={0.18} />

        {/* 두 손 — 손가락이 옆면을 감싸고, 엄지가 화면 아래에 */}
        {/* 왼손: 손바닥·손가락(옆면) */}
        <path d="M156 168q-18 8 -22 40q-2 30 8 50q12 8 20 -2z" fill={HAND.dark} />
        <path d="M136 212q0 -26 16 -40" stroke={HAND.mid} strokeWidth={1.2} fill="none" opacity={0.7} />
        <path d="M148 172q8 -2 9 6l1 10q-2 6 -8 4zM147 192q8 -2 10 6l1 10q-2 6 -9 4zM146 212q8 -2 10 6l0 8q-2 6 -9 4z" fill={HAND.mid} />
        <path d="M152 176q4 0 5 6M151 196q4 0 5 6M150 216q4 0 5 6" stroke={HAND.lit} strokeWidth={1.2} fill="none" opacity={0.8} />
        {/* 왼손 엄지(화면 위로) */}
        <path d="M134 230q10 -20 30 -24q10 -2 12 6q0 6 -8 8q-14 4 -22 18z" fill={HAND.lit} />
        <path d="M164 207q8 -1 10 4q0 3 -4 4z" fill={HAND.nail} />
        <path d="M140 228q8 -12 22 -16" stroke="#FFFFFF" strokeWidth={1.2} fill="none" opacity={0.6} />
        {/* 오른손 */}
        <path d="M244 168q18 8 22 40q2 30 -8 50q-12 8 -20 -2z" fill={HAND.dark} />
        <path d="M264 212q0 -26 -16 -40" stroke={HAND.mid} strokeWidth={1.2} fill="none" opacity={0.7} />
        <path d="M252 172q-8 -2 -9 6l-1 10q2 6 8 4zM253 192q-8 -2 -10 6l-1 10q2 6 9 4zM254 212q-8 -2 -10 6l0 8q2 6 9 4z" fill={HAND.mid} />
        <path d="M248 176q-4 0 -5 6M249 196q-4 0 -5 6M250 216q-4 0 -5 6" stroke={HAND.lit} strokeWidth={1.2} fill="none" opacity={0.8} />
        {/* 오른손 엄지 — 입력창 위에서 멈춤 */}
        <path d="M268 234q-8 -24 -30 -32q-10 -3 -13 5q-1 6 7 9q14 6 20 22z" fill={HAND.lit} />
        <path d="M228 200q-8 0 -8 5q1 3 5 3z" fill={HAND.nail} />
        <path d="M262 230q-6 -14 -24 -24" stroke="#FFFFFF" strokeWidth={1.2} fill="none" opacity={0.6} />
      </g>
      {/* 손목 · 아래팔(반팔이라 맨팔, 그늘 속) */}
      <path d="M118 300l26 -48l24 4l-14 44z" fill="#4E3E44" />
      <path d="M282 300l-26 -48l-24 4l14 44z" fill="#46383E" />
      <path d="M144 252l24 4" stroke={HAND.mid} strokeWidth={1.2} opacity={0.7} />
      <path d="M256 252l-24 4" stroke={HAND.mid} strokeWidth={1.2} opacity={0.7} />
      <Vignette ids={ids} />
    </>
  );
}
