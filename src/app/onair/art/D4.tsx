/**
 * d4 12:20 — 식당 테이블을 위에서 비스듬히. 한낮의 밝고 따뜻한 빛(오른쪽 위 창).
 * 구도: 뒤 = 식당 벽·창·펜던트 등, 가운데 = 나무 테이블 위 창 모양 볕, 찌개 뚝배기(김), 맞은편 사람의 밥그릇,
 * 앞 = 내 밥그릇, 가운데 접시의 마지막 반찬 한 점을 서로 상대 쪽으로 미는 젓가락 두 벌(손만, 위=맞은편 / 오른쪽 아래=김대리).
 * 그림자는 왼쪽 아래로. 움직임: 찌개 김, 볕 흔들림.
 */
import { P, TIME, useArtIds } from './palette';
import { Glow, GlowDef, Steam, VGrad, Vignette, VignetteDef } from './parts';

const T = TIME.d4;

function RiceBowl({ x, y, r }: { x: number; y: number; r: number }) {
  const ry = r * 0.38;
  return (
    <g>
      <ellipse cx={x - r * 0.2} cy={y + r * 0.95} rx={r * 0.95} ry={ry * 1.1} fill={T.woodDark} opacity={0.35} />
      <path d={`M${x - r} ${y}A${r} ${r * 0.9} 0 0 0 ${x + r} ${y}Z`} fill="#F2F0EA" />
      <path d={`M${x + r * 0.2} ${y + r * 0.88}A${r} ${r * 0.9} 0 0 0 ${x + r} ${y}H${x + r * 0.55}A${r} ${r * 0.9} 0 0 1 ${x + r * 0.2} ${y + r * 0.88}Z`} fill="#FFFFFF" />
      <path d={`M${x - r} ${y}A${r} ${r * 0.9} 0 0 0 ${x - r * 0.3} ${y + r * 0.86}`} stroke="#C9C2B4" strokeWidth={r * 0.12} fill="none" opacity={0.6} />
      <ellipse cx={x} cy={y} rx={r} ry={ry} fill="#E2DCCE" />
      <ellipse cx={x} cy={y - ry * 0.3} rx={r * 0.88} ry={ry * 0.95} fill="#FCFBF5" />
      <path d={`M${x - r * 0.4} ${y - ry * 0.5}h2M${x + r * 0.1} ${y - ry * 0.7}h2M${x + r * 0.4} ${y - ry * 0.2}h2M${x - r * 0.1} ${y}h2`} stroke="#E8E2D2" strokeWidth={1.4} strokeLinecap="round" />
      <path d={`M${x + r * 0.3} ${y - ry * 0.9}q${r * 0.4} ${ry * 0.2} ${r * 0.55} ${ry * 0.9}`} stroke="#FFFFFF" strokeWidth={1.6} fill="none" />
    </g>
  );
}

