/**
 * b2-s05 15:50 — 종례 시간의 교실. 형광등의 흰빛 + 왼쪽 창으로 들어오는, 먹구름에 눌린 회색 빛.
 * 구도: 뒤 = 칠판·벽시계(3시 50분)·형광등, 왼쪽 창밖에 몰려오는 먹구름(구름 아래 아직 밝은 띠),
 * 가운데 = 책상 줄 사이로 앞으로 걸어 나가는 학생의 뒷모습, 앞자리들의 뒤통수, 교탁 위 종이 뭉치와 그걸 쥔 손(사람은 화면 밖),
 * 앞 = 내 책상 위에 올린 두 손 — 오른손 손가락이 왼손 엄지손톱 끝을 뜯는다. 빛은 왼쪽 창에서, 그림자는 오른쪽으로.
 * 움직임: 먹구름 아주 느리게, 형광등 떨림.
 */
import { P, useArtIds } from './palette';
import { B2, U } from './palette.b2';
import { Glow, GlowDef, Lines, VGrad, Vignette, VignetteDef } from './parts';

const T = B2.s5;

/** 앞자리에 앉은 학생 뒷모습(머리 + 흰 셔츠 어깨). x = 가운데, y = 어깨 아래 */
function Seated({ x, y, s = 1, hair = U.hair }: { x: number; y: number; s?: number; hair?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-15 0q0 -14 15 -14q15 0 15 14z" fill={U.shirt} />
      <path d="M4 -14q11 2 11 14h-6z" fill={U.shirtShade} />
      <path d="M-3 -15h6v3h-6z" fill={P.skinShade} />
      <ellipse cx={0} cy={-21} rx={7} ry={7.6} fill={hair} />
      <path d="M-5 -26q4 -3 8 -1" stroke="#6A6478" strokeWidth={1} fill="none" />
    </g>
  );
}

