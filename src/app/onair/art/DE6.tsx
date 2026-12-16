/**
 * b3-s14 18:30 — 잔디밭에 눕는 저녁. 위에서 내려다본 구도. 해질녘 금빛이 왼쪽(서쪽)에서 낮게, 그림자는 오른쪽으로 길게.
 * 구도: 뒤(바닥) = 금빛이 비껴 드는 잔디(왼쪽은 금빛, 오른쪽으로 갈수록 그늘진 초록), 풀결, 흩어진 꽃잎.
 *  가운데 = 대자로 누운 다은이 — 얼굴은 펼쳐 엎은 책으로 덮고, 단발이 풀 위로 퍼짐, 하늘색 후드집업(지퍼·끈), 청바지,
 *  벗은 발엔 양말만. 두 팔을 벌려 손바닥이 하늘로(손가락이 조금 굽음). 몸 오른쪽으로 짧은 그림자.
 *  옆 = 벗어 둔 흰 운동화 한 켤레(하나는 넘어짐)와 책이 미끄러져 나온 에코백, 그 그림자도 오른쪽으로 길게.
 *  위 = 화면 왼쪽 밖 나무가 드리운 큰 그림자가 사람 위로 비스듬히 걸침(잎 틈으로 금빛이 샘).
 * 움직임: 나무 그림자가 아주 느리게 흔들림, 금빛 숨쉬기.
 */
import { P, rng, r1, useArtIds } from './palette';
import { BL, DE } from './palette.daeun';
import { Glow, GlowDef, VGrad, Vignette, VignetteDef } from './parts';
import { EcoBag, FallenPetals, Petal } from './parts.daeun';

const T = {
  grass: '#7E9C58',
  grassLit: '#C2C46A',
  grassGold: '#E2C46A',
  grassShade: '#4C6646',
  shadow: '#2E4436',
  gold: '#FFC86E',
  sock: '#E9E6E0',
  book: '#3E6A6E',
  bookLit: '#5E8E90',
} as const;

/** 하늘을 향한 손바닥(위에서 본 모습). 손목 = (0,0), 손가락은 -y 쪽. side = 엄지가 있는 쪽 */
function OpenHand({ x, y, r, side }: { x: number; y: number; r: number; side: -1 | 1 }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r}) scale(${side} 1)`} stroke="#B4805F" strokeWidth={0.6} strokeLinejoin="round">
      {/* 손가락 넷 — 살짝 굽어 끝이 안으로 */}
      <path d="M-5.6 -9.6Q-7.2 -13 -6.8 -16Q-5.8 -17.4 -4.6 -16.4Q-4 -13.4 -3.6 -10Z" fill={P.skin} />
      <path d="M-3 -10.6Q-3.6 -15.4 -2.8 -18.6Q-1.6 -19.8 -0.4 -18.6Q0 -15 -0.6 -10.8Z" fill={P.skin} />
      <path d="M0 -10.6Q0.6 -15 1.6 -18Q2.8 -19 3.8 -17.8Q3.6 -14.4 2.4 -10.4Z" fill={P.skin} />
      <path d="M3 -10Q4.6 -13 6 -15Q7.2 -15.6 7.8 -14.4Q7 -11.6 5 -9Z" fill={P.skin} />
      {/* 엄지 — 옆으로 벌어짐 */}
      <path d="M-5.4 -4Q-9 -5.6 -11 -8.6Q-11.4 -10 -10 -10.2Q-7.6 -8.6 -4.6 -7.6Z" fill="#E9BC98" />
      {/* 손바닥 */}
      <path d="M-5.6 -10.4Q0 -12 5.6 -9.4Q7 -4 4.4 0.6Q0 2.2 -4 0.8Q-6.6 -3 -5.6 -10.4Z" fill="#F4CFB0" />
      <g fill="none" stroke={P.skinShade} strokeWidth={0.6}>
        <path d="M-4 -6.6Q0 -4.4 4.4 -7" />
        <path d="M-3.6 -2.4Q-1 -5 2 -9" opacity={0.6} />
        <path d="M-6.4 -14q1 0.4 2 0M-3.2 -15.6q1.2 0.4 2.2 0M0.6 -15q1.2 0.4 2.2 -0.2M4.4 -12.6q1 0.4 2 -0.2" />
      </g>
      <path d="M-5 -10Q-6 -4 -3.6 0.4" stroke="#FFE2B8" strokeWidth={1} fill="none" opacity={0.9} />
    </g>
  );
}

/** 운동화(위에서). x,y = 가운데, r = 방향(앞코가 -y). fallen = 옆으로 넘어짐 */
function Sneaker({ x, y, r, fallen }: { x: number; y: number; r: number; fallen?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r})`}>
      {/* 그림자(오른쪽으로 길게) */}
      <path d="M-7 -14Q0 -18 7 -14L9 14Q0 18 -9 14Z" fill={T.shadow} opacity={0.35} transform={`rotate(${-r}) translate(10 3) rotate(${r})`} />
      {fallen ? (
        <g>
          <path d="M-6 -15Q0 -19 6 -15L7.4 12Q0 17 -7.4 12Z" fill={DE.shoeShade} />
          <path d="M-7.4 6Q0 9 7.4 6V12Q0 17 -7.4 12Z" fill="#B9B4AC" />
          <path d="M-6 -15Q0 -19 6 -15L6.4 2Q0 4 -6.4 2Z" fill={DE.shoe} />
          <path d="M-4 -6h8M-4 -2h8" stroke="#C9C5BE" strokeWidth={0.8} />
        </g>
      ) : (
        <g>
          <path d="M-6.4 -15Q0 -19 6.4 -15L7.4 12Q0 17 -7.4 12Z" fill={DE.shoe} />
          <path d="M-4 -4Q0 -7 4 -4L4.6 8Q0 10.6 -4.6 8Z" fill="#8E8A84" />
          <path d="M-4.2 -2Q0 -4 4.2 -2L4.4 6Q0 8 -4.4 6Z" fill="#5E5A56" />
          <path d="M-3.6 -10h7.2M-3.8 -7.4h7.6M-4 -4.8h8" stroke="#D6D2CA" strokeWidth={0.9} />
          <path d="M-6.4 -15Q0 -19 6.4 -15" stroke="#FFFFFF" strokeWidth={1} fill="none" />
          <path d="M6.6 -10L7.4 12" stroke={DE.shoeShade} strokeWidth={1.2} />
        </g>
      )}
    </g>
  );
}

