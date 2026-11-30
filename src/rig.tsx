import { useId, type CSSProperties, type MouseEvent as RMouse, type PointerEvent as RPointer } from 'react'

/**
 * Layered SVG character rigs for เบญ (orange tabby) and บาส (Siberian husky).
 * One rig, two species, so both always share the same proportions and animation vocabulary.
 * Parts animate continuously (breathing, blinking, ear twitch, tail sway, gait) via CSS classes in index.css.
 */
export type Species = 'cat' | 'husky'
export type Expr =
  | 'normal' | 'pout' | 'angry' | 'cry' | 'jealous' | 'confused' | 'miss' | 'blush' | 'excited' | 'happy' | 'sleep'
  | 'askhug' | 'embarrassed' | 'lonely' | 'laugh' | 'love' | 'worried' | 'tired' | 'surprised' | 'thoughtful'
export type Pose = 'idle' | 'walk' | 'run' | 'jump' | 'sleep' | 'wave' | 'hug' | 'askhug' | 'eat' | 'roll' | 'stomp' | 'pet' | 'paw' | 'carry' | 'hide'

type EyeKind = 'open' | 'big' | 'half' | 'angry' | 'sad' | 'happy' | 'closed' | 'teary' | 'heart' | 'wide' | 'side' | 'squint' | 'up'
type Brow = 'none' | 'angry' | 'sad' | 'worried' | 'raised' | 'jealous' | 'quizzical'
type Mouth = 'pout' | 'smile' | 'open' | 'laugh' | 'cry' | 'o' | 'flat' | 'grumble' | 'wavy' | 'kiss' | 'puff'
type Extra = 'tears' | 'steam' | 'sweat' | 'question' | 'hearts' | 'zzz' | 'vein' | 'sparkles' | 'cloud' | 'dots' | 'bang' | 'miss'
type Face = { eyes: EyeKind; brow: Brow; mouth: Mouth; blush: number; extras: Extra[]; tilt?: number }

const FACES: Record<Expr, Face> = {
  normal: { eyes: 'open', brow: 'none', mouth: 'smile', blush: 0.55, extras: [] },
  pout: { eyes: 'half', brow: 'none', mouth: 'pout', blush: 0.9, extras: [] },
  angry: { eyes: 'angry', brow: 'angry', mouth: 'grumble', blush: 0.5, extras: ['steam', 'vein'] },
  cry: { eyes: 'teary', brow: 'sad', mouth: 'cry', blush: 0.75, extras: ['tears'] },
  jealous: { eyes: 'side', brow: 'jealous', mouth: 'puff', blush: 0.7, extras: [], tilt: -5 },
  confused: { eyes: 'open', brow: 'quizzical', mouth: 'flat', blush: 0.4, extras: ['question'], tilt: 10 },
  miss: { eyes: 'sad', brow: 'sad', mouth: 'pout', blush: 0.8, extras: ['miss'], tilt: -6 },
  blush: { eyes: 'big', brow: 'none', mouth: 'wavy', blush: 1, extras: ['sparkles'] },
  excited: { eyes: 'big', brow: 'raised', mouth: 'open', blush: 0.85, extras: ['sparkles'] },
  happy: { eyes: 'happy', brow: 'none', mouth: 'open', blush: 0.8, extras: [] },
  sleep: { eyes: 'closed', brow: 'none', mouth: 'smile', blush: 0.5, extras: ['zzz'] },
  askhug: { eyes: 'teary', brow: 'sad', mouth: 'kiss', blush: 0.95, extras: ['hearts'] },
  embarrassed: { eyes: 'squint', brow: 'worried', mouth: 'wavy', blush: 1, extras: ['sweat'] },
  lonely: { eyes: 'sad', brow: 'sad', mouth: 'flat', blush: 0.3, extras: ['cloud'] },
  laugh: { eyes: 'squint', brow: 'raised', mouth: 'laugh', blush: 0.9, extras: ['sparkles'] },
  love: { eyes: 'heart', brow: 'none', mouth: 'open', blush: 1, extras: ['hearts'] },
  worried: { eyes: 'open', brow: 'worried', mouth: 'wavy', blush: 0.4, extras: ['sweat'] },
  tired: { eyes: 'half', brow: 'sad', mouth: 'flat', blush: 0.3, extras: ['sweat'] },
  surprised: { eyes: 'wide', brow: 'raised', mouth: 'o', blush: 0.5, extras: ['bang'] },
  thoughtful: { eyes: 'up', brow: 'quizzical', mouth: 'flat', blush: 0.4, extras: ['dots'], tilt: 6 },
}

