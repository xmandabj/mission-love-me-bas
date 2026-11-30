import { AnimatePresence, motion } from 'framer-motion'
import { FlipHorizontal, RotateCw, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useChVal } from '../chapter'
import { fx } from '../fx'
import { GameFrame, Pill, useLoop, useSize, type GameProps } from '../gamekit'
import { Critter, type Expr, type Pose } from '../rig'
import { sfx } from '../sound'
import { buzz } from '../state'
import { toast } from '../ui'

/**
 * BUILD OUR LITTLE HOME — drag furniture into the cottage. Each core item stands for a healthy habit.
 * Layout is saved locally; เบญ and บาส wander the room and use what Bas placed.
 */
type Kind = 'sofa' | 'window' | 'lamp' | 'calendar' | 'phone' | 'photo' | 'bed' | 'door' | 'cushion' | 'flowers' | 'rug'
type Item = { id: string; k: Kind; x: number; y: number; flip: boolean; rot: number }
const CORE: Kind[] = ['sofa', 'window', 'lamp', 'calendar', 'phone', 'photo', 'bed', 'door']
const INFO: Record<Kind, { t: string; m?: string; w: number }> = {
  sofa: { t: 'โซฟา', m: 'โซฟา = เวลาคุณภาพด้วยกัน', w: 30 },
  window: { t: 'หน้าต่าง', m: 'หน้าต่าง = พื้นที่ส่วนตัวของกันและกัน', w: 20 },
  lamp: { t: 'โคมไฟ', m: 'โคมไฟ = ความรู้สึกปลอดภัย', w: 10 },
  calendar: { t: 'ปฏิทิน', m: 'ปฏิทิน = วางแผนด้วยกัน', w: 11 },
  phone: { t: 'โทรศัพท์', m: 'โทรศัพท์ = การสื่อสาร', w: 9 },
  photo: { t: 'กรอบรูป', m: 'กรอบรูป = ชื่นชมกันและกัน', w: 11 },
  bed: { t: 'เตียง', m: 'เตียง = พักผ่อนและเคารพขอบเขต', w: 30 },
  door: { t: 'ประตู', m: 'ประตู = เคารพการตัดสินใจของกัน', w: 15 },
  cushion: { t: 'หมอนอิง', w: 9 },
  flowers: { t: 'แจกันดอกไม้', w: 9 },
  rug: { t: 'พรม', w: 32 },
}
const KINDS = Object.keys(INFO) as Kind[]

