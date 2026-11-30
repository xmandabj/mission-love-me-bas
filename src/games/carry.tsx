import { AnimatePresence, motion } from 'framer-motion'
import { useRef, useState } from 'react'
import { fx } from '../fx'
import { GameFrame, HoldPad, Joystick, Pill, useKeys, useLoop, useSize, type GameProps } from '../gamekit'
import { Critter } from '../rig'
import { sfx } from '../sound'
import { buzz } from '../state'
import { asset } from '../ui'

/**
 * CARRY OUR HEART — cooperative balance game.
 * Walk forward (↑/W/Space or the "เดิน" pad) and keep the crystal heart level (←/→ or joystick).
 * Tilting too far makes the pair stop for a short breather; there is no failure.
 */
const W = 2000, H = 400, END = 1880, LIMIT = 30
const TOKENS = [
  { x: 260, t: 'ใจเย็น' }, { x: 560, t: 'รับฟัง' }, { x: 860, t: 'อ่อนโยน' },
  { x: 1150, t: 'เข้าใจกัน' }, { x: 1450, t: 'ขอเวลาพัก' }, { x: 1720, t: 'กลับมาคุยกัน' },
]
const LIFT = { a: 1040, b: 1260 } // a bobbing platform segment

/** Height of the bridge path at x (gentle slopes + a bobbing lift). */
function groundY(x: number, t: number) {
  let y = 300
  if (x > 380 && x < 620) y -= Math.sin(((x - 380) / 240) * Math.PI) * 50
  if (x > 700 && x < 950) y += Math.sin(((x - 700) / 250) * Math.PI) * 35
  if (x >= LIFT.a && x <= LIFT.b) y += Math.sin(t * 1.6) * 22
  if (x > 1500 && x < 1700) y -= ((x - 1500) / 200) * 30
  if (x >= 1700) y -= 30
  return y
}
const slopeAt = (x: number, t: number) => (groundY(x + 4, t) - groundY(x - 4, t)) / 8

export function CarryHeart({ onExit, onWin }: GameProps) {
  const [key, setKey] = useState(0)
  return <Run key={key} onExit={onExit} onWin={onWin} replay={() => setKey((k) => k + 1)} />
}