const PAL = {
  cat: { fur: '#F7A658', light: '#FFD9A3', dark: '#E2843A', line: '#8B5233', cream: '#FFF6E8', inner: '#FFB6C6', iris: ['#3A1A0C', '#9B5226', '#F5B654'], pupil: '#2A1208' },
  husky: { fur: '#7E89A8', light: '#AEB7CD', dark: '#5F6987', line: '#47435C', cream: '#FFFFFF', inner: '#FFC2D1', iris: ['#0F3466', '#3D9BE9', '#C2EDFF'], pupil: '#0D2242' },
}

export type RigProps = {
  species: Species; expr?: Expr; pose?: Pose; size?: number; facing?: 1 | -1; look?: number
  className?: string; style?: CSSProperties; label?: string; petting?: boolean; wag?: boolean
  onHead?: (e: RPointer<SVGElement>) => void; onBelly?: (e: RMouse) => void; onTail?: (e: RMouse) => void; onPaw?: (e: RMouse) => void
}

export function Critter({ species, expr = 'normal', pose = 'idle', size = 160, facing = 1, look = 0, className = '', style, label, petting, wag, onHead, onBelly, onTail, onPaw }: RigProps) {
  const uid = useId().replace(/[:«»]/g, '')
  const P = PAL[species]
  const face: Face = pose === 'sleep' ? FACES.sleep : FACES[expr]
  const cat = species === 'cat'
  const moving = pose === 'walk' || pose === 'run'
  const st = { stroke: P.line, strokeWidth: 3, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const }
  const g = (n: string) => `${n}-${uid}`

  // whole-body transform per pose
  const bodyT = pose === 'sleep' ? 'translate(0 22) scale(1 .86)' : pose === 'jump' ? 'translate(0 -6) scale(.97 1.05)' : pose === 'hide' ? 'translate(0 30)' : ''
  const headT = pose === 'sleep' ? 'translate(18 44) rotate(14 100 95)' : pose === 'hide' ? 'translate(0 46)' : `rotate(${face.tilt ?? 0} 100 120)`
  const wrapCls = pose === 'run' ? 'rig-run' : pose === 'walk' ? 'rig-walk' : pose === 'roll' ? 'rig-roll' : pose === 'stomp' ? 'rig-stomp' : pose === 'jump' ? 'rig-hop' : ''

  return (
    <svg viewBox="0 0 200 200" width={size} height={size} role="img" aria-label={label ?? (cat ? 'แมวส้มเบญ' : 'ไซบีเรียนบาส')}
      className={`overflow-visible ${className}`} style={{ transform: facing === -1 ? 'scaleX(-1)' : undefined, ...style }}>
      <defs>
        <radialGradient id={g('fur')} cx=".42" cy=".3" r=".85"><stop offset="0" stopColor={P.light} /><stop offset=".55" stopColor={P.fur} /><stop offset="1" stopColor={P.dark} /></radialGradient>
        <radialGradient id={g('belly')} cx=".5" cy=".3" r=".8"><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor={P.cream} /></radialGradient>
        <linearGradient id={g('iris')} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={P.iris[0]} /><stop offset=".55" stopColor={P.iris[1]} /><stop offset="1" stopColor={P.iris[2]} /></linearGradient>
        <radialGradient id={g('cheek')} cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#FF8FAE" stopOpacity=".95" /><stop offset="1" stopColor="#FF8FAE" stopOpacity="0" /></radialGradient>
      </defs>
      <ellipse cx="100" cy="194" rx={pose === 'jump' ? 40 : 58} ry="6.5" fill="rgba(90,50,60,.18)" />
      <g className={wrapCls} style={{ transformOrigin: '100px 190px' }}>
        <g transform={bodyT}>
          {/* tail */}
          <g className={wag || moving ? 'rig-wag' : 'a-sway'} style={{ transformOrigin: cat ? '140px 170px' : '66px 170px' }} onClick={onTail} pointerEvents={onTail ? 'all' : undefined}>
            {cat ? <>
              <path d="M138 176 C182 182 194 140 174 116" stroke={P.line} strokeWidth="25" fill="none" strokeLinecap="round" />
              <path d="M138 176 C182 182 194 140 174 116" stroke={`url(#${g('fur')})`} strokeWidth="19" fill="none" strokeLinecap="round" />
              <path d="M178 160 l11 -3 M182 144 l10 -6 M176 127 l8 -8" stroke={P.dark} strokeWidth="5.5" strokeLinecap="round" />
              <circle cx="174" cy="116" r="7" fill={P.cream} />
            </> : <>
              <path d="M70 182 C16 190 -2 128 30 100 L26 88 L41 93 C57 84 72 101 63 120 C54 138 63 154 80 160Z" fill={`url(#${g('fur')})`} {...st} />
              <path d="M30 100 L26 88 L41 93 C57 84 72 101 63 120 C52 120 36 114 30 100Z" fill="#fff" {...st} />
              <path d="M24 150 q10 5 18 -1 M30 168 q10 3 17 -4" stroke={P.dark} strokeWidth="3" fill="none" strokeLinecap="round" />
            </>}
          </g>
          {/* back feet */}
          <g className={moving ? 'rig-legA' : ''}><ellipse cx="72" cy="187" rx="17" ry="9" fill={P.cream} {...st} /><path d="M66 189 v4 M72 190 v4 M78 189 v4" stroke={P.line} strokeWidth="1.6" opacity=".55" /></g>
          <g className={moving ? 'rig-legB' : ''}><ellipse cx="128" cy="187" rx="17" ry="9" fill={P.cream} {...st} /><path d="M122 189 v4 M128 190 v4 M134 189 v4" stroke={P.line} strokeWidth="1.6" opacity=".55" /></g>
          {/* body */}
          <g className="a-breathe">
            <path d={cat ? 'M56 152 C48 122 72 106 100 106 C128 106 152 122 144 152 C142 178 126 192 100 192 C74 192 58 178 56 152Z' : 'M52 152 C44 118 72 104 100 104 C128 104 156 118 148 152 C146 180 128 194 100 194 C72 194 54 180 52 152Z'}
              fill={`url(#${g('fur')})`} {...st} />
            {cat && <path d="M60 150 l12 4 M58 164 l13 1 M140 150 l-12 4 M142 164 l-13 1" stroke={P.dark} strokeWidth="5" strokeLinecap="round" />}
            <path d="M78 142 l7 -6 l8 6 l7 -6 l7 6 l8 -6 l7 6 C126 164 120 186 100 188 C80 186 74 164 78 142Z" fill={`url(#${g('belly')})`}
              onClick={onBelly} pointerEvents={onBelly ? 'all' : undefined} />
          </g>
        </g>
        {/* head */}
        <g transform={headT}>
          <g className={petting ? 'rig-pet' : moving ? 'rig-headbob' : ''} style={{ transformOrigin: '100px 150px' }}
            onPointerDown={onHead} onPointerMove={onHead} pointerEvents={onHead ? 'all' : undefined}>
            {[0, 1].map((i) => (
              <g key={i} transform={i ? 'translate(200 0) scale(-1 1)' : undefined}>
                <g className={i ? 'rig-twitch' : ''} style={{ transformOrigin: '70px 60px' }}>
                  {cat ? <>
                    <path d="M40 72 L33 25 Q35 15 46 19 L84 42 Z" fill={`url(#${g('fur')})`} {...st} />
                    <path d="M45 62 L41 31 L72 47 Z" fill={P.inner} />
                    <path d="M47 58 l2 -12 M53 55 l1 -9" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" opacity=".85" />
                  </> : <>
                    <path d={face.eyes === 'half' && expr === 'tired' ? 'M46 78 L22 42 Q22 33 32 35 L90 48 Z' : 'M46 76 L38 13 Q40 4 51 9 L92 44 Z'} fill={P.dark} {...st} />
                    <path d={face.eyes === 'half' && expr === 'tired' ? 'M50 66 L34 44 L76 52 Z' : 'M51 62 L46 23 L79 47 Z'} fill={P.inner} />
                  </>}
                </g>
              </g>
            ))}
            <path d={cat
              ? 'M100 30 C136 30 162 46 170 74 C174 86 176 98 172 108 L183 114 L171 120 L179 131 L164 132 C154 148 128 157 100 157 C72 157 46 148 36 132 L21 131 L29 120 L17 114 L28 108 C24 98 26 86 30 74 C38 46 64 30 100 30Z'
              : 'M100 32 C140 32 166 50 172 80 C175 92 177 102 173 110 L185 116 L172 122 L180 133 L165 134 C154 150 128 158 100 158 C72 158 46 150 35 134 L20 133 L28 122 L15 116 L27 110 C23 102 25 92 28 80 C34 50 60 32 100 32Z'}
              fill={`url(#${g('fur')})`} {...st} />
            {cat ? <>
              <path d="M100 34 v15 M85 37 l4 13 M115 37 l-4 13" stroke={P.dark} strokeWidth="6" strokeLinecap="round" />
              <path d="M33 96 l14 2 M33 108 l13 -1 M167 96 l-14 2 M167 108 l-13 -1" stroke={P.dark} strokeWidth="5" strokeLinecap="round" />
              <path d="M100 104 C118 102 134 114 130 130 C126 146 113 152 100 152 C87 152 74 146 70 130 C66 114 82 102 100 104Z" fill={`url(#${g('belly')})`} />
            </> : <>
              <path d="M100 76 C88 56 52 60 44 94 L32 104 L44 110 L38 121 L52 123 C64 141 84 152 100 152 C116 152 136 141 148 123 L162 121 L156 110 L168 104 L156 94 C148 60 112 56 100 76Z" fill="#fff" />
              <ellipse cx="80" cy="74" rx="7.5" ry="4.5" fill="#fff" transform="rotate(-14 80 74)" />
              <ellipse cx="120" cy="74" rx="7.5" ry="4.5" fill="#fff" transform="rotate(14 120 74)" />
            </>}
            <ellipse cx="54" cy="122" rx="17" ry="10" fill={`url(#${g('cheek')})`} opacity={face.blush} />
            <ellipse cx="146" cy="122" rx="17" ry="10" fill={`url(#${g('cheek')})`} opacity={face.blush} />
            {face.blush >= 0.95 && <path d="M45 120 l4 6 M52 119 l4 6 M59 120 l4 6 M137 120 l4 6 M144 119 l4 6 M151 120 l4 6" stroke="#F0608F" strokeWidth="1.8" strokeLinecap="round" />}
            <Eye cx={72} cy={102} kind={face.eyes} side={1} iris={`url(#${g('iris')})`} pupil={P.pupil} line={P.line} look={look} />
            <Eye cx={128} cy={102} kind={face.eyes} side={-1} iris={`url(#${g('iris')})`} pupil={P.pupil} line={P.line} look={look} />
            <Brows kind={face.brow} line={P.line} />
            {cat
              ? <path d="M94 114 h12 q1 2 -6 8 q-7 -6 -6 -8z" fill="#F0759A" stroke={P.line} strokeWidth="1.4" strokeLinejoin="round" />
              : <><path d="M90 113 h20 q2 5 -10 12 q-12 -7 -10 -12z" fill="#38344A" /><ellipse cx="96" cy="115.5" rx="3.6" ry="1.8" fill="#8d8aa0" /></>}
            <MouthShape kind={face.mouth} line={P.line} husky={!cat} />
            {cat && <path d="M58 124 l-22 -3 M58 130 l-21 3 M142 124 l22 -3 M142 130 l21 3" stroke={P.line} strokeWidth="1.3" strokeLinecap="round" opacity=".45" />}
          </g>
        </g>
        {/* arms are drawn after the head so raised paws (wave, hug, eat) stay in front */}
        <g transform={bodyT}><g className="a-breathe"><Arms pose={pose} P={P} st={st} fur={`url(#${g('fur')})`} onPaw={onPaw} /></g></g>
        <Extras list={face.extras} />
      </g>
    </svg>
  )
}

