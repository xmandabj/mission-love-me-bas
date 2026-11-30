import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { fx } from '../fx'
import { GameFrame, Pill, useSize, type GameProps } from '../gamekit'
import { Critter, type Expr, type Pose } from '../rig'
import { sfx } from '../sound'
import { buzz } from '../state'
import { Meter } from '../ui'

/**
 * AFTER THE ARGUMENT — both sit apart in a dim room. Drag (or tap) comfort objects onto a character.
 * Each use is a tiny two-line exchange; the room warms and they drift closer. A hug is optional.
 */
type Who = 'cat' | 'husky'
type Obj = 'tea' | 'blanket' | 'card' | 'tissue' | 'clock' | 'pillow'
type Line = [Who, string]
const ACTIONS: Record<Obj, { t: string; def: Who; cat: Line[]; husky: Line[]; gain: number }> = {
  tea: { t: 'ชาอุ่น ๆ', def: 'cat', gain: 16,
    cat: [['husky', 'ตอนนี้โอเคขึ้นหรือยัง'], ['cat', 'ดีขึ้นนิดนึงแล้ว…']],
    husky: [['cat', 'ดื่มชาอุ่น ๆ ก่อนนะ'], ['husky', 'ขอบคุณนะ… อุ่นดี']] },
  tissue: { t: 'ทิชชู่', def: 'cat', gain: 14,
    cat: [['husky', 'ขอเช็ดน้ำตาให้นะ'], ['cat', 'ขอบคุณที่ไม่ปล่อยให้ร้องคนเดียว']],
    husky: [['cat', 'เธอก็เหนื่อยเหมือนกันใช่ไหม'], ['husky', 'นิดนึง… แต่ดีขึ้นแล้ว']] },
  card: { t: 'การ์ดคุยกัน', def: 'husky', gain: 18,
    cat: [['husky', 'ยังมีอะไรในใจไหม'], ['cat', 'มีนิดนึง… ขอเล่าได้ไหม']],
    husky: [['cat', 'บาสเองโอเคหรือเปล่า'], ['husky', 'ขอบคุณที่ถามนะ เค้าก็อยากเล่าเหมือนกัน']] },
  clock: { t: 'นาฬิกาพักใจ', def: 'husky', gain: 15,
    cat: [['cat', 'ขอเวลาพักแล้วกลับมาคุยนะ'], ['husky', 'ได้เลย เค้ารอได้']],
    husky: [['husky', 'ขอเวลาพักแล้วกลับมาคุยนะ'], ['cat', 'ได้เลย เค้ารอได้']] },
  blanket: { t: 'ผ้าห่ม', def: 'cat', gain: 12,
    cat: [['husky', 'เราค่อย ๆ คุยกันนะ'], ['cat', 'อื้อ… ค่อย ๆ นะ']],
    husky: [['cat', 'เราค่อย ๆ คุยกันนะ'], ['husky', 'อื้อ ไม่ต้องรีบเลย']] },
  pillow: { t: 'หมอนหัวใจ', def: 'cat', gain: 0, cat: [], husky: [] },
}
const OBJS: Obj[] = ['tea', 'tissue', 'card', 'clock', 'blanket']