function Art({ k }: { k: Kind }): ReactNode {
  const s = { stroke: '#8B5E54', strokeWidth: 2.5, strokeLinejoin: 'round' as const }
  switch (k) {
    case 'sofa': return <svg viewBox="0 0 120 70"><rect x="8" y="20" width="104" height="32" rx="14" fill="#F5ADC4" {...s} /><rect x="2" y="30" width="20" height="30" rx="9" fill="#F79BB9" {...s} /><rect x="98" y="30" width="20" height="30" rx="9" fill="#F79BB9" {...s} /><rect x="20" y="38" width="80" height="18" rx="7" fill="#FFD0DE" {...s} /><path d="M60 40 v14" {...s} /><rect x="16" y="58" width="6" height="10" fill="#8B5E54" /><rect x="98" y="58" width="6" height="10" fill="#8B5E54" /></svg>
    case 'window': return <svg viewBox="0 0 90 90"><rect x="15" y="10" width="60" height="62" rx="28" fill="#BFE3FA" {...s} /><path d="M45 10 v62 M15 44 h60" stroke="#fff" strokeWidth="4" /><circle cx="58" cy="28" r="7" fill="#FFF1B8" /><path d="M6 6 Q20 44 10 84 h12 Q30 44 22 6Z M84 6 Q70 44 80 84 h-12 Q60 44 68 6Z" fill="#DCCCF4" {...s} /><rect x="2" y="2" width="86" height="7" rx="3" fill="#C99A8A" /></svg>
    case 'lamp': return <svg viewBox="0 0 40 90"><circle cx="20" cy="22" r="20" fill="#FFF3B0" opacity=".55" /><path d="M6 30 L12 6 h16 L34 30Z" fill="#FFE3B0" {...s} /><rect x="18" y="30" width="4" height="48" fill="#8B5E54" /><ellipse cx="20" cy="82" rx="13" ry="5" fill="#C99A8A" {...s} /></svg>
    case 'calendar': return <svg viewBox="0 0 50 54"><rect x="3" y="8" width="44" height="42" rx="6" fill="#fff" {...s} /><rect x="3" y="8" width="44" height="12" rx="5" fill="#F5ADC4" {...s} /><path d="M14 4 v8 M36 4 v8" {...s} />{[0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => <rect key={`${r}${c}`} x={9 + c * 9} y={25 + r * 8} width="6" height="5" rx="1" fill={r === 1 && c === 2 ? '#E8799F' : '#F2E3DA'} />))}</svg>
    case 'phone': return <svg viewBox="0 0 40 50"><rect x="4" y="16" width="32" height="30" rx="8" fill="#FFC6A8" {...s} /><path d="M4 18 Q20 2 36 18" fill="#F79BB9" {...s} /><circle cx="20" cy="31" r="7" fill="#fff" {...s} /><circle cx="20" cy="31" r="2.5" fill="#8B5E54" /></svg>
    case 'photo': return <svg viewBox="0 0 50 50"><rect x="3" y="3" width="44" height="44" rx="6" fill="#F7D8A8" {...s} /><rect x="9" y="9" width="32" height="32" rx="3" fill="#FFE9F0" /><path d="M25 34 C10 24 16 13 25 20 C34 13 40 24 25 34Z" fill="#E8799F" /></svg>
    case 'bed': return <svg viewBox="0 0 120 70"><rect x="4" y="8" width="20" height="56" rx="6" fill="#C99A8A" {...s} /><rect x="10" y="28" width="106" height="28" rx="8" fill="#fff" {...s} /><rect x="40" y="24" width="78" height="32" rx="10" fill="#DCCCF4" {...s} /><path d="M48 36 h60 M48 46 h60" stroke="#fff" strokeWidth="3" /><ellipse cx="28" cy="30" rx="12" ry="7" fill="#FFD0DE" {...s} /><rect x="12" y="56" width="6" height="10" fill="#8B5E54" /><rect x="106" y="56" width="6" height="10" fill="#8B5E54" /></svg>
    case 'door': return <svg viewBox="0 0 60 100"><path d="M6 98 V30 Q6 4 30 4 Q54 4 54 30 V98Z" fill="#D9A37F" {...s} /><path d="M14 92 V34 Q14 14 30 14 Q46 14 46 34 V92Z" fill="#E8B996" /><circle cx="44" cy="60" r="3.5" fill="#FFD75E" {...s} /><path d="M30 28 C22 22 22 14 30 18 C38 14 38 22 30 28Z" fill="#F79BB9" /></svg>
    case 'cushion': return <svg viewBox="0 0 40 40"><path d="M20 36 C-2 20 6 2 20 12 C34 2 42 20 20 36Z" fill="#FF9DB5" {...s} /></svg>
    case 'flowers': return <svg viewBox="0 0 40 56"><path d="M20 30 v-14 M20 30 l-8 -12 M20 30 l8 -12" stroke="#6DB58A" strokeWidth="3" />{[[20, 12, '#F79BB9'], [10, 16, '#FFE08A'], [30, 16, '#DCCCF4']].map(([x, y, c], i) => <circle key={i} cx={x} cy={y} r="6" fill={c as string} {...s} strokeWidth="1.5" />)}<path d="M10 30 h20 l-3 24 h-14Z" fill="#B9D9F5" {...s} /></svg>
    case 'rug': return <svg viewBox="0 0 140 50"><ellipse cx="70" cy="25" rx="68" ry="22" fill="#FFE1EA" {...s} /><ellipse cx="70" cy="25" rx="52" ry="15" fill="none" stroke="#F5ADC4" strokeWidth="4" strokeDasharray="8 6" /><path d="M70 32 C58 24 62 16 70 21 C78 16 82 24 70 32Z" fill="#F79BB9" /></svg>
  }
}