type Pal = (typeof PAL)['cat']
function Arms({ pose, P, st, fur, onPaw }: { pose: Pose; P: Pal; st: object; fur: string; onPaw?: (e: RMouse) => void }) {
  const paw = (cx: number, cy: number, r = 0, cls = '', origin = '') => (
    <g className={cls} style={origin ? { transformOrigin: origin } : undefined} transform={`rotate(${r} ${cx} ${cy})`} onClick={onPaw} pointerEvents={onPaw ? 'all' : undefined}>
      <ellipse cx={cx} cy={cy} rx="10.5" ry="15" fill={fur} {...st} />
      <ellipse cx={cx} cy={cy - 10} rx="9" ry="7.5" fill={P.cream} {...st} />
      <path d={`M${cx - 4} ${cy - 15} v3 M${cx} ${cy - 16} v3 M${cx + 4} ${cy - 15} v3`} stroke={P.line} strokeWidth="1.4" opacity=".5" />
    </g>
  )
  const rest = (cx: number) => <g onClick={onPaw} pointerEvents={onPaw ? 'all' : undefined}><ellipse cx={cx} cy="174" rx="11" ry="13" fill={P.cream} {...st} /><path d={`M${cx - 4} 183 v3 M${cx} 184 v3 M${cx + 4} 183 v3`} stroke={P.line} strokeWidth="1.4" opacity=".5" /></g>
  switch (pose) {
    case 'wave': return <>{rest(86)}{paw(150, 122, 30, 'rig-wave', '138px 146px')}</>
    case 'askhug': case 'jump': return <>{paw(48, 128, -40)}{paw(152, 128, 40)}</>
    case 'hug': return <>{paw(76, 150, 60)}{paw(124, 150, -60)}</>
    case 'carry': return <>{paw(64, 146, 80)}{paw(136, 146, -80)}</>
    case 'pet': return <>{rest(86)}{paw(150, 110, 45, 'rig-wave', '138px 146px')}</>
    case 'paw': return <>{rest(86)}{paw(156, 150, 70)}</>
    case 'eat': return <>
      {paw(88, 150, 20)}{paw(112, 150, -20)}
      <g transform="translate(100 140)"><path d="M-14 0 C-8 -9 8 -9 14 0 C8 9 -8 9 -14 0Z" fill="#9CC8EE" stroke="#4E79A6" strokeWidth="1.6" /><path d="M14 0 l9 -7 v14z" fill="#9CC8EE" stroke="#4E79A6" strokeWidth="1.6" /><circle cx="-7" cy="-2" r="1.6" fill="#24456b" /></g>
    </>
    case 'roll': return <>{paw(70, 120, -20)}{paw(130, 120, 20)}</>
    case 'sleep': case 'hide': return null
    default: return <>{rest(86)}{rest(114)}</>
  }
}

