import { motion } from 'framer-motion'
import { Lightbulb, RotateCcw, RotateCw } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { fx } from '../fx'
import { GameFrame, Pill, useSize, type GameProps } from '../gamekit'
import { Critter } from '../rig'
import { sfx } from '../sound'
import { buzz } from '../state'
import { toast } from '../ui'

/**
 * HEAL OUR HEARTS — a real drag / rotate / snap jigsaw.
 * The heart is cut into 10 wedges (clipped to the heart outline). Pieces start scattered and rotated;
 * drag them home, tap a selected piece (or press R / the rotate button) to turn it 90°.
 */
const SKILLS = ['การตอบแชทและสื่อสาร', 'การชวนนัดเจอ', 'การโทรหรือหาเวลาคุยกัน', 'การแชร์ชีวิตประจำวัน', 'การ Recheck ความรู้สึก', 'การดูแลหัวใจหลังทะเลาะ', 'ความใจเย็นและอ่อนโยน', 'การมองเห็นความพยายาม', 'การรับฟังความรู้สึกของกันและกัน', 'การเลือกเดินเข้าหากัน']
const N = SKILLS.length
const S = 6.2 // heart scale
const HEART = `M0 ${15 * S} C${-28 * S} ${-4 * S} ${-15 * S} ${-24 * S} 0 ${-10 * S} C${15 * S} ${-24 * S} ${28 * S} ${-4 * S} 0 ${15 * S}Z`
const CY = -3 * S
const COLORS = ['#FF9DB5', '#FFB3A1', '#FFC98F', '#F9A8D4', '#E9A8F2', '#C9B1FF', '#A9C7FF', '#9EDCF2', '#A8E6C9', '#FFD58F']

function wedge(i: number) {
  const a0 = -Math.PI / 2 + (i * Math.PI * 2) / N, a1 = a0 + (Math.PI * 2) / N
  const pts: number[][] = [[0, CY]]
  for (let k = 0; k <= 8; k++) { const a = a0 + ((a1 - a0) * k) / 8; pts.push([Math.cos(a) * 300, CY + Math.sin(a) * 300]) }
  const mid = (a0 + a1) / 2
  // rough visual centre of the clipped piece (used as rotation pivot and for labels)
  const r = Math.abs(Math.sin(mid)) > 0.8 && Math.sin(mid) < 0 ? 40 : 62
  return { d: `M${pts.map((p) => p.join(' ')).join(' L')}Z`, cx: Math.cos(mid) * r, cy: CY + Math.sin(mid) * r }
}
const WEDGES = Array.from({ length: N }, (_, i) => wedge(i))

type Piece = { x: number; y: number; rot: number; placed: boolean }
const norm = (r: number) => ((r % 360) + 360) % 360

function scatter(): Piece[] {
  // tray slots: two rows under the heart + the sides
  const slots = [[-150, 150], [-75, 160], [0, 150], [75, 160], [150, 150], [-150, 228], [-75, 238], [0, 228], [75, 238], [150, 228]]
  const order = [...slots].sort(() => Math.random() - 0.5)
  return WEDGES.map((w, i) => ({ x: order[i][0] - w.cx, y: order[i][1] - w.cy, rot: 90 * (1 + Math.floor(Math.random() * 3)) * (Math.random() < 0.15 ? 0 : 1), placed: false }))
}

export function HealHearts(props: GameProps) {
  const [k, setK] = useState(0)
  return <Jigsaw key={k} {...props} replay={() => setK((v) => v + 1)} />
}

