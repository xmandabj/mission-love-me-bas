import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft, Pause, Play, RotateCcw, Star } from 'lucide-react'
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { fx } from './fx'
import { sfx } from './sound'
import { buzz } from './state'
import { BlurBg, SoundToggle, type ArtName } from './ui'

/**
 * Shared mini-game kit: frame (HUD, pause, result), a requestAnimationFrame loop that stops while paused
 * or while the tab is hidden, keyboard state, a touch joystick, hold buttons and a countdown.
 * Every game exports `function X({ onExit, onWin }: GameProps)`.
 */
export type GameProps = { onExit: () => void; onWin: (stars: number) => void }

type FrameCtx = { paused: boolean; setPaused: (p: boolean) => void }
const Ctx = createContext<FrameCtx>({ paused: false, setPaused: () => {} })
export const usePaused = () => useContext(Ctx).paused

/** rAF loop with delta time in seconds (capped). Stops when `running` is false, the game is paused or the tab is hidden. */
export function useLoop(cb: (dt: number, t: number) => void, running = true) {
  const paused = usePaused()
  const ref = useRef(cb)
  ref.current = cb
  useEffect(() => {
    if (!running || paused) return
    let raf = 0, last = performance.now(), alive = true
    const tick = (now: number) => {
      if (!alive) return
      // cap large gaps (tab switches) but keep real-time speed on slow devices
      const dt = Math.min(0.1, (now - last) / 1000)
      last = now
      if (!document.hidden) ref.current(dt, now / 1000)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => { alive = false; cancelAnimationFrame(raf) }
  }, [running, paused])
}

/** Live keyboard state: arrows / WASD / space. Read `keys.current.has('left')` inside the loop. */
export function useKeys() {
  const keys = useRef(new Set<string>())
  useEffect(() => {
    const map: Record<string, string> = { ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right', ArrowUp: 'up', w: 'up', W: 'up', ArrowDown: 'down', s: 'down', S: 'down', ' ': 'jump', Enter: 'action' }
    const down = (e: KeyboardEvent) => { const k = map[e.key]; if (!k) return; if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return; e.preventDefault(); keys.current.add(k) }
    const up = (e: KeyboardEvent) => { const k = map[e.key]; if (k) keys.current.delete(k) }
    const blur = () => keys.current.clear()
    window.addEventListener('keydown', down); window.addEventListener('keyup', up); window.addEventListener('blur', blur)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', blur) }
  }, [])
  return keys
}

/** On-screen analogue joystick. `vec.current` is {x, y} in -1..1. */
export function Joystick({ vec, className = '', size = 112 }: { vec: { current: { x: number; y: number } }; className?: string; size?: number }) {
  const [knob, setKnob] = useState({ x: 0, y: 0 })
  const base = useRef<HTMLDivElement>(null)
  const move = (e: React.PointerEvent) => {
    const r = base.current!.getBoundingClientRect()
    let x = (e.clientX - (r.left + r.width / 2)) / (r.width / 2), y = (e.clientY - (r.top + r.height / 2)) / (r.height / 2)
    const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m }
    vec.current = { x, y }; setKnob({ x, y })
  }
  const end = () => { vec.current = { x: 0, y: 0 }; setKnob({ x: 0, y: 0 }) }
  return (
    <div ref={base} className={`relative touch-none select-none rounded-full border-[3px] border-white/90 bg-white/35 shadow-[0_6px_18px_rgba(90,40,80,.3)] backdrop-blur-sm ${className}`} style={{ width: size, height: size }}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); move(e) }} onPointerMove={(e) => e.buttons && move(e)} onPointerUp={end} onPointerCancel={end} role="application" aria-label="จอยสติ๊กควบคุม">
      <div className="absolute left-1/2 top-1/2 h-[44%] w-[44%] rounded-full border-[3px] border-white bg-gradient-to-b from-[#ffd0de] to-[#e8799f] shadow-lg"
        style={{ transform: `translate(calc(-50% + ${knob.x * size * 0.3}px), calc(-50% + ${knob.y * size * 0.3}px))` }} />
    </div>
  )
}