function Eye({ cx, cy, kind, side, iris, pupil, line, look }: { cx: number; cy: number; kind: EyeKind; side: 1 | -1; iris: string; pupil: string; line: string; look: number }) {
  const s = { stroke: line, strokeWidth: 4, fill: 'none', strokeLinecap: 'round' as const }
  if (kind === 'happy') return <path d={`M${cx - 12} ${cy + 4} Q${cx} ${cy - 13} ${cx + 12} ${cy + 4}`} {...s} />
  if (kind === 'closed') return <path d={`M${cx - 12} ${cy} Q${cx} ${cy + 10} ${cx + 12} ${cy}`} {...s} />
  if (kind === 'squint') return <path d={side === 1 ? `M${cx - 11} ${cy - 8} L${cx + 9} ${cy} L${cx - 11} ${cy + 8}` : `M${cx + 11} ${cy - 8} L${cx - 9} ${cy} L${cx + 11} ${cy + 8}`} {...s} strokeLinejoin="round" />
  if (kind === 'heart') return <g className="a-pulse"><path transform={`translate(${cx} ${cy + 1}) scale(1.7)`} d="M0 7 C-13 -3 -7 -13 0 -5 C7 -13 13 -3 0 7Z" fill="#F0507F" stroke="#fff" strokeWidth="1" /><circle cx={cx - 6} cy={cy - 5} r="2.6" fill="#fff" /></g>
  const big = kind === 'big' || kind === 'teary'
  const rx = big ? 15 : 13.5, ry = big ? 17.5 : 16
  const px = kind === 'side' ? -side * 5 : look * 4
  const py = kind === 'up' ? -5 : 0
  const pr = kind === 'wide' ? 0.32 : 0.55
  // eyelid line: [outer y, inner y] relative to eye centre; inner side faces the nose
  const lid: Record<string, [number, number] | null> = { half: [-4, -2], angry: [-13, 1], sad: [-1, -13], side: [-3, -6] }
  const L = lid[kind] ?? null
  const ox = cx - side * (rx + 3), ix = cx + side * (rx + 3)
  const clipId = `c${cx}${kind}`
  return (
    <g>
      {L && <clipPath id={clipId}><polygon points={`${ox},${cy + L[0]} ${ix},${cy + L[1]} ${ix},${cy + 30} ${ox},${cy + 30}`} /></clipPath>}
      <g className={L ? '' : 'a-blink'} clipPath={L ? `url(#${clipId})` : undefined}>
        <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={iris} stroke={line} strokeWidth="2.2" />
        <ellipse cx={cx + px} cy={cy + 1 + py} rx={rx * pr} ry={ry * (pr + 0.06)} fill={pupil} />
        <ellipse cx={cx} cy={cy + ry * 0.55} rx={rx * 0.62} ry={ry * 0.26} fill="#fff" opacity=".25" />
        <circle cx={cx - rx * 0.36 + px * 0.5} cy={cy - ry * 0.4 + py} r={big ? 5.4 : 4.4} fill="#fff" />
        <circle cx={cx + rx * 0.42 + px * 0.5} cy={cy + ry * 0.3} r={big ? 2.8 : 2.1} fill="#fff" />
        {big && <path transform={`translate(${cx + rx * 0.42} ${cy - ry * 0.52}) scale(.55)`} d="M0 -6 L1.5 -1.5 L6 0 L1.5 1.5 L0 6 L-1.5 1.5 L-6 0 L-1.5 -1.5Z" fill="#fff" />}
        {kind === 'teary' && <path d={`M${cx - rx + 2} ${cy + 6} Q${cx} ${cy + ry + 4} ${cx + rx - 2} ${cy + 6} Q${cx} ${cy + 10} ${cx - rx + 2} ${cy + 6}`} fill="#A9DCFF" opacity=".95" />}
        {!L && <path d={`M${cx - rx - 1} ${cy - 5} Q${cx} ${cy - ry - 6} ${cx + rx + 1} ${cy - 5}`} {...s} strokeWidth="3.2" />}
      </g>
      {L && <path d={`M${ox + side * 2} ${cy + L[0]} L${ix - side * 2} ${cy + L[1]}`} {...s} />}
    </g>
  )
}

