/**
 * b3-s04 15:00 — 빌라 옥상 빨랫줄. 겨울 오후 3시, 왼쪽 낮은 해의 금빛 볕(옆에서 비춤, 그림자는 오른쪽으로 길게).
 * 구도: 뒤 = 맑은 겨울 하늘, 낮은 지붕들·물탱크·안테나,
 * 가운데 = 가로지르는 빨랫줄과 널린 수건들(해 쪽 가장자리가 빛남), 그 아래 수건 한 장에 얼굴을 묻은 사람
 * (회색 후드, 얼굴은 수건에 완전히 가려짐, 두 손이 수건을 받침), 발치의 빨래 바구니,
 * 앞 = 초록 방수 페인트 옥상 바닥과 오른쪽으로 길게 눕는 그림자들, 낮은 난간.
 * 움직임: 수건이 바람에 느리게 흔들림, 빛 속 먼지.
 */
import { P, useArtIds } from './palette';
import { HS, T3 } from './palette.b3';
import { Glow, GlowDef, Motes, VGrad, Vignette, VignetteDef } from './parts';

const T = T3.s4;

/** 줄에 걸린 수건(위 가운데를 축으로 흔들림). lit = 해 쪽(왼쪽) 가장자리 빛 */
function Towel({ x, y, w, h, c, shade, delay }: { x: number; y: number; w: number; h: number; c: string; shade: string; delay?: 'oap-art-d2' | 'oap-art-d3' }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={delay ? `oap-art-b3-swing ${delay}` : 'oap-art-b3-swing'}>
        <path d={`M${-w / 2} 0H${w / 2}L${w / 2 + 1} ${h}H${-w / 2 + 1}Z`} fill={c} />
        <path d={`M${w / 2 - w * 0.3} 0H${w / 2}L${w / 2 + 1} ${h}H${w / 2 - w * 0.3 + 1}Z`} fill={shade} opacity={0.55} />
        <path d={`M${-w / 2} ${h - 6}H${w / 2 + 1}M${-w / 2} ${h - 9}H${w / 2 + 1}`} stroke={shade} strokeWidth={1} opacity={0.7} />
        <path d={`M${-w / 2} 0L${-w / 2 + 1} ${h}`} stroke="#FFF2C8" strokeWidth={2} />
        <path d={`M${-w / 2} ${h}H${w / 2 + 1}`} stroke="#FFF2C8" strokeWidth={1} opacity={0.6} />
        <rect x={-w / 2 + 3} y={-3} width={3} height={7} rx={1} fill="#E9776A" />
        <rect x={w / 2 - 6} y={-3} width={3} height={7} rx={1} fill="#E9776A" />
      </g>
    </g>
  );
}

