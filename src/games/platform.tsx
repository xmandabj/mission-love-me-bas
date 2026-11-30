import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { fx } from '../fx'
import { GameFrame, HoldPad, Pill, hit, near, useKeys, useLoop, useSize, type GameProps } from '../gamekit'
import { Critter, type Expr, type Species } from '../rig'
import { sfx } from '../sound'
import { buzz } from '../state'
import { asset } from '../ui'

/**
 * HEART COLLECTOR — side-scrolling platformer.
 * Logical world is 1700×400 units; the stage scales it to fit the screen height.
 */
const W = 1700, H = 400, GROUND = 360
const PW = 34, PH = 42, SPR = 58
const GRAV = 1700, JUMP_V = -600, MAX_VX = 230, ACC = 1500, FRICTION = 1800
const COYOTE = 0.1, BUFFER = 0.12

type Rect = { x: number; y: number; w: number; h: number }
const GROUNDS: Rect[] = [{ x: 0, y: GROUND, w: 430, h: 60 }, { x: 510, y: GROUND, w: 380, h: 60 }, { x: 990, y: GROUND, w: 300, h: 60 }, { x: 1400, y: GROUND, w: 300, h: 60 }]
const STATIC: Rect[] = [
  { x: 170, y: 270, w: 110, h: 16 }, { x: 330, y: 200, w: 90, h: 16 }, { x: 600, y: 270, w: 100, h: 16 },
  { x: 760, y: 200, w: 100, h: 16 }, { x: 1080, y: 250, w: 110, h: 16 }, { x: 1230, y: 180, w: 90, h: 16 }, { x: 1480, y: 260, w: 90, h: 16 },
]
// moving platforms bridge two gaps: [baseX, baseY, w, axisX amplitude, axisY amplitude, speed]
const MOVERS = [{ bx: 440, by: 300, w: 80, ax: 20, ay: 0, sp: 1.4 }, { bx: 1300, by: 290, w: 90, ax: 0, ay: 50, sp: 1.2 }]
const HEARTS = [
  { x: 220, y: 235, m: 'ใส่ใจกัน' }, { x: 375, y: 165, m: 'ชวนนัดเจอ' }, { x: 650, y: 235, m: 'รับฟังกัน' }, { x: 810, y: 165, m: 'บอกกันเมื่อไม่ว่าง' },
  { x: 945, y: 250, m: 'เข้าใจความรู้สึก' }, { x: 1135, y: 215, m: 'ให้พื้นที่กัน' }, { x: 1275, y: 145, m: 'ใจเย็นต่อกัน' }, { x: 1525, y: 225, m: 'มองเห็นความพยายาม' },
]
const CHECKPOINTS = [540, 1010]
type Obs = { kind: 'rain' | 'bubble' | 'think' | 'pillow'; bx: number; by: number; ax: number; ay: number; sp: number; w: number; h: number }
const OBSTACLES: Obs[] = [
  { kind: 'rain', bx: 300, by: 110, ax: 60, ay: 0, sp: 0.8, w: 70, h: 40 },
  { kind: 'bubble', bx: 700, by: 300, ax: 0, ay: 40, sp: 1.6, w: 30, h: 30 },
  { kind: 'think', bx: 870, by: 140, ax: 30, ay: 10, sp: 1, w: 70, h: 44 },
  { kind: 'pillow', bx: 1130, by: GROUND - 26, ax: 90, ay: 0, sp: 0.9, w: 46, h: 26 },
  { kind: 'rain', bx: 1240, by: 90, ax: 50, ay: 0, sp: 1.1, w: 70, h: 40 },
  { kind: 'bubble', bx: 1450, by: 300, ax: 0, ay: 50, sp: 1.3, w: 30, h: 30 },
]
const GOAL_X = 1620

const moverRect = (m: (typeof MOVERS)[number], t: number): Rect => ({ x: m.bx + Math.sin(t * m.sp) * m.ax, y: m.by + Math.sin(t * m.sp) * m.ay, w: m.w, h: 16 })
const obsRect = (o: Obs, t: number): Rect => ({ x: o.bx + Math.sin(t * o.sp) * o.ax, y: o.by + Math.cos(t * o.sp * 1.3) * o.ay, w: o.w, h: o.h })