function Prop({ o }: { o: Obj }): ReactNode {
  const s = { stroke: '#7A5148', strokeWidth: 2.4, strokeLinejoin: 'round' as const }
  switch (o) {
    case 'tea': return <svg viewBox="0 0 50 50"><path d="M17 8 q-4 -5 0 -8 M25 8 q-4 -5 0 -8" stroke="#fff" strokeWidth="2" fill="none" className="a-steam" /><path d="M8 18 h28 v12 a14 12 0 0 1 -28 0Z" fill="#FFD0DE" {...s} /><path d="M36 21 q9 0 7 8 q-2 5 -8 4" fill="none" {...s} /><ellipse cx="22" cy="44" rx="18" ry="4" fill="#fff" {...s} /><path d="M22 30 C16 26 18 21 22 24 C26 21 28 26 22 30Z" fill="#E8799F" /></svg>
    case 'tissue': return <svg viewBox="0 0 50 50"><path d="M18 14 Q25 0 32 14" fill="#fff" {...s} /><rect x="6" y="16" width="38" height="26" rx="6" fill="#B9D9F5" {...s} /><ellipse cx="25" cy="17" rx="9" ry="3" fill="#7AA6D0" /><path d="M14 30 h22" stroke="#fff" strokeWidth="3" strokeLinecap="round" /></svg>
    case 'card': return <svg viewBox="0 0 50 50"><rect x="12" y="6" width="28" height="36" rx="5" fill="#DCCCF4" {...s} transform="rotate(10 26 24)" /><rect x="8" y="9" width="28" height="36" rx="5" fill="#fff" {...s} /><path d="M22 32 C14 26 17 19 22 23 C27 19 30 26 22 32Z" fill="#F79BB9" /><path d="M14 16 h16" stroke="#E7C9D3" strokeWidth="2.5" strokeLinecap="round" /></svg>
    case 'clock': return <svg viewBox="0 0 50 50"><circle cx="25" cy="27" r="18" fill="#FFF3C4" {...s} /><path d="M25 27 V16 M25 27 l8 4" stroke="#7A5148" strokeWidth="3" strokeLinecap="round" /><path d="M10 12 l6 -6 M40 12 l-6 -6" {...s} /></svg>
    case 'blanket': return <svg viewBox="0 0 50 50"><path d="M4 14 Q25 4 46 14 V38 Q25 46 4 38Z" fill="#F5ADC4" {...s} /><path d="M4 22 Q25 13 46 22 M4 30 Q25 21 46 30" stroke="#fff" strokeWidth="2.5" fill="none" /></svg>
    case 'pillow': return <svg viewBox="0 0 50 50"><path d="M25 44 C-4 24 8 2 25 15 C42 2 54 24 25 44Z" fill="#FF8FB1" {...s} /><path d="M17 18 q4 -4 8 0" stroke="#fff" strokeWidth="2.5" fill="none" strokeLinecap="round" /></svg>
  }
}

export function AfterArgument(props: GameProps) {
  const [k, setK] = useState(0)
  return <Room key={k} {...props} replay={() => setK((v) => v + 1)} />
}

