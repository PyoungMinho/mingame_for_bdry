/**
 * b3-s08 01:10 — 불 끈 원룸, 침대를 옆에서. 두 빛: 휴대폰의 작은 흰빛(베개·머리카락·이불 주름) + 창밖 가로등의 호박색(벽과 이불에 비스듬히).
 * 구도: 뒤 = 왼쪽 창(가로등 불빛과 내리는 눈), 오른쪽 벽 고리에 걸린 롱패딩과 겨자색 목도리, 벽에 눕는 호박색 창빛,
 * 가운데 = 침대 — 이불을 턱까지 덮고 벽 쪽으로 돌아누운 사람의 뒤통수, 귀에 댄 휴대폰(회색 후드 소매의 손),
 * 휴대폰에서 베개를 넘어 침대 밖으로 늘어진 충전선, 머리맡의 빈 붕어빵 봉투,
 * 앞 = 침대 옆면과 어두운 바닥.
 * 움직임: 창밖 눈, 휴대폰 빛 숨쉬기.
 */
import { P, useArtIds } from './palette';
import { HS, T3 } from './palette.b3';
import { Glow, GlowDef, VGrad, Vignette, VignetteDef } from './parts';
import { Snow } from './parts.b3';

const T = T3.s8;

export function B3S8Art() {
  const ids = useArtIds('b3s8');
  return (
    <>
      <defs>
        <VGrad ids={ids} name="wall" stops={[[0, '#0C1230'], [1, T.wall]]} />
        <VGrad ids={ids} name="night" stops={[[0, '#141E44'], [1, '#2A2E52']]} />
        <GlowDef ids={ids} name="lamp" color={T.lamp} core={0.95} mid={0.4} />
        <GlowDef ids={ids} name="phone" color={T.phone} core={0.85} mid={0.3} />
        <VGrad ids={ids} name="beam" x2="1" y2="0.5" stops={[[0, T.lamp, 0.26], [1, T.lamp, 0.04]]} />
        <VGrad ids={ids} name="blanket" stops={[[0, '#34406E'], [1, '#1C2448']]} />
        <clipPath id={ids.id('win')}>
          <rect x={76} y={34} width={92} height={98} />
        </clipPath>
        <VignetteDef ids={ids} color="#02040C" o={0.8} />
      </defs>

      {/* 벽 · 바닥 */}
      <rect width={400} height={300} fill={ids.url('wall')} />
      <path d="M0 244H400V300H0Z" fill="#070A1C" />

      {/* 뒤 — 왼쪽 창: 가로등과 눈 */}
      <rect x={70} y={28} width={104} height={110} fill="#080C20" />
      <g clipPath={ids.url('win')}>
        <rect x={76} y={34} width={92} height={98} fill={ids.url('night')} />
        <Glow ids={ids} name="lamp" cx={96} cy={58} rx={60} ry={50} className="oap-art-breathe" />
        <path d="M100 132V62q0 -8 -8 -8h-8" stroke="#141426" strokeWidth={3} fill="none" />
        <path d="M78 52h12l-2 5h-8z" fill="#1E1E30" />
        <ellipse cx={84} cy={58} rx={5} ry={1.6} fill="#FFE2B0" />
        <path d="M76 132v-24h24v-10h30v14h38v20z" fill="#0A0E22" />
        <path d="M112 104h4v4h-4z" fill="#FFC673" opacity={0.6} />
        <Snow seed={110} n={30} x0={78} y0={36} x1={166} y1={126} c="#FFE6C8" o={0.85} rMin={0.6} rMax={1.4} />
      </g>
      <path d="M121 28v110M70 82h104" stroke="#080C20" strokeWidth={3} />
      <path d="M64 138H180V144H64Z" fill="#1A2244" />
      <path d="M64 138H180" stroke="#FFB868" strokeWidth={1} opacity={0.5} />

      {/* 창빛 — 방 안으로 비스듬히 떨어지는 빛기둥 */}
      <path d="M76 132L168 132L250 214L120 214Z" fill={ids.url('beam')} opacity={0.7} />

      {/* 오른쪽 벽 고리의 롱패딩 + 목도리 */}
      <g>
        <circle cx={300} cy={34} r={2.4} fill="#3A4060" />
        <path d="M300 36Q284 40 280 54L274 128Q286 134 300 132Q314 134 326 128L320 54Q316 40 300 36Z" fill="#1C2644" />
        <path d="M280 54L274 128Q280 131 286 132L288 54Q286 44 292 38Q282 42 280 54Z" fill="#2A3660" opacity={0.8} />
        <path d="M277 70q23 4 46 0M276 90q24 4 48 0M275 110q25 4 50 0" stroke="#22304E" strokeWidth={1.4} fill="none" />
        <path d="M290 40q10 8 20 0l2 10q-12 6 -24 0z" fill="#1E2848" />
        {/* 목도리 — 걸어 둠, 양 끝이 늘어짐 */}
        <path d="M290 42q10 6 20 0l2 6q-12 6 -24 0z" fill="#9A7424" />
        <path d="M290 46l-4 44h8l2 -42zM310 46l4 50h-8l-2 -48z" fill="#8A661E" />
        <path d="M286 90v4M289 90v4M292 90v4M306 96v4M309 96v4M312 96v4" stroke="#8A661E" strokeWidth={1} />
        <path d="M290 46l-4 44" stroke="#C99A4A" strokeWidth={1} opacity={0.5} />
      </g>

      {/* 침대 — 프레임 · 매트리스 */}
      <path d="M28 214H372V246H28Z" fill="#141A36" />
      <path d="M28 214H372" stroke="#2A3466" strokeWidth={1.4} />
      <path d="M352 150H376V246H352Z" fill="#10152E" />
      <path d="M352 150H376" stroke="#2A3466" strokeWidth={1.2} />

      {/* 베개 */}
      <path d="M232 168Q234 156 252 156H322Q342 158 344 172Q344 192 326 196H250Q232 194 232 180Z" fill="#9AA6C8" />
      <path d="M240 190Q290 198 340 186" stroke="#7684AA" strokeWidth={1.4} fill="none" />

      {/* 휴대폰 빛 — 베개·이불 주름을 비춤 */}
      <Glow ids={ids} name="phone" cx={268} cy={166} rx={64} ry={40} className="oap-art-breathe" />

      {/* 머리맡의 빈 붕어빵 봉투(구겨짐) */}
      <g transform="translate(-12 0)">
        <path d="M312 168l-2 -18l8 -3l6 3l8 -2l2 20q-10 4 -22 0z" fill="#8E6A44" />
        <path d="M310 150l8 -3l6 3l8 -2" stroke="#B8905E" strokeWidth={1.2} fill="none" />
        <path d="M318 154l2 10M326 152l-2 12" stroke="#6E5032" strokeWidth={0.8} />
        <path d="M314 160q6 -2 10 2" stroke="#C9A06A" strokeWidth={0.8} fill="none" opacity={0.6} />
      </g>

      {/* 이불 — 턱까지, 옆으로 누운 몸(발 · 굽힌 무릎 · 엉덩이 · 허리 · 어깨) */}
      <path d="M34 218Q34 202 52 200Q84 198 112 190Q136 172 160 174Q178 178 196 188Q216 176 238 178Q256 182 264 196L266 220H34Z" fill={ids.url('blanket')} />
      <path d="M60 212q40 -8 80 -16M150 196q20 4 40 8M112 208q60 -4 140 -2" stroke="#141A3A" strokeWidth={2} fill="none" opacity={0.8} />
      {/* 턱까지 올린 이불 끝(접힌 단) */}
      <path d="M214 184Q234 174 252 182Q262 188 266 198L258 202Q250 190 236 188Q224 188 216 192Z" fill="#46548A" />
      {/* 이불 위에 떨어진 창 모양 호박빛 */}
      <path d="M126 186L168 180L184 204L134 212Z" fill={T.lamp} opacity={0.1} />
      <path d="M172 180L206 184L224 206L188 204Z" fill={T.lamp} opacity={0.08} />
      <path d="M34 218Q34 202 52 200Q84 198 112 190Q136 172 160 174Q178 178 196 188" stroke="#FFB868" strokeWidth={1.2} fill="none" opacity={0.35} />
      {/* 이불 위의 휴대폰 빛 */}
      <path d="M216 184q20 -10 36 -2q10 6 14 14" stroke="#CFE2FF" strokeWidth={1.4} fill="none" opacity={0.6} />
      <path d="M220 196q14 -4 28 2" stroke="#9AB4E8" strokeWidth={1.2} fill="none" opacity={0.45} />

      {/* 뒤통수 + 귀에 댄 휴대폰(벽 쪽으로 돌아누움) */}
      <g>
        <ellipse cx={262} cy={176} rx={17} ry={15} fill={HS.hair} />
        <path d="M250 166q10 -8 24 -2" stroke="#9AB4E8" strokeWidth={1.4} fill="none" opacity={0.7} />
        <path d="M248 178q-2 -8 4 -14" stroke="#3A3646" strokeWidth={1.2} fill="none" />
        {/* 회색 후드 소매 — 이불 밖으로 나와 귀로 */}
        <path d="M232 192Q236 172 250 160L260 166Q248 178 246 196Z" fill={HS.hoodie} />
        <path d="M250 160L260 166" stroke={HS.hoodieLit} strokeWidth={1.4} />
        {/* 휴대폰(화면은 귀 쪽, 뒷면이 보임) + 손 */}
        <rect x={252} y={146} width={11} height={24} rx={2.4} fill="#1A1E2C" transform="rotate(18 257 158)" />
        <path d="M253 148l9 3" stroke="#CFE2FF" strokeWidth={1.2} opacity={0.9} transform="rotate(18 257 158)" />
        <path d="M250 160q-2 -8 4 -12q6 -2 8 4l-2 10q-4 4 -10 -2z" fill={P.skin} />
        <path d="M252 152l6 1M251 156l6 1" stroke={P.skinShade} strokeWidth={0.9} />
        <path d="M262 150q4 -2 6 2" stroke="#CFE2FF" strokeWidth={1.6} fill="none" opacity={0.8} />
        {/* 충전선 — 베개를 넘어 침대 밖으로 */}
        <path d="M262 168Q278 180 300 176Q330 172 340 188Q348 204 344 246" stroke="#DCE4F4" strokeWidth={1.2} fill="none" opacity={0.8} />
      </g>

      {/* 앞 — 바닥의 창빛 한 조각 */}


      <Vignette ids={ids} />
    </>
  );
}
