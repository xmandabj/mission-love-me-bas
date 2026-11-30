import { AnimatePresence, motion } from 'framer-motion'
import { ChevronDown, Heart } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { fx } from './fx'
import { Critter, type Expr, type Pose } from './rig'
import { sfx } from './sound'
import { buzz, useGame } from './state'

/**
 * Persistent little companions (Kitty + Husky) in the corner of the map, park and hub screens.
 * Pet her head, rub her belly, tickle, drag a fish to her mouth, give flowers, hug, put to sleep / wake up.
 */
const CAT_IDLE = ['บาสสส สนใจหนูหน่อยยย', 'ลูบหัวอีกได้ไหม', 'วันนี้คิดถึงหนูหรือยัง', 'หิวความรักค่ะ', 'จับได้แล้วต้องกอดด้วยนะ', 'เล่นเกมด้วยกันไหม ♡']
const HUSKY_IDLE = ['โฮ่ง! (แปลว่า คิดถึงจัง)', 'ขอขนมหน่อยได้ไหม', 'แมวส้มน่ารักจัง…', 'วันนี้ไปเล่นอะไรกันดี']
type Act = { expr: Expr; pose: Pose; say?: string; who?: 'c' | 'h'; ms?: number }

export function Companion() {
  const { save, set } = useGame()
  const [open, setOpen] = useState(false)
  const [cat, setCat] = useState<Act>({ expr: 'pout', pose: 'idle' })
  const [dog, setDog] = useState<Act>({ expr: 'happy', pose: 'idle' })
  const [bubble, setBubble] = useState<{ t: string; who: 'c' | 'h'; k: number } | null>(null)
  const [asleep, setAsleep] = useState(false)
  const [fishDrag, setFishDrag] = useState<{ x: number; y: number } | null>(null)
  const catRef = useRef<HTMLDivElement>(null)
  const timers = useRef<number[]>([])
  const tickles = useRef<number[]>([])
  const lastPet = useRef(0)

  const say = (t: string, who: 'c' | 'h' = 'c') => setBubble({ t, who, k: Date.now() })
  const act = (a: Act, b?: Act) => {
    timers.current.forEach(clearTimeout); timers.current = []
    setCat({ expr: a.expr, pose: a.pose }); if (b) setDog({ expr: b.expr, pose: b.pose })
    if (a.say) say(a.say, a.who ?? 'c')
    timers.current.push(window.setTimeout(() => { setCat({ expr: asleep ? 'sleep' : 'normal', pose: asleep ? 'sleep' : 'idle' }); setDog({ expr: 'happy', pose: 'idle' }) }, a.ms ?? 2600))
  }
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  useEffect(() => { if (!bubble) return; const t = setTimeout(() => setBubble(null), 2800); return () => clearTimeout(t) }, [bubble])

  // idle life: random lines, occasional pose changes, husky glancing at kitty
  useEffect(() => {
    if (!save.companion) return
    const t = setInterval(() => {
      if (document.hidden || asleep) return
      const r = Math.random()
      if (r < 0.35) act({ expr: 'askhug', pose: 'askhug', say: CAT_IDLE[Math.floor(Math.random() * CAT_IDLE.length)], ms: 3000 })
      else if (r < 0.55) act({ expr: 'normal', pose: 'idle' }, { expr: 'happy', pose: 'wave', say: HUSKY_IDLE[Math.floor(Math.random() * HUSKY_IDLE.length)], who: 'h' } as Act)
      else if (r < 0.7) act({ expr: 'happy', pose: 'walk', ms: 1800 })
      else if (r < 0.8) act({ expr: 'miss', pose: 'idle', say: 'วันนี้คิดถึงหนูหรือยัง', ms: 3000 })
    }, 16000)
    return () => clearInterval(t)
  }, [save.companion, asleep])
  useEffect(() => { if (bubble?.who === 'h') { const t = setTimeout(() => setDog({ expr: 'happy', pose: 'idle' }), 2500); return () => clearTimeout(t) } }, [bubble])

  if (!save.companion) {
    return <button className="icon-btn fixed bottom-[max(5.5rem,calc(env(safe-area-inset-bottom)+5rem))] right-2 z-[75]" aria-label="เรียกแมวส้มกลับมา" onClick={() => set({ companion: true })}>🐱</button>
  }

  const pet = (e: React.PointerEvent) => {
    if (asleep) return
    const now = performance.now(); if (now - lastPet.current < 350) return; lastPet.current = now
    sfx.purr(); buzz(8); fx.rise(e.clientX, e.clientY, 2)
    setCat({ expr: 'happy', pose: 'idle' }); timers.current.forEach(clearTimeout)
    timers.current = [window.setTimeout(() => setCat({ expr: 'normal', pose: 'idle' }), 1400)]
    if (Math.random() < 0.3) say('ลูบหัวอีกได้ไหม ♡')
  }
  const belly = () => {
    if (asleep) return
    const now = performance.now(); tickles.current = [...tickles.current.filter((t) => now - t < 1200), now]
    if (tickles.current.length >= 3) { sfx.meow(); act({ expr: 'laugh', pose: 'roll', say: 'ฮิ ๆ ๆ จั๊กจี้!', ms: 1600 }); tickles.current = [] }
    else { sfx.purr(); act({ expr: 'embarrassed', pose: 'idle', say: 'อุ๊ย ลูบพุงด้วย…', ms: 1500 }) }
  }
  const dropFish = (x: number, y: number) => {
    setFishDrag(null)
    const r = catRef.current?.getBoundingClientRect()
    if (r && x > r.left - 20 && x < r.right + 20 && y > r.top - 20 && y < r.bottom + 20) {
      sfx.meow(); fx.burst(x, y, 'heart', 10); set((s) => ({ fish: s.fish + 1 }))
      act({ expr: 'happy', pose: 'eat', say: 'งั่ม ๆ อร่อยที่สุด!', ms: 2600 })
    } else say('ปลาตกพื้นแล้ว ลากมาที่ปากหนูสิ')
  }
  const ACTIONS: { e: string; t: string; f: () => void }[] = [
    { e: '🤗', t: 'กอด', f: () => { sfx.win(); buzz([30, 30, 60]); fx.rise(window.innerWidth - 90, window.innerHeight - 140, 10); act({ expr: 'love', pose: 'hug', say: 'อุ่นจังเลย ♡', ms: 3000 }, { expr: 'love', pose: 'hug' }) } },
    { e: '🐾', t: 'จับมือ', f: () => { sfx.pop(); act({ expr: 'blush', pose: 'paw', say: 'จับแน่น ๆ นะ', ms: 2600 }, { expr: 'blush', pose: 'paw' }) } },
    { e: '🌷', t: 'ให้ดอกไม้', f: () => { sfx.sparkle(); act({ expr: 'blush', pose: 'idle', say: 'ให้หนูเหรอ! เขินนน', ms: 2600 }) } },
    { e: '🦴', t: 'ขนมหมา', f: () => { sfx.woof(); set((s) => ({ treats: s.treats + 1 })); act({ expr: 'normal', pose: 'idle' }, { expr: 'laugh', pose: 'eat', say: 'โฮ่ง! ขอบคุณครับ', who: 'h' } as Act); say('โฮ่ง! ขอบคุณครับ', 'h') } },
    { e: '🎾', t: 'เล่นด้วย', f: () => { sfx.whoosh(); act({ expr: 'excited', pose: 'jump', say: 'เล่น ๆ ๆ!', ms: 2200 }, { expr: 'excited', pose: 'run' }) } },
    { e: asleep ? '☀️' : '🌙', t: asleep ? 'ปลุก' : 'กล่อมนอน', f: () => {
      const s = !asleep; setAsleep(s); sfx.soft()
      if (s) { timers.current.forEach(clearTimeout); setCat({ expr: 'sleep', pose: 'sleep' }); setDog({ expr: 'sleep', pose: 'sleep' }); say('ฝันดีนะ… zzz') }
      else { act({ expr: 'surprised', pose: 'jump', say: 'ตื่นแล้ว! คิดถึงบาสเลย', ms: 1800 }, { expr: 'happy', pose: 'idle' }) }
    } },
  ]

  return (
    <div className="pointer-events-none fixed bottom-[max(4.6rem,calc(env(safe-area-inset-bottom)+4rem))] right-1 z-[75] flex flex-col items-end">
      <AnimatePresence>
        {bubble && (
          <motion.div key={bubble.k} initial={{ opacity: 0, y: 8, scale: 0.8 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }}
            className={`mb-1 max-w-[190px] rounded-2xl border-2 border-white px-3 py-1.5 text-[12.5px] font-semibold shadow-lg ${bubble.who === 'c' ? 'bg-[#FFF3E6]' : 'bg-[#E8F0FC]'}`}>{bubble.t}</motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, scale: 0.8, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.8 }} className="glass pointer-events-auto mb-1 grid grid-cols-4 gap-1 p-1.5">
            <button aria-label="ลากปลาไปให้แมวส้ม" className="grid h-11 w-11 touch-none place-items-center rounded-xl bg-white/80 text-xl" title="ลากปลาไปที่ปากแมวส้ม"
              onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setFishDrag({ x: e.clientX, y: e.clientY }) }}
              onPointerMove={(e) => fishDrag && setFishDrag({ x: e.clientX, y: e.clientY })} onPointerUp={(e) => dropFish(e.clientX, e.clientY)}>🐟</button>
            {ACTIONS.map((a) => <button key={a.t} aria-label={a.t} title={a.t} className="grid h-11 w-11 place-items-center rounded-xl bg-white/80 text-xl active:scale-90" onClick={a.f}>{a.e}</button>)}
            <button aria-label="ซ่อนเพื่อนตัวน้อย" title="ซ่อน" className="grid h-11 w-11 place-items-center rounded-xl bg-white/60 text-[10px] font-bold" onClick={() => { setOpen(false); set({ companion: false }) }}>ซ่อน</button>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="pointer-events-auto relative flex items-end">
        <div className="-mr-5 mb-1" onClick={() => { sfx.woof(); act({ expr: 'normal', pose: 'idle' }, { expr: 'laugh', pose: 'wave' }); say(HUSKY_IDLE[Math.floor(Math.random() * HUSKY_IDLE.length)], 'h') }}>
          <Critter species="husky" expr={dog.expr} pose={dog.pose} size={62} look={1} wag={dog.pose !== 'sleep'} facing={1} label="ไซบีเรียนบาสตัวน้อย"
            onTail={() => { sfx.woof(); setDog({ expr: 'laugh', pose: 'idle' }) }} />
        </div>
        <div ref={catRef}>
          <Critter species="cat" expr={cat.expr} pose={cat.pose} size={74} facing={-1} label="แมวส้มเบญตัวน้อย"
            onHead={(e) => (e.type === 'pointermove' ? e.buttons > 0 || e.pointerType === 'mouse' : true) && pet(e as unknown as React.PointerEvent)}
            onBelly={belly} onTail={() => { sfx.meow(); act({ expr: 'surprised', pose: 'jump', say: 'ว้าย! หางหนู!', ms: 1200 }) }}
            onPaw={() => { sfx.pop(); act({ expr: 'blush', pose: 'paw', say: 'จับมือหนูเหรอ ♡', ms: 2000 }) }} />
        </div>
        <button aria-label={open ? 'ปิดเมนูเล่นกับแมวส้ม' : 'เปิดเมนูเล่นกับแมวส้ม'} className="absolute -left-3 -top-2 grid h-7 w-7 place-items-center rounded-full border-2 border-white bg-pink text-white shadow"
          onClick={() => { setOpen(!open); sfx.tick() }}>{open ? <ChevronDown size={14} /> : <Heart size={13} fill="#fff" />}</button>
      </div>
      {fishDrag && <div className="pointer-events-none fixed z-[96] -translate-x-1/2 -translate-y-1/2 text-3xl" style={{ left: fishDrag.x, top: fishDrag.y }}>🐟</div>}
    </div>
  )
}
