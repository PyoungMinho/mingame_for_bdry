/**
 * b4-s16 23:20 — 식탁에서 마시는 보리차. 불 꺼진 거실 겸 부엌. 빛은 냉장고 옆 작은 등(왼쪽 뒤, 따뜻함)과 창밖(오른쪽, 푸름).
 * 구도: 정과장이 식탁에 앉아 내려다보는 눈높이.
 * 뒤 = 냉장고(아이 그림과 식단표를 자석으로 붙임), 그 옆 조리대의 작은 등, 오른쪽 창(건너편 아파트 불빛),
 * 가운데 = 식탁 건너편 의자 등받이에 걸친 남색 재킷, 식탁 왼쪽 끝의 노란 책가방,
 * 앞 = 식탁 위 보리차 잔과 그걸 감싼 두 손(회색 카디건 소매) — 손가락이 잔 옆을 감아 돌고 두 엄지가 앞에서 맞닿음.
 * 등 쪽(왼쪽 뒤)에서 손가락 마디와 잔 테두리에 따뜻한 빛, 오른쪽엔 창의 푸른 빛.
 * 움직임: 잔의 옅은 김, 창밖 불빛 한두 개 깜빡임.
 */
import { useArtIds } from './palette';
import { J, JG, KID } from './palette.jung';
import { Glow, GlowDef, Steam, VGrad, Vignette, VignetteDef } from './parts';
import { Finger, type SkinTone } from './parts.jung';

const T = J.s8;
/** 밤 식탁의 손(작은 등 빛) */
const SKIN: SkinTone = { c: '#D9A888', shade: '#A47A68', nail: '#F2CDB4', line: '#7E5A4C' };

/** 잔 왼쪽을 감싼 왼손. 오른손은 이것을 뒤집어 그린다 */
function CupHand({ sleeve, cool }: { sleeve: string; cool?: boolean }) {
  const t: SkinTone = cool ? { c: '#C49A8C', shade: '#8E6E6C', nail: '#E2C2B6', line: '#6E5254' } : SKIN;
  const rim = cool ? '#9FB8E8' : '#FFC890';
  const fy = [194.4, 201.4, 207.8, 213.8];
  return (
    <g>
      {/* 소매(회색 카디건) — 왼쪽 아래 밖에서 */}
      <path d="M70 300L132 236Q142 226 154 230L164 246L118 300Z" fill={sleeve} />
      <path d="M132 236Q142 226 154 230" stroke={rim} strokeWidth={1.2} fill="none" opacity={0.6} />
      {/* 소매 끝 골 */}
      <path d="M138 232l16 -4l9 14l-15 6z" fill={JG.cardiganShade} />
      <path d="M142 231l9 13M146 230l9 12M150 229l8 12" stroke="#5A5C66" strokeWidth={0.6} />
      {/* 손등 — 손목(왼쪽 아래)에서 손가락 뿌리 마디(잔 왼쪽)까지 비스듬히 */}
      <path d="M176 193.4L182 218L183 228Q172 238 158 240L150 232Q150 214 160 202Q167 195 176 193.4Z" fill={t.c} />
      <path d="M178 218L183 222L183 228Q180 230 177 230Z" fill={t.shade} opacity={0.7} />
      <path d="M158 240Q172 236 182 228" stroke={t.shade} strokeWidth={2.4} fill="none" />
      <path d="M152 230Q152 214 161 203Q167 197 174 195" stroke={rim} strokeWidth={1.4} fill="none" opacity={0.8} />
      <path d="M160 222l14 -22M163 228l13 -18M166 233l11 -12" stroke={t.line} strokeWidth={0.45} opacity={0.35} />
      {/* 네 손가락 — 마디에서 잔 옆면을 따라 감아 돌아 뒤로 사라짐(아래로 갈수록 가늘게) */}
      {fy.map((y, i) => {
        const h = 6.6 - i * 0.5;
        const e = 190 - i * 0.6;
        return (
          <g key={i}>
            <path d={`M175 ${y}Q183 ${y - 1.2} ${e} ${y + 0.4}L${e} ${y + h}Q183 ${y + h - 0.6} 175 ${y + h + 0.4}Q172 ${y + h / 2} 175 ${y}Z`} fill={t.c} />
            <path d={`M${e - 4} ${y - 0.4}Q${e - 1} ${y - 0.4} ${e} ${y + 0.4}L${e} ${y + h}Q${e - 2} ${y + h - 0.2} ${e - 4} ${y + h - 0.2}Z`} fill={t.shade} opacity={0.8} />
            <path d={`M175 ${y + h + 0.4}Q183 ${y + h - 0.6} ${e} ${y + h}`} stroke={t.line} strokeWidth={0.6} fill="none" opacity={0.7} />
            <ellipse cx={176} cy={y + h / 2} rx={1.9} ry={h * 0.34} fill={t.nail} opacity={0.6} />
            <path d={`M182 ${y + 1.2}q-1 ${h / 4} 0 ${h / 2}`} stroke={t.line} strokeWidth={0.5} fill="none" opacity={0.6} />
          </g>
        );
      })}
      {/* 엄지 — 잔 앞쪽으로 뻗어 가운데에서 맞닿음, 손톱이 보임 */}
      <path d="M164 236Q170 226 178 225L182 232Q174 240 166 241Z" fill={t.c} />
      <Finger x={177} y={230} a={80} l1={10} l2={9} bend={6} w={5} t={t} />
    </g>
  );
}

