import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useChVal } from '../chapter'
import { fx } from '../fx'
import { GameFrame, Pill, useLoop, useSize, type GameProps } from '../gamekit'
import { Critter, type Expr, type Pose } from '../rig'
import { sfx } from '../sound'
import { buzz } from '../state'

/**
 * LOVE GARDEN — drag gardening tools onto eight pots. Each flower is a small relationship practice.
 * Stages: 0 empty → 1 seeded → 2 sprout → 3 bud → 4 bloom → 5 harvested.
 */
type Tool = 'seed' | 'water' | 'sun' | 'feed' | 'basket'
const NEED: Tool[] = ['seed', 'water', 'sun', 'feed', 'basket']
const TOOL_NAME: Record<Tool, string> = { seed: 'เมล็ด', water: 'บัวรดน้ำ', sun: 'แสงแดด', feed: 'ปุ๋ย', basket: 'ตะกร้า' }
const PLANTS = [
  { t: 'ตอบแชทกัน', c: '#FF9DB5', m: 'แค่บอกกันว่ายุ่ง เค้าก็สบายใจแล้ว' },
  { t: 'ชวนนัดเจอ', c: '#FFB38A', m: 'ดีใจทุกครั้งที่บาสเป็นฝ่ายชวนเจอ' },
  { t: 'โทรหรือหาเวลาคุยกัน', c: '#C9A8F0', m: 'ได้ยินเสียงบาสแค่ 5 นาที ก็ยิ้มทั้งวันแล้ว' },
  { t: 'แชร์ชีวิตประจำวัน', c: '#8EC5F0', m: 'เล่าเรื่องเล็ก ๆ ให้ฟังบ้างนะ เค้าชอบฟัง' },
  { t: 'ถามไถ่ความรู้สึก', c: '#FFD75E', m: 'แค่ถามว่าวันนี้โอเคไหม ก็อุ่นใจแล้ว' },
  { t: 'ดูแลกันหลังทะเลาะ', c: '#FF8A8A', m: 'ทะเลาะจบแล้ว กลับมาถามกันหน่อยนะ' },
  { t: 'อ่อนโยนต่อกัน', c: '#9EDFB8', m: 'พูดกันเบา ๆ หัวใจจะได้ไม่ช้ำ' },
  { t: 'มองเห็นความพยายาม', c: '#F07AA8', m: 'เราต่างพยายามเพื่อกัน ขอบคุณนะ' },
]

