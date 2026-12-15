/**
 * b2-s08 22:20 — 밤, 편의점 앞 파라솔 테이블을 뒤에서. 편의점 유리의 형광 흰빛이 정면에서 와서 두 사람을 실루엣으로 만든다.
 * 구도: 뒤 = 어두운 건물 위층과 청록 간판 띠, 진열대가 비치는 밝은 유리(가운데 문틀은 어둡게),
 * 가운데 = 파라솔 기둥과 테이블, 그 위 컵라면 두 개(뚜껑 위 나무젓가락)와 두 갈래 김, 나란히 앉은 두 사람의 뒷모습
 * (교복 셔츠가 역광에 푸른 회색으로, 어깨·머리 테두리만 밝게), 왼쪽 의자에 건 남색 백팩,
 * 앞 = 비에 젖은 바닥에 길게 번진 유리 불빛, 화면 위를 덮는 파라솔 가장자리.
 * 움직임: 김 두 갈래, 간판 빛 숨쉬기.
 */
import { useArtIds } from './palette';
import { B2, U } from './palette.b2';
import { Glow, GlowDef, Label, Steam, VGrad, Vignette, VignetteDef } from './parts';

const T = B2.s8;
const RIM = '#F2FBFA';
const BACK = { shirt: '#5C6A82', shirtDeep: '#3E4A62', navy: '#161C34', hair: '#14141C', skin: '#5A4448' };

/** 진열대 한 칸(유리 안) */
function Shelf({ x, w }: { x: number; w: number }) {
  const rows = [86, 104, 122, 140];
  const cols = ['#F4A6A0', '#9FD0F2', '#FFE08A', '#B8E6C0', '#F6C2E0', '#FFFFFF'];
  return (
    <g>
      {rows.map((y, r) => (
        <g key={y}>
          <path d={`M${x} ${y + 12}h${w}`} stroke="#C9DADC" strokeWidth={1.4} />
          {Array.from({ length: Math.floor(w / 6) }, (_, i) => (
            <rect key={i} x={x + 1 + i * 6} y={y + 4} width={4} height={8} fill={cols[(i + r * 2) % cols.length]} opacity={0.55} />
          ))}
        </g>
      ))}
    </g>
  );
}

