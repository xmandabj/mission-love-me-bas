import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { useChVal } from '../chapter'
import { fx } from '../fx'
import { GameFrame, HoldPad, Pill, useKeys, useLoop, useSize, type GameProps } from '../gamekit'
import { Critter } from '../rig'
import { sfx } from '../sound'
import { buzz } from '../state'

/**
 * LOVE CLAW MACHINE — free-play arcade claw with real 2D physics (gravity + circle collisions),
 * a collision-tested grab, a grip that can slip on the way to the chute, and collectible prize cards.
 */
type PType = 'kitty' | 'husky' | 'heart' | 'letter' | 'flower' | 'ticket' | 'gift'
const TYPES: PType[] = ['kitty', 'husky', 'heart', 'letter', 'flower', 'ticket', 'gift']
const NAMES: Record<PType, string> = { kitty: 'ตุ๊กตาแมวส้ม', husky: 'ตุ๊กตาไซบีเรียน', heart: 'หัวใจดวงโต', letter: 'จดหมายรัก', flower: 'ดอกไม้หวาน', ticket: 'ตั๋วเดตทองคำ', gift: 'กล่องปริศนา' }
const MSGS: Record<PType, string[]> = {
  kitty: ['Congratulations! บาสได้รับสิทธิ์กอดแมวส้มไม่จำกัด!', 'ตุ๊กตาแมวส้ม: กอดได้ทุกวัน ไม่มีวันหมดอายุ'],
  husky: ['ตุ๊กตาไซบีเรียน: ให้แมวส้มกอดแทนตอนคิดถึง', 'ไซบีเรียนตัวน้อย: หางกระดิกให้บาสทั้งวัน'],
  heart: ['หัวใจดวงนี้เป็นของบาสคนเดียวนะ ♡', 'หัวใจพิเศษ: ใช้แลกรอยยิ้มแมวส้มได้ 1 ครั้ง'],
  letter: ['จดหมายลับ: เค้าชอบบาสมาก ๆ นะ', 'จดหมายลับ: ขอบคุณที่ยังอยู่ตรงนี้ด้วยกันนะ'],
  flower: ['ดอกไม้จากแมวส้ม: วันนี้ก็คิดถึงนะ', 'ช่อดอกไม้: ขอบคุณที่ใจเย็นกับเค้านะ'],
  ticket: ['ตั๋วเดตทองคำ: ชวนแมวส้มไปกินข้าว 1 ครั้ง', 'ตั๋วเดตทองคำ: ดูหนังด้วยกัน 1 เรื่อง'],
  gift: ['กล่องปริศนา: คูปองกอดแน่น ๆ 10 วินาที!', 'กล่องปริศนา: คูปองโทรหาแมวส้ม 10 นาที'],
}

// virtual machine coordinates (scaled to fit the screen)
const VW = 320, VH = 470
const RAIL = 64, FLOOR = 412, SEP = 74, SEP_TOP = 300, LWALL = 12, RWALL = 308, R = 21, CLAW_H = 34
const GRAV = 1300

type Prize = { id: number; t: PType; x: number; y: number; vx: number; vy: number; a: number }
type Claw = { x: number; len: number; close: number; state: 'idle' | 'down' | 'close' | 'up' | 'carry' | 'open'; t: number; held: number | null; risk: number }

let nextId = 1
const spawn = (t: PType, x: number, y: number): Prize => ({ id: nextId++, t, x, y, vx: (Math.random() - 0.5) * 40, vy: 0, a: Math.random() * 40 - 20 })