function ToolIcon({ t, size = 40 }: { t: Tool; size?: number }) {
  return (
    <svg viewBox="-20 -20 40 40" width={size} height={size} className="overflow-visible">
      {t === 'seed' && <><path d="M-12 -8 h24 l-3 22 h-18z" fill="#E9C39B" stroke="#9A6B4C" strokeWidth="2" strokeLinejoin="round" /><path d="M-12 -8 q12 -10 24 0" fill="#F5D9B8" stroke="#9A6B4C" strokeWidth="2" /><path d="M-4 4 q4 -8 8 0 q-4 6 -8 0" fill="#6DB58A" /><circle cx="-6" cy="10" r="1.6" fill="#7a4e33" /><circle cx="5" cy="9" r="1.6" fill="#7a4e33" /></>}
      {t === 'water' && <><path d="M-14 -4 h18 l2 16 h-22z" fill="#8EC5F0" stroke="#4E79A6" strokeWidth="2" strokeLinejoin="round" /><path d="M6 -2 L17 -12 l3 3 L10 4" fill="#8EC5F0" stroke="#4E79A6" strokeWidth="2" strokeLinejoin="round" /><path d="M-12 -4 q6 -12 14 0" fill="none" stroke="#4E79A6" strokeWidth="2.4" /><circle cx="20" cy="-6" r="1.8" fill="#8EC5F0" /><circle cx="22" cy="-1" r="1.4" fill="#8EC5F0" /></>}
      {t === 'sun' && <><g className="a-twinkle">{Array.from({ length: 8 }, (_, i) => <path key={i} d="M0 -17 v-4" stroke="#F5B640" strokeWidth="3" strokeLinecap="round" transform={`rotate(${i * 45})`} />)}</g><circle r="11" fill="#FFD75E" stroke="#F5B640" strokeWidth="2" /><path d="M-4 1 q4 4 8 0" stroke="#A0680A" strokeWidth="1.6" fill="none" strokeLinecap="round" /><circle cx="-4" cy="-3" r="1.3" fill="#A0680A" /><circle cx="4" cy="-3" r="1.3" fill="#A0680A" /></>}
      {t === 'feed' && <><path d="M-11 -12 h22 l2 26 h-26z" fill="#C9A8F0" stroke="#7A5BB0" strokeWidth="2" strokeLinejoin="round" /><path d="M0 -4 l2 5 l5 1 l-4 3 l1 5 l-4 -3 l-4 3 l1 -5 l-4 -3 l5 -1z" fill="#FFE08A" /><path d="M-11 -12 q11 -6 22 0" fill="none" stroke="#7A5BB0" strokeWidth="2" /></>}
      {t === 'basket' && <><path d="M-12 -2 q12 -20 24 0" fill="none" stroke="#B07A4A" strokeWidth="3" /><path d="M-16 -2 h32 l-4 16 h-24z" fill="#E2A86B" stroke="#9A6B4C" strokeWidth="2" strokeLinejoin="round" /><path d="M-12 3 h24 M-11 8 h22" stroke="#9A6B4C" strokeWidth="1.4" /><circle cx="-6" cy="-4" r="4" fill="#FF9DB5" /><circle cx="4" cy="-5" r="4" fill="#FFD75E" /></>}
    </svg>
  )
}

function Bloom({ c, s = 1 }: { c: string; s?: number }) {
  return <g transform={`scale(${s})`}>
    {[0, 60, 120, 180, 240, 300].map((r) => <path key={r} transform={`rotate(${r}) translate(0 -9)`} d="M0 6 C-9 -1 -5 -9 0 -4 C5 -9 9 -1 0 6Z" fill={c} stroke="#fff" strokeWidth="1.2" />)}
    <circle r="4.5" fill="#FFE08A" stroke="#fff" strokeWidth="1.2" />
  </g>
}

