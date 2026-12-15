/**
 * station — 방송국 외경, 월요일 아침 8시 52분.
 * 구도: 왼쪽 위 아침 해 → 가운데 방송국(옥상 송신탑 + ON AIR 간판), 앞쪽 길에 출근하는 사람들과 긴 아침 그림자,
 * 왼쪽 앞 가로수(볕 받는 쪽이 밝음), 오른쪽 버스. 원경 = 옅은 도시, 중경 = 건물, 근경 = 나무·길·사람.
 * 움직임: 구름 흐름, ON AIR 빛 숨쉬기, 나뭇잎.
 */
import { P, TIME, rng, r1, useArtIds } from './palette';
import { Glow, GlowDef, Label, VGrad, Vignette, VignetteDef, Walker } from './parts';

const T = TIME.station;

export function StationArt() {
  const ids = useArtIds('station');
  const rnd = rng(52);
  // 원경 스카이라인
  let far = 'M0 236';
  for (let x = 0; x < 400; ) {
    const w = 14 + rnd() * 26;
    const h = 28 + rnd() * 54;
    far += `V${r1(236 - h)}H${r1(Math.min(400, x + w))}`;
    x += w;
  }
  far += 'V236Z';
  // 방송국 창(햇빛 반사 줄무늬)
  const wins: string[] = [];
  for (let j = 0; j < 6; j++) for (let i = 0; i < 8; i++) wins.push(`M${168 + i * 16} ${140 + j * 13}h10v8h-10z`);
  const winD = wins.join('');
  // 왼쪽 건물 창
  let lw = '';
  for (let j = 0; j < 8; j++) for (let i = 0; i < 3; i++) lw += `M${20 + i * 15} ${128 + j * 13}h9v7h-9z`;
  for (let j = 0; j < 6; j++) for (let i = 0; i < 4; i++) lw += `M${80 + i * 16} ${158 + j * 13}h9v7h-9z`;
  // 송신탑 가새
  let brace = '';
  for (let k = 0; k < 7; k++) {
    const y0 = 70 - k * 8.5;
    const y1 = y0 - 8.5;
    const hw0 = 12 - k * 1.5;
    const hw1 = 12 - (k + 1) * 1.5;
    brace += `M${r1(232 - hw0)} ${r1(y0)}L${r1(232 + hw1)} ${r1(y1)}M${r1(232 + hw0)} ${r1(y0)}L${r1(232 - hw1)} ${r1(y1)}M${r1(232 - hw1)} ${r1(y1)}H${r1(232 + hw1)}`;
  }
  return (
    <>
      <defs>
        <VGrad ids={ids} name="sky" stops={[[0, T.skyTop], [0.62, '#CFE2F0'], [1, T.skyBot]]} />
        <GlowDef ids={ids} name="sun" color={T.sun} core={1} mid={0.45} />
        <GlowDef ids={ids} name="red" color={P.redHot} core={0.8} mid={0.3} />
        <GlowDef ids={ids} name="warm" color="#FFE1A8" core={0.7} mid={0.25} />
        <VGrad ids={ids} name="front" x2="1" y2="0" stops={[[0, '#F7EBDA'], [1, '#DCCDBD']]} />
        <VGrad ids={ids} name="glass" stops={[[0, '#9DC2E2'], [1, '#D6E6F2']]} />
        <VGrad ids={ids} name="road" stops={[[0, '#9AA3B2'], [1, '#7B8494']]} />
        <VignetteDef ids={ids} color="#3A4A6A" o={0.35} />
      </defs>

      {/* 원경 — 하늘·해·구름·도시 */}
      <rect width={400} height={300} fill={ids.url('sky')} />
      <Glow ids={ids} name="sun" cx={92} cy={62} rx={150} ry={120} o={0.9} />
      <circle cx={92} cy={62} r={15} fill="#FFFBEF" />
      <g className="oap-art-drift" fill="#FFFFFF" opacity={0.75}>
        <path d="M300 46q6 -12 20 -8q8 -10 22 -4q14 -2 16 10q10 2 8 10h-74q-4 -6 8 -8z" />
        <path d="M110 30q5 -8 15 -5q7 -7 16 -2q10 0 10 8h-46q-2 -4 5 -1z" opacity={0.7} />
      </g>
      <path d={far} fill={T.far} opacity={0.85} />
      <path d={far} fill="#FFFFFF" opacity={0.18} transform="translate(0 4)" />

      {/* 중경 — 왼쪽 이웃 건물 */}
      <path d="M12 236V118h50v118z" fill="#C9D6E4" />
      <path d="M12 118h50v4h-50z" fill="#E9F0F6" />
      <path d="M72 236V148h74v88z" fill="#B7C6D8" />
      <path d="M72 148h74v4h-74z" fill="#DDE7F0" />
      <path d={lw} fill="#8FA9C6" opacity={0.75} />
      <path d="M12 118h14v118h-14z" fill="#FFF6E2" opacity={0.35} />
      {/* 오른쪽 이웃 건물(그늘) */}
      <path d="M338 236V128h62v108z" fill="#A9B8CC" />
      <path d="M338 128h62v4h-62z" fill="#C8D4E2" />
      {[0, 1, 2, 3, 4, 5, 6].map((j) => (
        <path key={j} d={`M346 ${140 + j * 13}h46v6h-46z`} fill="#8EA2BC" opacity={0.7} />
      ))}

      {/* 방송국 — 옆면(그늘) · 앞면(볕) · 윗동 · 송신탑 */}
      <path d="M300 104L330 116V248H300Z" fill="#9DAEC4" />
      <path d="M160 104H300V250H160Z" fill={ids.url('front')} />
      <path d="M160 104H300V110H160Z" fill="#FFFFFF" opacity={0.7} />
      <path d={winD} fill={ids.url('glass')} />
      {/* 창에 비친 햇빛 사선 */}
      <path d="M168 140l40 0l-30 74h-10z" fill="#FFFFFF" opacity={0.28} />
      <path d="M232 140h14l-26 74h-14z" fill="#FFFFFF" opacity={0.18} />
      {/* 층 띠 */}
      {[0, 1, 2, 3, 4, 5].map((j) => (
        <path key={j} d={`M160 ${150 + j * 13}H300`} stroke="#C8B9A8" strokeWidth={1} opacity={0.6} />
      ))}
      {/* 윗동 */}
      <path d="M186 72H276V104H186Z" fill="#EFE2D0" />
      <path d="M276 72L294 80V104H276Z" fill="#94A6BE" />
      <path d="M186 72H276V76H186Z" fill="#FFFFFF" opacity={0.7} />
      {/* ON AIR 간판 */}
      <Glow ids={ids} name="red" cx={231} cy={89} rx={56} ry={22} className="oap-art-breathe" />
      <rect x={198} y={81} width={66} height={16} rx={3} fill="#2A1416" />
      <rect x={200} y={83} width={62} height={12} rx={2} fill={P.red} />
      <rect x={200} y={83} width={62} height={4} rx={2} fill="#FF7A70" opacity={0.6} />
      <Label x={231} y={92.6} size={9} c="#FFFFFF" spacing={1.2} weight={800}>
        ON AIR
      </Label>
      {/* 옥상 접시 */}
      <path d="M306 104l4 -10" stroke="#7E8EA6" strokeWidth={2} />
      <ellipse cx={312} cy={90} rx={9} ry={5} fill="#E9EEF4" transform="rotate(-30 312 90)" />
      {/* 송신탑 */}
      <path d="M220 72L230 10H234L244 72" fill="none" stroke="#C04A44" strokeWidth={2.4} strokeLinejoin="round" />
      <path d={brace} stroke="#D86A5E" strokeWidth={1.1} fill="none" />
      <path d="M226 40h12M224 54h16" stroke="#F4F2EE" strokeWidth={1.6} />
      <path d="M232 10V2" stroke="#9A3A36" strokeWidth={1.6} />
      <circle cx={232} cy={3} r={2.4} fill={P.redHot} />
      <Glow ids={ids} name="red" cx={232} cy={3} rx={9} className="oap-art-twinkle" />
      {/* 현관 + 차양 */}
      <path d="M200 226h60v24h-60z" fill="#5E7392" />
      <path d="M204 230h24v20h-24zM232 230h24v20h-24z" fill="#9CC0DC" />
      <path d="M204 230l10 0l-8 20h-2z" fill="#FFFFFF" opacity={0.4} />
      <path d="M194 220h72l-4 6h-64z" fill="#3E4A62" />
      <path d="M194 220h72v1.6h-72z" fill="#FFFFFF" opacity={0.6} />

      {/* 근경 — 길 */}
      <path d="M0 236H400V256H0Z" fill="#EADBC6" />
      <path d="M0 236H400V238H0Z" fill="#FFFFFF" opacity={0.5} />
      <path d="M0 256H400V300H0Z" fill={ids.url('road')} />
      <path d="M0 256H400" stroke="#D9CCB8" strokeWidth={2} />
      <path d="M20 280h30M90 280h30M160 280h30M230 280h30M300 280h30M370 280h30" stroke="#F4F1EA" strokeWidth={2.4} opacity={0.75} />
      {/* 건물·사람의 긴 아침 그림자(해가 왼쪽) */}
      <path d="M300 236H338L380 256H330Z" fill={T.shadow} opacity={0.18} />

      {/* 출근하는 사람들 + 그림자 */}
      <g fill={T.shadow} opacity={0.22}>
        <path d="M120 252l26 4l-1 1.6l-26 -3z" />
        <path d="M150 249l22 4l-1 1.6l-22 -3z" />
        <path d="M188 253l24 4l-1 1.6l-24 -3z" />
        <path d="M262 250l22 4l-1 1.6l-22 -3z" />
        <path d="M282 254l26 4l-1 1.6l-26 -3z" />
      </g>
      <Walker x={120} y={253} h={17} c="#33405E" bag="#7A5A44" stride={0.4} />
      <Walker x={150} y={250} h={15} c="#47506B" flip stride={-0.3} />
      <Walker x={188} y={254} h={17} c="#2B3550" bag="#C7B79C" />
      <Walker x={262} y={251} h={15} c="#5A4A60" flip />
      <Walker x={282} y={255} h={17} c="#2E3A54" bag="#3A4660" stride={0.5} />
      {/* 볕 받는 쪽 테두리 */}
      <g stroke="#FFE8BE" strokeWidth={0.9} opacity={0.8} fill="none">
        <path d="M118.4 238.8v6M148.4 236.6v5M186.4 239.8v6M260.4 237.6v5M280.4 240.8v6" />
      </g>

      {/* 버스(오른쪽, 그늘 쪽) */}
      <g>
        <ellipse cx={360} cy={284} rx={58} ry={4} fill="#1F2738" opacity={0.3} />
        <path d="M306 248q0 -8 8 -8h86v42h-90q-4 0 -4 -4z" fill="#3E8E7A" />
        <path d="M306 256h94v8h-94z" fill="#2F6F60" />
        <path d="M312 244h88v10h-88z" fill="#BFE0E8" />
        <path d="M312 244h20l-8 10h-12z" fill="#FFFFFF" opacity={0.45} />
        {[0, 1, 2, 3].map((i) => (
          <path key={i} d={`M${334 + i * 18} 244v10`} stroke="#2F6F60" strokeWidth={2} />
        ))}
        <circle cx={326} cy={282} r={6} fill="#1C2230" />
        <circle cx={326} cy={282} r={2.4} fill="#8892A6" />
        <circle cx={384} cy={282} r={6} fill="#1C2230" />
        <circle cx={384} cy={282} r={2.4} fill="#8892A6" />
        <path d="M306 248q0 -8 8 -8h86" stroke="#7FD0BC" strokeWidth={1.2} fill="none" />
      </g>

      {/* 근경 — 왼쪽 가로수(볕이 왼쪽 위에서) */}
      <path d="M40 300V196h7V300Z" fill="#4A3A32" />
      <path d="M40 196h3V300h-3z" fill="#7A6050" />
      <g transform="translate(44 200)">
        <g className="oap-art-leaf">
          <circle cx={-26} cy={-30} r={28} fill="#4E7B4E" />
          <circle cx={10} cy={-48} r={30} fill="#5A8A56" />
          <circle cx={34} cy={-20} r={24} fill="#4A744A" />
          <circle cx={-6} cy={-8} r={22} fill="#3F6942" />
          <circle cx={-34} cy={-40} r={16} fill="#8DBA6C" opacity={0.85} />
          <circle cx={-6} cy={-62} r={16} fill="#A6CC78" opacity={0.85} />
          <circle cx={-20} cy={-52} r={10} fill="#C7E08E" opacity={0.7} />
        </g>
      </g>
      {/* 가로등(오른쪽 앞) */}
      <path d="M386 300V200" stroke="#3B4458" strokeWidth={3} />
      <path d="M386 200q0 -8 -10 -8h-6" stroke="#3B4458" strokeWidth={2.4} fill="none" />
      <path d="M364 190h10l-2 4h-6z" fill="#3B4458" />
      <Glow ids={ids} name="warm" cx={100} cy={86} rx={120} ry={60} o={0.35} />
      <Vignette ids={ids} />
    </>
  );
}
