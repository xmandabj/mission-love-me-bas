import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, Star, Volume2, VolumeX } from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent as RMouse, type PointerEvent as RPointer, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { fx } from './fx'
import { sfx } from './sound'
import { LEVELS, buzz, reducedMotion, useGame } from './state'

/** Typewriter text. Tap to finish instantly. */
export function Typewriter({ text, speed = 38, onDone, className = '' }: { text: string; speed?: number; onDone?: () => void; className?: string }) {
  const [n, setN] = useState(reducedMotion() ? text.length : 0)
  const chars = useRef<string[]>([])
  chars.current = Array.from(text)
  const doneRef = useRef(onDone)
  doneRef.current = onDone
  useEffect(() => { setN(reducedMotion() ? Array.from(text).length : 0) }, [text])
  useEffect(() => {
    if (n >= chars.current.length) { doneRef.current?.(); return }
    const t = setTimeout(() => { setN((v) => v + 1); if (n % 3 === 0) sfx.type() }, speed)
    return () => clearTimeout(t)
  }, [n, speed, text])
  return (
    <span className={className} onClick={() => setN(chars.current.length)}>
      {chars.current.slice(0, n).join('')}
      {n < chars.current.length && <span className="opacity-50">▍</span>}
    </span>
  )
}

export function Bubble({ children, who, side = 'left', className = '', tone = 'cream' }: { children: ReactNode; who?: string; side?: 'left' | 'right' | 'none'; className?: string; tone?: 'cream' | 'blue' | 'pink' }) {
  const bg = tone === 'blue' ? 'rgba(236,245,255,.94)' : tone === 'pink' ? 'rgba(255,233,240,.94)' : 'rgba(255,253,248,.94)'
  return (
    <motion.div initial={{ scale: 0.8, opacity: 0, y: 8 }} animate={{ scale: 1, opacity: 1, y: 0 }} transition={{ type: 'spring', stiffness: 320, damping: 22 }}
      className={`relative rounded-[26px] border-[3px] border-white px-4 py-3 text-[15px] leading-relaxed shadow-[0_5px_0_rgba(119,83,75,.15),0_10px_22px_rgba(119,83,75,.15)] ${className}`} style={{ background: bg }}>
      {who && <div className="mb-0.5 text-xs font-bold text-rose">{who}</div>}
      {children}
      {side !== 'none' && <span className="absolute -bottom-[11px] h-5 w-5 rotate-45 border-b-[3px] border-r-[3px] border-white" style={{ background: bg, [side]: 34 } as CSSProperties} />}
    </motion.div>
  )
}

export function SoundToggle() {
  const { save, set } = useGame()
  return (
    <button className="icon-btn" aria-label={save.sound ? 'ปิดเสียง' : 'เปิดเสียง'} onClick={() => { set({ sound: !save.sound }); if (!save.sound) setTimeout(sfx.pop, 60) }}>
      {save.sound ? <Volume2 size={19} /> : <VolumeX size={19} />}
    </button>
  )
}

export function Meter({ value, color = '#E8799F', label, icon }: { value: number; color?: string; label?: string; icon?: ReactNode }) {
  return (
    <div className="flex items-center gap-1.5" role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      {icon}
      <div className="h-3.5 min-w-16 flex-1 overflow-hidden rounded-full border-2 border-white bg-[#f3e2d6] shadow-inner">
        <motion.div className="h-full rounded-full" style={{ background: `linear-gradient(90deg, ${color}, #ffb7cd)` }} animate={{ width: `${value}%` }} transition={{ type: 'spring', stiffness: 80, damping: 18 }} />
      </div>
    </div>
  )
}

export const asset = (name: string) => `${import.meta.env.BASE_URL}assets/${name}.png`
export type ArtName = 'opening-bedroom' | 'character-introduction' | 'adventure-map' | 'level-01-feelings' | 'level-02-detective' | 'level-03-comfort' | 'level-04-date' | 'level-05-personal-space' | 'level-06-bridge' | 'level-07-home' | 'level-08-final-question' | 'ending-fireworks' | 'memory-old-cat' | 'memory-crying' | 'sunrise-together' | 'ch-cry' | 'ch-after' | 'ch-hug'