function Jigsaw({ onExit, onWin, replay }: GameProps & { replay: () => void }) {
  const [pieces, setPieces] = useState<Piece[]>(scatter)
  const [sel, setSel] = useState<number | null>(null)
  const [drag, setDrag] = useState<number | null>(null)
  const [hint, setHint] = useState<number | null>(null)
  const [hints, setHints] = useState(0)
  const [moving, setMoving] = useState(false)
  const [done, setDone] = useState(false)
  const [hugged, setHugged] = useState(false)
  const svg = useRef<SVGSVGElement>(null)
  const grab = useRef({ dx: 0, dy: 0, sx: 0, sy: 0, moved: false })
  const [stageRef, size] = useSize<HTMLDivElement>()
  const placed = pieces.filter((p) => p.placed).length
  const prog = placed / N

  const toSvg = (cx: number, cy: number) => {
    const s = svg.current!, pt = s.createSVGPoint(); pt.x = cx; pt.y = cy
    const m = s.getScreenCTM(); if (!m) return { x: 0, y: 0 }
    const r = pt.matrixTransform(m.inverse()); return { x: r.x, y: r.y }
  }
  const rotate = (i: number) => {
    if (pieces[i]?.placed) return
    sfx.tick(); buzz(6)
    setPieces((ps) => ps.map((p, j) => (j === i ? { ...p, rot: p.rot + 90 } : p)))
  }
  const trySnap = (i: number, ps: Piece[]) => {
    const p = ps[i]
    if (Math.hypot(p.x, p.y) < 26 && norm(p.rot) === 0) {
      const next = ps.map((q, j) => (j === i ? { ...q, x: 0, y: 0, rot: Math.round(q.rot / 360) * 360, placed: true } : q))
      sfx.sparkle(); buzz(18)
      const r = svg.current?.getBoundingClientRect()
      if (r) fx.burst(r.left + r.width / 2, r.top + r.height * 0.38, 'heart', 12)
      toast(`💗 ${SKILLS[i]}`)
      setSel(null); setMoving(true); setTimeout(() => setMoving(false), 1400)
      return next
    }
    if (Math.hypot(p.x, p.y) < 40 && norm(p.rot) !== 0) toast('เกือบแล้ว! ลองหมุนชิ้นนี้ดูนะ ↻')
    return ps
  }

  useEffect(() => {
    const key = (e: KeyboardEvent) => { if ((e.key === 'r' || e.key === 'R') && sel !== null) rotate(sel) }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  useEffect(() => {
    if (placed < N || done) return
    setDone(true)
    setTimeout(() => {
      setHugged(true); sfx.win()
      const r = svg.current?.getBoundingClientRect()
      if (r) fx.heartFirework(r.left + r.width / 2, r.top + r.height * 0.3)
      fx.confetti(80)
    }, 1500)
    setTimeout(() => onWin(hints === 0 ? 3 : hints <= 2 ? 2 : 1), 3600)
  }, [placed, done, hints, onWin])

  const down = (i: number) => (e: React.PointerEvent) => {
    if (pieces[i].placed || done) return
    e.stopPropagation()
    svg.current?.setPointerCapture(e.pointerId)
    const p = toSvg(e.clientX, e.clientY)
    grab.current = { dx: p.x - pieces[i].x, dy: p.y - pieces[i].y, sx: e.clientX, sy: e.clientY, moved: false }
    setDrag(i); sfx.pop()
  }
  const move = (e: React.PointerEvent) => {
    if (drag === null) return
    if (Math.hypot(e.clientX - grab.current.sx, e.clientY - grab.current.sy) > 6) grab.current.moved = true
    const p = toSvg(e.clientX, e.clientY)
    setPieces((ps) => ps.map((q, j) => (j === drag ? { ...q, x: p.x - grab.current.dx, y: p.y - grab.current.dy } : q)))
  }
  const up = () => {
    if (drag === null) return
    const i = drag
    setDrag(null)
    if (!grab.current.moved) { if (sel === i) rotate(i); else setSel(i); return }
    setSel(i)
    setPieces((ps) => trySnap(i, ps))
  }
  const giveHint = () => {
    const i = pieces.findIndex((p) => !p.placed)
    if (i < 0) return
    setHints((h) => h + 1); setHint(i); setSel(i); sfx.sparkle()
    toast(norm(pieces[i].rot) === 0 ? 'ชิ้นนี้หมุนถูกแล้ว ลากไปวางตรงแสงได้เลย' : 'แตะชิ้นที่กะพริบเพื่อหมุนก่อนนะ')
    setTimeout(() => setHint(null), 2200)
  }

  // warm the scene as the heart is rebuilt
  const bg = `linear-gradient(180deg, hsl(${265 - prog * 230} ${55 + prog * 25}% ${86 - prog * 4}%), hsl(${300 - prog * 260} ${60 + prog * 25}% ${90 - prog * 6}%))`
  const charSize = Math.max(70, Math.min(size.w * 0.26, size.h * 0.28, 150))
  const catX = hugged ? 50 - 12 : 6 + prog * 24
  const huskyX = hugged ? 50 + 2 : 94 - prog * 24
  const catExpr = hugged ? 'love' : prog < 0.3 ? 'cry' : prog < 0.7 ? 'pout' : 'happy'
  const huskyExpr = hugged ? 'love' : prog < 0.3 ? 'worried' : prog < 0.7 ? 'thoughtful' : 'happy'
  const pose = (who: 'c' | 'h') => (hugged ? 'hug' : moving ? 'walk' : who === 'c' && prog < 0.3 ? 'idle' : 'idle') as 'hug' | 'walk' | 'idle'
  const order = useMemo(() => pieces.map((_, i) => i).sort((a, b) => Number(pieces[b].placed) - Number(pieces[a].placed) || (a === drag ? 1 : b === drag ? -1 : 0)), [pieces, drag])

  return (
    <GameFrame title="Heal Our Hearts ♡" bg={bg} onExit={onExit} onReplay={replay} hint="ลากชิ้นส่วนไปวางบนหัวใจ แตะชิ้นที่เลือกอีกครั้งเพื่อหมุน"
      hud={<><Pill>💗 {placed}/{N}</Pill><Pill>💡 ใช้คำใบ้ {hints}</Pill></>}
      result={hugged ? { win: true, stars: hints === 0 ? 3 : hints <= 2 ? 2 : 1, title: 'หัวใจของเรากลับมาแล้ว ♡', line: 'ค่อย ๆ ฝึกไปด้วยกันนะ' } : null}
      controls={!done && (
        <div className="flex items-center justify-center gap-2">
          <button className="btn btn-soft !px-3 !py-2 text-sm" onClick={giveHint}><Lightbulb size={15} className="mr-1 inline" />คำใบ้</button>
          <button className="btn !px-3 !py-2 text-sm" disabled={sel === null || pieces[sel]?.placed} onClick={() => sel !== null && rotate(sel)}><RotateCw size={15} className="mr-1 inline" />หมุน</button>
          <button className="btn btn-soft !px-3 !py-2 text-sm" onClick={() => { setPieces(scatter()); setSel(null); sfx.whoosh() }}><RotateCcw size={15} className="mr-1 inline" />สลับใหม่</button>
        </div>
      )}>
      <div ref={stageRef} className="absolute inset-0">
        {/* characters walk closer as the heart heals */}
        <motion.div className="pointer-events-none absolute bottom-1 z-0" animate={{ left: `${catX}%` }} transition={{ duration: 1.3, ease: 'easeInOut' }} style={{ transform: 'translateX(-10%)' }}>
          <Critter species="cat" expr={catExpr} pose={pose('c')} size={charSize} facing={1} />
        </motion.div>
        <motion.div className="pointer-events-none absolute bottom-1 z-0" animate={{ left: `${huskyX}%` }} transition={{ duration: 1.3, ease: 'easeInOut' }} style={{ transform: 'translateX(-90%)' }}>
          <Critter species="husky" expr={huskyExpr} pose={pose('h')} size={charSize * 1.05} facing={-1} wag={prog > 0.6} look={-1} />
        </motion.div>

        <svg ref={svg} viewBox="-200 -175 400 440" className="absolute inset-0 z-10 h-full w-full touch-none" preserveAspectRatio="xMidYMid meet"
          onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerDown={() => setSel(null)} role="application" aria-label="จิ๊กซอว์หัวใจ">
          <defs>
            <clipPath id="hh-clip"><path d={HEART} /></clipPath>
            <radialGradient id="hh-glow"><stop offset="0" stopColor="#fff" stopOpacity=".9" /><stop offset="1" stopColor="#FFB3C8" stopOpacity="0" /></radialGradient>
            <filter id="hh-soft"><feGaussianBlur stdDeviation="6" /></filter>
          </defs>
          <motion.circle cx="0" cy={CY} r="170" fill="url(#hh-glow)" animate={{ opacity: [0.25 + prog * 0.4, 0.45 + prog * 0.5, 0.25 + prog * 0.4], scale: hugged ? [1, 1.12, 1] : 1 }} transition={{ repeat: Infinity, duration: 2 }} />
          <path d={HEART} fill="rgba(255,255,255,.35)" stroke="#fff" strokeWidth="3" strokeDasharray="10 8" />
          {WEDGES.map((w, i) => (
            <path key={i} d={w.d} clipPath="url(#hh-clip)" fill="none" stroke="rgba(255,255,255,.55)" strokeWidth="1.5" />
          ))}
          {hint !== null && (
            <motion.path d={WEDGES[hint].d} clipPath="url(#hh-clip)" fill="#FFF3B0" initial={{ opacity: 0 }} animate={{ opacity: [0, 0.9, 0.2, 0.9, 0] }} transition={{ duration: 2.1 }} />
          )}
          {order.map((i) => {
            const p = pieces[i], w = WEDGES[i]
            return (
              <g key={i} onPointerDown={down(i)} style={{
                transform: `translate(${p.x}px, ${p.y}px) translate(${w.cx}px, ${w.cy}px) rotate(${p.rot}deg) translate(${-w.cx}px, ${-w.cy}px)`,
                transition: drag === i ? 'none' : 'transform .28s cubic-bezier(.3,1.4,.5,1)', cursor: p.placed ? 'default' : 'grab',
              }}>
                <g clipPath="url(#hh-clip)">
                  <path d={w.d} fill={COLORS[i]} stroke="#fff" strokeWidth={sel === i ? 6 : 3}
                    style={{ filter: p.placed ? 'drop-shadow(0 0 6px rgba(255,180,200,.9))' : sel === i ? 'drop-shadow(0 0 10px #fff)' : 'drop-shadow(0 4px 4px rgba(90,40,80,.25))' }} />
                  <clipPath id={`hh-w${i}`}><path d={w.d} /></clipPath>
                  <path d={HEART} fill="none" stroke="#fff" strokeWidth="5" clipPath={`url(#hh-w${i})`} />
                </g>
                <text x={w.cx} y={w.cy + 6} textAnchor="middle" fontSize="18" fontWeight="800" fill="#fff" stroke="#D95A87" strokeWidth="3" paintOrder="stroke" pointerEvents="none">{i + 1}</text>
                {hint === i && !p.placed && <motion.circle cx={w.cx} cy={w.cy} r="34" fill="none" stroke="#FFE08A" strokeWidth="5" animate={{ opacity: [1, 0.2, 1] }} transition={{ repeat: Infinity, duration: 0.6 }} />}
              </g>
            )
          })}
          {done && <motion.path d={HEART} fill="none" stroke="#fff" strokeWidth="6" initial={{ opacity: 0 }} animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1.4 }} style={{ filter: 'drop-shadow(0 0 12px #ff8fb1)' }} />}
        </svg>

        <div className="pointer-events-none absolute inset-x-2 top-1 z-20 flex flex-wrap justify-center gap-1">
          {SKILLS.map((s, i) => pieces[i].placed && (
            <motion.span key={s} initial={{ scale: 0 }} animate={{ scale: 1 }} className="rounded-full bg-white/85 px-2 py-0.5 text-[10px] font-semibold shadow-sm sm:text-[11px]">{i + 1}. {s}</motion.span>
          ))}
        </div>
      </div>
    </GameFrame>
  )
}
