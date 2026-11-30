import { AnimatePresence, motion } from 'framer-motion'
import { Heart, Timer, Zap } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { fx } from '../fx'
import { GameFrame, Joystick, Pill, useCountdown, useKeys, useLoop, useSize, type GameProps } from '../gamekit'
import { Critter, type Expr, type Pose } from '../rig'
import { sfx } from '../sound'
import { buzz } from '../state'

/**
 * Catch Orange Kitty — top-down chase in a cozy bedroom.
 * Logical world is 800×560; it is scaled to fit the stage. Husky: keys / WASD / joystick / tap-to-move.
 */
const W = 800, H = 560, R = 30, CATCH = 62, TIME = 35
type Rect = { x: number; y: number; w: number; h: number; kind: string }
const FURN: Rect[] = [
  { x: 30, y: 30, w: 230, h: 150, kind: 'bed' },
  { x: 560, y: 30, w: 210, h: 90, kind: 'sofa' },
  { x: 330, y: 250, w: 130, h: 80, kind: 'table' },
  { x: 700, y: 420, w: 60, h: 60, kind: 'plant' },
  { x: 40, y: 400, w: 70, h: 120, kind: 'shelf' },
]
// spots where the cat can tuck in; `cover` is drawn above her so she is half hidden
const HIDES = [
  { x: 145, y: 205, cover: 'bed' }, { x: 665, y: 145, cover: 'sofa' }, { x: 690, y: 500, cover: 'plant' }, { x: 230, y: 470, cover: 'blanket' },
]
const CUSHIONS = [{ x: 520, y: 220 }, { x: 260, y: 330 }, { x: 600, y: 360 }]
const TAUNTS = ['จับไม่ได้หรอก แบร่!', 'ทางนี้ค่าาา', 'เร็วอีกนิดสิบาส~', 'หนูอยู่นี่!', 'เหนื่อยยัง? 😝']

type V = { x: number; y: number }
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
const len = (x: number, y: number) => Math.hypot(x, y) || 1
function pushOut(p: V, r: number) {
  for (const f of FURN) {
    const cx = clamp(p.x, f.x, f.x + f.w), cy = clamp(p.y, f.y, f.y + f.h)
    const dx = p.x - cx, dy = p.y - cy, d = Math.hypot(dx, dy)
    if (d < r) {
      if (d === 0) { p.y = f.y + f.h + r; continue }
      p.x = cx + (dx / d) * r; p.y = cy + (dy / d) * r
    }
  }
  p.x = clamp(p.x, r, W - r); p.y = clamp(p.y, r + 10, H - r)
}
const freeSpot = (): V => {
  for (let i = 0; i < 50; i++) {
    const p = { x: 60 + Math.random() * (W - 120), y: 60 + Math.random() * (H - 120) }
    if (!FURN.some((f) => p.x > f.x - 40 && p.x < f.x + f.w + 40 && p.y > f.y - 40 && p.y < f.y + f.h + 40)) return p
  }
  return { x: W / 2, y: H - 60 }
}

type Hud = { left: number; hearts: number; boost: boolean }
type Res = { win: boolean; stars?: number; title: string; line?: string } | null

export function CatchKitty({ onExit, onWin }: GameProps) {
  const [round, setRound] = useState(0)
  return <CatchRound key={round} onExit={onExit} onWin={onWin} onReplay={() => setRound((r) => r + 1)} />
}