function Run({ onExit, onWin, replay }: GameProps & { replay: () => void }) {
  const [stageRef, size] = useSize<HTMLDivElement>()
  const keys = useKeys()
  const joy = useRef({ x: 0, y: 0 })
  const walkPad = useRef(false)
  const s = useRef({ x: 80, v: 0, tilt: 0, tv: 0, rest: 0, wind: 0, windIn: 4, windWarn: 0, windDir: 1 })
  const time = useRef(0)
  const [, setF] = useState(0)
  const [tokens, setTokens] = useState<number[]>([])
  const tokRef = useRef<number[]>([])
  const [say, setSay] = useState<{ id: number; t: string } | null>(null)
  const [done, setDone] = useState(false)
  const [result, setResult] = useState<null | { stars: number; n: number }>(null)
  const coarse = typeof window !== 'undefined' && (window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 880)

  const speak = (t: string) => { setSay({ id: Date.now(), t }); setTimeout(() => setSay((c) => (c && c.t === t ? null : c)), 1800) }

  useLoop((dt) => {
    time.current += dt
    const t = time.current, S = s.current, k = keys.current
    if (done) { setF((f) => f + 1); return }
    const strength = tokRef.current.length / TOKENS.length // 0..1
    // wind gusts with a 1s warning
    S.windIn -= dt
    if (S.windIn <= 1 && S.windWarn === 0 && S.wind === 0) { S.windWarn = 1; S.windDir = Math.random() < 0.5 ? -1 : 1 }
    if (S.windIn <= 0) { S.wind = 2.2; S.windWarn = 0; S.windIn = 6 + Math.random() * 3 }
    S.wind = Math.max(0, S.wind - dt)

    const walk = k.has('up') || k.has('jump') || k.has('action') || walkPad.current
    const bal = (k.has('right') ? 1 : 0) - (k.has('left') ? 1 : 0) + joy.current.x
    if (S.rest > 0) {
      S.rest -= dt; S.v = Math.max(0, S.v - 300 * dt)
      S.tilt *= 1 - Math.min(1, dt * 3); S.tv = 0
      if (S.rest <= 0) speak('โอเค ไปต่อกันนะ ♡')
    } else {
      S.v = walk ? Math.min(95, S.v + 120 * dt) : Math.max(0, S.v - 140 * dt)
      // inverted-pendulum tilt: disturbances from speed, slope, wind and the lift; player counter-balances
      const calm = 1 - strength * 0.55
      const wobble = Math.sin(t * 3.1) * 6 * (S.v / 95) + Math.sin(t * 7.3) * 2
      const slope = slopeAt(S.x, t) * 60
      const gust = S.wind > 0 ? S.windDir * 38 : 0
      const lift = S.x >= LIFT.a && S.x <= LIFT.b ? Math.cos(t * 1.6) * 14 : 0
      const acc = (wobble + slope + gust + lift) * calm + S.tilt * 1.6 * calm - bal * 95 - S.tv * 2.2
      S.tv += acc * dt
      S.tilt += S.tv * dt
      if (Math.abs(S.tilt) > LIMIT) {
        S.rest = 1.8; S.v = 0; sfx.soft(); buzz([20, 30, 20])
        speak(['ค่อย ๆ นะ พักหายใจก่อน', 'ไม่เป็นไร เริ่มใหม่ด้วยกัน', 'ใจเย็น ๆ นะ เราไปด้วยกัน'][Math.floor(Math.random() * 3)])
      }
    }
    S.x = Math.min(END, S.x + S.v * dt)
    // tokens: collected when passing while the heart is fairly level
    TOKENS.forEach((tk, i) => {
      if (tokRef.current.includes(i)) return
      if (Math.abs(S.x - tk.x) < 18) {
        if (Math.abs(S.tilt) < 20) {
          tokRef.current = [...tokRef.current, i]; setTokens(tokRef.current); sfx.sparkle(); buzz(12)
          const r = stageRef.current?.getBoundingClientRect(); if (r) fx.burst(r.left + r.width / 2, r.top + r.height * 0.35, 'star', 10, ['#FFD75E', '#fff', '#FF8FB1'])
        }
      }
    })
    if (S.x >= END && !done) {
      setDone(true); sfx.win()
      const n = tokRef.current.length, stars = n === 6 ? 3 : n >= 4 ? 2 : 1
      const r = stageRef.current?.getBoundingClientRect(); if (r) fx.burst(r.left + r.width / 2, r.top + r.height * 0.35, 'heart', 30)
      setTimeout(() => { setResult({ stars, n }); onWin(stars) }, 1600)
    }
    setF((f) => f + 1)
  })

  const sc = size.h ? size.h / H : 1
  const viewW = size.w / sc
  const S = s.current, t = time.current
  const u = (v: number) => v * sc
  const cam = Math.max(0, Math.min(W - viewW, S.x - viewW * 0.4))
  const strength = tokens.length / TOKENS.length
  const worried = Math.abs(S.tilt) > 16 || S.rest > 0
  const moving = S.v > 12
  const catX = S.x - 46, dogX = S.x + 46
  const gy = (x: number) => groundY(x, t)
  const heartY = (gy(catX) + gy(dogX)) / 2 - 92
  const pathD = `M0 ${H} ` + Array.from({ length: 101 }, (_, i) => `L${(i / 100) * W} ${gy((i / 100) * W)}`).join(' ') + ` L${W} ${H}Z`

  return (
    <GameFrame title="Carry Our Heart ♡" art="level-06-bridge" onExit={onExit} onReplay={replay}
      hint={coarse ? 'กดค้าง “เดิน” แล้วใช้จอยซ้าย-ขวาประคองหัวใจให้ตรงนะ' : '↑/W/Space เดิน · ← → ประคองหัวใจให้ตรง'}
      hud={<>
        <Pill>✨ {tokens.length}/6</Pill>
        <Pill className="flex items-center gap-1.5">💗<span className="relative block h-2 w-20 overflow-hidden rounded-full bg-[#f3e2d6]"><span className="absolute inset-y-0 left-0 rounded-full bg-pinkd" style={{ width: `${(S.x / END) * 100}%` }} /></span></Pill>
        <Pill className={Math.abs(S.tilt) > 18 ? '!bg-[#FFE1EA] text-rose' : ''}>⚖️ {Math.round(S.tilt)}°</Pill>
      </>}
      result={result && { win: true, stars: result.stars, title: 'ถึงแล้ว! หัวใจปลอดภัย ♡', line: `ได้กำลังใจระหว่างทาง ${result.n}/6`, extra: <div className="flex"><Critter species="cat" expr="love" pose="hug" size={90} /><Critter species="husky" expr="love" pose="hug" size={90} facing={-1} /></div> }}
      controls={!done && (coarse ? (
        <div className="flex items-end justify-between">
          <Joystick vec={joy} size={104} />
          <HoldPad label="เดิน" className="!h-20 !w-20 !text-base" onDown={() => { walkPad.current = true }} onUp={() => { walkPad.current = false }}>เดิน</HoldPad>
        </div>
      ) : null)}>
      <div ref={stageRef} className="absolute inset-0 overflow-hidden bg-gradient-to-b from-[#FBD6C4] via-[#F7C9DD] to-[#DCCCF4]">
        <div className="absolute inset-y-0 -left-[10%] w-[140%] opacity-70" style={{ backgroundImage: `url(${asset('level-06-bridge')})`, backgroundSize: 'cover', backgroundPosition: 'center 30%', filter: 'blur(5px) saturate(1.15)', transform: `translateX(${-u(cam) * 0.06}px)` }} />
        {/* wind streaks */}
        {S.wind > 0 && Array.from({ length: 10 }, (_, i) => (
          <motion.div key={i} className="absolute h-[2px] rounded-full bg-white/80" style={{ top: `${15 + i * 7}%`, width: 60 + (i % 3) * 30 }}
            initial={{ x: S.windDir > 0 ? -120 : size.w + 120 }} animate={{ x: S.windDir > 0 ? size.w + 120 : -120 }} transition={{ duration: 0.9, delay: (i % 5) * 0.12, repeat: Infinity }} />
        ))}
        <AnimatePresence>{S.windWarn > 0 && (
          <motion.div initial={{ scale: 0 }} animate={{ scale: [1, 1.15, 1] }} exit={{ scale: 0 }} transition={{ repeat: Infinity, duration: 0.5 }} className="absolute left-1/2 top-3 z-10 -translate-x-1/2 rounded-full border-2 border-white bg-[#FFF3C4] px-3 py-1 text-sm font-bold">
            🌬️ ลมกำลังมา{S.windDir > 0 ? ' →' : ' ←'}
          </motion.div>
        )}</AnimatePresence>

        <div className="absolute left-0 top-0" style={{ width: u(W), height: u(H), transform: `translateX(${-u(cam)}px)` }}>
          <svg className="absolute inset-0" width={u(W)} height={u(H)} viewBox={`0 0 ${W} ${H}`} aria-hidden>
            <rect x="0" y="330" width={W} height="70" fill="#9ED3F0" />
            {[345, 370].map((y) => <path key={y} className="a-water" d={`M0 ${y} ${Array.from({ length: 50 }, () => `q20 -6 40 0`).join(' ')}`} stroke="#fff" strokeWidth="3" fill="none" opacity=".7" />)}
            <path d={pathD} fill="#D9C2A8" stroke="#B9946E" strokeWidth="3" />
            {Array.from({ length: 50 }, (_, i) => { const x = i * 40 + 20; const y = gy(x); return <g key={i}><rect x={x - 2} y={y - 34} width="4" height="34" fill="#B9946E" /><circle cx={x} cy={y - 36} r="4" fill={i % 5 === 0 ? '#FFE08A' : '#E9C3AC'} /></g> })}
            <path d={Array.from({ length: 101 }, (_, i) => `${i ? 'L' : 'M'}${(i / 100) * W} ${gy((i / 100) * W) - 30}`).join(' ')} stroke="#C99A6B" strokeWidth="4" fill="none" />
            <rect x={LIFT.a} y={gy(LIFT.a + 100) - 4} width={LIFT.b - LIFT.a} height="10" rx="4" fill="#C9A8F0" opacity=".8" />
            {/* goal arch */}
            <g transform={`translate(${END + 40} ${gy(END)})`}><path d="M-40 0 V-110 Q0 -150 40 -110 V0" fill="none" stroke="#F5ADC4" strokeWidth="10" /><text x="0" y="-118" textAnchor="middle" fontSize="22">🏡</text></g>
          </svg>
          {TOKENS.map((tk, i) => !tokens.includes(i) && (
            <motion.div key={i} className="absolute whitespace-nowrap rounded-full border-2 border-white bg-[#FFF3C4] px-2 py-0.5 font-bold text-[#A66A1E] shadow-[0_0_14px_rgba(255,215,94,.9)]"
              style={{ left: u(tk.x - 34), top: u(gy(tk.x) - 150), fontSize: u(13) }} animate={{ y: [0, -6, 0] }} transition={{ repeat: Infinity, duration: 1.6 + i * 0.1 }}>✨ {tk.t}</motion.div>
          ))}
          {/* the pair */}
          <div className="absolute" style={{ left: u(catX - 34), top: u(gy(catX) - 68) }}>
            <Critter species="cat" expr={done ? 'love' : S.rest > 0 ? 'pout' : worried ? 'worried' : 'happy'} pose={done ? 'hug' : moving ? 'walk' : 'carry'} size={u(70)} />
          </div>
          <div className="absolute" style={{ left: u(dogX - 36), top: u(gy(dogX) - 72) }}>
            <Critter species="husky" expr={done ? 'love' : worried ? 'worried' : 'happy'} pose={done ? 'hug' : moving ? 'walk' : 'carry'} size={u(74)} wag={moving} />
          </div>
          {/* crystal heart: glow grows with collected tokens */}
          <svg viewBox="-30 -26 60 50" className="absolute overflow-visible" style={{ left: u(S.x - 34), top: u(heartY - 10), width: u(68), height: u(56), transform: `rotate(${S.tilt}deg)`, transformOrigin: '50% 90%',
            filter: `drop-shadow(0 0 ${6 + strength * 18 + (done ? 20 : 0)}px rgba(255,140,190,${0.5 + strength * 0.5}))` }}>
            <defs><linearGradient id="cryst" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" /><stop offset=".45" stopColor="#FFC9DA" /><stop offset="1" stopColor="#F07AA4" /></linearGradient></defs>
            <path d="M0 20 C-34 0 -20 -24 0 -10 C20 -24 34 0 0 20Z" fill="url(#cryst)" stroke="#fff" strokeWidth="2" opacity={0.75 + strength * 0.25} />
            <path d="M0 -10 L-8 2 L0 20 L8 2Z M-20 -6 L-8 2 M20 -6 L8 2" stroke="#fff" strokeWidth="1.2" fill="none" opacity=".7" />
            <path d="M-16 -10 Q-12 -16 -6 -12" stroke="#fff" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          </svg>
          <AnimatePresence>{say && (
            <motion.div key={say.id} initial={{ opacity: 0, y: 6, scale: 0.8 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }}
              className="absolute whitespace-nowrap rounded-2xl border-2 border-white bg-white/95 px-3 py-1 text-[13px] font-bold shadow" style={{ left: u(catX - 60), top: u(heartY - 46) }}>🐱 {say.t}</motion.div>
          )}</AnimatePresence>
        </div>
        {S.rest > 0 && <div className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full border-2 border-white bg-white/85 px-3 py-1 text-sm font-bold">🫧 พักหายใจก่อน {S.rest.toFixed(1)}s</div>}
        {!coarse && !done && <div className="absolute bottom-3 right-3 rounded-full bg-white/70 px-3 py-1 text-[11px] font-semibold">↑ เดิน · ← → ประคอง · P หยุดชั่วคราว</div>}
      </div>
    </GameFrame>
  )
}