function Room({ onExit, onWin, replay }: GameProps & { replay: () => void }) {
  const [comfort, setComfort] = useState(0)
  const [used, setUsed] = useState<string[]>([])
  const [bubble, setBubble] = useState<{ who: Who; t: string; id: number } | null>(null)
  const [busy, setBusy] = useState(false)
  const [tissue, setTissue] = useState(false)
  const [skip, setSkip] = useState(false)
  const [hugged, setHugged] = useState<boolean | null>(null)
  const [drag, setDrag] = useState<{ o: Obj; x: number; y: number; sx: number; sy: number } | null>(null)
  const [react, setReact] = useState<Who | null>(null)
  const catRef = useRef<HTMLDivElement>(null)
  const huskyRef = useRef<HTMLDivElement>(null)
  const timers = useRef<number[]>([])
  const [stage, size] = useSize<HTMLDivElement>()
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  const c = comfort / 100
  const done = hugged !== null

  const later = (ms: number, f: () => void) => { timers.current.push(window.setTimeout(f, ms)) }
  const use = (o: Obj, who: Who) => {
    if (busy || done) return
    if (o === 'pillow') { hug(); return }
    const key = `${o}-${who}`
    const a = ACTIONS[o]
    const lines = a[who]
    setBusy(true); sfx.pop(); buzz(12); setReact(who)
    if (o === 'clock') { later(600, () => { setSkip(true); sfx.whoosh() }); later(2200, () => setSkip(false)) }
    if (o === 'tissue' && who === 'cat') later(700, () => setTissue(true))
    const start = o === 'clock' ? 2300 : 0
    lines.forEach(([w, t], i) => later(start + i * 2000, () => { setBubble({ who: w, t, id: Date.now() + i }); if (w === 'cat') sfx.meow(); else sfx.woof() }))
    later(start + lines.length * 2000, () => {
      setBubble(null); setBusy(false); setReact(null)
      if (!used.includes(key)) { setUsed((u) => [...u, key]); setComfort((v) => Math.min(100, v + a.gain)); sfx.good() }
      const r = stage.current?.getBoundingClientRect()
      if (r) fx.rise(r.left + r.width / 2, r.top + r.height * 0.55, 4)
    })
  }
  const hug = () => {
    setHugged(true); sfx.win(); buzz([30, 40, 90]); fx.confetti(70)
    const r = stage.current?.getBoundingClientRect()
    if (r) fx.burst(r.left + r.width / 2, r.top + r.height * 0.5, 'heart', 36)
    later(2600, () => onWin(3))
  }
  const finishNoHug = () => { setHugged(false); sfx.good(); later(1800, () => onWin(3)) }

  // drag objects from the table onto a character (tap = give to the default character)
  const down = (o: Obj) => (e: React.PointerEvent) => {
    if (busy || done) return
    e.preventDefault(); (e.currentTarget as Element).setPointerCapture(e.pointerId)
    setDrag({ o, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY })
  }
  const move = (e: React.PointerEvent) => { if (drag) setDrag({ ...drag, x: e.clientX, y: e.clientY }) }
  const up = (e: React.PointerEvent) => {
    if (!drag) return
    const d = drag; setDrag(null)
    if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 8) { use(d.o, ACTIONS[d.o].def); return }
    const inside = (el: HTMLDivElement | null) => { const r = el?.getBoundingClientRect(); return !!r && e.clientX >= r.left - 20 && e.clientX <= r.right + 20 && e.clientY >= r.top - 20 && e.clientY <= r.bottom + 20 }
    if (inside(catRef.current)) use(d.o, 'cat')
    else if (inside(huskyRef.current)) use(d.o, 'husky')
    else sfx.soft()
  }

  const catExpr: Expr = hugged ? 'love' : c < 0.25 ? (tissue ? 'pout' : 'cry') : c < 0.5 ? 'pout' : c < 0.75 ? 'normal' : 'happy'
  const huskyExpr: Expr = hugged ? 'love' : c < 0.3 ? 'worried' : c < 0.55 ? 'tired' : c < 0.8 ? 'thoughtful' : 'happy'
  const catPose: Pose = hugged ? 'hug' : react === 'cat' ? 'paw' : 'idle'
  const huskyPose: Pose = hugged ? 'hug' : react === 'husky' ? 'paw' : 'idle'
  const catX = hugged ? 40 : 14 + c * 20
  const huskyX = hugged ? 58 : 86 - c * 20
  const sz = Math.max(90, Math.min(size.w * 0.32, size.h * 0.42, 210))
  const dim = 0.5 * (1 - c) + (hugged ? -0.1 : 0)

  return (
    <GameFrame title="After the Argument ♡" bg="linear-gradient(#6E5A8E,#B38BB0)" onExit={onExit} onReplay={replay}
      hint="ลากของไปให้แมวส้มหรือบาส (หรือแตะของ) เพื่อดูแลหัวใจกัน"
      hud={<><Pill>💞 ใจเย็นลงแล้ว {comfort}%</Pill><div className="w-36 self-center"><Meter value={comfort} label="ความสบายใจ" /></div></>}
      result={done ? { win: true, stars: 3, title: hugged ? 'อุ่นขึ้นเยอะเลย ♡' : 'ค่อย ๆ ไปด้วยกันนะ', line: hugged ? 'ขอบคุณที่กลับมาดูแลหัวใจกัน' : 'ไม่ต้องรีบกอดก็ได้ แค่กลับมาคุยกันก็ดีแล้ว' } : null}
      controls={!done && (
        <div className="glass flex items-end justify-center gap-2 !rounded-[22px] p-2" onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)}>
          {[...OBJS, ...(comfort >= 60 ? (['pillow'] as Obj[]) : [])].map((o) => (
            <motion.button key={o} initial={o === 'pillow' ? { scale: 0 } : false} animate={{ scale: 1 }} whileTap={{ scale: 0.9 }} disabled={busy}
              onPointerDown={down(o)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && use(o, ACTIONS[o].def)}
              className={`flex w-[58px] touch-none flex-col items-center rounded-2xl border-2 border-white p-1 ${o === 'pillow' ? 'a-pulse bg-[#FFE1EA]' : 'bg-white/85'} ${busy ? 'opacity-50' : ''} ${used.some((u) => u.startsWith(o)) ? 'ring-2 ring-[#F5ADC4]' : ''}`}
              aria-label={o === 'pillow' ? 'กอดกันไหม' : ACTIONS[o].t}>
              <div className="pointer-events-none h-9 w-9">{Prop({ o })}</div>
              <span className="pointer-events-none text-[9.5px] font-bold leading-tight">{o === 'pillow' ? 'กอดกันไหม' : ACTIONS[o].t}</span>
            </motion.button>
          ))}
        </div>
      )}>
      <div ref={stage} className="absolute inset-0 overflow-hidden">
        {/* room */}
        <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden>
          <rect width="400" height="300" fill="#F3D9E6" />
          <rect x="140" y="30" width="120" height="100" rx="50" fill="#fff" />
          <rect x="148" y="38" width="104" height="88" rx="44" fill={`rgb(${40 + c * 150},${45 + c * 110},${100 + c * 80})`} style={{ transition: 'fill 1.5s' }} />
          {c < 0.6 && Array.from({ length: 10 }, (_, i) => <line key={i} className="rain-drop-svg" x1={160 + i * 9} y1={44 + (i % 3) * 20} x2={157 + i * 9} y2={58 + (i % 3) * 20} stroke="#cfe3ff" strokeWidth="1.5" opacity={0.7 - c} />)}
          {c >= 0.6 && <circle cx="225" cy="70" r="16" fill="#FFF1B8" />}
          <path d="M200 38 v88 M148 82 h104" stroke="#fff" strokeWidth="5" />
          <path d="M120 24 Q150 90 128 140 h18 Q160 90 146 24Z M280 24 Q250 90 272 140 h-18 Q240 90 254 24Z" fill="#DCCCF4" />
          <rect y="200" width="400" height="100" fill="#D8B49B" />
          <ellipse cx="200" cy="250" rx="170" ry="34" fill="#F5ADC4" opacity=".7" />
          <g transform="translate(330 120)"><circle r={40 + c * 30} cy="10" fill="#FFE9A8" opacity={0.15 + c * 0.35} /><path d="M-18 0 L-10 -24 h20 L18 0Z" fill="#FFE3B0" stroke="#7A5148" strokeWidth="2" /><rect x="-2" y="0" width="4" height="70" fill="#7A5148" /></g>
        </svg>
        <div className="pointer-events-none absolute inset-0 transition-[background] duration-[1500ms]" style={{ background: `rgba(35,20,70,${Math.max(0, dim)})` }} />
        <div className="pointer-events-none absolute inset-0 transition-opacity duration-[1500ms]" style={{ background: 'radial-gradient(circle at 50% 70%, rgba(255,200,150,.45), transparent 60%)', opacity: c }} />

        {/* characters: back-to-back at first, turning toward each other as they calm down */}
        {(['cat', 'husky'] as const).map((who) => {
          const x = who === 'cat' ? catX : huskyX
          const facing: 1 | -1 = who === 'cat' ? (c < 0.35 && !hugged ? -1 : 1) : (c < 0.35 && !hugged ? 1 : -1)
          return (
            <motion.div key={who} ref={who === 'cat' ? catRef : huskyRef} className="absolute bottom-[6%]" animate={{ left: `${x}%` }} transition={{ duration: 1.4, ease: 'easeInOut' }} style={{ transform: 'translateX(-50%)', zIndex: 5 }}>
              <AnimatePresence>
                {bubble?.who === who && (
                  <motion.div key={bubble.id} initial={{ opacity: 0, y: 8, scale: 0.8 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }}
                    className={`absolute -top-2 left-1/2 z-10 w-max max-w-[42vw] -translate-x-1/2 -translate-y-full rounded-2xl border-2 border-white px-3 py-1.5 text-center text-[13px] font-semibold shadow-lg ${who === 'cat' ? 'bg-[#FFF1E2]' : 'bg-[#E8F0FC]'}`}>
                    {bubble.t}
                  </motion.div>
                )}
              </AnimatePresence>
              {drag && <div className="pointer-events-none absolute inset-0 rounded-full ring-4 ring-white/70 ring-offset-0" />}
              <Critter species={who} expr={who === 'cat' ? catExpr : huskyExpr} pose={who === 'cat' ? catPose : huskyPose} facing={facing} size={who === 'husky' ? sz * 1.05 : sz}
                look={who === 'husky' && c >= 0.35 ? -1 : 0} wag={who === 'husky' && c > 0.7} />
            </motion.div>
          )
        })}

        <AnimatePresence>
          {skip && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-20 grid place-items-center bg-[rgba(40,25,70,.65)]">
              <motion.div animate={{ rotate: 360 }} transition={{ duration: 1.4, ease: 'easeInOut' }} className="h-20 w-20">{Prop({ o: 'clock' })}</motion.div>
              <div className="absolute bottom-[38%] text-lg font-bold text-white">30 นาทีต่อมา…</div>
            </motion.div>
          )}
        </AnimatePresence>

        {comfort >= 60 && !done && !busy && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="absolute inset-x-0 top-2 z-20 flex flex-wrap justify-center gap-2 px-3">
            <button className="btn !px-4 !py-2 text-sm" onClick={hug}>🤗 กอดกันไหม</button>
            <button className="btn btn-soft !px-4 !py-2 text-sm" onClick={finishNoHug}>พอแค่นี้ก่อนก็ได้</button>
          </motion.div>
        )}
        {hugged === false && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-x-0 top-4 z-20 text-center text-sm font-bold text-white drop-shadow">นั่งข้าง ๆ กันก็อุ่นใจแล้ว ♡</motion.div>
        )}
      </div>
      {drag && <div className="pointer-events-none fixed z-[300] h-14 w-14" style={{ left: drag.x, top: drag.y, transform: 'translate(-50%,-50%) scale(1.15)' }}>{Prop({ o: drag.o })}</div>}
    </GameFrame>
  )
}