function CatchRound({ onExit, onWin, onReplay }: GameProps & { onReplay: () => void }) {
  const joy = useRef({ x: 0, y: 0 })
  const [hud, setHud] = useState<Hud>({ left: TIME, hearts: 0, boost: false })
  const [result, setResult] = useState<Res>(null)
  const [started, setStarted] = useState(false)
  return (
    <GameFrame title="ภารกิจจับแมวส้ม 🐾" art="opening-bedroom" onExit={onExit} onReplay={onReplay} result={result}
      hint="ใช้ปุ่มลูกศร / WASD / จอยสติ๊ก หรือแตะพื้นห้องเพื่อวิ่งไปจับแมวส้ม!"
      hud={<>
        <Pill className={hud.left <= 5 ? '!bg-[#FFD6DC] text-rose' : ''}><Timer size={14} className="mr-1 inline" />{hud.left} วิ</Pill>
        <Pill><Heart size={14} className="mr-1 inline" fill="#F5ADC4" color="#E8799F" />{hud.hearts}</Pill>
        {hud.boost && <Pill className="!bg-[#FFF3C4]"><Zap size={14} className="mr-1 inline" fill="#FFD75E" color="#E0A82E" />วิ่งเร็ว!</Pill>}
      </>}
      controls={<div className="flex items-end justify-between">
        <Joystick vec={joy} size={108} />
        <div className="glass-dark max-w-[46%] px-3 py-1.5 text-right text-[11px] leading-snug">แตะพื้นเพื่อวิ่งไปตรงนั้นก็ได้นะ</div>
      </div>}>
      <World joy={joy} started={started} onStart={() => setStarted(true)} onHud={setHud}
        onEnd={(win, hearts, left) => {
          if (win) {
            const stars = hearts >= 4 && left >= 10 ? 3 : hearts >= 2 || left >= 5 ? 2 : 1
            onWin(stars)
            setResult({ win: true, stars, title: 'จับแมวส้มได้แล้ว! ♡', line: `เก็บหัวใจได้ ${hearts} ดวง เหลือเวลา ${left} วิ` })
          } else setResult({ win: false, title: 'หมดเวลาแล้ว~', line: 'แมวส้มหนีเก่งจัง ลองอีกทีนะ' })
        }} />
    </GameFrame>
  )
}