function Brows({ kind, line }: { kind: Brow; line: string }) {
  const s = { stroke: line, strokeWidth: 3.6, strokeLinecap: 'round' as const, fill: 'none' }
  switch (kind) {
    case 'angry': return <><path d="M58 76 l22 9" {...s} /><path d="M142 76 l-22 9" {...s} /></>
    case 'sad': return <><path d="M58 84 l20 -7" {...s} /><path d="M142 84 l-20 -7" {...s} /></>
    case 'worried': return <><path d="M60 82 q10 -8 20 -4" {...s} /><path d="M140 82 q-10 -8 -20 -4" {...s} /></>
    case 'raised': return <><path d="M60 76 q10 -7 20 -2" {...s} /><path d="M140 76 q-10 -7 -20 -2" {...s} /></>
    case 'jealous': return <><path d="M58 80 l22 3" {...s} /><path d="M142 76 l-22 7" {...s} /></>
    case 'quizzical': return <><path d="M60 80 q10 -6 20 -1" {...s} /><path d="M142 72 l-20 6" {...s} /></>
    default: return null
  }
}

function MouthShape({ kind, line, husky }: { kind: Mouth; line: string; husky: boolean }) {
  const s = { stroke: line, strokeWidth: 3, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  const y = husky ? 128 : 126
  switch (kind) {
    case 'pout': return <path d={`M92 ${y + 4} Q100 ${y - 4} 108 ${y + 4}`} {...s} />
    case 'puff': return <><path d={`M93 ${y + 3} Q100 ${y - 3} 107 ${y + 3}`} {...s} /><circle cx="66" cy={y} r="7" fill="#fff" opacity=".35" /></>
    case 'smile': return <path d={`M89 ${y - 3} Q94.5 ${y + 4} 100 ${y - 3} Q105.5 ${y + 4} 111 ${y - 3}`} {...s} />
    case 'open': return <><path d={`M89 ${y - 4} Q100 ${y + 18} 111 ${y - 4} Z`} {...s} fill="#D9466F" /><path d={`M94 ${y + 6} Q100 ${y + 12} 106 ${y + 6} Q100 ${y + 2} 94 ${y + 6}Z`} fill="#FF9DB5" /></>
    case 'laugh': return <><path d={`M84 ${y - 5} Q100 ${y + 24} 116 ${y - 5} Z`} {...s} fill="#D9466F" /><path d={`M92 ${y + 9} Q100 ${y + 17} 108 ${y + 9} Q100 ${y + 4} 92 ${y + 9}Z`} fill="#FF9DB5" /></>
    case 'cry': return <path d={`M89 ${y + 4} Q94 ${y - 4} 100 ${y + 2} Q106 ${y - 4} 111 ${y + 4}`} {...s} />
    case 'o': return <ellipse cx="100" cy={y + 3} rx="5.5" ry="7" {...s} fill="#D9466F" />
    case 'flat': return <path d={`M92 ${y + 1} h16`} {...s} />
    case 'grumble': return <path d={`M90 ${y + 4} L95 ${y - 1} L100 ${y + 4} L105 ${y - 1} L110 ${y + 4}`} {...s} />
    case 'wavy': return <path d={`M88 ${y + 1} q3 -4 6 0 t6 0 t6 0 t6 0`} {...s} />
    case 'kiss': return <path d={`M98 ${y - 3} q6 3 0 5 q6 3 0 6`} {...s} />
  }
}

function Extras({ list }: { list: Extra[] }) {
  return <>
    {list.includes('tears') && <>
      <path className="a-tear" d="M58 118 q5 9 0 13 q-5 -4 0 -13" fill="#8FCBF5" stroke="#5FA9E0" strokeWidth="1" />
      <path className="a-tear" style={{ animationDelay: '.6s' }} d="M142 118 q5 9 0 13 q-5 -4 0 -13" fill="#8FCBF5" stroke="#5FA9E0" strokeWidth="1" />
      <path className="a-tear" style={{ animationDelay: '1.2s' }} d="M62 120 q4 7 0 10 q-4 -3 0 -10" fill="#8FCBF5" />
    </>}
    {list.includes('steam') && [[28, 30, 0], [172, 30, 0.5], [100, 12, 0.9]].map(([x, y, d]) => (
      <g key={x} className="a-steam" style={{ animationDelay: `${d}s` }}><circle cx={x} cy={y} r="9" fill="#fff" /><circle cx={x + 9} cy={y - 3} r="7" fill="#fff" /><circle cx={x - 8} cy={y - 2} r="6" fill="#fff" /></g>
    ))}
    {list.includes('vein') && <g transform="translate(160 56)"><circle r="12" fill="#FF6B7A" /><path d="M-6 -2 l4 -4 M6 -2 l-4 -4 M-6 2 l4 4 M6 2 l-4 4" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" /></g>}
    {list.includes('sweat') && <path className="a-tear" style={{ animationDuration: '2.6s' }} d="M168 60 q7 11 0 16 q-7 -5 0 -16" fill="#A6D8FF" stroke="#6FB4E8" strokeWidth="1.4" />}
    {list.includes('question') && <text x="176" y="40" fontSize="38" fontWeight="800" fill="#F0608F" className="a-float">?</text>}
    {list.includes('bang') && <text x="172" y="42" fontSize="40" fontWeight="800" fill="#FFB020" className="a-pulse">!</text>}
    {list.includes('hearts') && <>
      <path className="a-float" transform="translate(28 34) scale(1.4)" d="M0 6 C-12 -3 -6 -12 0 -5 C6 -12 12 -3 0 6Z" fill="#FF8FB1" />
      <path className="a-float" style={{ animationDelay: '.8s' }} transform="translate(174 26) scale(1.1)" d="M0 6 C-12 -3 -6 -12 0 -5 C6 -12 12 -3 0 6Z" fill="#F0507F" />
    </>}
    {list.includes('miss') && <g className="a-float"><circle cx="168" cy="44" r="18" fill="#fff" stroke="#F5ADC4" strokeWidth="2" /><circle cx="150" cy="66" r="5" fill="#fff" stroke="#F5ADC4" strokeWidth="2" /><path transform="translate(168 45) scale(1.2)" d="M0 6 C-12 -3 -6 -12 0 -5 C6 -12 12 -3 0 6Z" fill="#9AA3BE" /></g>}
    {list.includes('sparkles') && [[24, 40], [178, 50], [40, 160]].map(([x, y], i) => (
      <path key={i} className="a-twinkle" style={{ animationDelay: `${i * 0.5}s` }} transform={`translate(${x} ${y})`} d="M0 -9 L2.2 -2.2 L9 0 L2.2 2.2 L0 9 L-2.2 2.2 L-9 0 L-2.2 -2.2Z" fill="#FFE08A" />
    ))}
    {list.includes('zzz') && [0, 1, 2].map((i) => <text key={i} className="a-zzz" style={{ animationDelay: `${i * 0.8}s` }} x={160 + i * 8} y={60 - i * 10} fontSize={15 + i * 4} fontWeight="800" fill="#9C8CC9">z</text>)}
    {list.includes('cloud') && <g className="a-float"><ellipse cx="160" cy="30" rx="22" ry="11" fill="#B8BFD4" /><circle cx="150" cy="24" r="10" fill="#B8BFD4" /><circle cx="166" cy="21" r="12" fill="#B8BFD4" /><path d="M150 44 v6 M160 46 v6 M170 44 v6" stroke="#8FCBF5" strokeWidth="2.5" strokeLinecap="round" /></g>}
    {list.includes('dots') && [0, 1, 2].map((i) => <circle key={i} className="a-twinkle" style={{ animationDelay: `${i * 0.3}s` }} cx={160 + i * 10} cy={44 - i * 6} r={3 + i} fill="#B9A3E3" />)}
  </>
}

/** Expressions available in the emotion gallery. */
export const CAT_GALLERY: { e: Expr; pose?: Pose; t: string; d: string }[] = [
  { e: 'pout', t: 'แมวส้มหน้าบูด', d: 'หน้าบูดประจำตัว แต่ใจอ่อนมาก' },
  { e: 'miss', t: 'แมวส้มคิดถึงบาส', d: 'คิดถึงจนลอยเป็นฟองเลย' },
  { e: 'jealous', t: 'แมวส้มขี้หึง', d: 'แอบมองค้อน ๆ นิดนึง' },
  { e: 'cry', t: 'แมวส้มร้องไห้', d: 'น้ำตาไหล แต่หายไวถ้าได้กอด' },
  { e: 'askhug', pose: 'askhug', t: 'แมวส้มอยากกอด', d: 'อ้าแขนรอแล้วนะ' },
  { e: 'blush', t: 'แมวส้มหน้าเขิน', d: 'แก้มแดงจนร้อน' },
  { e: 'happy', pose: 'wave', t: 'แมวส้มมีความสุข', d: 'โบกมือทักทายบาส' },
  { e: 'love', t: 'แมวส้มรักบาสมาก', d: 'ตาเป็นรูปหัวใจไปแล้ว' },
  { e: 'angry', pose: 'stomp', t: 'แมวส้มงอนกระทืบเท้า', d: 'ควันออกหู ปึง ๆ' },
  { e: 'confused', t: 'แมวส้มงง', d: 'หืม? เมื่อกี้หมายความว่าไง' },
  { e: 'laugh', t: 'แมวส้มหัวเราะ', d: 'ขำจนตาหยี' },
  { e: 'lonely', t: 'แมวส้มเหงา', d: 'เมฆฝนก้อนเล็กลอยตาม' },
  { e: 'embarrassed', t: 'แมวส้มอาย', d: 'อายจนเหงื่อตก' },
  { e: 'excited', pose: 'jump', t: 'แมวส้มตื่นเต้น', d: 'กระโดดดึ๋ง ๆ' },
  { e: 'happy', pose: 'eat', t: 'แมวส้มกินปลา', d: 'งั่ม ๆ อร่อยที่สุด' },
  { e: 'sleep', pose: 'sleep', t: 'แมวส้มหลับปุ๋ย', d: 'ฝันถึงบาสอยู่' },
]
export const HUSKY_GALLERY: { e: Expr; pose?: Pose; t: string; d: string }[] = [
  { e: 'happy', pose: 'wave', t: 'ไซบีเรียนอารมณ์ดี', d: 'หางกระดิกไม่หยุด' },
  { e: 'confused', t: 'ไซบีเรียนเอียงคอ', d: 'งงแต่น่ารัก' },
  { e: 'worried', t: 'ไซบีเรียนเป็นห่วง', d: 'แมวส้มโอเคไหมนะ' },
  { e: 'tired', t: 'ไซบีเรียนเหนื่อย', d: 'ขอพักแป๊บนึงนะ' },
  { e: 'surprised', t: 'ไซบีเรียนตกใจ', d: 'เอ๊ะ!' },
  { e: 'blush', t: 'ไซบีเรียนเขิน', d: 'โดนแมวส้มชม' },
  { e: 'thoughtful', t: 'ไซบีเรียนครุ่นคิด', d: 'กำลังคิดวิธีง้อ' },
  { e: 'laugh', t: 'ไซบีเรียนหัวเราะ', d: 'ฮ่า ๆ ๆ' },
  { e: 'love', pose: 'hug', t: 'ไซบีเรียนขี้อ้อน', d: 'กอดแน่น ๆ' },
  { e: 'sleep', pose: 'sleep', t: 'ไซบีเรียนหลับ', d: 'กรนเบา ๆ' },
]