/** Full-screen blurred version of an illustration (cross-fades when the image changes). */
export function BlurBg({ img }: { img: ArtName }) {
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#3a2550]">
      <AnimatePresence>
        <motion.img key={img} src={asset(img)} alt="" className="blur-bg" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.9 }} draggable={false} />
      </AnimatePresence>
      <div className="vignette" />
    </div>
  )
}

const SPARKS = [[12, 14, 0], [86, 10, 0.6], [92, 62, 1.2], [8, 70, 1.8], [50, 6, 0.9], [70, 90, 0.3]]
/** The sharp illustration card. Children are overlaid on top of the artwork (positions in %). */
export function Art({ img, children, big, className = '', onClick, zoom, style, filter, slow }: { img: ArtName; children?: ReactNode; big?: boolean; className?: string; onClick?: () => void; zoom?: { scale: number; x: number; y: number }; style?: CSSProperties; filter?: string; slow?: boolean }) {
  return (
    <motion.div className={`art ${big ? 'big' : ''} ${className}`} initial={{ scale: 0.86, opacity: 0, y: 24 }} animate={{ scale: 1, opacity: 1, y: 0 }} transition={{ type: 'spring', stiffness: 120, damping: 16 }} onClick={onClick} style={style}>
      <div className="art-frame art-shine">
        <AnimatePresence>
          <motion.img key={img} src={asset(img)} alt="" draggable={false} className="absolute inset-0"
            initial={{ opacity: 0, scale: 1.08 }} animate={{ opacity: 1, scale: zoom?.scale ?? 1, x: `${zoom?.x ?? 0}%`, y: `${zoom?.y ?? 0}%` }} exit={{ opacity: 0 }} style={{ filter, transition: 'filter 1.6s ease' }}
            transition={{ duration: 0.9, ease: 'easeInOut', ...(slow ? { scale: { duration: 6, ease: 'easeInOut' }, x: { duration: 6, ease: 'easeInOut' }, y: { duration: 6, ease: 'easeInOut' } } : {}) }} />
        </AnimatePresence>
      </div>
      {SPARKS.map(([x, y, d], i) => (
        <svg key={i} className="a-twinkle pointer-events-none absolute" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${d}s` }} width="18" height="18" viewBox="-12 -12 24 24"><path d="M0 -11 L2.6 -2.6 L11 0 L2.6 2.6 L0 11 L-2.6 2.6 L-11 0 L-2.6 -2.6Z" fill="#fff" /></svg>
      ))}
      {children}
    </motion.div>
  )
}

/** Round "sticker" cropped from one of the supplied illustrations (cx, cy, r in % of the image). */
export function Sticker({ img, cx, cy, r, size = 64, className = '', flip }: { img: ArtName; cx: number; cy: number; r: number; size?: number; className?: string; flip?: boolean }) {
  const w = size / ((2 * r) / 100)
  return (
    <div className={`relative flex-none overflow-hidden rounded-full border-[3px] border-white shadow-[0_4px_12px_rgba(90,40,80,.4),0_0_14px_rgba(255,160,195,.7)] ${className}`} style={{ width: size, height: size, transform: flip ? 'scaleX(-1)' : undefined }}>
      <img src={asset(img)} alt="" draggable={false} style={{ position: 'absolute', width: w, height: w, maxWidth: 'none', left: -((cx - r) / 100) * w - 3, top: -((cy - r) / 100) * w - 3 }} />
    </div>
  )
}
export const STK = {
  cat: { img: 'character-introduction', cx: 30, cy: 55, r: 21 },
  husky: { img: 'character-introduction', cx: 67, cy: 34, r: 22 },
  catRun: { img: 'level-06-bridge', cx: 30, cy: 44, r: 19 },
  huskyRun: { img: 'level-06-bridge', cx: 81, cy: 40, r: 18 },
  catHappy: { img: 'ending-fireworks', cx: 30, cy: 62, r: 24 },
  catMusic: { img: 'level-05-personal-space', cx: 29, cy: 48, r: 17 },
  catCry: { img: 'level-08-final-question', cx: 37, cy: 68, r: 27 },
} as const satisfies Record<string, { img: ArtName; cx: number; cy: number; r: number }>

/** Invisible tappable area over part of the artwork (for easter eggs / petting). */
export function Hotspot({ x, y, w, h, label, onTap, onRub }: { x: number; y: number; w: number; h: number; label: string; onTap?: (e: RMouse) => void; onRub?: (e: RPointer) => void }) {
  return <button aria-label={label} className="absolute rounded-full" style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%`, touchAction: onRub ? 'none' : undefined }} onClick={onTap} onPointerMove={onRub} />
}

/** Wrapper for every scene: blurred bg, header ribbon, sharp art + glass panel. */
export function Scene({ img, title, hint, art, children, back = true, big, zoom, panelClass = '' }: { img: ArtName; title?: string; hint?: string; art?: ReactNode; children?: ReactNode; back?: boolean; big?: boolean; zoom?: { scale: number; x: number; y: number }; panelClass?: string }) {
  const { go } = useGame()
  return (
    <div className="absolute inset-0 flex flex-col overflow-hidden">
      <BlurBg img={img} />
      <header className="relative z-20 flex items-start gap-2 px-3 pt-[max(.6rem,env(safe-area-inset-top))]">
        {back ? <button className="icon-btn" aria-label="กลับแผนที่" onClick={() => { sfx.tick(); go({ name: 'map' }) }}><ArrowLeft size={20} /></button> : <span className="w-[42px]" />}
        <motion.div initial={{ y: -30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="ribbon min-w-0 flex-1 px-4 py-1.5 text-center">
          {title && <div className="title-font truncate text-[15px] font-bold text-rose sm:text-lg">{title}</div>}
          {hint && <div className="truncate text-[11px] sm:text-xs">{hint}</div>}
        </motion.div>
        <SoundToggle />
      </header>
      <div className="scene-body relative z-10">
        <Art img={img} big={big} zoom={zoom}>{art}</Art>
        {children && (
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} className={`glass scene-panel scroll-y p-3.5 sm:p-5 ${panelClass}`}>
            {children}
          </motion.div>
        )}
      </div>
    </div>
  )
}
export const levelTitle = (n: number) => `ด่าน ${n}: ${LEVELS[n - 1].name} ♡`

export function Modal({ children, onClose, className = '' }: { children: ReactNode; onClose?: () => void; className?: string }) {
  // rendered in a portal so that transformed ancestors can't clip the fixed overlay
  return createPortal(
    <motion.div className="fixed inset-0 z-[70] grid place-items-center bg-[rgba(70,45,70,.5)] p-4 backdrop-blur-[4px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div className={`glass scroll-y max-h-[88dvh] w-full max-w-md p-5 ${className}`} style={{ background: 'linear-gradient(rgba(255,252,248,.96),rgba(255,238,245,.95))' }} initial={{ scale: 0.7, y: 30 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.8, opacity: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 20 }} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal>
        {children}
      </motion.div>
    </motion.div>,
    document.body,
  )
}

/** Reward popup shown when a level is completed. */
export function Reward({ n, stars, quote, onNext, nextLabel = 'กลับแผนที่ ▶' }: { n: number; stars: number; quote?: string; onNext: () => void; nextLabel?: string }) {
  const lv = LEVELS[n - 1]
  useEffect(() => {
    sfx.win(); buzz([30, 40, 60])
    fx.burst(window.innerWidth / 2, window.innerHeight / 2, 'heart', 30)
    fx.burst(window.innerWidth / 2, window.innerHeight / 2, 'star', 16, ['#FFD75E', '#FFE9A8', '#fff'])
  }, [])
  return (
    <Modal>
      <div className="text-center">
        <div className="text-xs font-bold tracking-widest text-rose">✦ ผ่านด่านแล้ว! ✦</div>
        <motion.div className="a-glow mx-auto my-3 grid h-24 w-24 place-items-center rounded-full border-4 border-white bg-gradient-to-b from-[#FFF3C4] to-[#FFD98A] text-5xl shadow-lg" initial={{ rotate: -180, scale: 0 }} animate={{ rotate: 0, scale: 1 }} transition={{ type: 'spring', delay: 0.15 }}>
          {lv.icon}
        </motion.div>
        <div className="title-font text-xl font-bold text-choco">{lv.badge}</div>
        <div className="text-sm text-rose">{lv.badgeTh}</div>
        <div className="my-2 flex justify-center gap-1">
          {[1, 2, 3].map((i) => (
            <motion.span key={i} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.3 + i * 0.18, type: 'spring' }}>
              <Star size={30} fill={i <= stars ? '#FFD75E' : '#eadfd2'} color={i <= stars ? '#E0A82E' : '#d8cabb'} />
            </motion.span>
          ))}
        </div>
        {quote && <p className="mx-auto mb-3 max-w-xs rounded-2xl bg-[#FFE9F0] px-3 py-2 text-sm leading-relaxed">“{quote}”</p>}
        <button className="btn" onClick={() => { sfx.pop(); onNext() }}>{nextLabel}</button>
      </div>
    </Modal>
  )
}

/** A collectible hidden heart. Disappears once found (saved in localStorage). */
export function HiddenHeart({ id, style, className = '' }: { id: string; style?: CSSProperties; className?: string }) {
  const { save, findHeart } = useGame()
  if (save.hearts.includes(id)) return null
  return (
    <button aria-label="หัวใจที่ซ่อนอยู่" className={`absolute z-30 opacity-55 transition hover:scale-125 hover:opacity-100 ${className}`} style={style}
      onClick={(e) => { e.stopPropagation(); sfx.sparkle(); buzz(20); fx.at(e.currentTarget, 'heart', 16); findHeart(id); toast(`เจอหัวใจที่ซ่อนอยู่! (${save.hearts.length + 1}/10) ♡`) }}>
      <svg width="26" height="26" viewBox="-14 -14 28 28" className="a-pulse"><path d="M0 9 C-16 -3 -8 -14 0 -6 C8 -14 16 -3 0 9Z" fill="#FF8FB1" stroke="#fff" strokeWidth="2.5" /></svg>
    </button>
  )
}

// --- tiny global toast for gentle feedback ---
let pushToast: (m: string) => void = () => {}
export const toast = (m: string) => pushToast(m)
export function ToastHost() {
  const [msg, setMsg] = useState<{ id: number; m: string } | null>(null)
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>
    pushToast = (m) => { setMsg({ id: Date.now(), m }); clearTimeout(t); t = setTimeout(() => setMsg(null), 2600) }
    return () => clearTimeout(t)
  }, [])
  return (
    <div className="pointer-events-none fixed inset-x-0 top-16 z-[95] flex justify-center px-4" aria-live="polite">
      <AnimatePresence>
        {msg && (
          <motion.div key={msg.id} initial={{ y: -20, opacity: 0, scale: 0.9 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: -10, opacity: 0 }} className="ribbon max-w-sm px-4 py-2 text-center text-sm font-semibold">
            {msg.m}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/**
 * Drag-and-drop helper that works with mouse and touch.
 * Drop targets are any element with a `data-drop="<id>"` attribute.
 * Items can also be tapped to "pick up" (handled by the caller) for accessibility.
 */
export function Draggable({ children, onDrop, onTap, className = '', selected, disabled }: { children: ReactNode; onDrop: (zone: string) => void; onTap?: () => void; className?: string; selected?: boolean; disabled?: boolean }) {
  const moved = useRef(false)
  return (
    <motion.div
      drag={!disabled} dragSnapToOrigin dragElastic={1} dragMomentum={false}
      whileDrag={{ scale: 1.08, zIndex: 60, rotate: -2 }} whileTap={{ scale: 1.04 }}
      onDragStart={() => { moved.current = true; sfx.tick() }}
      onDragEnd={(_, info) => {
        const els = document.elementsFromPoint(info.point.x - window.scrollX, info.point.y - window.scrollY)
        const zone = els.map((el) => (el as HTMLElement).closest?.('[data-drop]') as HTMLElement | null).find(Boolean)
        if (zone?.dataset.drop) onDrop(zone.dataset.drop)
        setTimeout(() => { moved.current = false }, 50)
      }}
      onClick={() => { if (!moved.current) onTap?.() }}
      className={`${className} ${selected ? 'ring-4 ring-pinkd' : ''}`}
      style={{ touchAction: 'none', position: 'relative' }}
      role="button" tabIndex={0}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onTap?.() }}
    >
      {children}
    </motion.div>
  )
}

export const Stagger = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <motion.div className={className} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>{children}</motion.div>
)