/** Big round touch button that reports held state (for jump / action). */
export function HoldPad({ onDown, onUp, children, className = '', label }: { onDown: () => void; onUp?: () => void; children: ReactNode; className?: string; label: string }) {
  return (
    <button aria-label={label} className={`grid h-16 w-16 touch-none select-none place-items-center rounded-full border-[3px] border-white bg-gradient-to-b from-[#f79bb9] to-[#e8799f] text-2xl text-white shadow-[0_5px_0_#c9557f,0_0_18px_rgba(255,143,177,.7)] active:translate-y-1 active:shadow-none ${className}`}
      onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); onDown() }} onPointerUp={() => onUp?.()} onPointerCancel={() => onUp?.()} onContextMenu={(e) => e.preventDefault()}>
      {children}
    </button>
  )
}

/** Countdown in whole seconds while running & not paused. Calls onEnd once at 0. */
export function useCountdown(total: number, running: boolean, onEnd: () => void) {
  const [left, setLeft] = useState(total)
  const paused = usePaused()
  const end = useRef(onEnd)
  end.current = onEnd
  useEffect(() => {
    if (!running || paused) return
    const t = setInterval(() => setLeft((v) => { if (v <= 1) { clearInterval(t); setTimeout(() => end.current(), 0); return 0 } return v - 1 }), 1000)
    return () => clearInterval(t)
  }, [running, paused])
  const reset = useCallback(() => setLeft(total), [total])
  return { left, reset }
}

/** Small HUD pill. */
export const Pill = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <div className={`rounded-full border-2 border-white bg-white/85 px-3 py-1 text-[13px] font-bold shadow-[0_3px_0_rgba(119,83,75,.15)] ${className}`}>{children}</div>
)

/**
 * Full-screen frame for a mini-game. `stage` is the play area; `controls` sit at the bottom.
 * `result` (when set) shows the win/lose panel; `onReplay` remounts the game via key.
 */
