/**
 * tape — 오늘의 원본. 어두운 편집실 책상, 왼쪽 위 스탠드의 불빛 원 안에 마닐라 서류철과 그 위 테이프.
 * 라벨 글자는 text 로 받는다(없으면 "김대리의 하루"). 뒤 = 어둠 속 모니터 빛 망울, 가운데 = 스탠드·빛줄기·서류철·테이프, 앞 = 헤드폰·펜·머그.
 * 빛은 왼쪽 위 스탠드 → 그림자는 오른쪽 아래.
 * 움직임: 머그 김, 스탠드 빛 숨쉬기(아주 옅게), 뒤 모니터 망울 떨림.
 */
import { P, TIME, useArtIds } from './palette';
import { Glow, GlowDef, Label, Mug, PostIt, Steam, VGrad, Vignette, VignetteDef } from './parts';

const T = TIME.tape;

export function TapeArt({ text }: { text?: string }) {
  const ids = useArtIds('tape');
  return (
    <>
      <defs>
        <VGrad ids={ids} name="desk" stops={[[0, '#1A1311'], [0.3, '#2C2019'], [1, '#1E1612']]} />
        <GlowDef ids={ids} name="pool" color={T.lamp} core={0.75} mid={0.32} />
        <GlowDef ids={ids} name="blue" color="#7FA8FF" core={0.6} mid={0.2} />
        <VGrad ids={ids} name="cone" x1="0" x2="0.4" y1="0" y2="1" stops={[[0, '#FFE2B0', 0.32], [1, '#FFE2B0', 0]]} />
        <VGrad ids={ids} name="case" stops={[[0, '#33363F'], [1, '#1C1E25']]} />
        <VignetteDef ids={ids} color="#050302" o={0.85} />
      </defs>

      {/* 원경 — 어둠과 모니터 빛 망울 */}
      <rect width={400} height={300} fill={T.dark} />
      <g className="oap-art-flicker">
        <Glow ids={ids} name="blue" cx={300} cy={36} rx={60} ry={30} o={0.5} />
        <Glow ids={ids} name="blue" cx={360} cy={50} rx={40} ry={22} o={0.35} />
        <rect x={262} y={20} width={80} height={36} rx={2} fill="#1C2A48" opacity={0.6} />
        <rect x={348} y={24} width={60} height={34} rx={2} fill="#18233D" opacity={0.5} />
      </g>

      {/* 책상 면 + 스탠드 불빛 원 */}
      <path d="M0 78H400V300H0Z" fill={ids.url('desk')} />
      <path d="M0 78H400" stroke="#4A3626" strokeWidth={1.5} />
      <path d="M86 52L150 46L360 250L40 262Z" fill={ids.url('cone')} />
      <Glow ids={ids} name="pool" cx={200} cy={170} rx={190} ry={110} o={0.95} className="oap-art-breathe" />
      {/* 나뭇결 */}
      <path d="M0 120q120 -8 400 6M0 214q150 10 400 -4M0 262q160 -6 400 8" stroke="#000000" strokeWidth={1} opacity={0.18} fill="none" />

      {/* 스탠드(왼쪽 위) */}
      <path d="M40 -6L104 30" stroke="#2A2622" strokeWidth={5} strokeLinecap="round" />
      <path d="M40 -6L104 30" stroke="#6A5A48" strokeWidth={1.2} opacity={0.6} />
      <g transform="translate(118 38) rotate(18)">
        <path d="M-18 -16h34l14 26h-62z" fill="#3E4A3A" />
        <path d="M-18 -16h34l3 5h-38z" fill="#5E6E58" />
        <ellipse cx={-2} cy={10} rx={31} ry={5} fill="#FFE8B8" />
        <ellipse cx={-2} cy={10} rx={18} ry={3} fill="#FFFFFF" />
      </g>
      <Glow ids={ids} name="pool" cx={116} cy={52} rx={40} ry={22} o={0.8} />

      {/* 서류철(그림자 → 몸) */}
      <g transform="rotate(-5 210 172)">
        <rect x={128} y={118} width={182} height={118} rx={3} fill="#000000" opacity={0.4} transform="translate(7 9)" />
        <path d="M128 112h46l6 8h-52z" fill="#C9A466" />
        <Label x={150} y={117.4} size={6.5} c="#6A4C22" weight={700}>
          원본
        </Label>
        <rect x={128} y={118} width={182} height={118} rx={3} fill="#E2C282" />
        <path d="M128 118h182v4h-182z" fill="#F2DBA6" />
        <path d="M132 232h176" stroke="#B89458" strokeWidth={1.4} />
        <rect x={134} y={124} width={170} height={106} rx={2} fill="#FFFFFF" opacity={0.06} />
      </g>

      {/* 테이프(그림자 → 두께 → 윗면 → 창 → 라벨) */}
      <g transform="rotate(-9 212 168)">
        <rect x={146} y={126} width={136} height={86} rx={5} fill="#000000" opacity={0.45} transform="translate(8 10)" />
        <rect x={146} y={132} width={136} height={86} rx={5} fill="#0E0F13" />
        <rect x={146} y={124} width={136} height={86} rx={5} fill={ids.url('case')} />
        <path d="M151 125h126" stroke="#8A8F9E" strokeWidth={1.4} opacity={0.7} strokeLinecap="round" />
        <path d="M147 130v74" stroke="#6E7380" strokeWidth={1} opacity={0.6} />
        {/* 릴 창 */}
        <rect x={178} y={176} width={72} height={24} rx={3} fill="#0A0B0E" />
        <circle cx={196} cy={188} r={9} fill="#3A2A22" />
        <circle cx={196} cy={188} r={3} fill="#C9CCD4" />
        <circle cx={232} cy={188} r={6} fill="#3A2A22" />
        <circle cx={232} cy={188} r={3} fill="#C9CCD4" />
        <path d="M180 178l14 0l-8 20h-6z" fill="#FFFFFF" opacity={0.12} />
        {/* 라벨 */}
        <rect x={156} y={134} width={116} height={36} rx={2} fill={P.paper} />
        <path d="M156 134h116v5h-116z" fill={P.red} />
        <Label x={214} y={159} size={13} c="#22305A" weight={700}>
          {text ?? '김대리의 하루'}
        </Label>
        <path d="M164 164h28" stroke="#8C94A8" strokeWidth={1} />
        <path d="M156 139h116v31h-116z" fill="#FFD9A0" opacity={0.08} />
      </g>

      {/* 앞 — 포스트잇 · 펜 · 머그 · 헤드폰 */}
      <PostIt x={104} y={192} w={20} r={-12} c="#FFE07A" />
      <g transform="rotate(32 290 226)">
        <rect x={264} y={223} width={54} height={5} rx={2.5} fill="#1E2C4E" />
        <path d="M318 223l8 2.5l-8 2.5z" fill="#C9B48A" />
        <rect x={266} y={223} width={10} height={5} fill="#C9A44A" />
      </g>
      <ellipse cx={334} cy={154} rx={16} ry={5} fill="#000000" opacity={0.35} />
      <Mug x={330} y={154} s={1} body="#E6DED2" shade="#8E7E6C" rim="#FFF6E6" light={-1} />
      <Steam x={330} y={128} s={0.9} c="#FFF1D8" o={0.6} />
      {/* 헤드폰(왼쪽, 반쯤 어둠) */}
      <path d="M30 210q10 -56 62 -48" stroke="#16181E" strokeWidth={7} fill="none" strokeLinecap="round" />
      <ellipse cx={30} cy={216} rx={14} ry={18} fill="#1E2028" />
      <ellipse cx={94} cy={166} rx={13} ry={10} fill="#1E2028" />
      <path d="M86 160q8 -4 16 2" stroke="#7A6A58" strokeWidth={1.2} fill="none" opacity={0.6} />
      <Vignette ids={ids} />
    </>
  );
}
