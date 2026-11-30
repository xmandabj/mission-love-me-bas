import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { fx } from '../fx'
import { GameFrame, useKeys, useLoop, useSize, type GameProps } from '../gamekit'
import { Critter, type Expr, type Pose } from '../rig'
import { sfx } from '../sound'
import { buzz } from '../state'

/**
 * Hug Simulator — press & hold to comfort Orange Kitty. Progress rises while held and slowly fades when released.
 * After the first full hug, three hug variants can be replayed.
 */
type Variant = 'bear' | 'cheek' | 'back'
const VARIANTS: { k: Variant; t: string }[] = [{ k: 'bear', t: '🐻 กอดหมี' }, { k: 'cheek', t: '😚 แก้มชนแก้ม' }, { k: 'back', t: '🫂 กอดจากข้างหลัง' }]
const STAGE_LINES = ['ฮึก... หนูเสียใจอยู่นะ', 'กอดหนูอีกนิดได้ไหม', 'อุ่นจัง... เริ่มเขินแล้ว', 'หายเศร้าแล้วค่ะ ♡']

export function HugSim({ onExit, onWin }: GameProps) {
  const [round, setRound] = useState(0)
  return (
    <GameFrame title="กอดหนูหน่อย 🐾" art="level-03-comfort" onExit={onExit} onReplay={() => setRound((r) => r + 1)}
      hint="กดปุ่มค้างไว้ (หรือกด Space ค้าง) เพื่อกอดแมวส้มนะ">
      <HugStage key={round} start={round % 2 ? 'pout' : 'cry'} onWin={onWin} onExit={onExit} onAgain={() => setRound((r) => r + 1)} />
    </GameFrame>
  )
}

