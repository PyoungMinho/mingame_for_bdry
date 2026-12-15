/**
 * d1 06:50 — 이른 아침 방. 새벽 금빛.
 * 구도: 왼쪽 창(낮게 뜬 해, 지붕들) → 볕이 오른쪽 벽에 창 모양으로 비스듬히 눕고, 책상 위 머그를 지나 바닥에 긴 띠.
 * 뒤 = 창 밖 하늘·지붕, 가운데 = 창틀·커튼·벽의 볕·책상(머그·책·탁상시계 06:50), 앞 = 빈 나무 의자와 바닥의 볕 띠.
 * 사람 없음. 움직임: 커튼, 머그 김, 볕 띠 흔들림.
 */
import { TIME, useArtIds } from './palette';
import { Glow, GlowDef, Label, Motes, Mug, Steam, VGrad, Vignette, VignetteDef } from './parts';

const T = TIME.d1;

export function D1Art() {
  const ids = useArtIds('d1');
  return (
    <>
      <defs>
        <VGrad ids={ids} name="wall" stops={[[0, T.wallTop], [1, T.wallBot]]} />
        <VGrad ids={ids} name="floor" stops={[[0, '#4A342E'], [1, T.floor]]} />
        <VGrad ids={ids} name="sky" stops={[[0, T.skyTop], [0.6, '#F4B98A'], [1, T.skyBot]]} />
        <GlowDef ids={ids} name="sun" color="#FFE7A8" core={1} mid={0.5} />
        <GlowDef ids={ids} name="gold" color={T.beam} core={0.7} mid={0.25} />
        <VGrad ids={ids} name="shaft" x2="1" y2="0.3" stops={[[0, T.beam, 0.35], [1, T.beam, 0.05]]} />
        <VignetteDef ids={ids} color="#24161E" o={0.7} />
      </defs>

      {/* 벽 · 바닥 */}
      <rect width={400} height={216} fill={ids.url('wall')} />
      <path d="M0 214H400V300H0Z" fill={ids.url('floor')} />
      <path d="M0 212H400V217H0Z" fill="#3A2A2C" />

      {/* 원경 — 창 밖 */}
      <path d="M66 36H174V172H66Z" fill="#33263A" />
      <rect x={72} y={42} width={96} height={124} fill={ids.url('sky')} />
      <Glow ids={ids} name="sun" cx={108} cy={150} rx={70} ry={52} />
      <circle cx={108} cy={148} r={9} fill="#FFF6DA" />
      <path d="M72 166V146h14v-8h10v8h18v-14h12v14h16v-6h12v6h14V166Z" fill="#8B6A78" opacity={0.85} />
      <path d="M72 166V154h20v-4h24v4h52V166Z" fill="#6E5262" />
      {/* 창틀 십자 */}
      <path d="M119 42h3v124h-3zM72 103h96v3h-96z" fill="#33263A" />
      {/* 창턱 + 작은 화분 */}
      <path d="M60 170H180V177H60Z" fill="#B08870" />
      <path d="M60 170H180V171.6H60Z" fill="#FFD9A0" />
      <path d="M78 170l-2 -12h14l-2 12z" fill="#9A5E44" />
      <path d="M83 158c-6 -8 -6 -14 -2 -20c2 6 4 12 2 20zM84 158c2 -8 8 -12 12 -12c-2 6 -6 10 -12 12z" fill="#4E5A3A" />

      {/* 커튼(오른쪽, 바람에 살짝) + 왼쪽 묶은 커튼 */}
      <path d="M50 31H196" stroke="#2A1E26" strokeWidth={2.4} strokeLinecap="round" />
      <path d="M50 33c8 30 -2 70 6 110c2 14 10 22 16 30h-22z" fill="#C79A84" opacity={0.75} />
      <g transform="translate(166 33)">
        <g className="oap-art-curtain">
          <path d="M0 0h28c-4 40 6 82 -2 122c-2 10 -10 14 -24 14c6 -42 -6 -92 -2 -136z" fill="#FFE9CC" opacity={0.6} />
          <path d="M9 2c-2 40 4 80 -2 128M18 2c-3 40 5 84 -1 128" stroke="#E6BE96" strokeWidth={1} fill="none" opacity={0.7} />
        </g>
      </g>

      {/* 볕 — 창에서 오른쪽 벽으로 비스듬한 빛기둥 + 벽에 눕는 창 모양 + 바닥의 긴 띠 */}
      <g className="oap-art-sway">
        <path d="M168 44L236 72L236 142L168 166Z" fill={ids.url('shaft')} />
        <path d="M122 166L168 166L214 214L130 214Z" fill={T.beam} opacity={0.14} />
        <path d="M238 74L298 86V150L238 140Z" fill={T.beam} opacity={0.55} />
        <path d="M303 87L340 94V156L303 151Z" fill={T.beam} opacity={0.5} />
        <path d="M238 74L298 86V88L238 76Z" fill="#FFF0C8" opacity={0.6} />
        <path d="M118 220L206 220L372 300L246 300Z" fill={T.beam} opacity={0.4} />
        <path d="M126 220L200 220L214 226L134 226Z" fill="#FFE6A8" opacity={0.35} />
      </g>
      <Glow ids={ids} name="gold" cx={270} cy={116} rx={90} ry={60} o={0.45} />

      {/* 책상 */}
      <path d="M190 182H360L368 194H182Z" fill="#7A5440" />
      <path d="M182 194H368V201H182Z" fill="#4A3026" />
      <path d="M188 201v58M362 201v58" stroke="#3E2820" strokeWidth={5} />
      {/* 책상 위 볕 띠 */}
      <path d="M236 182H300L306 194H238Z" fill={T.beam} opacity={0.55} className="oap-art-sway" />
      {/* 책 더미 */}
      <path d="M200 182h38v-5h-38z" fill="#5E7A8A" />
      <path d="M203 177h32v-5h-32z" fill="#C9A06A" />
      <path d="M200 182h38" stroke="#2E2422" strokeWidth={0.8} />
      {/* 머그 + 긴 그림자 + 김 */}
      <path d="M276 189L326 191V193.4L274 192Z" fill="#2A1A16" opacity={0.35} />
      <Mug x={266} y={190} s={1.15} body="#F6EEE2" shade="#B8927A" rim="#FFF8EC" light={-1} coffee="#3A2418" />
      <path d="M253.4 162.4v19" stroke="#FFE2A0" strokeWidth={1.6} opacity={0.9} />
      <Steam x={266} y={160} s={0.95} c="#FFF2D8" o={0.6} />
      {/* 탁상시계 06:50 */}
      <path d="M306 186l2 -16h28l2 16z" fill="#3A2C30" />
      <rect x={310} y={173} width={24} height={10} rx={1.5} fill="#1E1418" />
      <Label x={322} y={181.2} size={7.4} c="#FFB86A" mono weight={700}>
        06:50
      </Label>

      {/* 앞 — 빈 나무 의자(뒷모습) */}
      <path d="M262 268L320 272L322 276L260 272Z" fill="#24161A" opacity={0.35} />
      <g>
        <path d="M230 194h46v4h-46z" fill="#8A5E44" />
        <path d="M232 198v30M274 198v30" stroke="#6A4434" strokeWidth={4} />
        <path d="M236 206h34M236 216h34" stroke="#6A4434" strokeWidth={2.4} />
        <path d="M226 228h54l2 6h-58z" fill="#7A5240" />
        <path d="M228 234v36M278 234v36M240 234v30M266 234v30" stroke="#4E3428" strokeWidth={3.4} />
        <path d="M230 194h10v4h-10zM226 228h14l1 2h-15z" fill="#FFD08A" opacity={0.7} />
      </g>

      <Motes pts={[[150, 120, 0.9], [184, 98, 0.7], [204, 132, 0.8], [176, 150, 0.6], [214, 106, 0.7], [160, 186, 0.8], [196, 196, 0.6]]} c="#FFF0C4" />
      <Vignette ids={ids} />
    </>
  );
}
