/**
 * b2-s01 07:50 — 아침 주택가 내리막길. 맑은 초여름의 푸른 빛, 해는 오른쪽 뒤에서 낮게.
 * 구도: 뒤 = 맑은 하늘·옅은 산·길 끝 저 아래의 학교 건물과 운동장, 가운데 = 양옆 담장과 집·가로수,
 * 소실점으로 내려가는 길 위에 길게 누운 나무 그림자, 자전거를 타고 내려가는 교복 뒷모습(바람에 부푼 셔츠 등판),
 * 앞 = 화면 양쪽 위를 덮는 가로수 잎(오른쪽 뒤에서 빛을 받음). 그림자는 모두 앞쪽 왼편으로.
 * 움직임: 나뭇잎 흔들림, 셔츠 자락 펄럭임.
 */
import { useArtIds } from './palette';
import { B2, U } from './palette.b2';
import { Glow, GlowDef, VGrad, Vignette, VignetteDef } from './parts';

const T = B2.s1;

/** 가로수 잎 덩어리(빛은 오른쪽 위) */
function Canopy({ x, y, r, cls, seed = 0 }: { x: number; y: number; r: number; cls?: string; seed?: number }) {
  const k = r / 30;
  const off = seed % 2 ? -1 : 1;
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={cls}>
        <circle cx={-14 * k} cy={6 * k} r={22 * k} fill={T.leafDark} />
        <circle cx={14 * k * off} cy={4 * k} r={20 * k} fill={T.leafDark} />
        <circle cx={0} cy={-10 * k} r={24 * k} fill={T.leaf} />
        <circle cx={-18 * k} cy={-4 * k} r={16 * k} fill={T.leaf} />
        <circle cx={18 * k} cy={-6 * k} r={17 * k} fill={T.leaf} />
        <circle cx={10 * k} cy={-18 * k} r={12 * k} fill={T.leafLit} />
        <circle cx={22 * k} cy={-4 * k} r={8 * k} fill={T.leafLit} />
        <circle cx={-4 * k} cy={-24 * k} r={8 * k} fill={T.leafLit} opacity={0.8} />
      </g>
    </g>
  );
}