type Pet = { x: number; y: number; tx: number; ty: number; wait: number; pose: Pose; expr: Expr; face: 1 | -1; at?: Kind }
const ACT: Partial<Record<Kind, { cat: [Pose, Expr]; husky: [Pose, Expr]; line?: string }>> = {
  sofa: { cat: ['idle', 'happy'], husky: ['idle', 'happy'], line: 'นั่งด้วยกันตรงนี้นะ' },
  lamp: { cat: ['idle', 'blush'], husky: ['idle', 'thoughtful'] },
  phone: { cat: ['wave', 'excited'], husky: ['paw', 'happy'], line: 'ฮัลโหล~ คิดถึงนะ' },
  bed: { cat: ['sleep', 'sleep'], husky: ['sleep', 'sleep'] },
  photo: { cat: ['idle', 'love'], husky: ['idle', 'blush'] },
  calendar: { cat: ['jump', 'excited'], husky: ['idle', 'thoughtful'], line: 'วีคนี้เจอกันวันไหนดี' },
  door: { cat: ['wave', 'happy'], husky: ['wave', 'happy'] },
  window: { cat: ['idle', 'normal'], husky: ['idle', 'normal'] },
  rug: { cat: ['roll', 'laugh'], husky: ['idle', 'laugh'] },
  cushion: { cat: ['idle', 'blush'], husky: ['idle', 'happy'] },
  flowers: { cat: ['eat', 'happy'], husky: ['idle', 'happy'] },
}
const uid = () => Math.random().toString(36).slice(2, 9)

export function BuildHome(props: GameProps) {
  const [k, setK] = useState(0)
  return <Home key={k} {...props} replay={() => setK((v) => v + 1)} />
}

