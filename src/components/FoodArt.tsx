import type { ReactNode } from 'react'
import type { FoodImage } from '../types'

/**
 * Food illustrations drawn as inline SVG, so there are no image files or URLs to fail.
 * They show the type of food. They are not photos of a real product.
 */

/** Evenly scattered points inside an ellipse. Fixed maths, so every render is identical. */
function scatter(n: number, cx: number, cy: number, rx: number, ry: number) {
  return Array.from({ length: n }, (_, i) => {
    const r = Math.sqrt((i + 0.5) / n)
    const a = i * 2.39996
    return { x: cx + rx * r * Math.cos(a), y: cy + ry * r * Math.sin(a), turn: (i * 67) % 180, i }
  })
}

function Grains({ colors, n = 70, cx = 60, cy = 36, rx = 36, ry = 14 }: { colors: string[]; n?: number; cx?: number; cy?: number; rx?: number; ry?: number }) {
  return scatter(n, cx, cy, rx, ry).map((p) => (
    <ellipse key={p.i} cx={p.x} cy={p.y} rx="3.4" ry="1.3" fill={colors[p.i % colors.length]} transform={`rotate(${p.turn} ${p.x} ${p.y})`} />
  ))
}

const CurryLeaf = ({ x, y, turn }: { x: number; y: number; turn: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn})`}>
    <path d="M-7 0Q0-5 7 0Q0 5-7 0Z" fill="#3f7d3a" /><path d="M-6 0H6" stroke="#9cc58a" strokeWidth=".7" />
  </g>
)

/** Open takeaway box with a mound of food. */
const Box = ({ base, children }: { base: string; children: ReactNode }) => (
  <>
    <ellipse cx="60" cy="82" rx="42" ry="4" fill="#000" opacity=".08" />
    <path d="M16 38H104L94 80Q93 82 90 82H30Q27 82 26 80Z" fill="#c99a63" />
    <path d="M16 38H104L102.500 45H17.500Z" fill="#a97a45" />
    <path d="M20 39Q24 16 60 16T100 39Z" fill={base} />
    {children}
    <path d="M14 36H106V41H14Z" fill="#ddb37e" />
  </>
)

/** Round bowl with a mound of food. */
const Bowl = ({ color, rim, base, children }: { color: string; rim: string; base: string; children: ReactNode }) => (
  <>
    <ellipse cx="60" cy="83" rx="30" ry="3.500" fill="#000" opacity=".08" />
    <path d="M14 38Q16 80 46 82H74Q104 80 106 38Z" fill={color} />
    <ellipse cx="60" cy="38" rx="46" ry="17" fill={rim} />
    <ellipse cx="60" cy="38" rx="41" ry="14" fill={base} />
    {children}
  </>
)

const Croissant = ({ x, y, scale = 1, turn = 0 }: { x: number; y: number; scale?: number; turn?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${scale})`} strokeLinecap="round" strokeLinejoin="round">
    <path d="M-40 20C-44 4-32-12-20-15Q-11-23 0-23T20-15C32-12 44 4 40 20C37 25 31 22 28 17Q23 10 15 9Q0 5-15 9Q-23 10-28 17C-31 22-37 25-40 20Z" fill="#d98b38" stroke="#9c5517" strokeWidth="1.800" />
    <path d="M-9-21Q0-25 9-21Q12-6 7 7Q0 5.500-7 7Q-12-6-9-21Z" fill="#efb264" />
    <path d="M-22-13Q-17-17-13-18Q-15-4-11 7L-17 9Q-24-1-22-13Z M22-13Q17-17 13-18Q15-4 11 7L17 9Q24-1 22-13Z" fill="#e7a24e" />
    <path d="M-10-21Q-13-6-8 7M10-21Q13-6 8 7M-23-13Q-25-1-18 9.500M23-13Q25-1 18 9.500M-35-2Q-33 8-27 15M35-2Q33 8 27 15" fill="none" stroke="#9c5517" strokeWidth="1.500" />
    <path d="M-4-18Q1-20 5-18M-19-11L-16-13M16-13L19-11M-31-4L-29-7M29-7L31-4" fill="none" stroke="#fbdca6" strokeWidth="2.200" />
  </g>
)