export function B2S1Art() {
  const ids = useArtIds('b2s1');
  return (
    <>
      <defs>
        <VGrad ids={ids} name="sky" stops={[[0, T.skyTop], [0.7, '#CFE6F3'], [1, T.skyBot]]} />
        <VGrad ids={ids} name="road" stops={[[0, '#B9C2CE'], [0.35, '#9AA3B2'], [1, '#7C8597']]} />
        <VGrad ids={ids} name="haze" stops={[[0, '#FFFFFF', 0], [1, '#F4F8FA', 0.8]]} />
        <GlowDef ids={ids} name="sun" color={T.sun} core={0.7} mid={0.25} />
        <VignetteDef ids={ids} color="#2A3A5A" o={0.45} />
      </defs>

      {/* 뒤 — 하늘 · 구름 · 옅은 산(지평선이 높다 = 내려다보는 길) */}
      <rect width={400} height={300} fill={ids.url('sky')} />
      <g fill="#FFFFFF" opacity={0.85}>
        <path d="M226 40q4 -12 18 -10q6 -10 20 -6q12 -2 14 8q10 0 10 8z" />
        <path d="M112 58q4 -8 14 -6q6 -8 16 -3q10 0 10 9z" opacity={0.7} />
      </g>
      <path d="M0 92q40 -18 86 -10q30 -16 66 -4q26 -8 48 2q40 -18 84 -6q40 -8 116 8V106H0Z" fill={T.far} />
      <path d="M0 100q60 -8 120 -2q50 -6 100 2q60 -8 180 0V110H0Z" fill="#C2D4E2" />

      {/* 길 끝 저 아래 — 내리막 아래 동네 지붕들 · 학교 · 운동장(위에서 내려다본 모양) */}
      <path d="M0 150V104H400V150Z" fill="#CBD9E3" />
      <g fill="#B4C6D6">
        <path d="M40 116h18v-5h14v5h16v-4h12v4h22v-6h14v6h20V150H40ZM250 112h14v-5h14v5h20v-6h12v6h18v-4h16v4h20V150H250Z" />
      </g>
      <g fill="#C79A86" opacity={0.55}>
        <path d="M44 122h20v3h-20zM92 120h16v3h-16zM262 120h18v3h-18zM312 118h16v3h-16zM120 130h22v3h-22zM282 130h20v3h-20z" />
      </g>
      {/* 학교 건물 */}
      <path d="M146 128V108h88v20Z" fill="#EEE9DD" />
      <path d="M146 108h88v2.6h-88z" fill="#C2B8A4" />
      <path d="M182 108v-8h16v8z" fill="#EEE9DD" />
      <circle cx={190} cy={104} r={2.4} fill="#93A9BE" />
      <g fill="#8EA6BF">
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
          <rect key={i} x={150 + i * 8.2} y={113} width={5} height={3.2} />
        ))}
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
          <rect key={`b${i}`} x={150 + i * 8.2} y={119.6} width={5} height={3.2} />
        ))}
      </g>
      <path d="M146 128h88" stroke="#B8AE9A" strokeWidth={1} />
      {/* 운동장 — 흙 바탕 + 트랙 선 */}
      <ellipse cx={192} cy={139} rx={70} ry={10} fill="#DDB898" />
      <ellipse cx={192} cy={139} rx={54} ry={6.4} fill="none" stroke="#F6EAD9" strokeWidth={1} />
      <path d="M150 139h8M226 139h8" stroke="#F6EAD9" strokeWidth={0.8} />
      <path d="M118 136q74 -6 148 0" stroke="#F0E2D0" strokeWidth={0.6} fill="none" opacity={0.6} />
      <rect x={0} y={96} width={400} height={56} fill={ids.url('haze')} opacity={0.7} />

      {/* 가운데 — 내리막 길(소실점 200,144, 길은 150 너머로 떨어진다) */}
      <path d="M0 300V150H400V300Z" fill="#A9B3BF" />
      <path d="M78 300L192 150H208L322 300Z" fill={ids.url('road')} />
      <path d="M188 150.6h24" stroke="#EEF2F6" strokeWidth={1.6} opacity={0.8} />
      {/* 길 가장자리 흰 선 · 가운데 점선 */}
      <path d="M90 300L193 151M310 300L207 151" stroke="#EEF1F4" strokeWidth={1.6} opacity={0.75} />
      <path d="M200 155v4M200 165v6M200 180v9M200 198v13M200 222v18" stroke="#F2F2EC" strokeWidth={1.8} opacity={0.7} />

      {/* 왼쪽 보도 · 담장 · 집(오른쪽 뒤의 해를 받아 밝은 면) — 집이 길 따라 한 칸씩 내려앉는다 */}
      <path d="M0 300V268L186 150H192L78 300Z" fill="#C7CDD2" />
      <path d="M0 268L186 150" stroke="#8D96A2" strokeWidth={1.2} />
      <path d="M0 268V200L186 146V150Z" fill="#E7DCCB" />
      <path d="M0 200L186 146" stroke="#FFF6E6" strokeWidth={2} />
      <path d="M0 214L186 148" stroke="#CDBFA9" strokeWidth={0.8} opacity={0.7} />
      {/* 대문 하나 */}
      <path d="M58 252V202L84 194V242Z" fill="#6E86A0" />
      <path d="M71 248V198" stroke="#4E647C" strokeWidth={1} />
      {/* 담장 너머 집들(계단처럼 내려감) */}
      <path d="M0 200V86L70 74V180Z" fill="#F2E8D8" />
      <path d="M70 180V104L118 96V166Z" fill="#EADFCC" />
      <path d="M118 166V122L152 117V156Z" fill="#F0E6D6" />
      <path d="M152 156V134L176 131V149Z" fill="#E6DCCA" />
      <path d="M-4 87L70 74M66 105L118 96M114 123L152 117M150 135L176 131" stroke="#B66A4E" strokeWidth={4.4} />
      <g fill="#8FB2CE">
        <path d="M14 118l18 -3v14l-18 3zM44 114l14 -2v13l-14 2zM84 124l14 -2v11l-14 2zM128 134l10 -1.4v8l-10 1.4zM160 142l7 -1v5l-7 1z" />
      </g>
      <path d="M14 118l18 -3v2l-18 3zM84 124l14 -2v2l-14 2z" fill="#FFFFFF" opacity={0.6} />

      {/* 오른쪽 보도 · 담장 · 집(해를 등진 면, 푸른 그늘) */}
      <path d="M400 300V268L214 150H208L322 300Z" fill="#AEB6C2" />
      <path d="M400 268L214 150" stroke="#7D8696" strokeWidth={1.2} />
      <path d="M400 268V198L214 146V150Z" fill="#B8BFCB" />
      <path d="M400 198L214 146" stroke="#D8DEE6" strokeWidth={1.4} />
      <path d="M400 198V82L330 72V178Z" fill="#AEB8C8" />
      <path d="M330 178V100L284 94V164Z" fill="#B6C0CE" />
      <path d="M284 164V120L250 116V155Z" fill="#AAB4C4" />
      <path d="M250 155V132L226 130V149Z" fill="#B4BDCB" />
      <path d="M404 83L330 72M334 101L284 94M288 121L250 116M252 133L226 130" stroke="#7E5A50" strokeWidth={4.4} />
      <g fill="#7C92AC">
        <path d="M384 116l-18 -3v14l18 3zM350 112l-12 -2v12l12 2zM312 122l-12 -2v11l12 2zM268 132l-9 -1.4v8l9 1.4zM238 142l-6 -1v5l6 1z" />
      </g>

      {/* 길 위의 아침 그림자 — 오른쪽 가로수에서 앞쪽 왼편으로 길게 */}
      <g fill={T.shade} opacity={0.32}>
        <path d="M322 300C300 296 170 292 112 296L92 300Z" />
        <path d="M282 244C250 240 160 236 118 240L112 246C170 248 250 250 284 250Z" />
        <path d="M250 204C226 200 170 198 146 200L143 204C176 206 226 208 252 208Z" />
        <path d="M228 178C214 176 182 175 166 176L164 179C186 180 214 181 230 181Z" />
        <path d="M214 163C208 162 192 162 184 162L183 164C196 165 208 165 215 165Z" />
      </g>

      {/* 가운데 가로수(양쪽, 멀어질수록 작게) */}
      <path d="M128 218V168M168 176V150M272 218V168M232 176V150" stroke="#5A4A3E" strokeWidth={2.4} />
      <Canopy x={128} y={156} r={20} seed={1} />
      <Canopy x={168} y={144} r={9} />
      <Canopy x={272} y={156} r={20} />
      <Canopy x={232} y={144} r={9} seed={1} />

      {/* 자전거 탄 하늘이 — 그림자(앞쪽 왼편으로 길게) */}
      <g transform="translate(200 250) scale(0.88) translate(-200 -247)">
      <path d="M200 247C188 240 160 222 146 214C150 212 156 213 160 215C176 224 196 236 206 244Z" fill={T.shade} opacity={0.42} />
      <g>
        {/* 뒷바퀴 · 흙받이 · 반사판 */}
        <ellipse cx={200} cy={226} rx={3.4} ry={21} fill="#1C2130" />
        <ellipse cx={200} cy={226} rx={1.4} ry={17} fill="#3A4256" />
        <path d="M197.4 208q2.6 -6 5.2 0v10h-5.2z" fill="#2A3040" />
        <rect x={197.6} y={210} width={4.8} height={3.6} rx={0.8} fill="#FF5A4A" />
        {/* 다리(남색) — 페달을 멈춘 채 수평 */}
        <path d="M190 196q-8 10 -10 24l6 1q2 -10 8 -18z" fill={U.navy} />
        <path d="M210 196q8 10 10 24l-6 1q-2 -10 -8 -18z" fill={U.navyDeep} />
        <path d="M177 219h10l1 4h-12z" fill={U.shoe} />
        <path d="M213 219h10l1 4h-12z" fill="#D6D8DE" />
        <path d="M190 196q-6 8 -9 18" stroke={U.navyLit} strokeWidth={1} fill="none" opacity={0.6} />
        {/* 안장 */}
        <path d="M192 196h16l-2 5h-12z" fill="#1C2130" />
        {/* 셔츠 — 바람에 부푼 등판(백팩 양옆으로 둥글게 부풀고, 아래 자락이 펄럭임) */}
        <path d="M185 171q-11 8 -10 19q1 8 8 11q17 4 34 0q7 -3 8 -11q1 -11 -10 -19z" fill={U.shirt} />
        <path d="M177 186q2 8 8 12M223 186q-2 8 -8 12" stroke={U.shirtShade} strokeWidth={1.6} fill="none" />
        <path d="M180 178q-2 6 0 10M220 178q2 6 0 10" stroke={U.shirtShade} strokeWidth={1.2} fill="none" opacity={0.8} />
        <path d="M183 199q17 5 34 0l1 3q-18 5 -36 0z" fill={U.shirtShade} />
        <g transform="translate(200 201)">
          <path className="oap-art-b2-flutter" d="M-12 0q12 4 24 0q-2 6 -6 8q-6 -3 -12 0q-4 -2 -6 -8z" fill={U.shirt} />
        </g>
        <g transform="translate(176 184)">
          <path className="oap-art-b2-flutter oap-art-d2" d="M0 0q-5 3 -6 8q4 -1 7 1z" fill={U.shirt} />
        </g>
        <g transform="translate(224 184)">
          <path className="oap-art-b2-flutter oap-art-d3" d="M0 0q5 3 6 8q-4 -1 -7 1z" fill={U.shirtShade} />
        </g>
        {/* 팔 — 반팔 소매 + 핸들을 쥔 팔 */}
        <path d="M186 172l-10 10l5 5l8 -8z" fill={U.shirt} />
        <path d="M214 172l10 10l-5 5l-8 -8z" fill={U.shirt} />
        <path d="M178 183l-6 10l4 2l6 -9z" fill="#F2C9A4" />
        <path d="M222 183l6 10l-4 2l-6 -9z" fill="#E8B892" />
        {/* 핸들 끝 */}
        <path d="M166 194h10M224 194h10" stroke="#1C2130" strokeWidth={2.4} strokeLinecap="round" />
        {/* 백팩 */}
        <path d="M188 172q0 -4 4 -4h16q4 0 4 4v20q0 4 -4 4h-16q-4 0 -4 -4z" fill={U.bag} />
        <path d="M191 182h18v8q0 2 -2 2h-14q-2 0 -2 -2z" fill={U.bagDeep} />
        <path d="M188 174q0 -6 6 -6h12" stroke={U.bagLit} strokeWidth={1.6} fill="none" />
        <path d="M212 172v18" stroke="#FFF1D2" strokeWidth={1} opacity={0.55} />
        {/* 어깨 · 목 · 머리(뒤통수) */}
        <path d="M184 172q16 -6 32 0q-4 -3 -16 -4q-12 1 -16 4z" fill={U.shirt} />
        <path d="M196 166h8v4h-8z" fill="#E8B892" />
        <path d="M191.6 158q0 -10 8.4 -10q8.4 0 8.4 10q0 6 -3 8.4h-10.8q-3 -2.4 -3 -8.4z" fill={U.hair} />
        <path d="M205 151q3 2 3.4 7" stroke="#6A6478" strokeWidth={1.2} fill="none" />
        {/* 오른쪽 뒤에서 오는 햇빛 — 어깨·팔 테두리 */}
        <path d="M216 172l8 10M214 170q4 2 6 6" stroke="#FFF6DC" strokeWidth={1.2} fill="none" opacity={0.9} />
      </g>

      </g>
      {/* 바람 — 몸 옆을 스치는 옅은 줄 */}
      <g stroke="#FFFFFF" strokeWidth={1.2} strokeLinecap="round" fill="none" opacity={0.55}>
        <path d="M150 196q8 -2 14 -8M156 214q8 -1 12 -6M250 196q-8 -2 -14 -8M244 214q-8 -1 -12 -6" />
      </g>

      {/* 앞 — 화면 위를 덮는 가로수 잎 */}
      <path d="M22 300L28 90H40L48 300Z" fill="#4A3C32" />
      <path d="M372 300L366 90H378L386 300Z" fill="#3E322A" />
      <path d="M380 300L375 90" stroke="#9A7C5E" strokeWidth={2} opacity={0.7} />
      <path d="M44 300L38 90" stroke="#9A7C5E" strokeWidth={2} opacity={0.7} />
      <Canopy x={24} y={44} r={62} cls="oap-art-leaf" />
      <Canopy x={92} y={6} r={40} cls="oap-art-leaf oap-art-d2" seed={1} />
      <Canopy x={378} y={48} r={60} cls="oap-art-leaf oap-art-d3" seed={1} />
      <Canopy x={310} y={4} r={38} cls="oap-art-leaf" />
      <Glow ids={ids} name="sun" cx={380} cy={10} rx={120} ry={70} o={0.6} />
      <Vignette ids={ids} />
    </>
  );
}