function HugStage({ start, onWin, onExit, onAgain }: { start: Expr; onWin: (s: number) => void; onExit: () => void; onAgain: () => void }) {
  const [box, size] = useSize<HTMLDivElement>()
  const keys = useKeys()
  const held = useRef(false)
  const [p, setP] = useState(0)
  const pRef = useRef(0)
  const [done, setDone] = useState(false)
  const [variant, setVariant] = useState<Variant>('bear')
  const [vKey, setVKey] = useState(0)
  const stageRef = useRef(0)
  const heartAcc = useRef(0)
  const catEl = useRef<HTMLDivElement>(null)

  const catPos = () => {
    const r = catEl.current?.getBoundingClientRect()
    return r ? [r.left + r.width / 2, r.top + r.height * 0.3] as const : [window.innerWidth / 2, window.innerHeight / 2] as const
  }

  useLoop((dt) => {
    if (done) return
    const holding = held.current || keys.current.has('jump')
    let v = pRef.current
    v = holding ? Math.min(100, v + dt * 22) : Math.max(0, v - dt * 6)
    if (v !== pRef.current) { pRef.current = v; setP(v) }
    const st = Math.min(3, Math.floor(v / 25))
    if (st > stageRef.current) { stageRef.current = st; sfx.sparkle(); buzz(18) }
    else if (st < stageRef.current) stageRef.current = st
    if (holding) {
      heartAcc.current += dt * (1 + v / 18)
      if (heartAcc.current > 1) { heartAcc.current = 0; const [x, y] = catPos(); fx.rise(x, y, 1 + Math.floor(v / 40)) }
    }
    if (v >= 100) {
      setDone(true); held.current = false
      const [x, y] = catPos()
      fx.burst(x, y, 'heart', 40); setTimeout(() => fx.rise(x, y, 12), 400)
      sfx.win(); buzz([40, 40, 100]); onWin(3)
    }
  })

  // keyboard hold also gets the gentle purr feedback
  useEffect(() => {
    const d = (e: KeyboardEvent) => { if (e.key === ' ' && !e.repeat && !done) sfx.purr() }
    window.addEventListener('keydown', d); return () => window.removeEventListener('keydown', d)
  }, [done])

  const stage = Math.min(3, Math.floor(p / 25))
  const catExpr: Expr = done ? (variant === 'cheek' ? 'laugh' : variant === 'back' ? 'blush' : 'love') : (['cry', 'askhug', 'blush', 'happy'] as Expr[])[stage] === 'cry' ? start : (['cry', 'askhug', 'blush', 'happy'] as Expr[])[stage]
  const catPose: Pose = done ? (variant === 'back' ? 'idle' : 'hug') : stage === 1 ? 'askhug' : stage >= 3 ? 'hug' : 'idle'
  const dogExpr: Expr = done ? (variant === 'cheek' ? 'blush' : 'love') : p < 30 ? 'worried' : p < 70 ? 'blush' : 'happy'
  const dogPose: Pose = done ? (variant === 'cheek' ? 'pet' : 'hug') : p > 80 ? 'hug' : p > 8 ? 'walk' : 'idle'
  const CS = Math.max(130, Math.min(size.w * 0.42, size.h * 0.58, 280))
  // husky slides in from the right as the hug builds
  const enter = Math.min(1, p / 85)
  const dogX = done ? (variant === 'back' ? 0 : variant === 'cheek' ? CS * 0.5 : CS * 0.42) : CS * 0.45 + (1 - enter) * (size.w * 0.55 + CS * 0.3)
  const dogY = done && variant === 'back' ? -CS * 0.22 : 0
  const tilt = done && variant === 'cheek' ? 7 : 0

  return (
    <div ref={box} className="absolute inset-0 flex flex-col items-center justify-end overflow-hidden pb-4">
      {/* warm light grows with the hug */}
      <div className="pointer-events-none absolute inset-0 transition-opacity duration-500" style={{ background: 'radial-gradient(circle at 50% 55%, rgba(255,200,215,.75), transparent 60%)', opacity: 0.15 + p / 120 }} />
      <AnimatePresence mode="wait">
        <motion.div key={done ? `done-${variant}-${vKey}` : stage} initial={{ opacity: 0, y: 8, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }}
          className="relative z-20 mb-2 rounded-3xl border-[3px] border-white bg-[#FFFDF8]/95 px-4 py-2 text-center text-[16px] font-bold text-choco shadow-lg">
          {done ? 'ขอบคุณที่กอดหนูนะคะ ♡' : STAGE_LINES[stage]}
        </motion.div>
      </AnimatePresence>

      <div className="relative z-10 flex w-full flex-1 items-end justify-center">
        <motion.div key={vKey} className="relative" style={{ width: CS * 1.5, height: CS * 1.1 }} animate={done ? { scale: [1, 1.06, 1], rotate: [0, tilt, tilt] } : { scale: 1 }} transition={{ duration: 0.8 }}>
          {/* husky behind for back-hug, otherwise beside */}
          <motion.div className="absolute bottom-0" style={{ left: CS * 0.25, zIndex: done && variant === 'back' ? 1 : 3 }}
            animate={{ x: dogX, y: dogY, scale: done && variant === 'back' ? 1.12 : 1 }} transition={{ type: 'spring', stiffness: 90, damping: 16 }}>
            <Critter species="husky" size={CS} expr={dogExpr} pose={dogPose} facing={-1} wag={p > 30 || done} look={-1} />
          </motion.div>
          <motion.div ref={catEl} className="absolute bottom-0" style={{ left: CS * 0.18, zIndex: 2 }}
            animate={done ? (variant === 'cheek' ? { x: CS * 0.12, rotate: 8 } : variant === 'back' ? { x: CS * 0.24, y: CS * 0.04 } : { x: CS * 0.08 }) : { x: 0, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 120, damping: 14 }}>
            <Critter species="cat" size={CS * 0.9} expr={catExpr} pose={catPose} petting={held.current && !done} wag={done} />
          </motion.div>
        </motion.div>
      </div>

      {!done ? (
        <div className="relative z-20 flex w-full max-w-sm flex-col items-center gap-2 px-4">
          <div className="h-4 w-full overflow-hidden rounded-full border-[3px] border-white bg-white/60 shadow" role="progressbar" aria-valuenow={Math.round(p)} aria-valuemin={0} aria-valuemax={100} aria-label="ความอุ่นของอ้อมกอด">
            <div className="h-full rounded-full bg-gradient-to-r from-[#FFB7CD] to-[#E8517E]" style={{ width: `${p}%` }} />
          </div>
          <button className="btn w-full touch-none select-none !py-4 text-xl" style={{ WebkitTouchCallout: 'none' }} onContextMenu={(e) => e.preventDefault()}
            onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); held.current = true; sfx.purr(); buzz(8) }}
            onPointerUp={() => { held.current = false }} onPointerCancel={() => { held.current = false }}
            aria-label="กดค้างเพื่อกอดแมวส้ม">
            กอดหนูหน่อย 🐾 {p > 0 && p < 100 ? `${Math.round(p)}%` : ''}
          </button>
          <div className="text-[11px] text-white drop-shadow">ปล่อยมือได้นะ ความอุ่นจะค่อย ๆ ลดลงช้า ๆ</div>
        </div>
      ) : (
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="relative z-20 flex w-full max-w-md flex-col items-center gap-2 px-4">
          <div className="flex flex-wrap justify-center gap-1.5">
            {VARIANTS.map((v) => (
              <button key={v.k} className={`btn !px-3 !py-1.5 text-sm ${variant === v.k ? '' : 'btn-soft'}`}
                onClick={() => { setVariant(v.k); setVKey((k) => k + 1); sfx.kiss(); buzz(15); const [x, y] = catPos(); fx.burst(x, y, 'heart', 18) }}>{v.t}</button>
            ))}
          </div>
          <div className="flex gap-2">
            <button className="btn btn-soft !py-1.5 text-sm" onClick={onAgain}>ปลอบอีกรอบ</button>
            <button className="btn !py-1.5 text-sm" onClick={onExit}>เสร็จแล้ว ♡</button>
          </div>
        </motion.div>
      )}
    </div>
  )
}
