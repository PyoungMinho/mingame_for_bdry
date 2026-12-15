/**
 * b3-s05 17:30 — 원룸 책상, 해질녘. 두 빛: 왼쪽 창의 주황(벽에 창 모양으로 비스듬히) + 노트북 화면의 흰빛(손과 책상에).
 * 구도: 뒤 = 왼쪽 창(주황에서 남색으로 넘어가는 겨울 하늘, 건물 실루엣)과 오른쪽 벽에 눕는 주황 창빛, 벽의 포스트잇 "마감 18:00",
 * 가운데 = 노트북 화면(지원서 양식 — 칸과 줄, 구석 시계 17:30, 오른쪽 아래 '저장' 단추), 옆의 식은 머그,
 * 앞 = 키보드 위의 두 손(회색 후드 소매), 오른손 검지가 저장 단추를 연달아 누름(작은 눌림 표시).
 * 움직임: 커서 깜빡임, 화면 빛 떨림.
 */
import { P, rng, r1, useArtIds } from './palette';
import { HS, T3 } from './palette.b3';
import { Glow, GlowDef, Label, Lines, Mug, VGrad, Vignette, VignetteDef } from './parts';

const T = T3.s5;

export function B3S5Art() {
  const ids = useArtIds('b3s5');
  // 창 밖 건물 실루엣과 몇 개 켜진 창
  const rnd = rng(1730);
  let city = 'M34 140';
  let lit = '';
  for (let x = 34; x < 136; ) {
    const w = 10 + rnd() * 16;
    const h = 14 + rnd() * 40;
    city += `V${r1(140 - h)}H${r1(Math.min(136, x + w))}`;
    if (rnd() < 0.6) lit += `M${r1(x + 3)} ${r1(140 - h + 5)}h2.4v2h-2.4z`;
    x += w;
  }
  city += 'V140Z';
  return (
    <>
      <defs>
        <VGrad ids={ids} name="wall" stops={[[0, T.wall], [1, T.wallLow]]} />
        <VGrad ids={ids} name="sky" stops={[[0, T.skyTop], [0.55, T.skyMid], [1, T.skyBot]]} />
        <VGrad ids={ids} name="desk" stops={[[0, '#7A6252'], [1, '#4A382E']]} />
        <GlowDef ids={ids} name="screen" color="#DDE9FF" core={0.8} mid={0.28} />
        <GlowDef ids={ids} name="dusk" color="#FFA65E" core={0.6} mid={0.2} />
        <VGrad ids={ids} name="patch" x2="1" y2="0" stops={[[0, '#FFA866', 0.55], [1, '#FF8A5A', 0.3]]} />
        <VGrad ids={ids} name="sleeve" stops={[[0, HS.hoodieLit], [1, HS.hoodieShade]]} />
        <VignetteDef ids={ids} color="#120E1E" o={0.7} />
      </defs>

      {/* 뒤 — 벽 */}
      <rect width={400} height={300} fill={ids.url('wall')} />

      {/* 왼쪽 창 — 해질녘 하늘 */}
      <path d="M24 18H146V150H24Z" fill="#2A2234" />
      <rect x={30} y={24} width={110} height={120} fill={ids.url('sky')} />
      <circle cx={112} cy={128} r={8} fill="#FFD9A0" opacity={0.9} />
      <Glow ids={ids} name="dusk" cx={100} cy={130} rx={70} ry={40} />
      <path d={city} fill="#2A2440" />
      <path d={lit} fill="#FFC673" opacity={0.85} />
      <circle className="oap-art-twinkle" cx={52} cy={40} r={0.9} fill="#FFFFFF" />
      <path d="M84 24v120M30 82h110" stroke="#2A2234" strokeWidth={3} />
      <path d="M20 150H150V156H20Z" fill="#6A5464" />
      <path d="M20 150H150" stroke="#FFB27A" strokeWidth={1} opacity={0.7} />

      {/* 오른쪽 벽에 눕는 주황 창빛 */}
      <g opacity={0.75}>
        <path d="M232 30L290 22V96L232 100Z" fill={ids.url('patch')} />
        <path d="M296 21L352 13V90L296 95Z" fill={ids.url('patch')} />
        <path d="M232 104L290 100V150L232 152Z" fill={ids.url('patch')} opacity={0.8} />
        <path d="M296 99L352 94V146L296 149Z" fill={ids.url('patch')} opacity={0.8} />
      </g>
      {/* 포스트잇 "마감 18:00" (창빛 안) */}
      <g transform="translate(-10 -26) rotate(-4 314 60)">
        <rect x={296} y={40} width={38} height={36} fill="#FFE07A" />
        <path d="M296 40h38v6h-38z" fill="#000" opacity={0.06} />
        <Label x={315} y={56} size={8.6} c="#4A3A20" weight={800}>
          마감
        </Label>
        <Label x={315} y={69} size={8.6} c="#C0392B" weight={800} mono>
          18:00
        </Label>
      </g>
      

      {/* 책상 */}
      <path d="M0 176H400V300H0Z" fill={ids.url('desk')} />
      <path d="M0 176H400" stroke="#A88870" strokeWidth={1.4} />
      <Glow ids={ids} name="screen" cx={206} cy={200} rx={160} ry={70} o={0.7} className="oap-art-flicker" />

      {/* 식은 머그(김 없음) */}
      <path d="M316 200l30 4v3l-30 -3z" fill="#1E1620" opacity={0.4} />
      <Mug x={316} y={202} s={1.1} body="#E4DCE6" shade="#9A8EA6" rim="#F6F0F8" coffee="#3A2A24" light={-1} />

      {/* 노트북 — 화면 */}
      <g>
        <path d="M118 52H292V172H118Z" fill="#1A1C24" />
        <rect x={124} y={58} width={162} height={108} fill={T.screen} />
        <g className="oap-art-flicker">
          {/* 창 머리 · 시계 */}
          <rect x={124} y={58} width={162} height={10} fill="#C9D4E6" />
          <circle cx={130} cy={63} r={1.6} fill="#E5383B" />
          <circle cx={135.6} cy={63} r={1.6} fill="#FFB54C" />
          <circle cx={141.2} cy={63} r={1.6} fill="#5CC46A" />
          <Label x={282} y={66} size={7} c="#1B1F2B" anchor="end" weight={800} mono>
            17:30
          </Label>
          {/* 양식 제목 · 칸 */}
          <path d="M134 78h62" stroke="#2A3550" strokeWidth={3.4} strokeLinecap="round" />
          <path d="M134 88h20M134 102h20M210 88h20" stroke="#8A96AC" strokeWidth={1.6} strokeLinecap="round" />
          <rect x={158} y={84} width={46} height={8} rx={1.5} fill="#FFFFFF" stroke="#B9C4D6" strokeWidth={0.8} />
          <rect x={234} y={84} width={44} height={8} rx={1.5} fill="#FFFFFF" stroke="#B9C4D6" strokeWidth={0.8} />
          <rect x={158} y={98} width={120} height={8} rx={1.5} fill="#FFFFFF" stroke="#B9C4D6" strokeWidth={0.8} />
          <path d="M162 88h26M238 88h20M162 102h60" stroke="#5A6680" strokeWidth={1.4} strokeLinecap="round" />
          {/* 자기소개 칸 — 글줄과 커서 */}
          <path d="M134 116h30" stroke="#8A96AC" strokeWidth={1.6} strokeLinecap="round" />
          <rect x={134} y={120} width={144} height={34} rx={1.5} fill="#FFFFFF" stroke="#7FA2E0" strokeWidth={1} />
          <Lines x={139} y={127} w={130} rows={4} gap={6} c="#5A6680" th={1.4} />
          <rect className="oap-art-blink" x={213} y={142.4} width={1.4} height={6} fill="#2A5ADF" />
          {/* 저장 단추 · 저장 표시 */}
          <rect x={244} y={156} width={34} height={8} rx={2} fill="#2F6BEA" />
          <Label x={261} y={162.4} size={6} c="#FFFFFF" weight={800}>
            저장
          </Label>
          <path d="M228 160l2.4 2.4l4.6 -5" stroke="#3AAA5A" strokeWidth={1.4} fill="none" strokeLinecap="round" />
        </g>
        <path d="M124 58h40l-30 108h-10z" fill="#FFFFFF" opacity={0.08} />
      </g>
      {/* 노트북 — 키보드 받침(앞으로 기울어짐) */}
      <path d="M118 172H292L322 222H88Z" fill="#B8BEC8" />
      <path d="M118 172H292L296 178H114Z" fill="#8E96A2" />
      <path d="M126 182H284L300 210H110Z" fill="#2A2E38" />
      <path d="M130 189H286M124 196H292M118 203H296" stroke="#4A5060" strokeWidth={1} />
      <path d="M176 212h58l2 6h-62z" fill="#A9B0BA" />
      <path d="M88 222H322L320 226H90Z" fill="#7E8692" />

      {/* 앞 — 두 손(회색 후드 소매) */}
      <g>
        {/* 왼손 — 손등, 손가락 넷이 위쪽 키에 */}
        <path d="M40 300L104 222Q116 214 128 220L134 236L96 300Z" fill={ids.url('sleeve')} />
        <path d="M104 222Q116 214 128 220" stroke="#D9DDE4" strokeWidth={1.6} fill="none" opacity={0.8} />
        <g fill={P.skin}>
          <path d="M120 224q-2 -12 10 -16q14 -4 26 0q8 4 6 12q-4 10 -20 12q-16 2 -22 -8z" />
          <rect x={128} y={196} width={6} height={16} rx={3} transform="rotate(-10 131 204)" />
          <rect x={136} y={193} width={6} height={18} rx={3} transform="rotate(-4 139 202)" />
          <rect x={144} y={194} width={6} height={17} rx={3} transform="rotate(3 147 202)" />
          <rect x={152} y={198} width={5.4} height={14} rx={2.7} transform="rotate(10 155 205)" />
          <path d="M160 216q8 -2 12 4q2 4 -2 5q-6 0 -12 -3z" />
        </g>
        <path d="M128 212q14 -6 30 0" stroke={P.skinShade} strokeWidth={1} fill="none" />
        <path d="M124 220q10 -10 24 -10" stroke="#FFFFFF" strokeWidth={1.2} fill="none" opacity={0.7} />
        {/* 오른손 — 손등, 검지만 들어 저장 쪽을 누름 */}
        <path d="M360 300L300 222Q288 214 276 220L270 236L312 300Z" fill={ids.url('sleeve')} />
        <path d="M300 222Q288 214 276 220" stroke="#D9DDE4" strokeWidth={1.6} fill="none" opacity={0.8} />
        <g fill={P.skin}>
          <path d="M284 224q2 -12 -10 -16q-14 -4 -26 0q-8 4 -6 12q4 10 20 12q16 2 22 -8z" />
          <rect x={270} y={198} width={6} height={15} rx={3} transform="rotate(10 273 205)" />
          <rect x={262} y={196} width={6} height={16} rx={3} transform="rotate(4 265 204)" />
          <rect x={254} y={195} width={6} height={16} rx={3} transform="rotate(-3 257 203)" />
          <rect x={246} y={186} width={6} height={24} rx={3} transform="rotate(-8 249 198)" />
          <path d="M244 216q-8 -2 -12 4q-2 4 2 5q6 0 12 -3z" />
        </g>
        <path d="M276 212q-14 -6 -30 0" stroke={P.skinShade} strokeWidth={1} fill="none" />
        <path d="M280 220q-10 -10 -24 -10" stroke="#FFFFFF" strokeWidth={1.2} fill="none" opacity={0.7} />
        {/* 눌림 표시 — 세 번 */}
        <path d="M240 186q-4 -4 -2 -8M246 182q-1 -5 2 -8M253 185q2 -4 6 -5" stroke="#FFFFFF" strokeWidth={1.4} fill="none" strokeLinecap="round" opacity={0.85} />
      </g>

      <Vignette ids={ids} />
    </>
  );
}