export function B3S4Art() {
  const ids = useArtIds('b3s4');
  return (
    <>
      <defs>
        <VGrad ids={ids} name="sky" stops={[[0, T.skyTop], [0.65, '#CFDDEA'], [1, T.skyBot]]} />
        <GlowDef ids={ids} name="sun" color={T.sun} core={1} mid={0.45} />
        <GlowDef ids={ids} name="warm" color="#FFD58A" core={0.55} mid={0.2} />
        <VGrad ids={ids} name="floor" x2="1" y2="0.3" stops={[[0, '#9DBE86'], [0.5, '#6E9A78'], [1, '#557E66']]} />
        <VGrad ids={ids} name="hoodie" x2="1" y2="0" stops={[[0, HS.hoodieLit], [0.45, HS.hoodie], [1, HS.hoodieShade]]} />
        <VignetteDef ids={ids} color="#3A3448" o={0.45} />
      </defs>

      {/* 뒤 — 하늘 · 낮은 해 */}
      <rect width={400} height={300} fill={ids.url('sky')} />
      <Glow ids={ids} name="sun" cx={18} cy={132} rx={170} ry={120} />
      <circle cx={18} cy={134} r={12} fill="#FFF8E2" />

      {/* 먼 동네 지붕들 */}
      <path d="M0 170V150h30v-10h40v14h30v-22h44v18h40v-8h50v12h40v-20h46v12h40v-6h40V170Z" fill={T.far} opacity={0.85} />
      <path d="M36 140h6v-10h-6zM120 132h8v-14h-8zM290 138h6v-12h-6z" fill="#B3A493" />
      {/* 가까운 지붕 · 물탱크 · 안테나 */}
      <path d="M0 186V160l40 -14l40 14V186Z" fill={T.roof} />
      <path d="M0 160l40 -14l40 14" stroke="#FFE2A8" strokeWidth={1.6} fill="none" />
      <path d="M248 186V156H380V186Z" fill="#A9967E" />
      <path d="M248 156H380" stroke="#FFE2A8" strokeWidth={1.2} />
      <g>
        <path d="M296 156V122Q296 114 318 114Q340 114 340 122V156Z" fill="#7FA2C2" />
        <path d="M318 114Q340 114 340 122V156H322V114Z" fill="#5E7E9E" />
        <ellipse cx={318} cy={122} rx={22} ry={5} fill="#9DBCD8" />
        <path d="M296 132q22 5 44 0M296 144q22 5 44 0" stroke="#5A7A98" strokeWidth={1.2} fill="none" />
        <path d="M296 122V156" stroke="#FFF0C8" strokeWidth={1.6} />
        <path d="M300 156v8M336 156v8" stroke="#6E5E50" strokeWidth={3} />
      </g>
      <path d="M366 156V100M356 108h20M358 118h16" stroke="#5A5060" strokeWidth={1.6} />

      {/* 옥상 난간 · 바닥(초록 방수 페인트) */}
      <path d="M0 180H400V196H0Z" fill="#D8C8B2" />
      <path d="M0 180H400" stroke="#FFF0D0" strokeWidth={1.4} />
      <path d="M0 194H400V300H0Z" fill={ids.url('floor')} />
      <path d="M0 196H400" stroke="#4A6E58" strokeWidth={1.4} opacity={0.6} />
      <Glow ids={ids} name="warm" cx={60} cy={230} rx={160} ry={50} o={0.6} />

      {/* 빨랫줄 기둥 · 줄 */}
      <path d="M38 198V64M362 198V64" stroke="#8C8C94" strokeWidth={4} />
      <path d="M37 198V64" stroke="#FFF0C8" strokeWidth={1.2} opacity={0.8} />
      <path d="M38 70Q200 92 362 70" stroke="#5E5A66" strokeWidth={1.2} fill="none" />

      {/* 긴 그림자(오른쪽으로) */}
      <g fill="#2E4A3E" opacity={0.32}>
        <path d="M188 250L206 250L340 270L300 274Z" />
        <path d="M232 246h40l90 14h-50z" />
        <path d="M40 198l6 0l150 10l-8 2z" />
      </g>

      {/* 널린 수건들 — 줄의 처짐을 따라 */}
      <Towel x={72} y={74} w={30} h={50} c="#F6F2EA" shade="#C9C0B4" />
      <Towel x={110} y={79} w={28} h={44} c="#F2B7A8" shade="#C98676" delay="oap-art-d2" />
      <Towel x={148} y={82} w={26} h={52} c="#BFD8D2" shade="#88AAA2" delay="oap-art-d3" />
      <Towel x={254} y={82} w={28} h={48} c="#F6F2EA" shade="#C9C0B4" delay="oap-art-d2" />
      <Towel x={292} y={79} w={30} h={42} c="#C7CDE6" shade="#939CC0" />
      <Towel x={330} y={74} w={26} h={50} c="#F2D7A8" shade="#C9A676" delay="oap-art-d3" />

      {/* 가운데 — 수건에 얼굴을 묻은 사람 */}
      <g>
        {/* 다리 · 슬리퍼 */}
        <path d="M178 208h22l-2 40h-16zM200 208h22l-2 40h-16z" fill="#3A3E4C" />
        <path d="M200 214v32" stroke="#2A2D38" strokeWidth={1.4} />
        <path d="M179 210l3 36" stroke="#8C90A0" strokeWidth={1.2} opacity={0.7} />
        <path d="M212 222l4 6M186 226l-3 5" stroke="#2A2D38" strokeWidth={1} />
        <ellipse cx={190} cy={250} rx={9} ry={3.4} fill="#3A4A5E" />
        <ellipse cx={211} cy={250} rx={9} ry={3.4} fill="#3A4A5E" />
        {/* 후드티 몸통 */}
        <path d="M172 212Q168 178 174 156Q180 142 200 140Q220 142 226 156Q232 178 228 212Z" fill={ids.url('hoodie')} />
        <path d="M172 204H228V214H172Z" fill={HS.hoodieShade} />
        <path d="M184 186h32l3 16h-38z" fill={HS.hoodieShade} opacity={0.4} />
        <path d="M195 150v20M205 150v18" stroke="#E6E8EC" strokeWidth={1.2} />
        {/* 팔 — 팔꿈치를 벌리고 손을 얼굴로 */}
        <path d="M178 148Q162 154 160 170Q160 180 170 180Q178 178 182 170L190 140Z" fill={HS.hoodieLit} />
        <path d="M222 148Q238 154 240 170Q240 180 230 180Q222 178 218 170L210 140Z" fill={HS.hoodieShade} />
        <path d="M160 170Q160 180 170 180" stroke="#FFF0C8" strokeWidth={1.6} fill="none" />
        {/* 머리 — 숙여서 정수리가 보임 */}
        <ellipse cx={200} cy={112} rx={15} ry={14} fill={HS.hair} />
        <path d="M200 99q-3 6 -1 12" stroke="#4A4452" strokeWidth={1.2} fill="none" />
        <path d="M186 108q2 -10 12 -12" stroke="#FFDCA0" strokeWidth={1.8} fill="none" opacity={0.85} />
        {/* 얼굴을 묻은 수건 — 손 사이에서 구겨지고 아래로 늘어짐 */}
        <path d="M178 120Q190 114 200 118Q212 114 222 120Q230 140 228 166Q220 176 212 170Q204 178 196 172Q186 178 178 170Q170 150 178 120Z" fill="#FBF6EA" />
        <path d="M206 120Q214 116 222 120Q230 140 228 166Q220 176 212 170Q214 146 206 120Z" fill="#E4DACA" />
        <path d="M178 120Q170 150 178 170" stroke="#FFF2C8" strokeWidth={2.4} fill="none" />
        <path d="M188 128q4 18 0 38M198 124q4 20 0 46M212 126q-2 20 2 40" stroke="#E2D8C6" strokeWidth={1.2} fill="none" />
        <path d="M180 164q20 6 46 -2" stroke="#D6C9B4" strokeWidth={1} fill="none" />
        {/* 손 — 수건을 얼굴에 대고 누름 */}
        <path d="M178 134q-6 2 -6 10q0 8 6 10q8 0 10 -6q2 -10 -10 -14z" fill={P.skin} />
        <path d="M180 138h7M180 143h8M180 148h7" stroke={P.skinShade} strokeWidth={0.9} />
        <path d="M222 134q6 2 6 10q0 8 -6 10q-8 0 -10 -6q-2 -10 10 -14z" fill={P.skinShade} />
        <path d="M220 138h-7M220 143h-8M220 148h-7" stroke={P.skinDeep} strokeWidth={0.9} />
        <path d="M173 140q1 -5 5 -6" stroke="#FFFFFF" strokeWidth={1} fill="none" opacity={0.7} />
      </g>

      {/* 발치의 빨래 바구니 */}
      <g>
        <path d="M226 228h64l-6 24h-52z" fill="#8FB6D8" />
        <path d="M258 228h32l-6 24h-26z" fill="#6E96BA" />
        <path d="M232 236h52M234 244h48" stroke="#5E86AA" strokeWidth={1.4} />
        <path d="M226 228h64" stroke="#C9E0F2" strokeWidth={2} />
        <path d="M232 228q6 -10 18 -6q10 -8 20 -2q12 -4 16 8z" fill="#F6F2EA" />
        <path d="M244 226q8 -6 16 -2" stroke="#F2B7A8" strokeWidth={3} fill="none" strokeLinecap="round" />
      </g>

      <Motes pts={[[96, 150, 0.9], [130, 120, 0.7], [160, 160, 0.8], [118, 186, 0.6], [240, 140, 0.7], [70, 110, 0.6], [150, 100, 0.7]]} c="#FFF4D0" />
      <Vignette ids={ids} />
    </>
  );
}