export function B2S5Art() {
  const ids = useArtIds('b2s5');
  return (
    <>
      <defs>
        <VGrad ids={ids} name="wall" stops={[[0, '#E6E8E2'], [1, T.wall]]} />
        <VGrad ids={ids} name="side" x2="1" y2="0" stops={[[0, '#9EA49E'], [1, '#C4C9C2']]} />
        <VGrad ids={ids} name="storm" stops={[[0, '#3E4656'], [0.55, T.cloud], [0.8, '#B4BAC0'], [1, '#E8E6DA']]} />
        <VGrad ids={ids} name="board" stops={[[0, '#36544A'], [1, T.board]]} />
        <VGrad ids={ids} name="desk" stops={[[0, '#D9B585'], [1, '#B98E5E']]} />
        <VGrad ids={ids} name="floor" stops={[[0, '#B8A890'], [1, '#9A8A72']]} />
        <GlowDef ids={ids} name="fluo" color={T.fluo} core={0.9} mid={0.3} />
        <GlowDef ids={ids} name="window" color="#E4E8EC" core={0.55} mid={0.2} />
        <VGrad ids={ids} name="armL" x2="1" y2="0" stops={[[0, '#F6D4B2'], [1, P.skin]]} />
        <VGrad ids={ids} name="armR" x2="1" y2="0" stops={[[0, P.skin], [1, P.skinShade]]} />
        <VignetteDef ids={ids} color="#23262C" o={0.6} />
      </defs>

      {/* 뒤 — 천장 · 앞벽 */}
      <rect width={400} height={300} fill={ids.url('wall')} />
      <path d="M0 0H400V14H0Z" fill="#D2D6D2" />
      <path d="M0 14H400" stroke="#B4BAB4" strokeWidth={1} />
      {/* 형광등 두 줄 */}
      <g className="oap-art-flicker">
        <Glow ids={ids} name="fluo" cx={176} cy={10} rx={70} ry={20} o={0.8} />
        <Glow ids={ids} name="fluo" cx={320} cy={10} rx={60} ry={18} o={0.7} />
      </g>
      <path d="M140 4h72v5h-72zM290 4h62v5h-62z" fill="#FFFFFF" />
      <path d="M140 9h72M290 9h62" stroke="#AEB4B0" strokeWidth={1} />

      {/* 왼쪽 벽과 창 — 몰려오는 먹구름 */}
      <path d="M0 0L132 14V184L0 214Z" fill={ids.url('side')} />
      <path d="M8 22L124 30V160L8 178Z" fill="#8E949A" />
      <clipPath id={ids.id('win')}>
        <path d="M12 26L120 33V157L12 173Z" />
      </clipPath>
      <g clipPath={ids.url('win')}>
        <rect x={0} y={20} width={130} height={160} fill={ids.url('storm')} />
        <g className="oap-art-drift">
          <path d="M-20 92q10 -20 34 -14q10 -18 34 -8q16 -16 40 -2q22 -8 34 10q20 2 28 18V20H-20Z" fill="#353D4C" />
          <path d="M-20 112q20 -10 40 -2q16 -10 34 0q18 -8 34 2q20 -6 50 6" stroke="#6E7684" strokeWidth={6} fill="none" opacity={0.6} />
        </g>
        <path d="M0 150q30 -8 60 -4q30 -6 70 0V180H0Z" fill="#7C8A86" />
        <path d="M0 158h130V180H0Z" fill="#6A7672" />
      </g>
      <path d="M64 29v136M12 100L120 96" stroke="#C9CEC8" strokeWidth={3} />
      <Glow ids={ids} name="window" cx={100} cy={150} rx={120} ry={70} o={0.5} />

      {/* 벽시계 — 3시 50분 */}
      <circle cx={254} cy={30} r={11} fill="#FBFBF6" stroke="#3E4448" strokeWidth={2} />
      <path d="M254 30L259.4 32.5" stroke="#1B1F2B" strokeWidth={2} strokeLinecap="round" />
      <path d="M254 30L246.2 25.5" stroke="#1B1F2B" strokeWidth={1.3} strokeLinecap="round" />
      <circle cx={254} cy={30} r={1.2} fill={P.red} />

      {/* 칠판 */}
      <path d="M146 46H384V122H146Z" fill="#B8BCB6" />
      <path d="M150 50H380V118H150Z" fill={ids.url('board')} />
      <Lines x={162} y={62} w={60} rows={3} gap={9} th={1.6} c="#E8EEE6" o={0.55} />
      <Lines x={300} y={60} w={50} rows={2} gap={9} th={1.6} c="#E8EEE6" o={0.5} />
      <path d="M150 118H380V123H150Z" fill="#8E928C" />
      <path d="M180 121h6M300 121h4" stroke="#F4F4EE" strokeWidth={1.4} />

      {/* 교실 바닥 */}
      <path d="M0 214L132 184H400V300H0Z" fill={ids.url('floor')} />

      {/* 교탁 + 성적표 뭉치 */}
      <path d="M224 128h72l4 8h-80z" fill="#9C7448" />
      <path d="M226 136h68v44h-68z" fill="#B88A58" />
      <path d="M226 136h68" stroke="#E0B484" strokeWidth={1.4} />
      <path d="M232 142h56v30h-56z" fill="#A37A4C" />
      <path d="M240 128l4 -10h40l-2 10z" fill="#FBF7EE" />
      <path d="M241 125h42M242 122h41M243 119.6h40" stroke="#D6CDBE" strokeWidth={0.8} />
      {/* 맨 위 한 장을 막 집어 든 참(사람은 화면 밖) */}
      <path d="M246 117l34 -6l4 7l-34 6z" fill="#FFFFFF" />
      <path d="M252 116l20 -3.4M253 119l16 -2.8" stroke="#B8B2A6" strokeWidth={0.8} />
      <path d="M250 124l34 -6" stroke="#D6CDBE" strokeWidth={0.8} />

      {/* 가운데 — 앞자리 책상 줄과 뒤통수들 */}
      <g>
        {/* 먼 줄 */}
        <path d="M152 176h40v4h-40zM270 176h40v4h-40zM330 176h40v4h-40z" fill="#C9A474" />
        <Seated x={172} y={176} s={0.7} />
        <Seated x={290} y={176} s={0.7} hair="#3A3038" />
        <Seated x={350} y={176} s={0.7} />
        {/* 가까운 줄 */}
        <path d="M60 196h64v6h-64zM262 196h64v6h-64zM334 196h60v6h-60z" fill="#D2AE7E" />
        <Seated x={92} y={196} s={1} hair="#352E36" />
        <Seated x={294} y={196} s={1} />
        <Seated x={362} y={196} s={1} hair="#2E2830" />
      </g>
      {/* 이름이 불려 앞으로 걸어 나가는 학생(책상 줄 사이, 뒷모습) */}
      <g>
        <ellipse cx={210} cy={192} rx={12} ry={2.4} fill="#6A5A48" opacity={0.4} />
        <path d="M203 190l1 -22h12l1 22h-4l-2 -16l-3 16z" fill={U.navy} />
        <path d="M201 170q-1 -16 9 -18q10 2 9 18z" fill={U.shirt} />
        <path d="M212 152q8 2 7 18h-6z" fill={U.shirtShade} />
        <path d="M201 156l-3 12h3zM219 156l3 12h-3z" fill={P.skin} />
        <ellipse cx={210} cy={146} rx={5} ry={5.6} fill={U.hair} />
      </g>

      {/* 앞 — 내 책상 */}
      <path d="M0 214H400V300H0Z" fill={ids.url('desk')} />
      <path d="M0 214H400" stroke="#F2D4A6" strokeWidth={1.6} />
      <path d="M0 244q140 -6 400 4M0 278q180 6 400 -4" stroke="#A47A4C" strokeWidth={1} fill="none" opacity={0.35} />
      <Glow ids={ids} name="window" cx={60} cy={240} rx={140} ry={40} o={0.35} />

      {/* 내 자리 책상 앞 모서리 */}
      <path d="M0 284H400V300H0Z" fill="#9C744A" />
      <path d="M0 284H400" stroke="#F0CC98" strokeWidth={1.4} />

      {/* 두 손 — 책상 위에 모은 두 손. 왼손 엄지손톱 끝을 오른손 엄지·검지가 집어 뜯는다(빛은 왼쪽 창, 그림자는 오른쪽 아래) */}
      <path d="M126 262q80 16 150 2l14 10q-84 20 -170 0z" fill="#7A5634" opacity={0.28} />
      {/* 아래팔 + 셔츠 소매 끝(화면 아래 모서리) */}
      <path d="M78 300L132 252Q144 246 156 254L132 300Z" fill={ids.url('armL')} />
      <path d="M318 300L262 254Q250 248 240 258L262 300Z" fill={ids.url('armR')} />
      <path d="M52 300L80 278L108 296L104 300Z" fill={U.shirt} />
      <path d="M80 278L108 296" stroke={U.shirtShade} strokeWidth={1.6} />
      <path d="M346 300L318 278L292 296L296 300Z" fill={U.shirtShade} />

      {/* 왼손 엄지 — 손 옆에서 오른쪽 위로, 손톱이 위를 봄 */}
      <path d="M166 254q16 -6 24 -14q6 -6 10 -9q5 -2 7 2q1 4 -3 7q-6 6 -12 12q-10 10 -24 10z" fill={P.skin} stroke="#B98463" strokeWidth={0.9} />
      <path d="M180 252q8 -6 16 -13" stroke={P.skinShade} strokeWidth={1.2} fill="none" />
      <ellipse cx={203} cy={232.4} rx={3.2} ry={2.4} transform="rotate(-38 203 232.4)" fill="#FBE4D2" stroke="#D9A88A" strokeWidth={0.6} />
      {/* 뜯긴 손톱 끝(하얀 조각) */}
      <path d="M205.6 229.6l1.6 -1.4l0.6 1.6z" fill="#FFFFFF" />

      {/* 왼손 — 손바닥을 책상에 대고, 손가락은 앞으로 살짝 굽힘, 엄지는 오른쪽으로 */}
      <g stroke="#B98463" strokeWidth={0.9} strokeLinejoin="round">
        {/* 손등 */}
        <path d="M135 234Q158 222 185 230Q191 244 179 256Q166 267 150 266Q137 262 135 250Z" fill={P.skin} />
        {/* 손가락 넷(새끼 → 검지), 끝에 손톱 */}
        <path d="M138 237q-3 -7 -1 -12q3 -3 6 0q2 5 2 11z" fill={P.skin} />
        <path d="M148 232q-2 -9 0 -15q3 -4 6.4 -1q2 6 1.6 15z" fill={P.skin} />
        <path d="M159 230q0 -10 2 -16q3 -4 6.4 0q1 7 -1 16z" fill={P.skin} />
        <path d="M170 231q2 -9 5 -14q4 -3 6.4 1q0 7 -4 14z" fill={P.skin} />
      </g>
      <g fill="#FBE4D2">
        <ellipse cx={140} cy={226.4} rx={1.8} ry={2.2} />
        <ellipse cx={151.6} cy={218.4} rx={2} ry={2.4} />
        <ellipse cx={164.4} cy={215.4} rx={2} ry={2.4} />
        <ellipse cx={177.8} cy={218.6} rx={1.9} ry={2.3} transform="rotate(22 177.8 218.6)" />
      </g>
      {/* 마디 주름 · 손등 빛 */}
      <path d="M139 233q2 1 4 0M150 227q2 1 4 0M161 225q2 1 4 0M172 226q2 1 4 0" stroke={P.skinShade} strokeWidth={0.9} fill="none" />
      <path d="M142 238q10 -8 26 -8" stroke="#FFFFFF" strokeWidth={1.6} fill="none" opacity={0.5} strokeLinecap="round" />
      <path d="M150 262q14 0 26 -8" stroke={P.skinShade} strokeWidth={2} fill="none" opacity={0.6} />
      {/* 오른손 — 손등이 위, 손가락이 왼쪽을 향함 */}
      <g stroke="#A8745A" strokeWidth={0.9} strokeLinejoin="round">
        {/* 접힌 새끼·약·가운뎃손가락(손바닥 쪽으로 말려 마디만) */}
        <path d="M238 262q-8 2 -10 -3q0 -5 6 -6l10 -1z" fill="#E8B892" />
        <path d="M236 252q-9 1 -11 -4q0 -5 7 -6l11 -1z" fill="#E8B892" />
        <path d="M234 241q-9 0 -10 -5q1 -5 8 -5l12 1z" fill="#ECC09C" />
        {/* 검지 — 왼쪽으로 뻗어 끝이 엄지손톱 위를 누름 */}
        <path d="M252 234q-16 -8 -30 -8q-8 0 -12 2q-4 3 -1 6q4 2 10 1q14 0 28 8z" fill={P.skin} />
        {/* 엄지 — 아래에서 올라와 손톱 끝을 받침 */}
        <path d="M250 264q-16 -4 -28 -14q-6 -5 -10 -9q-3 -4 1 -6q4 -1 7 2q8 7 26 12z" fill="#E8B892" />
        {/* 손등 */}
        <path d="M240 234Q256 224 269 234Q277 248 269 262Q258 272 246 266Q236 256 238 244Z" fill={P.skin} />
      </g>
      <ellipse cx={213} cy={228.6} rx={3} ry={2.2} transform="rotate(-6 213 228.6)" fill="#FBE4D2" stroke="#D9A88A" strokeWidth={0.6} />
      <ellipse cx={212.6} cy={238} rx={2.6} ry={1.8} transform="rotate(40 212.6 238)" fill="#F4D2B8" stroke="#C99678" strokeWidth={0.6} />
      <path d="M226 228q2 2 0 4M236 230q2 2 0 4" stroke={P.skinShade} strokeWidth={0.9} fill="none" />
      <path d="M250 234q10 -2 18 4" stroke="#FFFFFF" strokeWidth={1.4} fill="none" opacity={0.5} strokeLinecap="round" />
      <path d="M266 262q8 -6 8 -18" stroke={P.skinShade} strokeWidth={2} fill="none" opacity={0.6} />
      <Vignette ids={ids} />
    </>
  );
}