export function PrizeIcon({ t, size = 40 }: { t: PType; size?: number }) {
  if (t === 'kitty' || t === 'husky') return <Critter species={t === 'kitty' ? 'cat' : 'husky'} expr={t === 'kitty' ? 'pout' : 'happy'} size={size * 1.15} style={{ margin: -size * 0.075 }} />
  return (
    <svg viewBox="-20 -20 40 40" width={size} height={size} className="overflow-visible">
      {t === 'heart' && <><path d="M0 14 C-26 -2 -14 -22 0 -8 C14 -22 26 -2 0 14Z" fill="#FF7FA6" stroke="#fff" strokeWidth="2.5" /><circle cx="-8" cy="-7" r="3.5" fill="#fff" opacity=".8" /></>}
      {t === 'letter' && <><rect x="-17" y="-12" width="34" height="24" rx="4" fill="#FFF6E9" stroke="#E8799F" strokeWidth="2.2" /><path d="M-17 -10 L0 3 L17 -10" fill="none" stroke="#E8799F" strokeWidth="2.2" /><path d="M0 9 C-7 3 -4 -2 0 2 C4 -2 7 3 0 9Z" fill="#F0507F" /></>}
      {t === 'flower' && <>{[0, 72, 144, 216, 288].map((r) => <ellipse key={r} cx="0" cy="-9" rx="7" ry="10" fill="#FFB3CB" stroke="#fff" strokeWidth="1.5" transform={`rotate(${r})`} />)}<circle r="6.5" fill="#FFD75E" stroke="#fff" strokeWidth="1.5" /></>}
      {t === 'ticket' && <><path d="M-19 -11 h38 v7 a4 4 0 0 0 0 8 v7 h-38 v-7 a4 4 0 0 0 0 -8z" fill="#FFD75E" stroke="#C98B12" strokeWidth="2" /><text x="0" y="4" textAnchor="middle" fontSize="9" fontWeight="800" fill="#A0680A">DATE</text></>}
      {t === 'gift' && <><rect x="-15" y="-8" width="30" height="24" rx="3" fill="#C9A8F0" stroke="#fff" strokeWidth="2" /><rect x="-17" y="-14" width="34" height="9" rx="2" fill="#B48AE6" stroke="#fff" strokeWidth="2" /><rect x="-3" y="-14" width="6" height="30" fill="#FF8FB1" /><path d="M0 -14 C-10 -24 -14 -14 0 -14 C14 -14 10 -24 0 -14Z" fill="#FF8FB1" stroke="#fff" strokeWidth="1.5" /><text x="0" y="10" textAnchor="middle" fontSize="11" fontWeight="800" fill="#fff">?</text></>}
    </svg>
  )
}

export function ClawMachine(props: GameProps) {
  const [k, setK] = useState(0)
  return <ClawInner key={k} {...props} onReplay={() => setK((v) => v + 1)} />
}