function Plant({ stage, color, fxKind, fxKey }: { stage: number; color: string; fxKind: Tool | null; fxKey: number }) {
  return (
    <svg viewBox="0 0 60 84" className="w-full overflow-visible">
      <motion.g style={{ transformOrigin: '30px 52px' }} animate={{ rotate: [-3, 3, -3] }} transition={{ repeat: Infinity, duration: 3 + (color.length % 3), ease: 'easeInOut' }}>
        {stage >= 2 && <path d={`M30 52 Q${stage >= 3 ? 28 : 30} ${stage >= 3 ? 34 : 44} 30 ${stage >= 3 ? 18 : 40}`} stroke="#5DA877" strokeWidth="3.5" fill="none" strokeLinecap="round" />}
        {stage >= 2 && <><path d="M30 46 q-12 -8 -14 2 q8 4 14 -2" fill="#8FD0A6" /><path d="M30 44 q12 -8 14 2 q-8 4 -14 -2" fill="#8FD0A6" /></>}
        {stage === 3 && <motion.g initial={{ scale: 0 }} animate={{ scale: 1 }} style={{ transformOrigin: '30px 16px' }}><ellipse cx="30" cy="14" rx="6" ry="9" fill={color} stroke="#fff" strokeWidth="1.4" /><path d="M24 18 q6 6 12 0" fill="#8FD0A6" /></motion.g>}
        {stage === 4 && <motion.g initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 160 }} style={{ transformOrigin: '30px 16px' }}><g transform="translate(30 16)"><Bloom c={color} s={1.15} /></g></motion.g>}
        {stage === 5 && <g transform="translate(30 26)"><path d="M0 8 C-14 -2 -8 -12 0 -5 C8 -12 14 -2 0 8Z" fill={color} stroke="#fff" strokeWidth="1.4" className="a-pulse" /></g>}
      </motion.g>
      {stage === 1 && <><circle cx="24" cy="52" r="2" fill="#6b4a33" /><circle cx="32" cy="51" r="2" fill="#6b4a33" /><circle cx="38" cy="53" r="2" fill="#6b4a33" /></>}
      <path d="M12 52 h36 l-5 26 h-26z" fill="#E59A73" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
      <rect x="9" y="49" width="42" height="8" rx="3" fill="#F0B08C" stroke="#fff" strokeWidth="2" />
      <ellipse cx="30" cy="51" rx="18" ry="3" fill="#7a5238" />
      {stage === 5 && <path d="M24 66 l4 4 l8 -8" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />}
      <AnimatePresence>
        {fxKind === 'water' && <motion.g key={fxKey} initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ duration: 1.2 }}>
          {[18, 26, 34, 42].map((x, i) => <motion.ellipse key={x} cx={x} cy={0} rx="2" ry="3.4" fill="#8EC5F0" initial={{ y: -8 }} animate={{ y: 48 }} transition={{ duration: 0.7, delay: i * 0.08 }} />)}
        </motion.g>}
        {fxKind === 'sun' && <motion.g key={fxKey} initial={{ opacity: 0.9, scale: 0.4 }} animate={{ opacity: 0, scale: 1.6 }} transition={{ duration: 1.2 }} style={{ transformOrigin: '30px 20px' }}>
          {Array.from({ length: 8 }, (_, i) => <path key={i} d="M30 20 L30 -4" stroke="#FFD75E" strokeWidth="3" strokeLinecap="round" transform={`rotate(${i * 45} 30 20)`} />)}
        </motion.g>}
        {fxKind === 'feed' && <motion.g key={fxKey} initial={{ opacity: 1 }} animate={{ opacity: 0, y: -16 }} transition={{ duration: 1.1 }}>
          {[[16, 30], [44, 26], [30, 8], [22, 14], [40, 40]].map(([x, y], i) => <path key={i} transform={`translate(${x} ${y})`} d="M0 -5 L1.3 -1.3 L5 0 L1.3 1.3 L0 5 L-1.3 1.3 L-5 0 L-1.3 -1.3Z" fill="#FFE08A" />)}
        </motion.g>}
      </AnimatePresence>
    </svg>
  )
}

type Walker = { x: number; y: number; tx: number; ty: number; wait: number; facing: 1 | -1; moving: boolean }

export function LoveGarden(props: GameProps) {
  const [k, setK] = useState(0)
  return <GardenInner key={k} {...props} onReplay={() => setK((v) => v + 1)} />
}