function World({ joy, started, onStart, onHud, onEnd }: {
  joy: { current: V }; started: boolean; onStart: () => void; onHud: (h: Hud) => void; onEnd: (win: boolean, hearts: number, left: number) => void
}) {
  const [box, size] = useSize<HTMLDivElement>()
  const keys = useKeys()
  const [, setTick] = useState(0)
  const [phase, setPhase] = useState<'play' | 'hug' | 'over'>('play')
  const s = size.w && size.h ? Math.min(size.w / W, size.h / H) : 1
  const ox = (size.w - W * s) / 2, oy = (size.h - H * s) / 2

  const g = useRef({
    dog: { x: 400, y: 470 } as V, dv: { x: 0, y: 0 } as V, knock: { x: 0, y: 0 } as V, target: null as V | null,
    cat: { x: 420, y: 160 } as V, cv: { x: 0, y: 0 } as V, wander: Math.random() * 6.28,
    hide: -1, hideT: 0, hideCool: 3, jumpT: 0, bumpT: 0,
    hearts: Array.from({ length: 6 }, freeSpot) as (V | null)[], got: 0,
    boost: freeSpot() as V | null, boostT: 0, boostRespawn: 0,
    yarn: { x: 200, y: 300, vx: 150, vy: 110 }, vac: { x: 520, y: 460, dir: 1 },
    taunt: '', tauntT: 2.5, catFace: 'excited' as Expr,
  })
  const { left } = useCountdown(TIME, started && phase === 'play', () => { if (g.current && phase === 'play') { setPhase('over'); sfx.soft(); onEnd(false, g.current.got, 0) } })
  const leftRef = useRef(left)
  leftRef.current = left
  useEffect(() => { onHud({ left, hearts: g.current.got, boost: g.current.boostT > 0 }) }, [left, onHud])
  const toScreen = (p: V) => {
    const r = box.current?.getBoundingClientRect()
    return [(r?.left ?? 0) + ox + p.x * s, (r?.top ?? 0) + oy + p.y * s] as const
  }

  useLoop((dt) => {
    const G = g.current
    if (phase === 'hug') { setTick((t) => t + 1); return }
    // ---- husky input
    let ix = joy.current.x, iy = joy.current.y
    const k = keys.current
    if (k.has('left')) ix -= 1; if (k.has('right')) ix += 1; if (k.has('up')) iy -= 1; if (k.has('down')) iy += 1
    if (ix || iy) G.target = null
    else if (G.target) {
      const dx = G.target.x - G.dog.x, dy = G.target.y - G.dog.y, d = Math.hypot(dx, dy)
      if (d < 10) G.target = null; else { ix = dx / d; iy = dy / d }
    }
    const m = Math.hypot(ix, iy); if (m > 1) { ix /= m; iy /= m }
    const sp = G.boostT > 0 ? 335 : 240
    G.dv.x += (ix * sp - G.dv.x) * Math.min(1, dt * 10); G.dv.y += (iy * sp - G.dv.y) * Math.min(1, dt * 10)
    G.dog.x += (G.dv.x + G.knock.x) * dt; G.dog.y += (G.dv.y + G.knock.y) * dt
    G.knock.x *= 1 - Math.min(1, dt * 5); G.knock.y *= 1 - Math.min(1, dt * 5)
    pushOut(G.dog, R)
    G.boostT = Math.max(0, G.boostT - dt); G.bumpT = Math.max(0, G.bumpT - dt)
    // ---- cat AI: flee + wander + walls, sometimes hide, hop on cushions
    const dx = G.cat.x - G.dog.x, dy = G.cat.y - G.dog.y, dist = len(dx, dy)
    G.hideCool -= dt
    if (G.hide >= 0) {
      const h = HIDES[G.hide]
      G.cat.x += (h.x - G.cat.x) * Math.min(1, dt * 6); G.cat.y += (h.y - G.cat.y) * Math.min(1, dt * 6)
      G.hideT -= dt
      if (G.hideT <= 0 || dist < 130) { G.hide = -1; G.hideCool = 4 + Math.random() * 3; G.cv = { x: (dx / dist) * 200, y: (dy / dist) * 200 } }
      G.cv.x = 0; G.cv.y = 0
    } else {
      G.wander += (Math.random() - 0.5) * dt * 4
      let ax = Math.cos(G.wander) * 60, ay = Math.sin(G.wander) * 60
      if (dist < 280) { const f = (280 - dist) / 280; ax += (dx / dist) * 520 * f; ay += (dy / dist) * 520 * f }
      const wall = 90
      if (G.cat.x < wall) ax += (wall - G.cat.x) * 6; if (G.cat.x > W - wall) ax -= (G.cat.x - (W - wall)) * 6
      if (G.cat.y < wall) ay += (wall - G.cat.y) * 6; if (G.cat.y > H - wall) ay -= (G.cat.y - (H - wall)) * 6
      // cornered? dash sideways
      if (dist < 110 && (G.cat.x < 70 || G.cat.x > W - 70 || G.cat.y < 70 || G.cat.y > H - 70)) { ax += -dy * 4; ay += dx * 4 }
      G.cv.x += ax * dt; G.cv.y += ay * dt
      const cs = len(G.cv.x, G.cv.y), max = (G.jumpT > 0 ? 265 : 200) * (dist < 200 ? 1 : 0.55)
      if (cs > max) { G.cv.x = (G.cv.x / cs) * max; G.cv.y = (G.cv.y / cs) * max }
      G.cat.x += G.cv.x * dt; G.cat.y += G.cv.y * dt
      pushOut(G.cat, R)
      if (G.hideCool <= 0 && dist > 230 && Math.random() < dt * 0.8) {
        let best = 0, bd = -1
        HIDES.forEach((h, i) => { const d = len(h.x - G.dog.x, h.y - G.dog.y); if (d > bd) { bd = d; best = i } })
        G.hide = best; G.hideT = 2.2 + Math.random() * 1.5; sfx.whoosh()
      }
      if (G.jumpT <= 0) for (const c of CUSHIONS) if (Math.hypot(c.x - G.cat.x, c.y - G.cat.y) < 34) { G.jumpT = 0.9; sfx.pop() }
    }
    G.jumpT = Math.max(0, G.jumpT - dt)
    // ---- taunts
    G.tauntT -= dt
    if (G.tauntT <= 0) { G.taunt = G.taunt ? '' : TAUNTS[Math.floor(Math.random() * TAUNTS.length)]; G.tauntT = G.taunt ? 1.6 : 2.5 + Math.random() * 2; if (G.taunt) sfx.meow() }
    G.catFace = G.hide >= 0 ? 'laugh' : dist < 160 ? 'surprised' : G.jumpT > 0 ? 'excited' : 'happy'
    // ---- collectibles
    G.hearts.forEach((h, i) => {
      if (h && Math.hypot(h.x - G.dog.x, h.y - G.dog.y) < 40) {
        G.hearts[i] = null; G.got++; sfx.pop(); buzz(10); fx.burst(...toScreen(h), 'heart', 10)
        setTimeout(() => { if (g.current.hearts[i] === null) g.current.hearts[i] = freeSpot() }, 6000)
        onHud({ left: leftRef.current, hearts: G.got, boost: G.boostT > 0 })
      }
    })
    if (G.boost && Math.hypot(G.boost.x - G.dog.x, G.boost.y - G.dog.y) < 42) {
      fx.burst(...toScreen(G.boost), 'star', 12, ['#FFD75E', '#fff']); G.boost = null; G.boostT = 4; G.boostRespawn = 9; sfx.sparkle(); buzz(20)
      onHud({ left: leftRef.current, hearts: G.got, boost: true })
    }
    if (!G.boost) { G.boostRespawn -= dt; if (G.boostRespawn <= 0) G.boost = freeSpot() }
    if (G.boostT > 0 && G.boostT < dt * 1.5) onHud({ left: leftRef.current, hearts: G.got, boost: false })
    // ---- moving obstacles: bouncing yarn ball and a robot vacuum
    const y = G.yarn
    y.x += y.vx * dt; y.y += y.vy * dt
    if (y.x < 20 || y.x > W - 20) y.vx *= -1
    if (y.y < 30 || y.y > H - 20) y.vy *= -1
    for (const f of FURN) if (y.x > f.x - 14 && y.x < f.x + f.w + 14 && y.y > f.y - 14 && y.y < f.y + f.h + 14) {
      const fromX = Math.min(Math.abs(y.x - f.x), Math.abs(y.x - f.x - f.w)), fromY = Math.min(Math.abs(y.y - f.y), Math.abs(y.y - f.y - f.h))
      if (fromX < fromY) y.vx *= -1; else y.vy *= -1
      y.x += y.vx * dt * 2; y.y += y.vy * dt * 2
    }
    const v = G.vac
    v.x += v.dir * 90 * dt; if (v.x > 640 || v.x < 160) v.dir *= -1
    for (const o of [{ x: y.x, y: y.y, r: 18 }, { x: v.x, y: v.y, r: 30 }]) {
      const ddx = G.dog.x - o.x, ddy = G.dog.y - o.y, d = len(ddx, ddy)
      if (d < R + o.r && G.bumpT <= 0) { G.knock = { x: (ddx / d) * 380, y: (ddy / d) * 380 }; G.bumpT = 0.8; sfx.soft(); buzz(25) }
    }
    // ---- catch!
    if (Math.hypot(G.cat.x - G.dog.x, G.cat.y - G.dog.y) < CATCH) {
      setPhase('hug'); G.taunt = 'จับหนูได้แล้ว ก็ต้องกอดหนูด้วยนะ!'; G.hide = -1
      const mx = clamp((G.cat.x + G.dog.x) / 2, 90, W - 90), my = clamp((G.cat.y + G.dog.y) / 2, 110, H - 40)
      G.cat = { x: mx - 34, y: my }; G.dog = { x: mx + 34, y: my }
      sfx.meow(); setTimeout(() => sfx.win(), 300); buzz([30, 40, 80])
      const [sx, sy] = toScreen({ x: mx, y: my - 60 })
      fx.burst(sx, sy, 'heart', 34); setTimeout(() => fx.rise(sx, sy, 10), 600)
      const got = G.got, lf = leftRef.current
      setTimeout(() => { setPhase('over'); onEnd(true, got, lf) }, 2600)
    }
    setTick((t) => t + 1)
  }, started && phase !== 'over')

  const G = g.current
  const tap = (e: React.PointerEvent) => {
    if (!started || phase !== 'play') return
    const r = box.current!.getBoundingClientRect()
    G.target = { x: clamp((e.clientX - r.left - ox) / s, R, W - R), y: clamp((e.clientY - r.top - oy) / s, R, H - R) }
    fx.burst(e.clientX, e.clientY, 'spark', 5, ['#fff', '#FFD0DE'])
  }
  const hugging = phase === 'hug' || phase === 'over'
  const dogPose: Pose = hugging ? 'hug' : len(G.dv.x, G.dv.y) > 160 ? 'run' : len(G.dv.x, G.dv.y) > 25 ? 'walk' : 'idle'
  const catPose: Pose = hugging ? 'hug' : G.hide >= 0 ? 'hide' : G.jumpT > 0 ? 'jump' : len(G.cv.x, G.cv.y) > 120 ? 'run' : len(G.cv.x, G.cv.y) > 20 ? 'walk' : 'idle'
  const CS = 92
  const actor = (p: V, z: number, node: React.ReactNode) => (
    <div className="absolute" style={{ left: p.x - CS / 2, top: p.y - CS * 0.78, width: CS, height: CS, zIndex: Math.round(p.y) + z }}>{node}</div>
  )
  const coverAt = G.hide >= 0 ? HIDES[G.hide] : null

  return (
    <div ref={box} className="absolute inset-0 touch-none overflow-hidden" onPointerDown={tap}>
      <div className="absolute origin-top-left" style={{ left: ox, top: oy, width: W, height: H, transform: `scale(${s})` }}>
        {/* floor */}
        <div className="absolute inset-0 overflow-hidden rounded-[36px] border-[6px] border-white/90 shadow-[0_18px_50px_rgba(60,20,70,.35)]"
          style={{ background: 'repeating-linear-gradient(90deg,#F3D4C4 0 78px,#EDC8B6 78px 80px)' }}>
          <div className="absolute left-[24%] top-[44%] h-[46%] w-[52%] rounded-[50%] bg-[#F9C5D5] opacity-90 shadow-inner" />
          <div className="absolute left-[28%] top-[49%] h-[36%] w-[44%] rounded-[50%] border-[6px] border-dashed border-white/70" />
          <div className="absolute inset-x-0 top-0 h-6 bg-[#C99A8A]/60" />
        </div>
        {/* furniture */}
        {FURN.map((f) => <Furniture key={f.kind} f={f} />)}
        {CUSHIONS.map((c, i) => <div key={i} className="absolute rounded-[40%] border-4 border-white shadow" style={{ left: c.x - 30, top: c.y - 22, width: 60, height: 44, background: ['#DCCCF4', '#B9D9F5', '#FFC6A8'][i], zIndex: 1 }} />)}
        {/* collectibles */}
        {G.hearts.map((h, i) => h && <motion.div key={i} className="absolute text-[30px]" style={{ left: h.x - 16, top: h.y - 20, zIndex: 2 }} animate={{ y: [0, -6, 0], scale: [1, 1.12, 1] }} transition={{ repeat: Infinity, duration: 1.2 }}>💗</motion.div>)}
        {G.boost && <motion.div className="absolute grid h-11 w-11 place-items-center rounded-full border-[3px] border-white bg-gradient-to-b from-[#FFF3C4] to-[#FFC24B] text-xl shadow-[0_0_20px_#FFD75E]"
          style={{ left: G.boost.x - 22, top: G.boost.y - 22, zIndex: 2 }} animate={{ rotate: [0, 12, -12, 0] }} transition={{ repeat: Infinity, duration: 1 }}>⚡</motion.div>}
        {/* obstacles */}
        <div className="absolute" style={{ left: G.yarn.x - 18, top: G.yarn.y - 18, zIndex: Math.round(G.yarn.y) }}>
          <div className="h-9 w-9 rounded-full border-[3px] border-white" style={{ background: 'repeating-linear-gradient(45deg,#F79BB9 0 5px,#E8799F 5px 9px)', transform: `rotate(${G.yarn.x * 3}deg)` }} />
        </div>
        <div className="absolute" style={{ left: G.vac.x - 32, top: G.vac.y - 24, zIndex: Math.round(G.vac.y) }}>
          <div className="relative h-12 w-16 rounded-[50%] border-[3px] border-white bg-gradient-to-b from-[#E9EEF7] to-[#AEB7CD] shadow-md">
            <div className="absolute left-1/2 top-1.5 h-3 w-3 -translate-x-1/2 animate-pulse rounded-full bg-[#7CE0A0]" />
            <div className="absolute -bottom-1 left-1 right-1 h-2 rounded-full bg-[#77534B]/30" />
          </div>
        </div>
        {/* tap target marker */}
        {G.target && <div className="absolute h-6 w-6 rounded-full border-[3px] border-white/90" style={{ left: G.target.x - 12, top: G.target.y - 12, zIndex: 1 }} />}
        {/* characters */}
        {actor(G.cat, 0, <Critter species="cat" size={CS} pose={catPose} expr={hugging ? 'love' : G.catFace} facing={G.cv.x < -10 ? -1 : 1} wag={hugging} />)}
        {actor(G.dog, 0, <div className={G.boostT > 0 ? 'drop-shadow-[0_0_14px_#FFD75E]' : ''}><Critter species="husky" size={CS} pose={dogPose} expr={hugging ? 'love' : G.bumpT > 0.4 ? 'surprised' : G.boostT > 0 ? 'excited' : 'happy'} facing={G.dv.x < -10 ? -1 : 1} wag look={clamp((G.cat.x - G.dog.x) / 200, -1, 1)} /></div>)}
        {/* cover drawn over the hiding cat */}
        {coverAt && <HideCover at={coverAt} />}
        {/* speech */}
        <AnimatePresence>
          {G.taunt && <motion.div key={G.taunt} initial={{ opacity: 0, y: 6, scale: 0.8 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }}
            className="absolute whitespace-nowrap rounded-2xl border-[3px] border-white bg-[#FFFDF8] px-3 py-1 text-[15px] font-bold text-choco shadow-md"
            style={{ left: clamp(G.cat.x - 90, 6, W - 260), top: Math.max(4, G.cat.y - CS - 34), zIndex: 999 }}>{G.taunt}</motion.div>}
        </AnimatePresence>
      </div>
      {!started && (
        <div className="absolute inset-0 z-[1000] grid place-items-center bg-[rgba(60,35,80,.25)]">
          <motion.div initial={{ scale: 0.8 }} animate={{ scale: 1 }} className="glass flex flex-col items-center gap-2 p-5 text-center">
            <div className="flex items-end"><Critter species="cat" expr="laugh" pose="wave" size={90} /><Critter species="husky" expr="excited" size={90} /></div>
            <div className="title-font text-xl font-bold text-rose">แมวส้มวิ่งหนีไปทั่วห้อง!</div>
            <div className="text-sm">จับให้ได้ภายใน {TIME} วินาทีนะ</div>
            <button className="btn text-lg" onPointerDown={(e) => e.stopPropagation()} onClick={() => { sfx.pop(); onStart() }}>เริ่มเลย! ▶</button>
          </motion.div>
        </div>
      )}
    </div>
  )
}