function ClawInner({ onExit, onWin, onReplay }: GameProps & { onReplay: () => void }) {
  const [got, setGot] = useChVal<string[]>('claw.got', [])
  const [box, size] = useSize<HTMLDivElement>()
  const keys = useKeys()
  const held = useRef({ left: false, right: false })
  const prizes = useRef<Prize[]>([])
  const claw = useRef<Claw>({ x: 200, len: 0, close: 0, state: 'idle', t: 0, held: null, risk: 0 })
  const dropReq = useRef(false)
  const [, setFrame] = useState(0)
  const [card, setCard] = useState<{ t: PType; msg: string; isNew: boolean } | null>(null)
  const [plays, setPlays] = useState(0)
  const [note, setNote] = useState('')
  const [result, setResult] = useState<null | { win: boolean; stars: number; title: string; line: string }>(null)
  const milestones = useRef(new Set<number>())
  const gotRef = useRef(got)
  gotRef.current = got

  // initial pile
  useEffect(() => {
    const list: Prize[] = []
    for (let i = 0; i < 12; i++) list.push(spawn(TYPES[i % TYPES.length], SEP + 30 + ((i * 41) % (RWALL - SEP - 60)), 120 + Math.floor(i / 5) * 50))
    prizes.current = list
  }, [])

  // milestone rewards: 3 kinds = 1★, 5 = 2★, all 7 = 3★. Only milestones reached in this session fire; the game stays playable.
  const startStars = useRef(-1)
  const starsFor = (n: number) => (n >= 7 ? 3 : n >= 5 ? 2 : n >= 3 ? 1 : 0)
  useEffect(() => {
    const st = starsFor(got.length)
    if (startStars.current < 0) { startStars.current = st; return }
    if (st > startStars.current && !milestones.current.has(st)) {
      milestones.current.add(st)
      onWin(st)
      if (st === 3) window.setTimeout(() => setResult({ win: true, stars: 3, title: 'สะสมครบทุกรางวัลแล้ว!', line: 'บาสเป็นเซียนตู้คีบตัวจริงเลย ♡' }), 1600)
    }
  }, [got.length, onWin])

  const say = (t: string) => { setNote(t); window.setTimeout(() => setNote((n) => (n === t ? '' : n)), 1800) }

  useLoop((dt) => {
    const c = claw.current
    const ps = prizes.current
    // ---- claw state machine
    const input = (keys.current.has('left') || held.current.left ? -1 : 0) + (keys.current.has('right') || held.current.right ? 1 : 0)
    if ((keys.current.has('jump') || keys.current.has('action')) && c.state === 'idle') { dropReq.current = true; keys.current.delete('jump'); keys.current.delete('action') }
    if (c.state === 'idle') {
      c.x = Math.max(SEP + 16, Math.min(RWALL - 16, c.x + input * 170 * dt))
      if (dropReq.current) { dropReq.current = false; c.state = 'down'; c.t = 0; setPlays((p) => p + 1); sfx.whoosh() }
    } else if (c.state === 'down') {
      c.len += 230 * dt
      const tipY = RAIL + c.len + CLAW_H
      const touching = ps.some((p) => Math.hypot(p.x - c.x, p.y - tipY) < R + 5)
      if (touching || tipY >= FLOOR - 2) { c.state = 'close'; c.t = 0; sfx.tick() }
    } else if (c.state === 'close') {
      c.t += dt; c.close = Math.min(1, c.t / 0.35)
      if (c.t >= 0.35) {
        const tipY = RAIL + c.len + CLAW_H - 6
        let best: Prize | null = null, bd = 1e9
        for (const p of ps) { const d = Math.hypot(p.x - c.x, p.y - tipY); if (d < R + 14 && d < bd) { best = p; bd = d } }
        if (best) {
          const off = Math.min(1, Math.abs(best.x - c.x) / (R + 10))
          const chance = 0.92 - off * 0.62
          if (Math.random() < chance) { c.held = best.id; c.risk = 0.05 + off * 0.35; sfx.pop(); buzz(15) } else { best.vx += (best.x - c.x) * 4; say('อุ๊ย ลื่นหลุดไปแล้ว ลองใหม่น้า'); sfx.soft() }
        } else say('คีบอากาศไปเลย ฮ่า ๆ')
        c.state = 'up'; c.t = 0
      }
    } else if (c.state === 'up') {
      c.len = Math.max(0, c.len - 210 * dt)
      if (c.len === 0) c.state = 'carry'
    } else if (c.state === 'carry') {
      c.x = Math.max(42, c.x - 150 * dt)
      if (c.held !== null && Math.random() < c.risk * dt) { const p = ps.find((q) => q.id === c.held); if (p) { p.vy = 0; p.vx = 0 } c.held = null; say('ว้าย หลุดกลางทาง! ลองอีกทีนะ'); sfx.soft(); buzz(20) }
      if (c.x <= 42) { c.state = 'open'; c.t = 0 }
    } else if (c.state === 'open') {
      c.t += dt; c.close = Math.max(0, 1 - c.t / 0.3)
      if (c.t > 0.15 && c.held !== null) { const p = ps.find((q) => q.id === c.held); if (p) { p.vx = 0; p.vy = 40 } c.held = null }
      if (c.t >= 0.6) { c.state = 'idle'; c.close = 0; c.x = SEP + 16 }
    }

    // ---- prize physics (2 substeps)
    const steps = 2, h = dt / steps
    for (let s = 0; s < steps; s++) {
      for (const p of ps) {
        if (p.id === c.held) { p.x = c.x; p.y = RAIL + c.len + CLAW_H + 4; p.vx = 0; p.vy = 0; continue }
        p.vy += GRAV * h; p.x += p.vx * h; p.y += p.vy * h
        p.a += (p.vx * h) / R * 57
        const inChute = p.x < SEP
        if (!inChute) {
          if (p.y + R > FLOOR) { p.y = FLOOR - R; p.vy *= -0.25; p.vx *= 0.9 }
          if (p.x + R > RWALL) { p.x = RWALL - R; p.vx *= -0.4 }
          if (p.x - R < SEP + 4 && p.y + R > SEP_TOP) { p.x = SEP + 4 + R; p.vx *= -0.4 }
        } else {
          if (p.x - R < LWALL) { p.x = LWALL + R; p.vx *= -0.3 }
          if (p.x + R > SEP && p.y + R > SEP_TOP) { p.x = SEP - R; p.vx *= -0.3 }
        }
      }
      // circle-circle
      for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
        const a = ps[i], b = ps[j]
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.01
        if (d < R * 2) {
          const nx = dx / d, ny = dy / d, push = (R * 2 - d) / 2
          const aHeld = a.id === c.held, bHeld = b.id === c.held
          if (!aHeld) { a.x -= nx * push * (bHeld ? 2 : 1); a.y -= ny * push * (bHeld ? 2 : 1) }
          if (!bHeld) { b.x += nx * push * (aHeld ? 2 : 1); b.y += ny * push * (aHeld ? 2 : 1) }
          const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny
          if (rv < 0) { const imp = -rv * 0.6; if (!aHeld) { a.vx -= nx * imp; a.vy -= ny * imp } if (!bHeld) { b.vx += nx * imp; b.vy += ny * imp } }
        }
      }
    }
    // ---- collected through the chute
    for (const p of [...ps]) {
      if (p.x < SEP && p.y > VH + 10) {
        prizes.current = prizes.current.filter((q) => q.id !== p.id)
        const isNew = !gotRef.current.includes(p.t)
        const msg = MSGS[p.t][Math.floor(Math.random() * MSGS[p.t].length)]
        setCard({ t: p.t, msg, isNew })
        if (isNew) setGot((g) => (g.includes(p.t) ? g : [...g, p.t]))
        sfx.sparkle(); sfx.good(); buzz([20, 30, 50])
        fx.burst(window.innerWidth / 2, window.innerHeight / 2, 'heart', 22)
        // a fresh prize drops in to keep the machine full
        const nt = TYPES[Math.floor(Math.random() * TYPES.length)]
        window.setTimeout(() => { prizes.current.push(spawn(nt, SEP + 40 + Math.random() * (RWALL - SEP - 80), RAIL + 50)) }, 900)
      }
    }
    setFrame((f) => (f + 1) % 1e6)
  })

  const scale = size.w && size.h ? Math.min(size.w / (VW + 20), size.h / (VH + 10)) : 1
  const c = claw.current
  const open = 1 - c.close
  const busy = c.state !== 'idle'

  return (
    <GameFrame title="Love Claw Machine ♡" art="opening-bedroom" onExit={onExit} onReplay={onReplay} result={result}
      hint="◀ ▶ เลื่อนที่คีบ แล้วกด “จับเลย!” (หรือ Space)"
      hud={<><Pill>🎮 เล่นฟรีไม่จำกัด ♡</Pill><Pill>สะสม {got.length}/7</Pill><Pill>ครั้งที่ {plays}</Pill></>}
      controls={
        <div className="mx-auto flex max-w-md flex-col gap-2">
          <div className="flex justify-center gap-1">
            {TYPES.map((t) => (
              <div key={t} title={NAMES[t]} className={`grid h-10 w-10 place-items-center rounded-xl border-2 border-white ${got.includes(t) ? 'bg-[#FFE1EA]' : 'bg-white/40 opacity-50 grayscale'}`}>
                <PrizeIcon t={t} size={26} />
              </div>
            ))}
          </div>
          <div className="flex items-center justify-center gap-3">
            <HoldPad label="เลื่อนซ้าย" onDown={() => (held.current.left = true)} onUp={() => (held.current.left = false)}>◀</HoldPad>
            <HoldPad label="เลื่อนขวา" onDown={() => (held.current.right = true)} onUp={() => (held.current.right = false)}>▶</HoldPad>
            <button disabled={busy} onClick={() => { dropReq.current = true }} className="btn !px-6 !py-3 text-lg disabled:opacity-60">🐾 จับเลย!</button>
          </div>
        </div>
      }>
      <div ref={box} className="absolute inset-0 grid place-items-center">
        <div className="relative" style={{ width: VW, height: VH, transform: `scale(${scale})`, transformOrigin: 'center' }}>
          {/* cabinet */}
          <div className="absolute -inset-x-3 -top-10 bottom-[-8px] rounded-[34px] border-4 border-white bg-gradient-to-b from-[#FFB3CB] to-[#F08FB0] shadow-[0_14px_40px_rgba(140,40,90,.45),0_0_40px_rgba(255,160,200,.6)]" />
          <div className="absolute inset-x-6 -top-8 flex h-7 items-center justify-center rounded-full bg-white/90 text-sm font-bold text-rose title-font">♡ LOVE CLAW ♡</div>
          <div className="absolute -top-[2px] inset-x-2 flex justify-between px-2">
            {Array.from({ length: 11 }, (_, i) => <span key={i} className="a-twinkle h-2.5 w-2.5 rounded-full" style={{ background: ['#FFE08A', '#fff', '#B9D9F5'][i % 3], animationDelay: `${i * 0.18}s` }} />)}
          </div>
          {/* glass */}
          <div className="absolute overflow-hidden rounded-2xl border-[3px] border-white/90" style={{ left: LWALL - 4, top: RAIL - 16, width: RWALL - LWALL + 8, height: FLOOR - RAIL + 40, background: 'linear-gradient(160deg, rgba(255,255,255,.55), rgba(220,200,250,.35) 40%, rgba(255,230,240,.5))' }}>
            <div className="absolute inset-y-0 left-[18%] w-6 -skew-x-12 bg-white/25" />
          </div>
          {/* chute */}
          <div className="absolute rounded-b-xl border-x-[3px] border-white/80 bg-[#D96A93]/35" style={{ left: LWALL, top: SEP_TOP, width: SEP - LWALL, height: VH - SEP_TOP }} />
          <div className="absolute text-center text-[10px] font-bold text-white" style={{ left: LWALL, top: SEP_TOP + 8, width: SEP - LWALL }}>ช่องรับ<br />รางวัล ⬇</div>
          <div className="absolute rounded-sm bg-white/90" style={{ left: SEP, top: SEP_TOP, width: 5, height: FLOOR - SEP_TOP }} />
          {/* floor */}
          <div className="absolute rounded-full bg-[#E07AA0]" style={{ left: SEP, top: FLOOR, width: RWALL - SEP, height: 8 }} />
          {/* rail */}
          <div className="absolute rounded-full bg-[#9C6B87]" style={{ left: LWALL, top: RAIL - 8, width: RWALL - LWALL, height: 6 }} />
          {/* prizes */}
          {prizes.current.map((p) => (
            <div key={p.id} className="absolute grid place-items-center" style={{ left: p.x - R, top: p.y - R, width: R * 2, height: R * 2, transform: `rotate(${p.a}deg)` }}>
              <PrizeIcon t={p.t} size={R * 2} />
            </div>
          ))}
          {/* claw */}
          <div className="absolute" style={{ left: c.x, top: RAIL - 10 }}>
            <div className="absolute -left-4 -top-1 h-4 w-8 rounded-md border-2 border-white bg-[#B07AA0]" />
            <div className="absolute -left-[1.5px] top-2 w-[3px] bg-[#7A5A70]" style={{ height: c.len + 8 }} />
            <svg className="absolute overflow-visible" style={{ left: -22, top: c.len + 6 }} width="44" height={CLAW_H + 6} viewBox="-22 0 44 40">
              <rect x="-11" y="0" width="22" height="12" rx="5" fill="#F7C34A" stroke="#fff" strokeWidth="2" />
              <g transform={`rotate(${8 + open * 28} -6 10)`}><path d="M-6 10 C-14 20 -14 30 -6 36" stroke="#C98B12" strokeWidth="5" fill="none" strokeLinecap="round" /></g>
              <g transform={`rotate(${-8 - open * 28} 6 10)`}><path d="M6 10 C14 20 14 30 6 36" stroke="#C98B12" strokeWidth="5" fill="none" strokeLinecap="round" /></g>
              <path d="M0 2 C-4 -2 -2 -5 0 -3 C2 -5 4 -2 0 2Z" transform="translate(0 6) scale(1.4)" fill="#F0507F" />
            </svg>
          </div>
          <AnimatePresence>
            {note && <motion.div key={note} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="glass-dark absolute left-1/2 top-24 -translate-x-1/2 whitespace-nowrap px-3 py-1 text-xs font-bold">{note}</motion.div>}
          </AnimatePresence>
        </div>
      </div>
      <AnimatePresence>
        {card && (
          <motion.div className="absolute inset-0 z-40 grid place-items-center bg-[rgba(70,40,80,.35)] p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setCard(null)}>
            <motion.div initial={{ scale: 0.5, rotate: -8 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 16 }} className="glass flex max-w-xs flex-col items-center gap-2 p-5 text-center" onClick={(e) => e.stopPropagation()}>
              <div className="text-xs font-bold text-rose">{card.isNew ? '✦ ของใหม่! ✦' : 'ได้อีกชิ้นแล้ว!'}</div>
              <motion.div animate={{ y: [0, -8, 0], rotate: [0, -6, 6, 0] }} transition={{ repeat: Infinity, duration: 1.8 }} className="a-glow grid h-24 w-24 place-items-center rounded-full border-4 border-white bg-gradient-to-b from-[#FFF3C4] to-[#FFD98A]">
                <PrizeIcon t={card.t} size={62} />
              </motion.div>
              <div className="title-font text-lg font-bold">{NAMES[card.t]}</div>
              <div className="text-sm leading-relaxed">{card.msg}</div>
              <button className="btn mt-1" onClick={() => setCard(null)}>เก็บใส่กระเป๋า ♡</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </GameFrame>
  )
}