function GardenInner({ onExit, onWin, onReplay }: GameProps & { onReplay: () => void }) {
  const [stages, setStages] = useChVal<number[]>('garden.stages', [0, 0, 0, 0, 0, 0, 0, 0])
  const [stageRef, size] = useSize<HTMLDivElement>()
  const [sel, setSel] = useState<Tool | null>(null)
  const [drag, setDrag] = useState<{ t: Tool; x: number; y: number; moved: boolean } | null>(null)
  const [shake, setShake] = useState<Record<number, number>>({})
  const [eff, setEff] = useState<Record<number, { t: Tool; k: number }>>({})
  const [bubble, setBubble] = useState<{ i: number; text: string; good: boolean } | null>(null)
  const [wrong, setWrong] = useState(0)
  const [react, setReact] = useState<{ cat: Expr; husky: Expr; until: number }>({ cat: 'normal', husky: 'happy', until: 0 })
  const [finale, setFinale] = useState(() => stages.every((s) => s >= 5))
  const [result, setResult] = useState<null | { win: boolean; stars: number; title: string; line: string }>(null)
  const startedDone = useRef(stages.every((s) => s >= 5))
  const cat = useRef<Walker>({ x: 25, y: 30, tx: 40, ty: 28, wait: 1, facing: 1, moving: false })
  const dog = useRef<Walker>({ x: 70, y: 32, tx: 60, ty: 30, wait: 2, facing: -1, moving: false })
  const [, setFrame] = useState(0)
  const bubbleT = useRef<number | undefined>(undefined)
  const done = stages.filter((s) => s >= 5).length

  const say = (i: number, text: string, good: boolean) => {
    setBubble({ i, text, good }); window.clearTimeout(bubbleT.current)
    bubbleT.current = window.setTimeout(() => setBubble(null), good ? 3200 : 1800)
  }

  const apply = (i: number, t: Tool, el?: Element | null) => {
    const s = stages[i]
    if (s >= 5) { say(i, 'ดอกนี้เก็บแล้วนะ ♡', true); return }
    if (NEED[s] !== t) {
      setShake((m) => ({ ...m, [i]: (m[i] ?? 0) + 1 })); setWrong((w) => w + 1); sfx.soft(); buzz(15)
      say(i, `ต้องใช้${TOOL_NAME[NEED[s]]}ก่อนน้า`, false)
      return
    }
    const ns = s + 1
    setStages((arr) => arr.map((v, j) => (j === i ? Math.max(v, ns) : v)))
    setEff((m) => ({ ...m, [i]: { t, k: Date.now() } }))
    const r = el?.getBoundingClientRect()
    const cx = r ? r.left + r.width / 2 : window.innerWidth / 2, cy = r ? r.top + r.height / 3 : window.innerHeight / 2
    if (t === 'water') { sfx.pop(); fx.drops(cx, cy - 20) } else if (t === 'sun') sfx.sparkle(); else if (t === 'seed') sfx.tick(); else sfx.good()
    if (ns === 4) { fx.burst(cx, cy, 'petal', 14); setReact({ cat: 'excited', husky: 'blush', until: performance.now() + 2200 }); sfx.meow() }
    if (ns === 5) {
      fx.burst(cx, cy, 'heart', 18); buzz([15, 30, 15]); sfx.good()
      say(i, PLANTS[i].m, true)
      setReact({ cat: 'love', husky: 'happy', until: performance.now() + 2600 })
      if (stages.filter((v, j) => j !== i && v >= 5).length === 7) {
        window.setTimeout(() => { setFinale(true); sfx.win(); fx.confetti(90); fx.petals(true); window.setTimeout(() => fx.petals(false), 6000) }, 900)
        if (!startedDone.current) {
          const stars = wrong <= 2 ? 3 : wrong <= 6 ? 2 : 1
          window.setTimeout(() => { onWin(stars); setResult({ win: true, stars, title: 'สวนหัวใจบานครบแล้ว!', line: 'ทุกดอกคือเรื่องเล็ก ๆ ที่เราดูแลกันนะ ♡' }) }, 3600)
        }
      }
    }
  }

  // tool drag (pointer events work for mouse and touch); a tap without moving selects the tool instead
  const dragRef = useRef(drag)
  dragRef.current = drag
  const applyRef = useRef(apply)
  applyRef.current = apply
  const dragging = drag !== null
  useEffect(() => {
    if (!dragging) return
    const move = (e: PointerEvent) => setDrag((d) => d && { ...d, x: e.clientX, y: e.clientY, moved: d.moved || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6 })
    const up = (e: PointerEvent) => {
      const d = dragRef.current
      setDrag(null)
      if (!d) return
      if (d.moved) {
        const pot = document.elementsFromPoint(e.clientX, e.clientY).map((el) => (el as HTMLElement).closest?.('[data-pot]') as HTMLElement | null).find(Boolean)
        if (pot) applyRef.current(Number(pot.dataset.pot), d.t, pot)
      } else setSel((s) => (s === d.t ? null : d.t))
    }
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up)
    return () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up) }
  }, [dragging])

  // wandering characters
  useLoop((dt) => {
    const c = cat.current, d = dog.current
    for (const [w, other, isCat] of [[c, d, true], [d, c, false]] as const) {
      if (w.wait > 0) { w.wait -= dt; w.moving = false; continue }
      const dx = w.tx - w.x, dy = w.ty - w.y, dist = Math.hypot(dx, dy)
      if (dist < 1) {
        w.wait = 1.2 + Math.random() * 3
        if (isCat && Math.random() < 0.35) { w.tx = other.x + (other.x > 50 ? -12 : 12); w.ty = other.y } // kitty sometimes walks toward husky
        else { w.tx = 8 + Math.random() * 84; w.ty = 22 + Math.random() * 14 }
        continue
      }
      const sp = (isCat ? 11 : 9) * dt
      w.x += (dx / dist) * Math.min(sp, dist); w.y += (dy / dist) * Math.min(sp, dist)
      w.facing = dx >= 0 ? 1 : -1; w.moving = true
    }
    setFrame((f) => (f + 1) % 1e6)
  })

  const now = performance.now()
  const reacting = react.until > now
  const cw = Math.max(54, Math.min(100, size.w * 0.17))
  const near = Math.abs(cat.current.x - dog.current.x) < 16 && Math.abs(cat.current.y - dog.current.y) < 6
  const walker = (w: Walker, species: 'cat' | 'husky', expr: Expr, look: number): ReactNode => {
    const pose: Pose = w.moving ? 'walk' : w.wait > 3 ? (species === 'cat' ? 'idle' : 'wave') : 'idle'
    return (
      <div className="pointer-events-none absolute" style={{ left: `${w.x}%`, top: `${w.y}%`, transform: 'translate(-50%, -100%)', zIndex: Math.round(w.y) }}>
        <Critter species={species} expr={expr} pose={pose} facing={w.facing} look={look} size={cw} wag={species === 'husky' && (reacting || near)} />
      </div>
    )
  }
  const catExpr: Expr = reacting ? react.cat : near ? 'blush' : 'normal'
  const dogExpr: Expr = reacting ? react.husky : near ? 'love' : 'happy'
  const dogLook = (cat.current.x > dog.current.x ? 1 : -1) * dog.current.facing

  return (
    <GameFrame title="Love Garden ♡" art="character-introduction" onExit={onExit} onReplay={onReplay} result={result}
      hint="ลากเครื่องมือไปที่กระถาง (หรือแตะเครื่องมือ แล้วแตะกระถาง)"
      hud={<><Pill>🌷 {done}/8 ดอก</Pill>{sel && <Pill className="!bg-[#FFE1EA]">ถือ{TOOL_NAME[sel]}อยู่</Pill>}</>}
      controls={
        <div className="mx-auto flex max-w-lg justify-center gap-1.5">
          {(['seed', 'water', 'sun', 'feed', 'basket'] as Tool[]).map((t) => (
            <button key={t} aria-label={TOOL_NAME[t]} aria-pressed={sel === t}
              onPointerDown={(e) => { e.preventDefault(); setDrag({ t, x: e.clientX, y: e.clientY, moved: false }) }}
              className={`flex w-[19%] max-w-[86px] touch-none flex-col items-center rounded-2xl border-[3px] border-white px-1 py-1.5 shadow-[0_4px_0_rgba(119,83,75,.18)] ${sel === t ? 'bg-[#FFE1EA] ring-4 ring-pinkd' : 'bg-white/85'}`}>
              <ToolIcon t={t} size={36} /><span className="text-[10.5px] font-bold">{TOOL_NAME[t]}</span>
            </button>
          ))}
        </div>
      }>
      <div ref={stageRef} className="absolute inset-2 overflow-hidden rounded-[28px] border-4 border-white/90 shadow-[0_12px_34px_rgba(90,40,80,.3)]"
        style={{ background: 'linear-gradient(#BFE3FA 0%, #E4F4FF 18%, #CDEBC0 19%, #B6E0A8 60%, #A3D695 100%)' }}>
        {/* sky details */}
        <div className="a-drift absolute left-0 top-[3%] h-6 w-20 rounded-full bg-white/80" style={{ animationDuration: '70s' }} />
        <div className="a-drift absolute left-0 top-[9%] h-4 w-14 rounded-full bg-white/70" style={{ animationDuration: '95s', animationDelay: '-30s' }} />
        <div className="absolute right-[6%] top-[3%] h-10 w-10 rounded-full bg-[#FFF1B8] shadow-[0_0_30px_#FFE9A0]" />
        {[6, 20, 78, 92].map((x, i) => <div key={x} className="absolute top-[12%] text-2xl" style={{ left: `${x}%` }}><motion.div animate={{ rotate: [-4, 4, -4] }} transition={{ repeat: Infinity, duration: 3 + i * 0.4 }}>🌸</motion.div></div>)}
        {/* butterflies */}
        {[0, 1, 2].map((i) => (
          <motion.div key={i} className="pointer-events-none absolute z-[60] text-xl" initial={{ left: `${10 + i * 30}%`, top: `${14 + i * 6}%` }}
            animate={{ left: [`${10 + i * 30}%`, `${50 - i * 10}%`, `${80 - i * 20}%`, `${10 + i * 30}%`], top: [`${14 + i * 6}%`, `${8 + i * 4}%`, `${26 - i * 3}%`, `${14 + i * 6}%`] }}
            transition={{ repeat: Infinity, duration: 14 + i * 4, ease: 'easeInOut' }}>
            <motion.svg viewBox="-12 -10 24 20" width="26" height="22" animate={{ scaleX: [1, 0.25, 1] }} transition={{ repeat: Infinity, duration: 0.35 }}>
              <ellipse cx="-6" cy="-3" rx="6" ry="5" fill={['#FFB3CB', '#C9A8F0', '#FFD75E'][i]} /><ellipse cx="6" cy="-3" rx="6" ry="5" fill={['#FFB3CB', '#C9A8F0', '#FFD75E'][i]} />
              <ellipse cx="-4" cy="4" rx="4" ry="3.5" fill="#fff" opacity=".8" /><ellipse cx="4" cy="4" rx="4" ry="3.5" fill="#fff" opacity=".8" /><rect x="-1" y="-6" width="2" height="12" rx="1" fill="#77534B" />
            </motion.svg>
          </motion.div>
        ))}
        {/* characters on the lawn */}
        {walker(dog.current, 'husky', dogExpr, dogLook)}
        {walker(cat.current, 'cat', catExpr, 0)}
        {near && !reacting && <div className="pointer-events-none absolute text-lg a-float" style={{ left: `${(cat.current.x + dog.current.x) / 2}%`, top: `${Math.min(cat.current.y, dog.current.y) - 14}%`, zIndex: 50 }}>💗</div>}

        {/* pots */}
        <div className="absolute inset-x-[2%] bottom-[2%] top-[40%] grid grid-cols-4 grid-rows-2 gap-x-1 gap-y-1">
          {PLANTS.map((p, i) => {
            const s = stages[i]
            return (
              <motion.button key={`${p.t}-${shake[i] ?? 0}`} data-pot={i} aria-label={`กระถาง ${p.t} ขั้นที่ ${s}/5`} onClick={(e) => { if (sel) apply(i, sel, e.currentTarget) }}
                animate={shake[i] ? { x: [0, -7, 7, -5, 5, 0] } : {}} transition={{ duration: 0.4 }}
                className={`relative flex min-h-0 flex-col items-center justify-end rounded-2xl ${sel ? 'hover:bg-white/30' : ''} ${drag?.moved ? 'ring-2 ring-white/60' : ''}`}>
                {s < 5 && <span className="absolute right-0.5 top-0 grid h-6 w-6 place-items-center rounded-full border-2 border-white bg-white/70 opacity-80"><ToolIcon t={NEED[s]} size={16} /></span>}
                <div className="w-[min(100%,82px)]"><Plant stage={s} color={p.c} fxKind={eff[i]?.t ?? null} fxKey={eff[i]?.k ?? 0} /></div>
                <span className="mt-0.5 line-clamp-2 rounded-full bg-white/80 px-1.5 text-center text-[9.5px] font-bold leading-tight sm:text-[11px]">{p.t}</span>
              </motion.button>
            )
          })}
        </div>

        <AnimatePresence>
          {bubble && (
            <motion.div key={bubble.text} initial={{ opacity: 0, y: 10, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }}
              className="pointer-events-none absolute inset-x-3 top-[36%] z-[70] mx-auto flex max-w-sm items-center gap-2 rounded-3xl border-[3px] border-white bg-white/95 px-3 py-2 shadow-lg">
              <Critter species="cat" expr={bubble.good ? 'happy' : 'confused'} size={46} />
              <div className="text-[13px] font-semibold leading-snug">{bubble.good && <span className="text-rose">{PLANTS[bubble.i].t}: </span>}{bubble.text}</div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {finale && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-0 z-[80] grid place-items-center bg-[rgba(255,240,246,.55)] backdrop-blur-[2px]">
              <div className="relative w-[min(86%,360px)]">
                <svg viewBox="-34 -30 68 60" className="w-full overflow-visible">
                  {Array.from({ length: 30 }, (_, i) => {
                    const t = (i / 30) * Math.PI * 2
                    const x = 16 * Math.sin(t) ** 3 * 1.7, y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 1.7
                    return <motion.g key={i} initial={{ scale: 0, x, y }} animate={{ scale: 1, x, y }} transition={{ delay: i * 0.06, type: 'spring' }}><Bloom c={PLANTS[i % 8].c} s={0.32} /></motion.g>
                  })}
                  {[[-8, -6], [8, -6], [0, 4], [-14, -14], [14, -14], [0, -12], [-6, 12], [6, 12]].map(([x, y], i) => (
                    <motion.g key={'in' + i} initial={{ scale: 0, x, y }} animate={{ scale: 1, x, y }} transition={{ delay: 1.9 + i * 0.08, type: 'spring' }}><Bloom c={PLANTS[i].c} s={0.42} /></motion.g>
                  ))}
                </svg>
                <div className="absolute inset-x-0 -bottom-4 flex items-end justify-center">
                  <Critter species="cat" expr="love" pose="hug" size={84} /><Critter species="husky" expr="happy" pose="hug" size={92} wag facing={-1} />
                </div>
              </div>
              <div className="absolute inset-x-0 bottom-[6%] flex flex-col items-center gap-2">
                <div className="glass px-4 py-1.5 text-center text-sm font-bold text-rose">สวนหัวใจของเราบานครบแล้ว ♡</div>
                <div className="flex gap-2">
                  <button className="btn btn-soft !py-1.5 text-sm" onClick={() => setFinale(false)}>ดูสวน</button>
                  <button className="btn !py-1.5 text-sm" onClick={() => { setStages([0, 0, 0, 0, 0, 0, 0, 0]); setFinale(false); startedDone.current = false; setWrong(0); sfx.pop() }}>ปลูกสวนใหม่ 🌱</button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      {drag?.moved && createPortal(
        <div className="pointer-events-none fixed z-[200] -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_6px_10px_rgba(90,40,80,.4)]" style={{ left: drag.x, top: drag.y }}>
          <ToolIcon t={drag.t} size={54} />
        </div>, document.body)}
    </GameFrame>
  )
}