export function D4Art() {
  const ids = useArtIds('d4');
  return (
    <>
      <defs>
        <VGrad ids={ids} name="table" stops={[[0, '#B88654'], [0.4, T.wood], [1, '#B07C4C']]} />
        <GlowDef ids={ids} name="sun" color={T.sun} core={0.8} mid={0.3} />
        <GlowDef ids={ids} name="lamp" color="#FFE4A8" core={0.8} mid={0.3} />
        <VGrad ids={ids} name="stew" stops={[[0, '#D8572E'], [1, '#B23A26']]} />
        <VignetteDef ids={ids} color="#6A4426" o={0.35} />
      </defs>

      {/* 뒤 — 식당 벽 · 창 · 펜던트 등 */}
      <rect width={400} height={60} fill={T.wall} />
      <path d="M276 0H400V50H276Z" fill="#FFF8E4" />
      <path d="M338 0v50M276 25h124" stroke="#E2C89C" strokeWidth={2} />
      <Glow ids={ids} name="sun" cx={340} cy={24} rx={110} ry={50} />
      <path d="M40 12h44v30h-44zM96 12h44v30h-44z" fill="#E2C69A" />
      <path d="M46 20h30M46 26h24M46 32h28M102 20h30M102 26h22M102 32h26" stroke="#B09060" strokeWidth={1.6} />
      <path d="M200 0v14" stroke="#5A4434" strokeWidth={1.2} />
      <path d="M190 22q10 -10 20 0z" fill="#4E3A2C" />
      <Glow ids={ids} name="lamp" cx={200} cy={24} rx={28} ry={10} o={0.7} />

      {/* 테이블 */}
      <path d="M0 52H400V300H0Z" fill={ids.url('table')} />
      <path d="M0 52H400V57H0Z" fill={T.woodDark} />
      <path d="M0 57H400" stroke={T.woodLit} strokeWidth={1} />
      <path d="M0 98q120 -8 400 4M0 182q160 10 400 -6M0 246q140 -8 400 6" stroke={T.woodDark} strokeWidth={1.2} fill="none" opacity={0.35} />
      {/* 창 모양 볕(오른쪽 위에서) */}
      <g className="oap-art-sway">
        <path d="M236 62H306L258 156H170Z" fill={T.sun} opacity={0.32} />
        <path d="M314 62H384L338 156H266Z" fill={T.sun} opacity={0.32} />
        <path d="M168 162H256L222 230H122Z" fill={T.sun} opacity={0.22} />
      </g>

      {/* 맞은편 밥그릇 · 김치 접시 */}
      <RiceBowl x={270} y={86} r={20} />
      <ellipse cx={312} cy={134} rx={22} ry={9} fill={T.woodDark} opacity={0.3} />
      <ellipse cx={318} cy={128} rx={21} ry={8.5} fill="#F4F1EA" />
      <ellipse cx={318} cy={127} rx={15} ry={5.5} fill="#C8452E" />
      <path d="M310 126l6 -2l4 3M318 125l6 1" stroke="#F2E2B8" strokeWidth={1.4} />

      {/* 뚝배기 찌개 */}
      <ellipse cx={132} cy={148} rx={50} ry={16} fill={T.woodDark} opacity={0.35} />
      <path d="M90 124q2 26 42 28q40 -2 42 -28z" fill="#3A2A26" />
      <path d="M150 150q20 -6 24 -26h-10q-2 16 -14 26z" fill="#5A443C" />
      <ellipse cx={132} cy={124} rx={44} ry={17} fill="#4A3630" />
      <ellipse cx={132} cy={123} rx={38} ry={13.5} fill={ids.url('stew')} />
      <path d="M112 118h9v6h-9zM138 114h9v6h-9zM146 126h8v6h-8z" fill="#FBF4E4" />
      <path d="M112 118h9v1.6h-9zM138 114h9v1.6h-9z" fill="#FFFFFF" />
      <path d="M124 128l4 -2M132 120l3 2M152 118l3 -2M102 124l3 1" stroke="#6AA84F" strokeWidth={2} strokeLinecap="round" />
      <circle cx={126} cy={116} r={1.6} fill="#F2A27A" />
      <circle cx={144} cy={130} r={1.2} fill="#F2A27A" />
      <path d="M96 116q30 -10 70 -2" stroke="#7A5E54" strokeWidth={1.4} fill="none" />
      <Steam x={122} y={110} s={1.2} c="#FFFFFF" o={0.7} />
      <Steam x={146} y={108} s={1} c="#FFFFFF" o={0.55} />

      {/* 가운데 접시 + 마지막 한 점 */}
      <ellipse cx={214} cy={174} rx={34} ry={13} fill={T.woodDark} opacity={0.35} />
      <ellipse cx={220} cy={168} rx={34} ry={14} fill="#E8E4DA" />
      <ellipse cx={220} cy={167} rx={27} ry={10} fill="#FAF8F2" />
      <path d="M236 160q10 3 14 8" stroke="#FFFFFF" strokeWidth={1.6} fill="none" />
      <ellipse cx={218} cy={168} rx={9} ry={3} fill="#C9B890" opacity={0.6} />
      <ellipse cx={220} cy={164} rx={8.5} ry={5.5} fill="#F4C64A" />
      <path d="M215 164q3 -3 6 -1q3 2 0 4q-3 1 -3 -2" stroke="#D89A2A" strokeWidth={1} fill="none" />
      <path d="M223 160q3 1 4 4" stroke="#FFF0B0" strokeWidth={1.2} fill="none" />

      {/* 맞은편 손(위) — 니트 소매 + 젓가락이 한 점을 아래로 민다 */}
      <path d="M96 52H146L196 104L178 122Z" fill="#D8C4A0" />
      <path d="M176 120l20 -18l4 4l-20 18z" fill="#C2AC86" />
      <path d="M178 106c6 -6 16 -6 20 2c3 6 0 13 -7 15c-8 2 -15 -2 -16 -8z" fill={P.skin} />
      <path d="M182 108q6 -4 12 0" stroke="#FFFFFF" strokeWidth={1} fill="none" opacity={0.7} />
      <path d="M186 112L212 160M191 110L216 157" stroke="#C9CED6" strokeWidth={1.8} strokeLinecap="round" />
      <path d="M186 112L212 160" stroke="#FFFFFF" strokeWidth={0.6} opacity={0.8} />
      <path d="M188 116c4 0 6 2 6 5" stroke={P.skinShade} strokeWidth={2.4} fill="none" strokeLinecap="round" />

      {/* 내 밥그릇(왼쪽 앞) */}
      <RiceBowl x={104} y={204} r={28} />

      {/* 내 손(오른쪽 아래) — 젓가락이 한 점을 위로 민다 */}
      <path d="M284 214L262 236L310 300H372Z" fill="#2E3A56" />
      <path d="M262 236l22 -22l5 5l-22 22z" fill="#E6EAF0" />
      <path d="M268 196L229 168M273 200L234 172" stroke="#C9CED6" strokeWidth={2.4} strokeLinecap="round" />
      <path d="M268 196L229 168" stroke="#FFFFFF" strokeWidth={0.8} opacity={0.8} />
      <path d="M262 198c6 -10 20 -12 28 -4c6 6 4 16 -4 20c-8 4 -20 2 -24 -6z" fill={P.skin} />
      <path d="M262 198c4 2 6 6 4 10" stroke={P.skinShade} strokeWidth={3} fill="none" strokeLinecap="round" />
      <path d="M268 194q10 -4 18 2" stroke="#FFFFFF" strokeWidth={1.2} fill="none" opacity={0.7} />
      <path d="M276 210q6 2 10 -2" stroke={P.skinDeep} strokeWidth={0.9} fill="none" opacity={0.6} />

      {/* 물컵(스테인리스) */}
      <ellipse cx={58} cy={150} rx={12} ry={5} fill={T.woodDark} opacity={0.3} />
      <path d="M52 146l-2 -20h20l-2 20z" fill="#C9CED6" />
      <path d="M62 146l2 -20h6l-2 20z" fill="#EEF1F4" />
      <ellipse cx={60} cy={126} rx={10} ry={3} fill="#E6EAEE" />
      <Vignette ids={ids} />
    </>
  );
}