export function JG8Art() {
  const ids = useArtIds('jg8');
  return (
    <>
      <defs>
        <VGrad ids={ids} name="room" stops={[[0, T.room], [1, T.wall]]} />
        <VGrad ids={ids} name="night" stops={[[0, T.night], [1, '#1E2A58']]} />
        <VGrad ids={ids} name="fridge" x2="1" y2="0" stops={[[0, '#2A3048'], [0.8, '#3A4060'], [1, '#6A5A5A']]} />
        <VGrad ids={ids} name="table" stops={[[0, '#4A3A32'], [0.4, T.table], [1, '#221A18']]} />
        <VGrad ids={ids} name="cup" x2="1" y2="0" stops={[[0, '#FFE6C4'], [0.35, '#E8DCCC'], [0.8, '#A9A6B4'], [1, '#7E8098']]} />
        <VGrad ids={ids} name="sleeve" x2="1" y2="0" stops={[[0, '#4E5060'], [1, '#6C6E7A']]} />
        <GlowDef ids={ids} name="lamp" color={T.lamp} core={0.9} mid={0.35} />
        <GlowDef ids={ids} name="pool" color="#FFB86A" core={0.4} mid={0.14} />
        <GlowDef ids={ids} name="win" color="#7A9AE0" core={0.45} mid={0.15} />
        <VignetteDef ids={ids} color="#04060E" o={0.8} />
      </defs>

      {/* 뒤 — 어두운 방 */}
      <rect width={400} height={300} fill={ids.url('room')} />

      {/* 오른쪽 창 — 건너편 아파트 불빛 */}
      <path d="M226 20H344V128H226Z" fill="#0A0E1E" />
      <rect x={230} y={24} width={110} height={100} fill={ids.url('night')} />
      <path d="M230 124V52h30v-8h28v80ZM296 124V40h44v84Z" fill="#141A34" />
      <g fill={T.win}>
        <path d="M236 60h5v4h-5zM248 60h5v4h-5zM236 84h5v4h-5zM272 52h5v4h-5zM272 76h5v4h-5zM302 50h5v4h-5zM326 66h5v4h-5zM302 98h5v4h-5zM314 82h5v4h-5z" opacity={0.85} />
      </g>
      <path className="oap-art-jg-winoff" d="M248 72h5v4h-5z" fill={T.win} />
      <path className="oap-art-jg-winoff oap-art-d3" d="M326 90h5v4h-5z" fill={T.win} />
      <path d="M260 96h5v4h-5zM314 58h5v4h-5z" fill="#9FC2FF" opacity={0.5} />
      <path d="M285 24v100M230 74h110" stroke="#0A0E1E" strokeWidth={3} />
      <Glow ids={ids} name="win" cx={286} cy={130} rx={110} ry={60} />

      {/* 왼쪽 — 냉장고 + 붙인 그림 · 식단표 */}
      <g>
        <path d="M70 12H150V176H70Z" fill={ids.url('fridge')} />
        <path d="M70 70H150" stroke="#1E2236" strokeWidth={2} />
        <path d="M76 30v30M76 78v40" stroke="#545A78" strokeWidth={3} strokeLinecap="round" />
        <path d="M148 12V176" stroke="#C99A6A" strokeWidth={1.6} opacity={0.7} />
        {/* 아이 그림(크레파스: 집 · 해 · 세 사람이 아니라 집과 꽃) */}
        <g transform="rotate(-4 108 42)">
          <rect x={88} y={24} width={40} height={32} fill="#C9C0B4" />
          <path d="M98 50V40l8 -7l8 7v10z" fill="none" stroke="#C8664E" strokeWidth={1.6} />
          <circle cx={122} cy={31} r={3.4} fill="#D9A23A" />
          <path d="M90 52h36" stroke="#5E8A4E" strokeWidth={1.8} />
          <path d="M120 50v-6M118 44a2 2 0 1 0 4 0a2 2 0 1 0 -4 0" stroke="#C25A8A" strokeWidth={1.2} fill="none" />
          <circle cx={108} cy={24} r={2.6} fill="#D04A3A" />
        </g>
        {/* 식단표 */}
        <g transform="rotate(2 112 104)">
          <rect x={90} y={82} width={44} height={50} fill="#B9B4AA" />
          <path d="M90 82h44v7h-44z" fill="#6E8A6A" />
          <g stroke="#8E8A82" strokeWidth={0.6}>
            <path d="M90 99h44M90 107h44M90 115h44M90 123h44M101 89v43M112 89v43M123 89v43" />
          </g>
          <circle cx={112} cy={82} r={2.4} fill="#E2B03A" />
        </g>
      </g>
      {/* 조리대 + 작은 등 */}
      <path d="M150 120H226V176H150Z" fill="#1A2034" />
      <path d="M150 120H226" stroke="#6A5A50" strokeWidth={1.4} />
      <Glow ids={ids} name="lamp" cx={178} cy={104} rx={80} ry={64} className="oap-art-breathe" />
      <g>
        <ellipse cx={178} cy={120} rx={9} ry={2.4} fill="#0A0A12" opacity={0.6} />
        <path d="M176 120v-14h4v14z" fill="#3A3A44" />
        <path d="M168 106h20l-4 -14h-12z" fill="#FFD9A0" />
        <path d="M170 104h16" stroke="#FFF2D0" strokeWidth={1.4} />
        <path d="M172 94l-2 10" stroke="#FFF2D0" strokeWidth={1} opacity={0.8} />
      </g>

      {/* 식탁(위가 먼 쪽) */}
      <path d="M30 168H370L400 300H0Z" fill={ids.url('table')} />
      <path d="M30 168H370" stroke="#8A6A52" strokeWidth={1.4} />
      <Glow ids={ids} name="pool" cx={176} cy={196} rx={150} ry={50} />

      {/* 건너편 의자 + 걸친 남색 재킷 */}
      <g>
        <path d="M244 96h60v8h-60z" fill="#3A2C28" />
        <path d="M248 104v66M300 104v66" stroke="#2A201E" strokeWidth={5} />
        {/* 재킷 — 어깨가 등받이에 걸리고 소매가 늘어짐 */}
        <path d="M240 98Q274 90 308 98L312 150Q296 156 290 150L286 112L262 112L258 152Q250 158 236 150Z" fill={JG.navy} />
        <path d="M240 98Q274 90 308 98" stroke="#5A6A9A" strokeWidth={1.4} fill="none" />
        <path d="M262 112L274 146L286 112" fill={JG.navyShade} />
        <path d="M268 112l6 20l6 -20" stroke="#5A6A9A" strokeWidth={0.8} fill="none" opacity={0.6} />
        <path d="M236 150l-2 16l8 1l4 -14zM312 150l2 16l-8 1l-4 -14z" fill={JG.navyShade} />
        {/* 창 쪽(오른쪽) 푸른 테두리 */}
        <path d="M308 98L312 150" stroke="#8EAAE6" strokeWidth={1.2} opacity={0.8} />
        {/* 사원증 줄이 주머니에서 늘어짐 */}
        <path d="M256 140q-4 10 2 20" stroke="#8EA4C8" strokeWidth={1} fill="none" />
        <rect x={254} y={158} width={8} height={10} rx={1} fill="#C9D2E2" opacity={0.85} />
      </g>

      {/* 식탁 왼쪽 끝 — 노란 책가방 */}
      <g>
        <path d="M86 186L136 186L148 194L94 196Z" fill="#000" opacity={0.3} />
        <path d="M86 160q0 -10 10 -10h32q10 0 10 10v26q0 3 -3 3h-46q-3 0 -3 -3z" fill="#C9A028" />
        <path d="M90 170h44v14q0 3 -3 3h-38q-3 0 -3 -3z" fill="#9E7C1C" />
        <path d="M100 150q12 -12 24 0" stroke="#7A5E14" strokeWidth={3} fill="none" />
        <path d="M134 156q4 2 4 10" stroke="#FFD08A" strokeWidth={1.4} fill="none" opacity={0.8} />
        <path d="M88 158q0 -6 6 -8" stroke="#E6C66A" strokeWidth={1.2} fill="none" opacity={0.7} />
        <path d="M104 176h16" stroke="#6A5410" strokeWidth={2} strokeLinecap="round" />
      </g>

      {/* 앞 — 보리차 잔 */}
      <g>
        <ellipse cx={204} cy={236} rx={30} ry={6} fill="#0A0606" opacity={0.45} />
        <path d="M180 186V226Q180 234 200 234Q220 234 220 226V186Z" fill={ids.url('cup')} />
        <ellipse cx={200} cy={186} rx={20} ry={5.6} fill="#F4E8D6" />
        <ellipse cx={200} cy={186.6} rx={17.4} ry={4.2} fill="#8A5A2E" />
        <ellipse cx={197} cy={186} rx={9} ry={1.6} fill="#C9884A" opacity={0.7} />
        <path d="M180.8 188V224" stroke="#FFF2DC" strokeWidth={1.4} opacity={0.8} />
        <path d="M219.4 190V224" stroke="#9FB8E8" strokeWidth={1.2} opacity={0.7} />
      </g>
      <Steam x={200} y={182} s={0.7} c="#E8E2DA" o={0.35} />

      {/* 두 손 — 왼손 + 뒤집은 오른손(창 쪽이라 푸르게) */}
      <CupHand sleeve={ids.url('sleeve')} />
      <g transform="translate(400 0) scale(-1 1)">
        <CupHand sleeve={ids.url('sleeve')} cool />
      </g>

      <Vignette ids={ids} />
    </>
  );
}