export function DE6Art() {
  const ids = useArtIds('de6');
  // 풀결(짧은 획)
  const rnd = rng(1830);
  let blades = '';
  for (let i = 0; i < 260; i++) {
    const x = rnd() * 400;
    const y = rnd() * 300;
    const l = 2 + rnd() * 2.6;
    blades += `M${r1(x)} ${r1(y)}l${r1(0.8 + rnd() * 0.8)} ${r1(-l)}`;
  }
  // 나무 그림자 잎 덩이
  const leaf = rng(1831);
  // 왼쪽 위에서 오른쪽 아래로 비스듬한 띠 모양(사람 가슴 위를 지남)
  const leaves = Array.from({ length: 70 }, () => {
    const x = -30 + leaf() * 300;
    return [r1(x), r1(20 + x * 0.42 + (leaf() - 0.5) * 58), r1(5 + leaf() * 9)] as const;
  });
  // 잎 틈으로 새는 금빛 동그라미
  const flecks = Array.from({ length: 14 }, () => {
    const x = leaf() * 250;
    return [r1(x), r1(24 + x * 0.42 + (leaf() - 0.5) * 40), r1(1.8 + leaf() * 2.6)] as const;
  });
  return (
    <>
      <defs>
        <VGrad ids={ids} name="grass" x2="1" y2="0.3" stops={[[0, T.grassGold], [0.35, T.grassLit], [0.7, T.grass], [1, T.grassShade]]} />
        <GlowDef ids={ids} name="gold" color={T.gold} core={0.75} mid={0.3} />
        <VGrad ids={ids} name="hoodie" x2="1" y2="0.2" stops={[[0, '#E4EEF2'], [0.4, DE.hoodie], [1, DE.hoodieShade]]} />
        <VGrad ids={ids} name="jeans" x2="1" y2="0" stops={[[0, '#6A759A'], [0.5, DE.pants], [1, DE.pantsShade]]} />
        <VignetteDef ids={ids} color="#2A2014" o={0.55} />
      </defs>

      {/* 바닥 — 금빛이 비껴 드는 잔디 */}
      <rect width={400} height={300} fill={ids.url('grass')} />
      <path d={blades} stroke={T.grassShade} strokeWidth={0.8} strokeLinecap="round" opacity={0.45} />
      <path d={blades} stroke="#F2DE8A" strokeWidth={0.6} strokeLinecap="round" opacity={0.25} transform="translate(-1 0)" />
      <Glow ids={ids} name="gold" cx={-10} cy={150} rx={220} ry={200} className="oap-art-breathe" />
      <FallenPetals seed={1832} n={44} x0={10} y0={10} x1={390} y1={290} s={1.6} sy={1} o={0.9} />

      {/* 에코백(왼쪽 위, 책이 미끄러져 나옴) + 그림자 */}
      <g transform="translate(112 214) rotate(-18)">
        <path d="M-30 -40H28L32 4H-34Z" fill={T.shadow} opacity={0.3} transform="rotate(18) translate(12 6) rotate(-18)" />
        <EcoBag x={0} y={0} w={56} h={46} strap light={-1} />
        <g transform="translate(26 -58) rotate(22)">
          <rect x={-10} y={-14} width={22} height={28} rx={1} fill={DE.book2} />
          <rect x={-10} y={-14} width={3} height={28} fill="#B2552E" />
          <path d="M12 -13v26" stroke="#F4EEDF" strokeWidth={2} />
        </g>
      </g>

      {/* 운동화 한 켤레(오른쪽 아래, 하나는 넘어짐) */}
      <Sneaker x={278} y={222} r={18} />
      <Sneaker x={304} y={202} r={70} fallen />

      {/* 사람 — 몸 그림자(오른쪽으로 조금) */}
      <g transform="translate(198 140) rotate(-10)">
        <g transform="translate(7 3)" fill={T.shadow} opacity={0.32}>
          <path d="M-20 -64Q0 -70 20 -64L24 -10Q24 0 14 2L36 72L20 78L2 18L-2 18L-19 80L-37 74L-14 2Q-24 0 -24 -10Z" />
          <path d="M-17 -67L-40 -73L-58 -84L-63 -73L-43 -59L-20 -50ZM17 -67L38 -76L52 -92L62 -85L46 -66L20 -50Z" />
          <ellipse cx={0} cy={-88} rx={28} ry={22} />
        </g>

        {/* 퍼진 단발(머리 밑으로) */}
        <path d="M-25 -76Q-33 -88 -27 -100Q-20 -112 -6 -114Q8 -116 20 -108Q32 -98 30 -86Q30 -76 24 -70Q12 -66 0 -66Q-14 -66 -25 -76Z" fill={DE.hair} />
        <path d="M-22 -96Q-14 -108 0 -110M8 -110Q20 -108 26 -96" stroke="#9A7460" strokeWidth={1.2} fill="none" opacity={0.8} strokeLinecap="round" />

        {/* 두 팔 — 대자로 벌림(팔꿈치가 조금 굽고, 오른팔이 더 위로) */}
        <path d="M-17 -67L-40 -73L-58 -84L-63 -73L-43 -59L-20 -50Z" fill={ids.url('hoodie')} />
        <path d="M17 -67L38 -76L52 -92L62 -85L46 -66L20 -50Z" fill={DE.hoodieShade} />
        <path d="M-40 -73L-43 -59" stroke={DE.hoodieShade} strokeWidth={1} opacity={0.6} />
        <path d="M38 -76L46 -66" stroke={DE.hoodieDeep} strokeWidth={1} opacity={0.6} />
        {/* 소매 끝 고무단 */}
        <path d="M-58 -84L-63 -73L-59 -71.4L-54 -82Z" fill={DE.hoodieShade} />
        <path d="M52 -92L62 -85L59 -82L49 -89Z" fill={DE.hoodieDeep} opacity={0.8} />
        <path d="M-17 -67L-40 -73L-58 -84" stroke="#FFF0D0" strokeWidth={1.2} fill="none" opacity={0.75} />
        {/* 손목 · 손바닥 */}
        <path d="M-60 -84l-6 -1l-2 8l6 1.4z" fill={P.skin} />
        <path d="M55 -91l5 -4l5 6l-4 3z" fill={P.skinShade} />
        <OpenHand x={-66} y={-80} r={-100} side={1} />
        <OpenHand x={62} y={-93} r={128} side={-1} />

        {/* 다리(청바지) · 양말 발 */}
        <path d="M-20 -8L-35 70L-18 75L1 12Z" fill={ids.url('jeans')} />
        <path d="M20 -8L34 68L18 73L-1 12Z" fill={DE.pantsShade} />
        <path d="M-1 12L1 12" stroke={DE.pantsShade} strokeWidth={2} />
        <path d="M-10 0L-26 70M10 0L26 68" stroke="#55628A" strokeWidth={0.8} opacity={0.6} />
        <path d="M-35 70L-18 75L-21 88Q-28 93 -35 87Z" fill={T.sock} />
        <path d="M34 68L18 73L21 86Q28 91 35 85Z" fill="#C9C4BA" />
        <path d="M-35 70L-18 75" stroke="#B8B2A8" strokeWidth={1.2} />
        <path d="M34 68L18 73" stroke="#A8A298" strokeWidth={1.2} />

        {/* 후드집업 몸통 — 위에서 보니 앞판(지퍼 · 끈 · 주머니) */}
        <path d="M-20 -64Q0 -70 20 -64L23 -12Q23 -2 14 0H-14Q-23 -2 -23 -12Z" fill={ids.url('hoodie')} />
        <path d="M-23 -16H23V-10Q23 -2 14 0H-14Q-23 -2 -23 -10Z" fill={DE.hoodieShade} />
        <path d="M0 -66V0" stroke={DE.hoodieDeep} strokeWidth={1.2} />
        <path d="M0 -66V0" stroke="#E8EEF2" strokeWidth={0.4} strokeDasharray="1 1.2" />
        <rect x={-1.6} y={-52} width={3.2} height={5} rx={0.8} fill="#C9D2DA" />
        <path d="M-15 -36Q-12 -26 -14 -18M15 -36Q12 -26 14 -18" stroke={DE.hoodieShade} strokeWidth={1.2} fill="none" />
        {/* 목 둘레 모자(머리 밑으로 깔림) · 끈 */}
        <path d="M-16 -64Q-20 -74 -12 -76Q0 -72 12 -76Q20 -74 16 -64Q0 -70 -16 -64Z" fill={DE.hoodieShade} />
        <path d="M-4 -66L-6 -48M4 -66L6 -50" stroke="#F4F4F2" strokeWidth={1.2} strokeLinecap="round" />
        <circle cx={-6} cy={-47.4} r={1} fill="#D6D8DA" />
        <circle cx={6} cy={-49.4} r={1} fill="#D6D8DA" />
        {/* 왼쪽(해 쪽) 금빛 테두리 */}
        <path d="M-20 -63L-23 -12" stroke="#FFE2A0" strokeWidth={1.4} opacity={0.8} />

        {/* 얼굴을 덮은 펼친 책(엎어 둠, 등이 위로) */}
        <g transform="translate(0 -88) rotate(4)">
          <path d="M-20 -12L0 -14L20 -12L20 14L0 12L-20 14Z" fill={T.shadow} opacity={0.3} transform="translate(4 2)" />
          <path d="M-21 -11L0 -13L21 -11L21 13L0 11L-21 13Z" fill="#F4EEDF" />
          <path d="M-19 -12.4L0 -14.4L19 -12.4L19 11.6L0 9.6L-19 11.6Z" fill={T.book} />
          <path d="M0 -14.4V9.6" stroke="#244A4E" strokeWidth={2.4} />
          <path d="M-19 -12.4L0 -14.4L0 -12L-19 -10Z" fill={T.bookLit} />
          <path d="M-14 -4h9M-14 -1h7M6 -4h9" stroke="#C9D8D2" strokeWidth={0.8} opacity={0.6} />
          <path d="M-21 13L-19 11.6M21 13L19 11.6" stroke="#D6CCB6" strokeWidth={1} />
        </g>

        {/* 옷 위에 얹힌 꽃잎 */}
        <Petal x={-8} y={-30} s={1.6} r={30} c={BL.lit} />
        <Petal x={10} y={-56} s={1.5} r={110} />
        <Petal x={-26} y={40} s={1.4} r={70} c={BL.deep} />
      </g>

      {/* 위 — 왼쪽 밖 나무의 그림자가 사람 위로 비스듬히(아주 느리게 흔들림) */}
      <g className="oap-art-de-shade">
        <g fill={T.shadow} opacity={0.34}>
          <path d="M-20 22L40 30L38 40L-20 34Z" />
          {leaves.map(([x, y, rr], i) => (
            <ellipse key={i} cx={x} cy={y} rx={rr * 1.25} ry={rr * 0.8} transform={`rotate(${(i * 47) % 180} ${x} ${y})`} />
          ))}
        </g>
        <g fill={T.gold} opacity={0.5}>
          {flecks.map(([x, y, rr], i) => (
            <ellipse key={i} cx={x} cy={y} rx={rr * 1.4} ry={rr} />
          ))}
        </g>
      </g>

      <Vignette ids={ids} />
    </>
  );
}