export function HeartCollector({ onExit, onWin }: GameProps) {
  const [key, setKey] = useState(0)
  const [who, setWho] = useState<Species | null>(null)
  return <Level key={key} who={who} setWho={setWho} onExit={onExit} onWin={onWin} replay={() => setKey((k) => k + 1)} />
}

function Level({ who, setWho, onExit, onWin, replay }: GameProps & { who: Species | null; setWho: (s: Species) => void; replay: () => void }) {
  const [stageRef, size] = useSize<HTMLDivElement>()
  const keys = useKeys()
  const touch = useRef({ left: false, right: false, jump: false })
  const p = useRef({ x: 40, y: GROUND - PH, vx: 0, vy: 0, ground: false, coyote: 0, buffer: 0, face: 1 as 1 | -1, jumpHeld: false, hurt: 0, inv: 0, onMover: -1 })
  const time = useRef(0)
  const [, setF] = useState(0)
  const [got, setGot] = useState<number[]>([])
  const [cp, setCp] = useState(0)
  const [msg, setMsg] = useState<{ id: number; t: string } | null>(null)
  const [done, setDone] = useState(false)
  const [result, setResult] = useState<null | { stars: number; n: number }>(null)
  const gotRef = useRef<number[]>([])
  const cpRef = useRef(0)
  const coarse = typeof window !== 'undefined' && (window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 880)

  const respawn = () => {
    const x = cpRef.current ? CHECKPOINTS[cpRef.current - 1] : 40
    Object.assign(p.current, { x, y: GROUND - PH - 20, vx: 0, vy: 0, hurt: 0.6, inv: 1 })
    sfx.soft(); buzz(30)
  }

  useLoop((dt) => {
    time.current += dt
    const t = time.current, P = p.current, k = keys.current, tc = touch.current
    if (done) { setF((f) => f + 1); return }
    const left = k.has('left') || tc.left, right = k.has('right') || tc.right
    const jumpDown = k.has('jump') || k.has('up') || tc.jump
    // horizontal
    if (P.hurt <= 0) {
      if (left && !right) { P.vx = Math.max(-MAX_VX, P.vx - ACC * dt); P.face = -1 }
      else if (right && !left) { P.vx = Math.min(MAX_VX, P.vx + ACC * dt); P.face = 1 }
      else { const f = FRICTION * dt; P.vx = Math.abs(P.vx) <= f ? 0 : P.vx - Math.sign(P.vx) * f }
    }
    P.hurt = Math.max(0, P.hurt - dt); P.inv = Math.max(0, P.inv - dt)
    // jump: buffer + coyote, variable height when released early
    if (jumpDown && !P.jumpHeld) P.buffer = BUFFER
    P.buffer = Math.max(0, P.buffer - dt)
    P.coyote = P.ground ? COYOTE : Math.max(0, P.coyote - dt)
    if (P.buffer > 0 && P.coyote > 0) { P.vy = JUMP_V; P.buffer = 0; P.coyote = 0; P.ground = false; sfx.pop() }
    if (!jumpDown && P.jumpHeld && P.vy < -200) P.vy *= 0.5
    P.jumpHeld = jumpDown
    P.vy = Math.min(900, P.vy + GRAV * dt)

    const solids: Rect[] = [...GROUNDS, ...STATIC, ...MOVERS.map((m) => moverRect(m, t))]
    // ride moving platform
    if (P.onMover >= 0 && P.ground) {
      const m = MOVERS[P.onMover], a = moverRect(m, t - dt), b = moverRect(m, t)
      P.x += b.x - a.x; P.y += b.y - a.y
    }
    // resolve X
    P.x += P.vx * dt
    P.x = Math.max(0, Math.min(W - PW, P.x))
    for (const s of solids) if (hit({ x: P.x, y: P.y, w: PW, h: PH }, s)) { if (P.vx > 0) P.x = s.x - PW; else if (P.vx < 0) P.x = s.x + s.w; P.vx = 0 }
    // resolve Y
    P.y += P.vy * dt
    P.ground = false; P.onMover = -1
    solids.forEach((s, i) => {
      if (!hit({ x: P.x, y: P.y, w: PW, h: PH }, s)) return
      if (P.vy > 0) { P.y = s.y - PH; P.vy = 0; P.ground = true; if (i >= GROUNDS.length + STATIC.length) P.onMover = i - GROUNDS.length - STATIC.length }
      else if (P.vy < 0) { P.y = s.y + s.h; P.vy = 30; sfx.tick() }
    })
    if (P.y > H + 60) respawn()

    // hearts
    HEARTS.forEach((h, i) => {
      if (gotRef.current.includes(i)) return
      if (near(P.x + PW / 2, P.y + PH / 2, h.x, h.y, 30)) {
        gotRef.current = [...gotRef.current, i]; setGot(gotRef.current)
        setMsg({ id: Date.now(), t: h.m }); sfx.sparkle(); buzz(15)
        const r = stageRef.current?.getBoundingClientRect()
        if (r) fx.burst(r.left + r.width / 2, r.top + r.height / 2, 'heart', 12)
      }
    })
    // checkpoints
    CHECKPOINTS.forEach((cx, i) => { if (cpRef.current < i + 1 && P.x > cx) { cpRef.current = i + 1; setCp(i + 1); sfx.good() } })
    // obstacles: gentle knockback, never a game over
    if (P.inv <= 0) for (const o of OBSTACLES) {
      const r = obsRect(o, t)
      if (hit({ x: P.x + 4, y: P.y + 4, w: PW - 8, h: PH - 8 }, r)) {
        const dir = P.x + PW / 2 < r.x + r.w / 2 ? -1 : 1
        P.vx = dir * 260; P.vy = -280; P.hurt = 0.5; P.inv = 1.1; sfx.soft(); buzz(25); break
      }
    }
    // goal
    if (P.x > GOAL_X - 60 && P.ground && !done) {
      setDone(true); P.vx = 0; sfx.win()
      const n = gotRef.current.length, stars = n === 8 ? 3 : n >= 5 ? 2 : 1
      setTimeout(() => { setResult({ stars, n }); onWin(stars) }, 1500)
    }
    setF((f) => f + 1)
  }, !!who)

  useEffect(() => { if (!msg) return; const tm = setTimeout(() => setMsg(null), 1700); return () => clearTimeout(tm) }, [msg])

  const sc = size.h ? size.h / H : 1
  const viewW = size.w / sc
  const P = p.current, t = time.current
  const cam = Math.max(0, Math.min(W - viewW, P.x + PW / 2 - viewW / 2))
  const other: Species = who === 'cat' ? 'husky' : 'cat'
  const moving = Math.abs(P.vx) > 20
  const pose = done ? 'hug' : !P.ground ? 'jump' : moving ? (Math.abs(P.vx) > 160 ? 'run' : 'walk') : 'idle'
  const expr: Expr = done ? 'love' : P.hurt > 0 ? 'cry' : !P.ground ? 'excited' : 'happy'
  const u = (v: number) => v * sc

  return (
    <GameFrame title="Heart Collector ♡" art="character-introduction" onExit={onExit} onReplay={replay}
      hint={coarse ? 'ปุ่มซ้าย/ขวาเดิน ปุ่มหัวใจกระโดด เก็บหัวใจให้ครบนะ!' : '← → เดิน · Space/↑ กระโดด (กดค้างกระโดดสูง)'}
      hud={who && <>
        <Pill>💗 {got.length}/8</Pill>
        <Pill className="flex items-center gap-1.5">🏁<span className="relative block h-2 w-20 overflow-hidden rounded-full bg-[#f3e2d6]"><span className="absolute inset-y-0 left-0 rounded-full bg-pinkd" style={{ width: `${Math.min(100, (P.x / GOAL_X) * 100)}%` }} /></span></Pill>
        <Pill>🚩 {cp}/2</Pill>
      </>}
      result={result && { win: true, stars: result.stars, title: 'เจอกันแล้ว! ♡', line: `เก็บหัวใจได้ ${result.n}/8 ดวง`, extra: <div className="flex"><Critter species="cat" expr="love" pose="hug" size={90} /><Critter species="husky" expr="love" pose="hug" size={90} facing={-1} /></div> }}
      controls={who && coarse && !done && (
        <div className="flex items-end justify-between">
          <div className="flex gap-3">
            <HoldPad label="เดินซ้าย" onDown={() => { touch.current.left = true }} onUp={() => { touch.current.left = false }}>◀</HoldPad>
            <HoldPad label="เดินขวา" onDown={() => { touch.current.right = true }} onUp={() => { touch.current.right = false }}>▶</HoldPad>
          </div>
          <HoldPad label="กระโดด" className="!h-20 !w-20" onDown={() => { touch.current.jump = true }} onUp={() => { touch.current.jump = false }}>💗</HoldPad>
        </div>
      )}>
      <div ref={stageRef} className="absolute inset-0 overflow-hidden bg-gradient-to-b from-[#BFD8F6] via-[#F5D3E6] to-[#FFE6EE]">
        {/* far parallax: blurred illustration + drifting clouds */}
        <div className="absolute inset-y-0 -left-[10%] w-[140%] opacity-60" style={{ backgroundImage: `url(${asset('level-06-bridge')})`, backgroundSize: 'cover', backgroundPosition: 'center', filter: 'blur(6px) saturate(1.2)', transform: `translateX(${-u(cam) * 0.08}px)` }} />
        <div className="absolute inset-0" style={{ transform: `translateX(${-u(cam) * 0.2}px)` }}>
          {[80, 420, 760, 1100, 1440].map((x, i) => (
            <div key={x} className="absolute rounded-full bg-white/80 blur-[1px]" style={{ left: u(x + Math.sin(t * 0.2 + i) * 20), top: u(40 + (i % 2) * 40), width: u(110), height: u(34), boxShadow: `${u(30)}px ${u(-12)}px 0 ${u(4)}px rgba(255,255,255,.8)` }} />
          ))}
        </div>
        {/* mid parallax: soft hills with blossom trees */}
        <svg className="absolute bottom-0 left-0" style={{ width: u(W * 0.6 + viewW), height: u(H), transform: `translateX(${-u(cam) * 0.45}px)` }} viewBox={`0 0 ${W * 0.6 + viewW} ${H}`} preserveAspectRatio="none" aria-hidden>
          <path d={`M0 ${H} V260 ${Array.from({ length: 14 }, (_, i) => `Q${i * 160 + 80} ${210 + (i % 3) * 25} ${i * 160 + 160} 260`).join(' ')} V${H}Z`} fill="#C9E7C0" opacity=".85" />
          {Array.from({ length: 9 }, (_, i) => (
            <g key={i} transform={`translate(${i * 260 + 90} 250)`}>
              <rect x="-5" y="-10" width="10" height="40" fill="#9A6B5B" /><circle cy="-26" r="30" fill="#F9C5D5" /><circle cx="-20" cy="-12" r="20" fill="#F7B8CB" /><circle cx="22" cy="-14" r="22" fill="#FBD3DF" />
            </g>
          ))}
        </svg>

        {/* world */}
        <div className="absolute left-0 top-0" style={{ width: u(W), height: u(H), transform: `translateX(${-u(cam)}px)` }}>
          {GROUNDS.map((g, i) => (
            <div key={i} className="absolute overflow-hidden rounded-t-[14px] border-t-4 border-[#8FD0A6]" style={{ left: u(g.x), top: u(g.y), width: u(g.w), height: u(g.h + 40), background: 'linear-gradient(#B9E4A8 0 18%, #C99A7A 18%)' }}>
              <div className="absolute inset-x-0 top-0 flex justify-around text-[10px]" style={{ fontSize: u(14) }}>{['🌸', '🌷', '🌼', '🌸', '🌷'].map((c, j) => <span key={j} className="a-float" style={{ animationDelay: `${j * 0.4}s` }}>{c}</span>)}</div>
            </div>
          ))}
          {[...STATIC, ...MOVERS.map((m) => moverRect(m, t))].map((s, i) => (
            <div key={i} className="absolute rounded-[10px] border-2 border-white shadow-[0_6px_0_rgba(119,83,75,.25)]" style={{ left: u(s.x), top: u(s.y), width: u(s.w), height: u(s.h), background: i >= STATIC.length ? 'linear-gradient(#E3D0FF,#BFA4EE)' : 'linear-gradient(#FFE3EC,#E9B6C8)' }}>
              <div className="absolute -top-[40%] inset-x-0 flex justify-around" style={{ fontSize: u(12) }}><span>🌸</span><span>🌷</span><span>🌸</span></div>
            </div>
          ))}
          {CHECKPOINTS.map((cx, i) => (
            <div key={cx} className="absolute" style={{ left: u(cx), top: u(GROUND - 70), width: u(30), height: u(70) }}>
              <div className="absolute bottom-0 left-0 w-[4px] rounded bg-[#8B6A7E]" style={{ height: '100%' }} />
              <motion.div className="absolute left-[4px] top-0 origin-left rounded-r-md" style={{ width: u(26), height: u(18), background: cp > i ? '#F0608F' : '#d8cfd6' }} animate={{ skewY: [0, 6, 0] }} transition={{ repeat: Infinity, duration: 1.2 }} />
            </div>
          ))}
          {HEARTS.map((h, i) => !got.includes(i) && (
            <svg key={i} viewBox="-14 -14 28 28" className="a-pulse absolute" style={{ left: u(h.x - 14), top: u(h.y - 14 + Math.sin(t * 2 + i) * 4), width: u(28), height: u(28), filter: 'drop-shadow(0 0 6px #ff8fb1)' }}>
              <path d="M0 9 C-16 -3 -8 -14 0 -6 C8 -14 16 -3 0 9Z" fill="#FF8FB1" stroke="#fff" strokeWidth="2" />
            </svg>
          ))}
          {OBSTACLES.map((o, i) => { const r = obsRect(o, t); return (
            <div key={i} className="absolute" style={{ left: u(r.x), top: u(r.y), width: u(r.w), height: u(r.h) }}>
              {o.kind === 'rain' && <><div className="absolute inset-0 rounded-full bg-[#9AA3BE] shadow-[inset_0_-6px_0_rgba(0,0,0,.08)]" /><div className="absolute left-[20%] top-[-30%] h-[70%] w-[45%] rounded-full bg-[#9AA3BE]" />
                <div className="absolute inset-x-0 top-full flex justify-around">{[0, 1, 2].map((j) => <span key={j} className="a-tear block w-[3px] rounded bg-[#8FCBF5]" style={{ height: u(10), animationDelay: `${j * 0.3}s` }} />)}</div></>}
              {o.kind === 'bubble' && <div className="grid h-full w-full place-items-center rounded-full border-2 border-white/80 bg-[#E9DDF8]/80" style={{ fontSize: u(16) }}>💔</div>}
              {o.kind === 'think' && <div className="grid h-full w-full place-items-center rounded-[40%] bg-[#C7BEDA] font-black text-white" style={{ fontSize: u(18) }}>???</div>}
              {o.kind === 'pillow' && <div className="h-full w-full rounded-[40%] border-2 border-white bg-gradient-to-b from-[#FFD0DE] to-[#F5ADC4]" />}
            </div>
          ) })}
          {/* goal partner */}
          {who && <div className="absolute" style={{ left: u(GOAL_X - 10), top: u(GROUND - SPR * 0.97) }}>
            <Critter species={other} expr={done ? 'love' : 'happy'} pose={done ? 'hug' : 'wave'} size={u(SPR)} facing={-1} wag />
          </div>}
          {/* player */}
          {who && <div className="absolute" style={{ left: u(P.x + PW / 2 - SPR / 2), top: u(P.y + PH - SPR * 0.97), opacity: P.inv > 0 && Math.floor(t * 12) % 2 ? 0.55 : 1 }}>
            <Critter species={who} expr={expr} pose={pose} size={u(SPR)} facing={P.face} wag={moving} />
            <AnimatePresence>
              {msg && <motion.div key={msg.id} initial={{ y: 8, opacity: 0, scale: 0.7 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ opacity: 0, y: -10 }}
                className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border-2 border-white bg-[#FFE1EA] px-3 py-1 text-[13px] font-bold text-rose shadow" style={{ bottom: '100%' }}>💗 {msg.t}</motion.div>}
            </AnimatePresence>
          </div>}
        </div>

        {!who && (
          <div className="absolute inset-0 z-20 grid place-items-center bg-[rgba(60,35,80,.3)] p-4 backdrop-blur-[2px]">
            <div className="glass flex flex-col items-center gap-3 p-5 text-center">
              <div className="title-font text-xl font-bold text-rose">เลือกตัวละครที่จะเล่น</div>
              <div className="text-sm">กระโดดเก็บหัวใจไปหาอีกตัวที่ปลายทางนะ</div>
              <div className="flex gap-3">
                {(['cat', 'husky'] as Species[]).map((s) => (
                  <button key={s} className="glass flex flex-col items-center !rounded-3xl p-2 transition hover:scale-105" onClick={() => { setWho(s); sfx.pop() }}>
                    <Critter species={s} expr="excited" pose="wave" size={96} />
                    <span className="text-sm font-bold">{s === 'cat' ? 'แมวส้มเบญ' : 'ไซบีเรียนบาส'}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </GameFrame>
  )
}