const Idli = ({ x, y }: { x: number; y: number }) => (
  <>
    <ellipse cx={x} cy={y + 4} rx="17" ry="8.500" fill="#d9d3c4" />
    <ellipse cx={x} cy={y} rx="17" ry="9" fill="#fffdf6" stroke="#e4decd" />
    {scatter(7, x, y, 11, 5).map((p) => <circle key={p.i} cx={p.x} cy={p.y} r=".8" fill="#e0d9c6" />)}
  </>
)

const SpinachLeaf = ({ x, y, turn, dark }: { x: number; y: number; turn: number; dark?: boolean }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn})`}>
    <path d="M0 22V34" stroke="#8fbf72" strokeWidth="3" strokeLinecap="round" />
    <path d="M0-24C15-18 18 8 0 24C-18 8-15-18 0-24Z" fill={dark ? '#2f7a37' : '#459b48'} />
    <path d="M0-18V22M0-6L8-11M0-6L-8-11M0 5L9-1M0 5L-9-1" stroke="#a9d493" strokeWidth="1.200" fill="none" strokeLinecap="round" />
  </g>
)

const SLICE = 'M0 14Q-5 10-4 4Q-2-3 14-3T32 4Q33 10 28 14V44Q28 47 25 47H3Q0 47 0 44Z'

const ART: Record<FoodImage, { tint: string; art: ReactNode }> = {
  'lemon-rice': {
    tint: '#fdf3d3',
    art: (
      <Box base="#eebf2d">
        <Grains colors={['#f9dc62', '#fbe88e', '#f3cd45']} cx={60} cy={28} rx={32} ry={7} />
        {[[42, 29, 20], [63, 22, -30], [80, 31, 50], [55, 34, 80]].map(([x, y, t]) => <ellipse key={x} cx={x} cy={y} rx="4.200" ry="2.700" fill="#b4672f" transform={`rotate(${t} ${x} ${y})`} />)}
        <CurryLeaf x={50} y={22} turn={-25} /><CurryLeaf x={73} y={27} turn={30} />
      </Box>
    ),
  },
  'veg-biryani': {
    tint: '#fdeedd',
    art: (
      <Box base="#e0a24a">
        <Grains colors={['#fff4dc', '#f2a63a', '#fbe3b0', '#e2842a']} cx={60} cy={28} rx={32} ry={7} />
        {[[40, 31], [66, 33], [84, 32], [57, 21]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="3" fill="#5aa63f" />)}
        {[[49, 27, 20], [74, 25, -20]].map(([x, y, t]) => <rect key={x} x={x - 4} y={y - 2.5} width="8" height="5" rx="1" fill="#ec6a23" transform={`rotate(${t} ${x} ${y})`} />)}
        <path d="M60 31q5-5 9 0q-4 0-5 3q-4 1-4-3Z" fill="#f6e0b4" stroke="#cda565" strokeWidth=".7" />
        <path d="M60 12q8-4 8 5q-7 4-8-5Zm0 1q-9-3-8 6q7 2 8-6Z" fill="#3c8f46" />
      </Box>
    ),
  },
  'chicken-biryani': {
    tint: '#fbe6d8',
    art: (
      <Box base="#cf8434">
        <Grains colors={['#fbe9c4', '#e98f2c', '#f5cd86', '#c96a1f']} cx={60} cy={30} rx={32} ry={6} />
        <g transform="rotate(-18 58 22)">
          <path d="M72 18H92" stroke="#fff6e6" strokeWidth="5" strokeLinecap="round" /><circle cx="94" cy="15.500" r="3.500" fill="#fff6e6" /><circle cx="94" cy="20.500" r="3.500" fill="#fff6e6" />
          <path d="M78 18Q68 6 50 8Q34 11 36 23Q39 34 54 31Q68 29 78 18Z" fill="#a44a1c" />
          <path d="M43 18Q48 12 58 13" stroke="#dd8b4b" strokeWidth="2.500" fill="none" strokeLinecap="round" />
        </g>
        <CurryLeaf x={85} y={32} turn={-10} />
      </Box>
    ),
  },
  'idli-vada': {
    tint: '#e9f2e4',
    art: (
      <>
        <ellipse cx="60" cy="58" rx="54" ry="25" fill="#b9c2c4" /><ellipse cx="60" cy="55" rx="54" ry="25" fill="#e6ebec" /><ellipse cx="60" cy="55" rx="46" ry="20" fill="#d3dadc" />
        <Idli x={44} y={43} /><Idli x={30} y={56} /><Idli x={57} y={59} />
        <ellipse cx="85" cy="50" rx="16" ry="11" fill="#9c5a1f" /><ellipse cx="85" cy="47" rx="16" ry="11" fill="#c97f33" /><ellipse cx="85" cy="47" rx="4.500" ry="3" fill="#7d4415" />
        {scatter(9, 85, 47, 13, 8).map((p) => <circle key={p.i} cx={p.x} cy={p.y} r=".9" fill="#f0bb74" />)}
        <path d="M71 64H95L92 73Q83 76 74 73Z" fill="#f3f5f5" /><ellipse cx="83" cy="64" rx="12" ry="4.500" fill="#fff" /><ellipse cx="83" cy="64" rx="9.500" ry="3.200" fill="#dfeccb" />
        <circle cx="80" cy="64" r=".9" fill="#3d3326" /><circle cx="86" cy="63.500" r=".9" fill="#3d3326" />
      </>
    ),
  },
  'curd-rice': {
    tint: '#e4eef7',
    art: (
      <Bowl color="#3d7fae" rim="#5f9cc6" base="#fbfaf4">
        <Grains colors={['#fff', '#ebe6d8', '#f3efe3']} cx={60} cy={37} rx={36} ry={11} />
        {scatter(12, 60, 37, 24, 7).map((p) => <circle key={p.i} cx={p.x} cy={p.y} r="1.200" fill="#3a2c1e" />)}
        <CurryLeaf x={52} y={34} turn={-20} /><CurryLeaf x={68} y={39} turn={25} />
      </Bowl>
    ),
  },
  'sambar-rice': {
    tint: '#fbe8dc',
    art: (
      <>
        <ellipse cx="60" cy="81" rx="50" ry="4" fill="#000" opacity=".08" />
        <path d="M8 40H112L104 76Q103 79 99 79H21Q17 79 16 76Z" fill="#aeb8bb" /><path d="M18 26H102L112 40H8Z" fill="#d6dddf" /><path d="M22 29H98L105 38H15Z" fill="#d2742b" />
        <Grains colors={['#f4c98c', '#e79b4a', '#fbe0b4']} n={60} cx={60} cy={33.5} rx={38} ry={3.8} />
        {[[32, 33], [58, 35], [82, 32]].map(([x, y]) => <rect key={x} x={x} y={y} width="11" height="3" rx="1.500" fill="#6f9a3c" transform={`rotate(-12 ${x} ${y})`} />)}
        {[[47, 32], [75, 35]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="2.500" fill="#ea5f25" />)}
        <path d="M6 38H114V43H6Z" fill="#e8edee" />
      </>
    ),
  },
  croissant: {
    tint: '#fcefdc',
    art: <><ellipse cx="60" cy="80" rx="48" ry="4" fill="#000" opacity=".08" /><Croissant x={76} y={30} scale={0.85} turn={8} /><Croissant x={47} y={54} scale={1.02} turn={-5} /></>,
  },
  sourdough: {
    tint: '#f6ebdd',
    art: (
      <>
        <ellipse cx="58" cy="81" rx="50" ry="4.500" fill="#000" opacity=".08" />
        <path d="M8 60C6 30 30 12 56 12S104 30 102 60C101 76 84 80 55 80S9 76 8 60Z" fill="#a9652b" />
        <path d="M14 52C16 30 34 17 56 17S94 30 97 50C84 36 70 32 55 32S26 38 14 52Z" fill="#c98544" />
        <path d="M30 52Q44 28 72 24Q60 38 40 54Z" fill="#f0d6ab" stroke="#7f4517" strokeWidth="1.500" />
        <path d="M58 56Q66 42 84 36Q78 48 66 58Z" fill="#f0d6ab" stroke="#7f4517" strokeWidth="1.500" />
        {scatter(34, 54, 42, 38, 20).map((p) => <circle key={p.i} cx={p.x} cy={p.y} r="1" fill="#fff5e2" opacity=".75" />)}
        <g transform="translate(68 46) rotate(6)">
          <path d="M2 34C-3 16 8 2 24 2S48 16 44 34Q43 37 38 37H8Q3 37 2 34Z" fill="#9a5821" /><path d="M6 32C2 17 11 6 24 6S44 17 40 32Q39 33 36 33H10Q7 33 6 32Z" fill="#f8e7c9" />
          {[[16, 16, 2.6], [26, 12, 1.8], [32, 20, 3], [21, 24, 2], [12, 26, 1.7], [33, 28, 1.6], [25, 29, 1.3]].map(([x, y, r]) => <ellipse key={`${x}-${y}`} cx={x} cy={y} rx={r * 1.2} ry={r} fill="#e2c597" />)}
        </g>
      </>
    ),
  },
  bananas: {
    tint: '#fbf5d0',
    art: (
      <>
        <ellipse cx="62" cy="81" rx="44" ry="4" fill="#000" opacity=".08" />
        {['M34 14Q22 46 34 70', 'M36 14Q32 48 52 74', 'M38 14Q42 48 70 73', 'M40 14Q52 44 85 66', 'M42 14Q60 38 96 55', 'M43 13Q66 30 102 41'].map((d) => (
          <g key={d} fill="none" strokeLinecap="round"><path d={d} stroke="#b98a12" strokeWidth="13.500" /><path d={d} stroke="#fad13c" strokeWidth="11" /><path d={d} stroke="#fdea8e" strokeWidth="2.500" /></g>
        ))}
        {[[34, 73], [54, 77], [73, 75], [89, 68], [100, 57], [106, 42]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="2.600" fill="#5a4412" />)}
        <path d="M36 5L46 8L46 19Q38 24 30 17Z" fill="#8a7a1e" />
      </>
    ),
  },
  yoghurt: {
    tint: '#e6eef8',
    art: (
      <>
        <ellipse cx="60" cy="83" rx="26" ry="3.500" fill="#000" opacity=".08" />
        <path d="M32 26H88L81 78Q80 82 76 82H44Q40 82 39 78Z" fill="#f9fbfd" /><path d="M34.500 42H85.500L82.600 64H37.400Z" fill="#3f79bd" />
        <path d="M47 57Q44 48 54 49Q56 43 63 47Q73 45 72 53Q74 59 66 59H51Q48 59 47 57Z" fill="#fff" />
        <ellipse cx="60" cy="26" rx="30" ry="9" fill="#d9e1ea" /><ellipse cx="60" cy="25.500" rx="26.500" ry="7.200" fill="#fffdf8" />
        <path d="M44 26Q52 18 60 24T76 25" stroke="#e2dccd" strokeWidth="2.200" fill="none" strokeLinecap="round" />
        <path d="M34 22Q36 6 58 4Q80 3 90 12Q74 12 64 18Q48 18 34 22Z" fill="#c2ccd6" /><path d="M40 18Q46 9 62 7" stroke="#eef2f6" strokeWidth="2" fill="none" strokeLinecap="round" />
      </>
    ),
  },
  milk: {
    tint: '#e3f0fa',
    art: (
      <>
        <ellipse cx="60" cy="83" rx="30" ry="3.500" fill="#000" opacity=".08" />
        <path d="M34 12H86Q84 28 90 46T86 80H34Q28 64 31 46T34 12Z" fill="#fdfefe" stroke="#c6d6e2" strokeWidth="1.200" />
        <path d="M31.500 42Q46 34 60 42T89 42Q92 60 87.500 72H32.500Q29 58 31.500 42Z" fill="#2f86c9" />
        <path d="M33 8H87V14H33ZM33 78H87V84H33Z" fill="#d3e2ed" /><path d="M39 8V14M46 8V14M53 8V14M60 8V14M67 8V14M74 8V14M81 8V14M39 78V84M46 78V84M53 78V84M60 78V84M67 78V84M74 78V84M81 78V84" stroke="#a9c1d1" />
        <text x="60" y="61" textAnchor="middle" fontSize="14" fontWeight="700" fill="#fff" fontFamily="inherit">MILK</text>
        <path d="M40 20Q38 27 39 34" stroke="#d9e6ef" strokeWidth="3" fill="none" strokeLinecap="round" />
      </>
    ),
  },
  paneer: {
    tint: '#eaf3e3',
    art: (
      <>
        <ellipse cx="60" cy="80" rx="46" ry="4.500" fill="#000" opacity=".08" />
        <path d="M22 30L66 18L98 30L54 44Z" fill="#fffef9" /><path d="M22 30L54 44V72L22 57Z" fill="#ece5d3" /><path d="M54 44L98 30V57L54 72Z" fill="#f7f2e4" />
        {[[64, 52], [78, 45], [86, 52], [70, 62], [34, 46], [44, 58]].map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx="1.800" ry="1.100" fill="#dcd3bd" />)}
        {[[12, 64], [86, 62]].map(([x, y]) => <g key={x} transform={`translate(${x} ${y})`}><path d="M0 4L11 0L22 4L11 9Z" fill="#fffef9" /><path d="M0 4L11 9V20L0 15Z" fill="#e6dec9" /><path d="M11 9L22 4V15L11 20Z" fill="#f3edde" /></g>)}
        <path d="M60 24q8-6 12 1q-8 5-12-1Zm2 0q-9-5-12 3q8 3 12-3Z" fill="#4b9a4d" />
      </>
    ),
  },
  spinach: {
    tint: '#e6f3de',
    art: (
      <>
        <ellipse cx="60" cy="82" rx="34" ry="3.500" fill="#000" opacity=".08" />
        <SpinachLeaf x={30} y={44} turn={-42} dark /><SpinachLeaf x={90} y={44} turn={42} dark /><SpinachLeaf x={44} y={36} turn={-18} /><SpinachLeaf x={76} y={36} turn={18} /><SpinachLeaf x={60} y={38} turn={0} dark />
        <path d="M46 66Q60 72 74 66L73 73Q60 79 47 73Z" fill="#d8834a" />
      </>
    ),
  },
  salad: {
    tint: '#e8f4e2',
    art: (
      <Bowl color="#d5e6ea" rim="#eef6f8" base="#5fae4c">
        {scatter(16, 60, 34, 34, 10).map((p) => <path key={p.i} d="M-9 0Q-6-8 0-6Q7-8 9 0Q5 6 0 4Q-6 6-9 0Z" fill={['#7cc45c', '#4c9c41', '#93d070'][p.i % 3]} transform={`translate(${p.x} ${p.y}) rotate(${p.turn})`} />)}
        {[[40, 32], [78, 36]].map(([x, y]) => <g key={x}><circle cx={x} cy={y} r="7.500" fill="#dc3f2f" /><circle cx={x} cy={y} r="5.500" fill="#f0705c" /><path d={`M${x - 4} ${y}H${x + 4}M${x} ${y - 4}V${y + 4}`} stroke="#fbd0c4" strokeWidth="1.300" /></g>)}
        {[[60, 27], [56, 43]].map(([x, y]) => <g key={y}><ellipse cx={x} cy={y} rx="8" ry="6" fill="#3f8f3c" /><ellipse cx={x} cy={y} rx="6.500" ry="4.700" fill="#dff0c4" /><circle cx={x - 2} cy={y} r=".8" fill="#a9c987" /><circle cx={x + 2} cy={y} r=".8" fill="#a9c987" /></g>)}
        {[[70, 24, 30], [47, 22, -35], [69, 45, -15]].map(([x, y, t]) => <rect key={y} x={x - 6} y={y - 1.500} width="12" height="3" rx="1.500" fill="#f08a2c" transform={`rotate(${t} ${x} ${y})`} />)}
      </Bowl>
    ),
  },
  bread: {
    tint: '#f7ecdb',
    art: (
      <>
        <ellipse cx="60" cy="81" rx="50" ry="4" fill="#000" opacity=".08" />
        {[0, 1, 2, 3, 4, 5].map((i) => <g key={i} transform={`translate(${70 - i * 10} ${18 + i * 1.6}) scale(1.25)`}><path d={SLICE} fill={i % 2 ? '#a5662a' : '#b87636'} stroke="#7a4516" strokeWidth="1" /></g>)}
        <g transform="translate(18 26) scale(1.25)"><path d={SLICE} fill="#93581f" /><path d={SLICE} fill="#dcb27a" transform="translate(2.200 3) scale(.84 .88)" />
          {scatter(14, 14, 22, 9, 15).map((p) => <ellipse key={p.i} cx={p.x} cy={p.y} rx="1" ry=".7" fill="#a8713a" />)}</g>
      </>
    ),
  },
  eggs: {
    tint: '#fbf0e4',
    art: (
      <>
        <ellipse cx="60" cy="81" rx="50" ry="4" fill="#000" opacity=".08" />
        {[36, 60, 84].map((x) => <path key={x} d={`M${x - 11} 36C${x - 11} 24 ${x - 5} 16 ${x} 16S${x + 11} 24 ${x + 11} 36Z`} fill="#eed2b0" />)}
        <path d="M14 36H106L110 48H10Z" fill="#8c98a0" />
        {[30, 60, 90].map((x) => <g key={x}><path d={`M${x - 13} 56C${x - 13} 40 ${x - 6} 28 ${x} 28S${x + 13} 40 ${x + 13} 56Z`} fill="#f7e3c8" stroke="#dcbb90" /><path d={`M${x - 6} 44Q${x - 5} 36 ${x - 1} 33`} stroke="#fff8ec" strokeWidth="2.500" fill="none" strokeLinecap="round" /></g>)}
        <path d="M8 50Q15 58 24 54Q30 64 38 54Q46 60 52 54Q60 64 68 54Q75 60 82 54Q90 64 98 54Q106 58 112 50L104 78Q103 81 99 81H21Q17 81 16 78Z" fill="#a9b4bb" /><path d="M16 68H104" stroke="#8c98a0" strokeWidth="1.500" />
      </>
    ),
  },
  pav: {
    tint: '#fcefdc',
    art: (
      <>
        <ellipse cx="60" cy="81" rx="50" ry="4" fill="#000" opacity=".08" />
        {[0, 1].flatMap((row) => [0, 1, 2, 3].map((col) => (
          <g key={`${row}${col}`} transform={`translate(${14 + col * 23 - row * 3} ${22 + row * 24})`}>
            <path d="M0 16V28Q0 31 4 31H22Q26 31 26 28V16Z" fill="#f5dcb0" /><path d="M-1 18Q-2 0 13 0T27 18Q13 23-1 18Z" fill="#c9782c" /><path d="M4 10Q7 4 14 4" stroke="#eeb069" strokeWidth="2.600" fill="none" strokeLinecap="round" />
          </g>
        )))}
      </>
    ),
  },
  meal: {
    tint: '#fdeedd',
    art: (
      <Bowl color="#c75b2a" rim="#e07b45" base="#e3a04b">
        <Grains colors={['#fff6e2', '#f7e6c2']} n={44} cx={44} cy={37} rx={19} ry={10} />
        <ellipse cx="78" cy="38" rx="18" ry="9.500" fill="#b9501d" />
        {[[72, 36], [83, 35], [78, 42]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="3" fill="#e88b3f" />)}
        <path d="M59 27q7-5 10 1q-7 4-10-1Z" fill="#3f8f46" />
      </Bowl>
    ),
  },
}

export function FoodArt({ image, className = '' }: { image: FoodImage; className?: string }) {
  const { tint, art } = ART[image] ?? ART.meal
  return (
    <span className={`grid shrink-0 place-items-center overflow-hidden ${className}`} style={{ background: tint }} data-food={image}>
      <svg viewBox="0 0 120 90" className="size-full" aria-hidden>{art}</svg>
    </span>
  )
}