function Furniture({ f }: { f: Rect }) {
  const base = 'absolute border-[4px] border-white shadow-[0_8px_0_rgba(119,83,75,.18)]'
  const st = { left: f.x, top: f.y, width: f.w, height: f.h, zIndex: Math.round(f.y + f.h) }
  switch (f.kind) {
    case 'bed': return <div className={`${base} rounded-[26px] bg-[#F7D7E4]`} style={st}>
      <div className="absolute left-3 top-3 h-12 w-20 rounded-2xl bg-white/90" /><div className="absolute right-3 top-3 h-12 w-20 rounded-2xl bg-[#FFE1EA]" />
      <div className="absolute inset-x-2 bottom-2 h-[52%] rounded-[20px]" style={{ background: 'repeating-linear-gradient(45deg,#F5ADC4 0 12px,#FBC9D8 12px 24px)' }} />
    </div>
    case 'sofa': return <div className={`${base} rounded-[28px] bg-[#CDB9EE]`} style={st}>
      <div className="absolute inset-x-3 top-2 h-8 rounded-2xl bg-[#DCCCF4]" /><div className="absolute bottom-2 left-4 h-9 w-16 rounded-xl bg-[#FFC6A8]" /><div className="absolute bottom-2 right-4 h-9 w-16 rounded-xl bg-[#B9D9F5]" />
    </div>
    case 'table': return <div className={`${base} rounded-[50%] bg-[#E9C3AC]`} style={st}><div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-2xl">☕🍰</div></div>
    case 'plant': return <div className="absolute grid place-items-center" style={st}><div className="h-full w-full rounded-full border-4 border-white bg-[#9CCB93] shadow-md" /><div className="absolute text-3xl">🪴</div></div>
    default: return <div className={`${base} rounded-2xl bg-[#C99A8A]`} style={st}>
      {[0, 1, 2].map((i) => <div key={i} className="mx-2 mt-2 flex h-7 gap-1 rounded bg-[#E9C3AC] p-1">{['#F5ADC4', '#B9D9F5', '#FFC6A8'].map((c) => <span key={c} className="w-3 rounded-sm" style={{ background: c }} />)}</div>)}
    </div>
  }
}

function HideCover({ at }: { at: (typeof HIDES)[number] }) {
  const z = { zIndex: Math.round(at.y) + 5 }
  if (at.cover === 'plant') return <div className="pointer-events-none absolute text-[64px]" style={{ left: at.x - 34, top: at.y - 56, ...z }}>🌿</div>
  if (at.cover === 'blanket') return <div className="pointer-events-none absolute h-14 w-28 rounded-t-[60%] border-4 border-white" style={{ left: at.x - 56, top: at.y - 34, background: 'repeating-linear-gradient(45deg,#DCCCF4 0 10px,#EBDDFB 10px 20px)', ...z }} />
  return <div className="pointer-events-none absolute h-10 w-28 rounded-[40%] border-4 border-white" style={{ left: at.x - 56, top: at.y - 22, background: at.cover === 'bed' ? '#FBC9D8' : '#DCCCF4', ...z }} />
}
