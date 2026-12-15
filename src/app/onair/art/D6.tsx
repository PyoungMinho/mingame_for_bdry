/**
 * d6 19:10 — 해 진 뒤의 사무실 전경. 남색 하늘과 모니터 불빛.
 * 구도: 뒤 = 통창 너머 남색→보랏빛 하늘과 건물 불빛, 가운데 = 불 꺼진 칸막이 두 줄(먼 줄·가운데 줄에 모니터 하나씩만 켜짐),
 * 앞 = 오른쪽 책상의 켜진 모니터와, 그 빛을 받는 빈 의자에 걸린 겉옷.
 * 움직임: 모니터 빛 떨림, 먼 창 불빛 반짝.
 */
import { TIME, rng, r1, useArtIds } from './palette';
import { Glow, GlowDef, Lines, OfficeChair, VGrad, Vignette, VignetteDef } from './parts';

const T = TIME.d6;

export function D6Art() {
  const ids = useArtIds('d6');
  const rnd = rng(1910);
  let city = 'M0 150';
  let lit = '';
  let litCool = '';
  for (let x = 0; x < 400; ) {
    const w = 18 + rnd() * 34;
    const h = 22 + rnd() * 62;
    city += `V${r1(150 - h)}H${r1(Math.min(400, x + w))}`;
    for (let k = 0; k < 5; k++) {
      if (rnd() < 0.5) {
        const p = `M${r1(x + 3 + rnd() * (w - 8))} ${r1(150 - h + 5 + rnd() * (h - 10))}h3v2.4h-3z`;
        if (rnd() < 0.7) lit += p;
        else litCool += p;
      }
    }
    x += w;
  }
  city += 'V150Z';
  return (
    <>
      <defs>
        <VGrad ids={ids} name="sky" stops={[[0, T.skyTop], [0.6, T.skyMid], [1, T.skyLow]]} />
        <GlowDef ids={ids} name="mon" color={T.monitor} core={0.75} mid={0.25} />
        <VGrad ids={ids} name="floor" stops={[[0, '#141A33'], [1, '#0A0E1C']]} />
        <VignetteDef ids={ids} color="#04060E" o={0.75} />
      </defs>

      {/* 뒤 — 통창 너머 */}
      <rect width={400} height={152} fill={ids.url('sky')} />
      <path d={city} fill="#121834" />
      <path d={lit} fill="#FFC673" opacity={0.85} />
      <path d={litCool} fill="#CFE2FF" opacity={0.7} />
      <circle className="oap-art-twinkle" cx={318} cy={74} r={1.6} fill="#FF6A5A" />
      <g fill="#0A0E1E">
        <rect x={0} y={0} width={400} height={14} />
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <rect key={i} x={i * 66 - 3} y={14} width={6} height={140} />
        ))}
        <rect x={0} y={148} width={400} height={5} />
      </g>
      <path d="M0 14H400" stroke="#2A3260" strokeWidth={1} />
      {/* 꺼진 천장등 */}
      <path d="M90 4h60v5h-60zM250 4h60v5h-60z" fill="#232A48" />

      {/* 바닥 · 창빛 반사 */}
      <path d="M0 153H400V300H0Z" fill={ids.url('floor')} />
      <path d="M0 153H400V160H0Z" fill="#3A3C6A" opacity={0.25} />

      {/* 가운데 — 먼 줄 칸막이 */}
      {[40, 92, 144, 196, 248, 300, 352].map((x) => (
        <g key={x}>
          <rect x={x - 1} y={139} width={20} height={14} rx={1} fill={x === 300 ? '#0C1020' : '#0C1020'} />
          {x === 300 && <rect x={x + 1} y={141} width={16} height={10} fill={T.monitor} />}
        </g>
      ))}
      <path d="M0 152H400V174H0Z" fill="#1A2140" />
      <path d="M0 152H400" stroke="#2C3560" strokeWidth={1} />
      <Glow ids={ids} name="mon" cx={309} cy={150} rx={40} ry={20} o={0.8} />

      {/* 가운데 줄 칸막이 */}
      {[30, 100, 170, 240, 310].map((x) => (
        <g key={x}>
          <rect x={x - 2} y={163} width={30} height={21} rx={1.5} fill="#090C18" />
          {x === 100 && <rect x={x} y={165} width={26} height={16} fill={T.monitor} />}
        </g>
      ))}
      <Lines x={103} y={169} w={18} rows={3} gap={3.6} c="#5A7AB0" th={1.2} />
      <path d="M0 184H400V214H0Z" fill="#141A33" />
      <path d="M0 184H400" stroke="#2E3864" strokeWidth={1} />
      <Glow ids={ids} name="mon" cx={113} cy={182} rx={56} ry={26} o={0.8} />

      {/* 앞 — 오른쪽 책상의 켜진 모니터 */}
      <Glow ids={ids} name="mon" cx={290} cy={200} rx={120} ry={70} o={0.7} className="oap-art-flicker" />
      <path d="M226 222H400V236H226Z" fill="#20283F" />
      <path d="M226 222H400" stroke="#8EB4E8" strokeWidth={1.2} opacity={0.6} />
      <path d="M226 236H400V300H226Z" fill="#0E1222" />
      <path d="M292 210h8v12h-8z" fill="#141826" />
      <rect x={258} y={168} width={76} height={46} rx={2} fill="#0A0D16" />
      <rect x={261} y={171} width={70} height={40} fill={T.monitor} />
      <path d="M261 171h70v6h-70z" fill="#7FA6DA" />
      <path d="M264 182h64M264 188h64M264 194h64M264 200h64M264 206h64M280 177v34M298 177v34M314 177v34" stroke="#7A9CD0" strokeWidth={0.6} />
      <rect x={281} y={189} width={16} height={5} fill="#FFFFFF" opacity={0.7} />
      <path d="M261 171h26l-14 40h-12z" fill="#FFFFFF" opacity={0.12} />
      {/* 책상 위 소품: 서류 · 컵 */}
      <path d="M340 224l30 -3l4 8l-30 3z" fill="#A9B8D8" opacity={0.8} />
      <path d="M244 226l-2 -12h12l-2 12z" fill="#C9D6F0" opacity={0.85} />

      {/* 빈 의자 + 걸쳐 둔 겉옷 */}
      <OfficeChair x={192} y={182} s={0.95} c="#151A2C" hi="#3A4670" rim="#9CC6FF" />
      <g>
        <path d="M164 178q0 -6 8 -7h40q10 1 10 8l-4 10h-50z" fill="#3E3A4E" />
        <path d="M166 184l-6 46q-1 8 6 10l14 -2l4 -50z" fill="#35314A" />
        <path d="M218 184l4 52q0 6 -6 7h-10l-4 -58z" fill="#47425C" />
        <path d="M176 172l16 18l16 -18" stroke="#5A5470" strokeWidth={3} fill="none" strokeLinejoin="round" />
        <path d="M212 172q10 1 10 8l4 54" stroke="#9CC6FF" strokeWidth={1.6} fill="none" opacity={0.75} strokeLinecap="round" />
        <path d="M166 186l-6 44" stroke="#272436" strokeWidth={1.4} />
      </g>
      <Vignette ids={ids} />
    </>
  );
}