/** 의자에 앉은 뒷모습(역광). x = 가운데, y = 엉덩이 높이 */
function SeatedBack({ x, y, hair, tilt = 0 }: { x: number; y: number; hair: 'bob' | 'tail'; tilt?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${tilt})`}>
      {/* 몸통(셔츠) */}
      <path d="M-34 0q-4 -40 4 -62q6 -12 30 -14q24 2 30 14q8 22 4 62z" fill={BACK.shirt} />
      <path d="M8 -74q20 4 24 14q8 22 4 60h-14q2 -40 -14 -74z" fill={BACK.shirtDeep} opacity={0.7} />
      <path d="M-30 -60q8 -14 30 -16q22 2 30 16" stroke={RIM} strokeWidth={2.2} fill="none" />
      <path d="M-33 -50q-4 20 -2 40M33 -50q4 20 2 40" stroke={RIM} strokeWidth={1.2} fill="none" opacity={0.7} />
      {/* 팔(반팔 — 팔은 테이블로 뻗어 몸통 앞에 가려짐) */}
      <path d="M-34 -58q-10 8 -10 26l8 2q2 -14 6 -22z" fill={BACK.shirt} />
      <path d="M34 -58q10 8 10 26l-8 2q-2 -14 -6 -22z" fill={BACK.shirtDeep} />
      <path d="M-44 -32l-2 14l7 2l3 -14z" fill={BACK.skin} />
      <path d="M44 -32l2 14l-7 2l-3 -14z" fill={BACK.skin} />
      <path d="M-46 -32l-2 14M46 -32l2 14" stroke={RIM} strokeWidth={1} opacity={0.6} />
      {/* 목 · 머리 */}
      <path d="M-6 -80h12v8h-12z" fill={BACK.skin} />
      {hair === 'bob' ? (
        <path d="M-16 -92q0 -20 16 -20q16 0 16 20q0 8 -4 13l-3 -2l-2 3l-3 -2l-2 2l-2 -2l-2 2l-3 -2l-2 2l-3 -3l-2 2q-4 -5 -4 -13z" fill={BACK.hair} />
      ) : (
        <g>
          <path d="M-15 -92q0 -20 15 -20q15 0 15 20q0 8 -4 12h-22q-4 -4 -4 -12z" fill={BACK.hair} />
          <path d="M-2 -88q-8 10 -4 22q4 6 8 0q2 -12 -2 -22z" fill={BACK.hair} />
          <path d="M-5 -90h8v3h-8z" fill="#E86A6A" />
        </g>
      )}
      <path d="M-14 -100q4 -12 14 -12q10 0 14 12" stroke={RIM} strokeWidth={1.6} fill="none" opacity={0.9} />
    </g>
  );
}

/** 컵라면(뚜껑 위 나무젓가락). x = 가운데, y = 바닥 */
function CupNoodle({ x, y, flip }: { x: number; y: number; flip?: boolean }) {
  return (
    <g transform={`translate(${x} ${y})${flip ? ' scale(-1 1)' : ''}`}>
      <path d="M-11 0l-2 -20h26l-2 20z" fill="#F4F2EA" />
      <path d="M-12.4 -14h24.8l-0.6 6h-23.6z" fill="#D8463C" />
      <path d="M4 0l2 -20h7l-2 20z" fill="#9AA6AE" opacity={0.6} />
      <ellipse cx={0} cy={-20} rx={13} ry={3.4} fill="#E6E2D6" />
      {/* 반쯤 덮은 뚜껑 + 그 위 나무젓가락 */}
      <path d="M-13 -20q8 -6 24 -4l2 3q-12 -1 -26 2z" fill="#FBFAF4" />
      <path d="M-16 -24l30 -4" stroke="#E2C08A" strokeWidth={1.8} strokeLinecap="round" />
      <path d="M-15 -22l30 -4" stroke="#CFA870" strokeWidth={1.6} strokeLinecap="round" />
    </g>
  );
}

export function B2S8Art() {
  const ids = useArtIds('b2s8');
  return (
    <>
      <defs>
        <VGrad ids={ids} name="glass" stops={[[0, '#FFFFFF'], [0.6, T.store], [1, T.storeCool]]} />
        <VGrad ids={ids} name="ground" stops={[[0, '#2A3442'], [0.3, T.wet], [1, '#0C1018']]} />
        <VGrad ids={ids} name="reflect" stops={[[0, T.store, 0.32], [0.5, T.store, 0.12], [1, T.store, 0]]} />
        <VGrad ids={ids} name="canopy" stops={[[0, '#0E1A1E'], [1, '#1E3A3A']]} />
        <GlowDef ids={ids} name="store" color="#E6FAF8" core={0.7} mid={0.25} />
        <GlowDef ids={ids} name="sign" color={T.sign} core={0.8} mid={0.3} />
        <VignetteDef ids={ids} color="#03060C" o={0.85} />
      </defs>

      {/* 뒤 — 밤 · 건물 위층 */}
      <rect width={400} height={300} fill={T.night} />
      <path d="M0 0H400V44H0Z" fill="#141A2C" />
      <g fill="#FFD48A" opacity={0.6}>
        <path d="M40 14h14v10h-14zM300 10h14v10h-14z" />
      </g>
      <path d="M100 12h14v10h-14zM220 14h14v10h-14z" fill="#9FC2FF" opacity={0.25} />

      {/* 간판 띠(청록, 글자 없이 숫자 라벨 하나) */}
      <g className="oap-art-breathe">
        <Glow ids={ids} name="sign" cx={200} cy={54} rx={240} ry={30} o={0.7} />
      </g>
      <path d="M0 44H400V64H0Z" fill="#2E8E84" />
      <path d="M0 44H400V48H0Z" fill={T.sign} />
      <path d="M0 60H400V64H0Z" fill="#7A4AC8" opacity={0.8} />
      <Label x={346} y={58.6} size={11} c="#FFFFFF" weight={800}>
        24
      </Label>

      {/* 밝은 유리 — 진열대가 비침, 가운데 문틀은 어둡게 */}
      <path d="M0 64H400V170H0Z" fill={ids.url('glass')} />
      <path d="M0 66H400" stroke="#FFFFFF" strokeWidth={3} />
      <path d="M10 70h50M90 70h50M170 70h50M250 70h50M330 70h50" stroke="#FFFFFF" strokeWidth={2} />
      <Shelf x={8} w={56} />
      <Shelf x={78} w={64} />
      <Shelf x={240} w={64} />
      <Shelf x={322} w={70} />
      {/* 기둥 · 문(가운데) */}
      <path d="M68 64h8v106h-8zM308 64h8v106h-8z" fill="#2A3442" />
      <path d="M176 64h48v106h-48z" fill="#5A7A80" />
      <path d="M180 68h40v98h-40z" fill="#9FC4C6" />
      <path d="M200 68v98" stroke="#2A3442" strokeWidth={3} />
      <path d="M172 64h4v106h-4zM224 64h4v106h-4z" fill="#2A3442" />
      <path d="M0 166H400V178H0Z" fill="#232C3A" />
      <Glow ids={ids} name="store" cx={200} cy={130} rx={260} ry={80} o={0.45} />

      {/* 젖은 바닥 + 유리 불빛이 길게 번짐 */}
      <path d="M0 178H400V300H0Z" fill={ids.url('ground')} />
      <g>
        <path d="M10 178h52q-2 30 -8 50q-4 20 -2 40h-30q-4 -30 -8 -50q-2 -20 -4 -40z" fill={ids.url('reflect')} />
        <path d="M84 178h80q-4 40 -10 60q-4 20 -4 40h-46q-4 -30 -10 -50q-6 -26 -10 -50z" fill={ids.url('reflect')} />
        <path d="M236 178h68q2 30 8 50q4 24 4 50h-50q0 -20 -6 -46q-4 -26 -24 -54z" fill={ids.url('reflect')} />
        <path d="M324 178h70q4 30 6 60v30h-50q-6 -30 -14 -50q-8 -20 -12 -40z" fill={ids.url('reflect')} />
        <path d="M184 178h32l-4 70h-24z" fill="#9FC4C6" opacity={0.12} />
        <g fill="#DDF4F2" opacity={0.35}>
          <ellipse cx={60} cy={262} rx={20} ry={2} />
          <ellipse cx={340} cy={256} rx={24} ry={2.2} />
          <ellipse cx={210} cy={272} rx={14} ry={1.6} />
        </g>
      </g>

      {/* 파라솔 기둥 · 테이블 */}
      <path d="M200 20V196" stroke="#1A2026" strokeWidth={3.4} />
      <path d="M201.4 66V166" stroke="#C9E6E4" strokeWidth={0.8} opacity={0.5} />
      <ellipse cx={200} cy={196} rx={104} ry={12} fill="#1E2A30" />
      <path d="M96 196q104 -14 208 0" stroke={RIM} strokeWidth={1.6} fill="none" opacity={0.8} />
      <path d="M120 206v40M280 206v40M200 208v44" stroke="#151B22" strokeWidth={3} />

      {/* 컵라면 두 개 + 김 두 갈래 */}
      <ellipse cx={200} cy={196} rx={34} ry={4} fill="#0C1216" opacity={0.6} />
      <CupNoodle x={184} y={194} />
      <CupNoodle x={218} y={195} flip />
      <Steam x={182} y={172} s={1.1} c="#FFFFFF" o={0.6} />
      <Steam x={220} y={173} s={1} c="#FFFFFF" o={0.55} />

      {/* 나란히 앉은 두 사람(뒷모습, 역광) + 플라스틱 의자 등받이 */}
      <SeatedBack x={128} y={224} hair="bob" tilt={-2} />
      <SeatedBack x={276} y={224} hair="tail" tilt={2} />
      {/* 의자 등받이 */}
      <g fill="#20402E">
        <path d="M94 200h68q6 0 6 6v30h-80v-30q0 -6 6 -6z" />
        <path d="M242 200h68q6 0 6 6v30h-80v-30q0 -6 6 -6z" />
      </g>
      <g stroke="#14281E" strokeWidth={2}>
        <path d="M98 210h60M98 220h60M246 210h60M246 220h60" />
      </g>
      <path d="M94 200h68M242 200h68" stroke="#6ABFA0" strokeWidth={1} opacity={0.5} />
      <path d="M92 236v40M164 236v40M240 236v40M312 236v40" stroke="#16301F" strokeWidth={4} />
      {/* 왼쪽 의자에 건 남색 백팩(하늘이) */}
      <path d="M68 208q0 -6 6 -6h22q6 0 6 6v42h-34z" fill={U.bagDeep} />
      <path d="M70 226h30v20h-30z" fill={BACK.navy} />
      <path d="M74 202q10 -12 22 -4" stroke={U.bagDeep} strokeWidth={3} fill="none" />
      <path d="M68 210q0 -8 8 -8" stroke="#BFE6E2" strokeWidth={1.2} fill="none" opacity={0.7} />

      {/* 앞 — 파라솔 가장자리(위) */}
      <path d="M-10 0H410V20Q360 34 300 26Q250 36 200 28Q150 36 100 26Q40 34 -10 20Z" fill={ids.url('canopy')} />
      <path d="M-10 20Q40 34 100 26Q150 36 200 28Q250 36 300 26Q360 34 410 20" stroke="#4A8A84" strokeWidth={1.2} fill="none" opacity={0.7} />
      <Vignette ids={ids} />
    </>
  );
}