function Home({ onExit, onWin, replay }: GameProps & { replay: () => void }) {
  const [items, setItems] = useChVal<Item[]>('home.layout', [])
  const [won, setWon] = useChVal<boolean>('home.won', false)
  const [sel, setSel] = useState<string | null>(null)
  const [ghost, setGhost] = useState<{ k: Kind; x: number; y: number } | null>(null)
  const [moveId, setMoveId] = useState<string | null>(null)
  const [result, setResult] = useState(false)
  const [say, setSay] = useState<{ who: 'cat' | 'husky'; t: string } | null>(null)
  const [roomRef, room] = useSize<HTMLDivElement>()
  const grab = useRef({ dx: 0, dy: 0, sx: 0, sy: 0, moved: false })
  const [pets, setPets] = useState<{ cat: Pet; husky: Pet }>({
    cat: { x: 35, y: 78, tx: 35, ty: 78, wait: 1, pose: 'idle', expr: 'happy', face: 1 },
    husky: { x: 62, y: 80, tx: 62, ty: 80, wait: 2, pose: 'idle', expr: 'happy', face: -1 },
  })
  const placedCore = CORE.filter((c) => items.some((i) => i.k === c))
  const startedComplete = useRef(placedCore.length >= CORE.length)
  const trayStart = useRef({ x: 0, y: 0 })

  const pct = (cx: number, cy: number) => {
    const r = roomRef.current!.getBoundingClientRect()
    return { x: Math.max(2, Math.min(98, ((cx - r.left) / r.width) * 100)), y: Math.max(4, Math.min(97, ((cy - r.top) / r.height) * 100)), inside: cx >= r.left && cx <= r.right && cy >= r.top && cy <= r.bottom }
  }
  const announce = (k: Kind) => { if (INFO[k].m && !items.some((i) => i.k === k)) toast(INFO[k].m!) }

  // drag a new item out of the tray
  const trayDown = (k: Kind) => (e: React.PointerEvent) => {
    e.preventDefault(); (e.target as Element).setPointerCapture?.(e.pointerId)
    trayStart.current = { x: e.clientX, y: e.clientY }
    setGhost({ k, x: e.clientX, y: e.clientY }); sfx.pop()
  }
  const trayMove = (e: React.PointerEvent) => { if (ghost) setGhost({ ...ghost, x: e.clientX, y: e.clientY }) }
  const trayUp = (e: React.PointerEvent) => {
    if (!ghost) return
    const p = pct(e.clientX, e.clientY)
    if (Math.hypot(e.clientX - trayStart.current.x, e.clientY - trayStart.current.y) < 8) { trayTap(ghost.k); setGhost(null); return }
    if (p.inside) {
      const it: Item = { id: uid(), k: ghost.k, x: p.x, y: p.y, flip: false, rot: 0 }
      announce(ghost.k); setItems((a) => [...a, it]); setSel(it.id); sfx.good(); buzz(10)
      fx.burst(e.clientX, e.clientY, 'star', 8, ['#FFD75E', '#fff', '#FFB3C8'])
    }
    setGhost(null)
  }
  const trayTap = (k: Kind) => {
    // keyboard / tap fallback: drop it in the middle of the room
    const it: Item = { id: uid(), k, x: 30 + Math.random() * 40, y: 45 + Math.random() * 30, flip: false, rot: 0 }
    announce(k); setItems((a) => [...a, it]); setSel(it.id); sfx.good()
  }

  // move placed items
  const itemDown = (id: string) => (e: React.PointerEvent) => {
    e.stopPropagation(); roomRef.current?.setPointerCapture(e.pointerId)
    const it = items.find((i) => i.id === id)!; const p = pct(e.clientX, e.clientY)
    grab.current = { dx: p.x - it.x, dy: p.y - it.y, sx: e.clientX, sy: e.clientY, moved: false }
    setMoveId(id); setSel(id)
  }
  const roomMove = (e: React.PointerEvent) => {
    if (!moveId) return
    if (Math.hypot(e.clientX - grab.current.sx, e.clientY - grab.current.sy) > 5) grab.current.moved = true
    const p = pct(e.clientX, e.clientY)
    setItems((a) => a.map((i) => (i.id === moveId ? { ...i, x: Math.max(3, Math.min(97, p.x - grab.current.dx)), y: Math.max(6, Math.min(96, p.y - grab.current.dy)) } : i)))
  }
  const roomUp = () => { if (moveId && grab.current.moved) sfx.tick(); setMoveId(null) }
  const edit = (f: (i: Item) => Item | null) => { setItems((a) => a.flatMap((i) => (i.id === sel ? (f(i) ? [f(i)!] : []) : [i]))); sfx.pop() }

  useEffect(() => {
    if (placedCore.length < CORE.length) { startedComplete.current = false; return }
    if (result || startedComplete.current) return
    setResult(true)
    setPets((p) => ({ cat: { ...p.cat, pose: 'jump', expr: 'love', wait: 4 }, husky: { ...p.husky, pose: 'wave', expr: 'love', wait: 4 } }))
    fx.confetti(90); setTimeout(() => fx.heartFirework(), 400)
    if (!won) { setWon(true); onWin(3) }
  }, [placedCore.length, result, won, setWon, onWin])

  // wandering + using furniture
  useLoop((dt) => {
    setPets((prev) => {
      const next = { ...prev }
      for (const who of ['cat', 'husky'] as const) {
        const p = { ...prev[who] }
        const d = Math.hypot(p.tx - p.x, p.ty - p.y)
        if (d > 0.6) {
          const sp = 9 * dt
          p.x += ((p.tx - p.x) / d) * Math.min(sp, d); p.y += ((p.ty - p.y) / d) * Math.min(sp, d)
          p.pose = 'walk'; p.face = p.tx > p.x ? 1 : -1
          if (Math.hypot(p.tx - p.x, p.ty - p.y) <= 0.6 && p.at) {
            const a = ACT[p.at]
            if (a) { [p.pose, p.expr] = a[who]; if (a.line && Math.random() < 0.6) setTimeout(() => setSay({ who, t: a.line! }), 0) }
            else { p.pose = 'idle'; p.expr = 'happy' }
          } else if (Math.hypot(p.tx - p.x, p.ty - p.y) <= 0.6) { p.pose = 'idle'; p.expr = 'happy' }
        } else {
          p.wait -= dt
          if (p.wait <= 0) {
            const usable = items.filter((i) => ACT[i.k])
            const other = prev[who === 'cat' ? 'husky' : 'cat']
            if (usable.length && Math.random() < 0.75) {
              // the pair likes to share the sofa / bed / rug
              const pick = other.at && Math.random() < 0.45 ? usable.find((i) => i.k === other.at) ?? usable[Math.floor(Math.random() * usable.length)] : usable[Math.floor(Math.random() * usable.length)]
              p.at = pick.k; p.tx = Math.max(8, Math.min(92, pick.x + (who === 'cat' ? -6 : 6))); p.ty = Math.max(58, Math.min(92, pick.y + 8))
            } else { p.at = undefined; p.tx = 10 + Math.random() * 80; p.ty = 62 + Math.random() * 28 }
            p.wait = 2.5 + Math.random() * 3
          }
        }
        next[who] = p
      }
      return next
    })
  })
  useEffect(() => { if (!say) return; const t = setTimeout(() => setSay(null), 2400); return () => clearTimeout(t) }, [say])

  const W = room.w || 340
  const petSize = Math.max(56, Math.min(W * 0.17, 120))
  const selItem = items.find((i) => i.id === sel)
  const sorted = [...items].sort((a, b) => (a.k === 'rug' ? -1 : b.k === 'rug' ? 1 : 0) || a.y - b.y)

  return (
    <GameFrame title="Build Our Little Home ♡" bg="linear-gradient(#FFE9DC,#F9D5E2)" onExit={onExit} onReplay={replay}
      hint="ลากของจากถาดด้านล่างไปวางในบ้าน ลากซ้ำเพื่อย้าย แตะเพื่อแก้ไข"
      hud={<><Pill>🏡 ของสำคัญ {placedCore.length}/8</Pill><Pill>🪑 ทั้งหมด {items.length}</Pill></>}
      result={result ? { win: true, stars: 3, title: 'บ้านของเราสองตัว ♡', line: 'บ้านนี้ถูกบันทึกไว้แล้วนะ', extra: <button className="btn btn-soft !py-1 text-sm" onClick={() => setResult(false)}>ตกแต่งต่อ 🛋️</button> } : null}
      controls={
        <div className="glass scroll-y flex gap-1.5 overflow-x-auto !rounded-[20px] p-2" onPointerMove={trayMove} onPointerUp={trayUp} onPointerCancel={() => setGhost(null)}>
          {KINDS.map((k) => (
            <button key={k} style={{ touchAction: 'pan-x' }} className={`relative flex w-[66px] flex-none select-none flex-col items-center rounded-2xl border-2 border-white p-1 ${CORE.includes(k) && !items.some((i) => i.k === k) ? 'bg-[#FFF3C4]' : 'bg-white/80'}`}
              onPointerDown={trayDown(k)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && trayTap(k)} aria-label={`วาง${INFO[k].t}`}>
              <div className="pointer-events-none h-10 w-12">{Art({ k })}</div>
              <span className="pointer-events-none text-[10px] font-bold leading-tight">{INFO[k].t}</span>
              {CORE.includes(k) && items.some((i) => i.k === k) && <span className="absolute -right-1 -top-1 text-xs">💗</span>}
            </button>
          ))}
        </div>
      }>
      <div className="absolute inset-0 flex items-center justify-center p-2">
        <div ref={roomRef} className="relative h-full max-h-[620px] w-full max-w-[760px] touch-none overflow-hidden rounded-[28px] border-4 border-white shadow-[0_14px_40px_rgba(90,40,80,.3)]"
          onPointerMove={roomMove} onPointerUp={roomUp} onPointerCancel={roomUp} onPointerDown={() => setSel(null)}>
          {/* cottage interior */}
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
            <defs><pattern id="wp" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#FFF1E8" /><circle cx="4" cy="4" r=".9" fill="#F9C9D8" /></pattern></defs>
            <rect width="100" height="56" fill="url(#wp)" />
            <rect y="54" width="100" height="3" fill="#E7C0A9" />
            <rect y="57" width="100" height="43" fill="#E9C3A4" />
            {Array.from({ length: 8 }, (_, i) => <path key={i} d={`M${i * 14 - 4} 57 L${i * 14 - 14} 100`} stroke="#D9AE8E" strokeWidth=".6" />)}
            <path d="M0 0 L100 0 L100 6 Q50 12 0 6Z" fill="#F5ADC4" opacity=".55" />
          </svg>
          {[0, 1, 2, 3].map((i) => <span key={i} className="a-twinkle pointer-events-none absolute text-xs" style={{ left: `${12 + i * 24}%`, top: `${4 + (i % 2) * 3}%`, animationDelay: `${i * 0.5}s` }}>✨</span>)}

          {sorted.map((it) => {
            const w = (INFO[it.k].w / 100) * W
            return (
              <div key={it.id} onPointerDown={itemDown(it.id)} className="absolute touch-none select-none"
                style={{ left: `${it.x}%`, top: `${it.y}%`, width: w, transform: `translate(-50%,-50%) rotate(${it.rot}deg) scaleX(${it.flip ? -1 : 1})`, zIndex: it.k === 'rug' ? 1 : Math.round(it.y) + 2, cursor: 'grab',
                  filter: sel === it.id ? 'drop-shadow(0 0 6px #fff) drop-shadow(0 0 10px #ff8fb1)' : 'drop-shadow(0 3px 3px rgba(90,50,40,.25))' }}>
                {Art({ k: it.k })}
              </div>
            )
          })}

          {(['cat', 'husky'] as const).map((who) => {
            const p = pets[who]
            return (
              <div key={who} className="pointer-events-none absolute" style={{ left: `${p.x}%`, top: `${p.y}%`, transform: 'translate(-50%,-88%)', zIndex: Math.round(p.y) + 3 }}>
                <AnimatePresence>{say?.who === who && <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-2xl bg-white/95 px-2 py-0.5 text-[11px] font-bold shadow">{say.t}</motion.div>}</AnimatePresence>
                <Critter species={who} expr={p.expr} pose={p.pose} facing={p.face} size={who === 'husky' ? petSize * 1.05 : petSize} wag={who === 'husky'} />
              </div>
            )
          })}

          {selItem && !moveId && (
            <div className="absolute z-[200] flex gap-1 rounded-full bg-white/95 p-1 shadow-lg" style={{ left: `${selItem.x}%`, top: `${Math.max(6, selItem.y - 14)}%`, transform: 'translate(-50%,-50%)' }} onPointerDown={(e) => e.stopPropagation()}>
              <button aria-label="กลับด้าน" className="grid h-8 w-8 place-items-center rounded-full bg-[#FFE1EA]" onClick={() => edit((i) => ({ ...i, flip: !i.flip }))}><FlipHorizontal size={15} /></button>
              <button aria-label="หมุน" className="grid h-8 w-8 place-items-center rounded-full bg-[#E3EEFC]" onClick={() => edit((i) => ({ ...i, rot: (i.rot + 15) % 360 }))}><RotateCw size={15} /></button>
              <button aria-label="ลบ" className="grid h-8 w-8 place-items-center rounded-full bg-[#FFE3D4]" onClick={() => { edit(() => null); setSel(null) }}><Trash2 size={15} /></button>
            </div>
          )}
        </div>
      </div>
      {ghost && (
        <div className="pointer-events-none fixed z-[300] w-20 opacity-90" style={{ left: ghost.x, top: ghost.y, transform: 'translate(-50%,-50%) scale(1.1)' }}>{Art({ k: ghost.k })}</div>
      )}
    </GameFrame>
  )
}