export function GameFrame({ title, art, hud, children, controls, hint, result, onExit, onReplay, bg }: {
  title: string; art?: ArtName; hud?: ReactNode; children: ReactNode; controls?: ReactNode; hint?: string
  result?: { win: boolean; stars?: number; title: string; line?: string; extra?: ReactNode } | null
  onExit: () => void; onReplay: () => void; bg?: string
}) {
  const [paused, setPaused] = useState(false)
  const [showHint, setShowHint] = useState(!!hint)
  useEffect(() => { if (!hint) return; const t = setTimeout(() => setShowHint(false), 3800); return () => clearTimeout(t) }, [hint])
  useEffect(() => {
    const vis = () => { if (document.hidden && !result) setPaused(true) }
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape' || e.key === 'p') setPaused((p) => !p) }
    document.addEventListener('visibilitychange', vis); window.addEventListener('keydown', key)
    return () => { document.removeEventListener('visibilitychange', vis); window.removeEventListener('keydown', key) }
  }, [result])
  useEffect(() => {
    if (result?.win) { sfx.win(); buzz([30, 40, 80]); fx.burst(window.innerWidth / 2, window.innerHeight / 2, 'heart', 36); fx.burst(window.innerWidth / 2, window.innerHeight / 2, 'star', 14, ['#FFD75E', '#FFE9A8', '#fff']) }
  }, [result])
  return (
    <Ctx.Provider value={{ paused: paused || !!result, setPaused }}>
      <div className="absolute inset-0 flex flex-col overflow-hidden" style={bg ? { background: bg } : undefined}>
        {art && <BlurBg img={art} />}
        <header className="relative z-30 flex items-center gap-2 px-3 pt-[max(.5rem,env(safe-area-inset-top))]">
          <button className="icon-btn" aria-label="ออกจากเกม" onClick={() => { sfx.tick(); onExit() }}><ChevronLeft size={20} /></button>
          <div className="ribbon title-font min-w-0 flex-1 truncate px-3 py-1.5 text-center text-[14px] font-bold text-rose sm:text-lg">{title}</div>
          <button className="icon-btn" aria-label={paused ? 'เล่นต่อ' : 'หยุดชั่วคราว'} onClick={() => setPaused(!paused)}>{paused ? <Play size={18} /> : <Pause size={18} />}</button>
          <SoundToggle />
        </header>
        {hud && <div className="relative z-30 flex flex-wrap justify-center gap-1.5 px-3 pt-2">{hud}</div>}
        <div className="relative z-10 min-h-0 flex-1">{children}</div>
        {controls && <div className="relative z-30 px-3 pb-[max(.75rem,env(safe-area-inset-bottom))] pt-1">{controls}</div>}
        <AnimatePresence>
          {showHint && !paused && !result && hint && (
            <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="pointer-events-none absolute inset-x-0 top-24 z-40 flex justify-center px-4">
              <div className="glass-dark max-w-sm px-4 py-2 text-center text-sm font-semibold">{hint}</div>
            </motion.div>
          )}
          {paused && !result && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-50 grid place-items-center bg-[rgba(60,35,80,.45)] backdrop-blur-[3px]">
              <div className="glass flex flex-col items-center gap-2 p-5">
                <div className="title-font text-xl font-bold text-rose">พักก่อนนะ ♡</div>
                <button className="btn" onClick={() => setPaused(false)}>เล่นต่อ ▶</button>
                <button className="btn btn-soft !py-1.5 text-sm" onClick={() => { setPaused(false); onReplay() }}><RotateCcw size={14} className="mr-1 inline" />เริ่มใหม่</button>
                <button className="btn btn-soft !py-1.5 text-sm" onClick={onExit}>ออกจากเกม</button>
              </div>
            </motion.div>
          )}
          {result && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-0 z-50 grid place-items-center bg-[rgba(60,35,80,.4)] p-4 backdrop-blur-[3px]">
              <motion.div initial={{ scale: 0.7, y: 30 }} animate={{ scale: 1, y: 0 }} transition={{ type: 'spring', stiffness: 240, damping: 18 }} className="glass flex max-w-sm flex-col items-center gap-2 p-5 text-center">
                {result.extra}
                <div className="title-font text-2xl font-bold text-rose">{result.title}</div>
                {result.line && <div className="text-sm">{result.line}</div>}
                {result.win && result.stars !== undefined && <div className="flex gap-1">{[1, 2, 3].map((i) => (
                  <motion.span key={i} initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ delay: 0.2 + i * 0.15, type: 'spring' }}>
                    <Star size={32} fill={i <= result.stars! ? '#FFD75E' : '#eadfd2'} color={i <= result.stars! ? '#E0A82E' : '#d8cabb'} />
                  </motion.span>
                ))}</div>}
                <div className="mt-1 flex gap-2">
                  <button className="btn btn-soft" onClick={onReplay}><RotateCcw size={15} className="mr-1 inline" />อีกรอบ</button>
                  <button className="btn" onClick={onExit}>{result.win ? 'เก็บรางวัล ♡' : 'กลับ'}</button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Ctx.Provider>
  )
}

/** Axis-aligned rectangle overlap. */
export const hit = (a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }) =>
  a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y
/** Circle overlap. */
export const near = (ax: number, ay: number, bx: number, by: number, r: number) => (ax - bx) ** 2 + (ay - by) ** 2 < r * r
/** Size of an element, kept up to date. */
export function useSize<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [s, setS] = useState({ w: 0, h: 0 })
  useEffect(() => {
    const el = ref.current; if (!el) return
    const ro = new ResizeObserver(() => setS({ w: el.clientWidth, h: el.clientHeight }))
    ro.observe(el); setS({ w: el.clientWidth, h: el.clientHeight })
    return () => ro.disconnect()
  }, [])
  return [ref, s] as const
}
