import { AnimatePresence, motion } from 'framer-motion'
import { BedDouble, BookOpen, Check, CookingPot, Copy, Download, Flower2, MessageCircleHeart, Share2, Sofa } from 'lucide-react'
import { useEffect, useRef, useState, type MouseEvent as RMouse } from 'react'
import { fx } from './fx'
import { Critter } from './rig'
import { useFinish, useStars } from './levels'
import { useMusic } from './music'
import { sfx } from './sound'
import { buzz, useGame, type Choice } from './state'
import { Art, BlurBg, Bubble, Draggable, HiddenHeart, Hotspot, Meter, Reward, STK, Scene, SoundToggle, Sticker, Typewriter, asset, levelTitle, toast } from './ui'

const center = () => [window.innerWidth / 2, window.innerHeight / 2] as const

// ================================================================ LEVEL 5
const CAT_ACTS = ['ทำงาน', 'อ่านหนังสือ', 'เล่นกับเพื่อน', 'ดูแลตัวเอง', 'นอนกลางวัน']
const HUSKY_ACTS = ['เล่นเกม', 'ทำงาน', 'อยู่กับเพื่อน', 'ออกกำลังกาย', 'พักผ่อน']

function GrowFlower({ g, color }: { g: number; color: string }) {
  const h = 14 + g * 13
  return (
    <svg viewBox="0 0 80 120" className="h-24 w-16 overflow-visible" aria-label={`ดอกไม้โต ${g} จาก 5`} role="img">
      <path d="M22 96 h36 l-5 22 h-26z" fill="#E9967A" stroke="#fff" strokeWidth="2" />
      <motion.path d={`M40 98 Q${36 + g} ${98 - h / 2} 40 ${98 - h}`} stroke="#6DB58A" strokeWidth="4" fill="none" strokeLinecap="round" initial={false} animate={{ pathLength: 1 }} />
      {g >= 1 && <motion.path initial={{ scale: 0 }} animate={{ scale: 1 }} d="M40 88 q-14 -8 -16 4 q10 6 16 -4" fill="#8FD0A6" />}
      {g >= 2 && <motion.path initial={{ scale: 0 }} animate={{ scale: 1 }} d="M40 76 q14 -8 16 4 q-10 6 -16 -4" fill="#8FD0A6" />}
      {g >= 3 && (
        <motion.g initial={{ scale: 0 }} animate={{ scale: g >= 5 ? 1.25 : g >= 4 ? 0.9 : 0.5 }} style={{ transformOrigin: `40px ${98 - h}px` }} transition={{ type: 'spring' }}>
          {g >= 4 ? [0, 60, 120, 180, 240, 300].map((a) => <ellipse key={a} cx="40" cy={98 - h - 10} rx="6" ry="10" fill={color} stroke="#fff" strokeWidth="1" transform={`rotate(${a} 40 ${98 - h})`} />) : <circle cx="40" cy={98 - h} r="9" fill={color} />}
          <circle cx="40" cy={98 - h} r="5" fill="#FFE08A" />
        </motion.g>
      )}
    </svg>
  )
}
const HEART_PTS = Array.from({ length: 16 }, (_, i) => { const t = (i / 16) * Math.PI * 2; return [16 * Math.sin(t) ** 3, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))] })

export function Level5() {
  const [cat, setCat] = useState<number[]>([])
  const [husky, setHusky] = useState<number[]>([])
  const [bloom, setBloom] = useState(false)
  const { won, win, exit } = useFinish(5)
  const water = (who: 'cat' | 'husky', i: number, e: RMouse) => {
    const [list, setList] = who === 'cat' ? [cat, setCat] : [husky, setHusky]
    if (list.includes(i)) return
    sfx.pop(); buzz(); fx.drops(e.clientX, e.clientY)
    const next = [...list, i]
    setList(next)
    const other = who === 'cat' ? husky : cat
    if (next.length === 5 && other.length === 5) setTimeout(() => { setBloom(true); sfx.sparkle(); fx.burst(...center(), 'heart', 30); fx.burst(...center(), 'petal', 30) }, 700)
    else if (next.length === 5) toast(who === 'cat' ? 'ดอกไม้ของแมวส้มบานแล้ว! ดอกของบาสล่ะ?' : 'ดอกไม้ของบาสบานแล้ว! ดอกของแมวส้มล่ะ?')
  }
  const col = (who: 'cat' | 'husky', acts: string[], list: number[], color: string, bg: string) => (
    <div className="flex-1 rounded-3xl border-2 border-white p-2 text-center" style={{ background: bg }}>
      <div className="flex items-center justify-center gap-1.5 text-sm font-bold"><Sticker {...(who === 'cat' ? STK.cat : STK.husky)} size={34} />{who === 'cat' ? 'ดอกไม้ของเบญ' : 'ดอกไม้ของบาส'}</div>
      <div className="flex justify-center"><GrowFlower g={list.length} color={color} /></div>
      <div className="space-y-1">
        {acts.map((a, i) => (
          <motion.button key={a} whileTap={{ scale: 0.94 }} onClick={(e) => water(who, i, e)} disabled={list.includes(i)}
            className={`chip w-full !py-1 text-xs ${list.includes(i) ? '!bg-white/50 opacity-70' : ''}`}>{list.includes(i) ? '💧' : '🚿'} {a}</motion.button>
        ))}
      </div>
    </div>
  )
  return (
    <Scene img="level-05-personal-space" title={levelTitle(5)} hint="แตะกิจกรรมของแต่ละตัว เพื่อรดน้ำดอกไม้ของตัวเอง"
      art={<>
        <HiddenHeart id="h-l5" style={{ left: '47%', top: '4%' }} />
        <Hotspot x={4} y={34} w={48} h={50} label="แมวส้มกำลังทำงาน" onTap={() => { sfx.meow(); toast('แมวส้มกำลังตั้งใจทำงาน ฟังเพลงเพลิน ๆ มีความสุขด้วยตัวเองได้นะ') }} />
        <Hotspot x={58} y={34} w={40} h={50} label="ไซบีเรียนกำลังเล่นเกม" onTap={() => { sfx.woof(); toast('บาสกำลังเล่นเกม ปล่อยให้สนุกเต็มที่เลย ไม่กวนน้า') }} />
        {bloom && (
          <motion.svg viewBox="-24 -24 48 48" className="absolute inset-[12%]" initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring' }}>
            {HEART_PTS.map(([x, y], i) => (
              <motion.g key={i} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: i * 0.07 }}>
                {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx={x} cy={y - 1.6} rx="1.1" ry="1.8" fill={i % 2 ? '#FF9DB5' : '#9CCBF5'} stroke="#fff" strokeWidth=".25" transform={`rotate(${a} ${x} ${y})`} />)}
                <circle cx={x} cy={y} r=".9" fill="#FFE08A" />
              </motion.g>
            ))}
          </motion.svg>
        )}
        {bloom && <div className="absolute inset-x-[3%] bottom-[3%]"><Bubble side="none" className="!text-[13px]"><Typewriter text="หนูจะพยายามมีความสุขกับชีวิตตัวเองด้วย ไม่ให้บาสต้องเป็นคนรับผิดชอบความสุขทั้งหมดของหนู" /></Bubble></div>}
      </>}>
      {!bloom ? <>
        <div className="flex gap-2">{col('cat', CAT_ACTS, cat, '#FF9DB5', 'rgba(255,233,222,.75)')}{col('husky', HUSKY_ACTS, husky, '#8FC3F2', 'rgba(228,238,252,.8)')}</div>
        <p className="mt-2 text-center text-xs opacity-80">ดอกไม้สองดอกโตแยกกัน ต่างคนต่างมีเวลาของตัวเอง 🌱</p>
      </> : (
        <div className="text-center">
          <div className="title-font text-lg font-bold text-rose">สวนรูปหัวใจบานแล้ว! 🌷</div>
          <p className="my-2 text-base font-semibold">“เรารักกันได้ โดยที่เรายังเป็นตัวเองได้ทั้งคู่”</p>
          <p className="mb-3 text-sm leading-relaxed">ดอกไม้สองดอกไม่ได้โตในกระถางเดียวกัน แต่พอบานพร้อมกัน ก็กลายเป็นสวนหัวใจได้</p>
          <button className="btn" onClick={() => win(3)}>รับรางวัล ✨</button>
        </div>
      )}
      {won && <Reward n={5} stars={3} quote="เรารักกันได้ โดยที่เรายังเป็นตัวเองได้ทั้งคู่" onNext={exit} />}
    </Scene>
  )
}

// ================================================================ LEVEL 6
const PIECES = [
  { t: 'บอกความรู้สึกตรง ๆ', ok: true }, { t: 'ประชดใส่กัน', ok: false, ex: 'ประชดแล้วอีกฝ่ายต้องเดาอีกชั้น สะพานจะโยกเยกน้า' },
  { t: 'รับฟังกัน', ok: true }, { t: 'ไม่ประชด', ok: true }, { t: 'เงียบหายไปเฉย ๆ', ok: false, ex: 'ขอเวลาพักได้นะ แต่ถ้าหายไปเฉย ๆ อีกฝั่งจะใจหาย ลองบอกกันก่อน' },
  { t: 'ไม่ต้องเดาใจ', ok: true }, { t: 'ขอเวลาพักได้', ok: true }, { t: 'ต้องชนะให้ได้', ok: false, ex: 'เราไม่ได้แข่งกันน้า เราอยู่ทีมเดียวกัน' },
  { t: 'กลับมาคุยกัน', ok: true }, { t: 'ชื่นชมความพยายาม', ok: true }, { t: 'ไม่คาดหวังความสมบูรณ์แบบ', ok: true },
]
export function Level6() {
  const [built, setBuilt] = useState<number[]>([])
  const [picked, setPicked] = useState<number | null>(null)
  const [hug, setHug] = useState(false)
  const { miss, stars } = useStars()
  const { won, win, exit } = useFinish(6)
  const n = built.length
  const place = (i: number) => {
    setPicked(null)
    const p = PIECES[i]
    if (!p.ok) { miss(); toast(p.ex!); return }
    if (built.includes(i)) return
    sfx.good(); buzz()
    const b = [...built, i]
    setBuilt(b)
    if (b.length === 8) setTimeout(() => { setHug(true); sfx.win(); fx.burst(...center(), 'heart', 36) }, 900)
  }
  return (
    <Scene img={hug ? 'level-04-date' : 'level-06-bridge'} title={levelTitle(6)} hint="ลากหรือแตะคำที่ช่วยสร้างสะพาน (ระวังคำที่ทำให้สะพานพัง!)" zoom={hug ? { scale: 1.35, x: -4, y: -2 } : undefined}
      art={<>
        <HiddenHeart id="h-l6" style={{ left: '3%', top: '52%' }} />
        {!hug && <div className="pointer-events-none absolute inset-0 flex overflow-hidden rounded-[30px]">
          {Array.from({ length: 8 }, (_, i) => {
            const order = [0, 7, 1, 6, 2, 5, 3, 4][i] // mist clears from both banks toward the middle
            return <motion.div key={i} className="h-full flex-1 bg-[rgba(245,225,245,.55)] backdrop-blur-[7px]" animate={{ opacity: n > order ? 0 : 1 }} transition={{ duration: 0.8 }} />
          })}
        </div>}
        <div className="absolute inset-x-[3%] bottom-[3%]">
          {hug ? <Bubble side="none" className="!text-[13px]"><Typewriter text="หนูไม่อยากชนะบาสเวลาทะเลาะกัน หนูอยากให้เราชนะปัญหาไปด้วยกัน" /></Bubble>
            : n === 0 && <div className="glass-dark px-3 py-1.5 text-center text-xs">หมอกบังสะพานอยู่... วางคำดี ๆ เพื่อให้สองฝั่งมองเห็นกัน</div>}
        </div>
      </>}>
      <div data-drop="bridge" role="button" tabIndex={0} onClick={() => picked !== null && place(picked)} className={`relative mb-3 rounded-3xl border-2 border-dashed border-white bg-white/50 px-2 pb-2 pt-12 ${picked !== null ? 'ring-2 ring-pinkd/70' : ''}`}>
        <motion.div className="absolute top-1" animate={{ left: `${(n / 8) * 38}%` }} transition={{ type: 'spring', stiffness: 80 }}><Sticker {...STK.catRun} size={42} className={n < 8 ? 'a-walk' : ''} /></motion.div>
        <motion.div className="absolute top-1" animate={{ right: `${(n / 8) * 38}%` }} transition={{ type: 'spring', stiffness: 80 }}><Sticker {...STK.huskyRun} size={42} className={n < 8 ? 'a-walk' : ''} /></motion.div>
        {n === 8 && <motion.div initial={{ scale: 0 }} animate={{ scale: 1.2 }} className="absolute left-1/2 top-0 -translate-x-1/2 text-2xl">💗</motion.div>}
        <div className="grid grid-cols-4 gap-1">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className={`grid min-h-[40px] place-items-center rounded-lg border-2 px-0.5 text-center text-[9.5px] font-semibold leading-tight sm:text-[11px] ${built[i] !== undefined ? 'border-[#C99A6B] bg-[#F3D5B0]' : 'border-white/80 bg-white/30'}`}>
              {built[i] !== undefined ? <motion.span initial={{ scale: 0, rotate: -20 }} animate={{ scale: 1, rotate: 0 }}>{PIECES[built[i]].t}</motion.span> : <span className="opacity-40">แผ่นที่ {i + 1}</span>}
            </div>
          ))}
        </div>
      </div>
      {!hug ? (
        <div className="flex flex-wrap justify-center gap-1.5">
          {PIECES.map((p, i) => built.includes(i) ? null : (
            <Draggable key={i} onDrop={() => place(i)} onTap={() => { setPicked(picked === i ? null : i); sfx.tick() }} selected={picked === i} className="chip !px-2.5 !py-1.5 text-xs sm:text-sm">{p.t}</Draggable>
          ))}
        </div>
      ) : (
        <div className="text-center">
          <div className="title-font text-lg font-bold text-rose">สะพานเสร็จแล้ว! สองตัวได้กอดกัน ♡</div>
          <p className="my-2 text-sm leading-relaxed">สะพานนี้ไม่ต้องสมบูรณ์แบบ แค่เราช่วยกันวางทีละแผ่น ก็เดินมาเจอกันตรงกลางได้</p>
          <button className="btn" onClick={() => win(stars())}>รับรางวัล ✨</button>
        </div>
      )}
      {won && <Reward n={6} stars={stars()} quote="หนูอยากให้เราชนะปัญหาไปด้วยกัน" onNext={exit} />}
    </Scene>
  )
}

// ================================================================ LEVEL 7
const ROOMS = [
  { id: 'living', t: 'ห้องนั่งเล่น', I: Sofa, a: 'หาเวลาอยู่ด้วยกันตามที่ทั้งคู่สะดวก', c: '#FFE1EA' },
  { id: 'bed', t: 'ห้องนอน', I: BedDouble, a: 'ให้พื้นที่พักผ่อนและไม่กดดันกัน', c: '#EBDDFB' },
  { id: 'kitchen', t: 'ห้องครัว', I: CookingPot, a: 'บอกความต้องการตรง ๆ', c: '#FFE3C2' },
  { id: 'garden', t: 'สวน', I: Flower2, a: 'มีชีวิตและความสุขของตัวเอง', c: '#DDF5E3' },
  { id: 'study', t: 'ห้องหนังสือ', I: BookOpen, a: 'รับฟังกันเมื่อมีปัญหา', c: '#D5E8FB' },
]
const BEN_PROMISES = ['จะพยายามไม่ตีความว่าบาสไม่ว่างแปลว่าไม่รัก', 'จะบอกตรง ๆ ว่าน้อยใจเรื่องอะไร', 'จะไม่ให้บาสต้องเดาใจหนูตลอดเวลา', 'จะให้บาสมีพื้นที่ส่วนตัว', 'จะมองเห็นสิ่งที่บาสพยายาม', 'จะค่อย ๆ จัดการความคิดมากของตัวเอง', 'จะไม่ใช้ความกลัวมากดดันบาส']
const ASKS = ['ถ้าไม่ว่าง ช่วยบอกหนูตรง ๆ', 'เป็นฝ่ายชวนนัดหรือชวนคุยบ้าง', 'ถ้าหนูน้อยใจ ช่วยฟังหนูสักนิด', 'ถ้าบาสเหนื่อย บอกหนูได้', 'อย่าให้เราต้องเดาความรู้สึกของกันและกัน', 'ค่อย ๆ ปรับเข้าหากัน']

function OkTalk({ v, on }: { v?: Choice; on: (c: Choice) => void }) {
  return (
    <div className="flex flex-none gap-1">
      <button onClick={() => on('ok')} aria-pressed={v === 'ok'} className={`rounded-full border-2 border-white px-2.5 py-1 text-[11px] font-bold ${v === 'ok' ? 'bg-pinkd text-white' : 'bg-white/80'}`}>โอเค ♡</button>
      <button onClick={() => on('talk')} aria-pressed={v === 'talk'} className={`rounded-full border-2 border-white px-2.5 py-1 text-[11px] font-bold ${v === 'talk' ? 'bg-[#7fb6e8] text-white' : 'bg-white/80'}`}>ขอคุยก่อน</button>
    </div>
  )
}
export function Level7() {
  const { save, set } = useGame()
  const [phase, setPhase] = useState<'rooms' | 'ben' | 'asks'>('rooms')
  const [room, setRoom] = useState(ROOMS[0].id)
  const { won, win, exit } = useFinish(7)
  const r = ROOMS.find((x) => x.id === room)!
  const allRooms = ROOMS.every((x) => save.rooms[x.id])
  const answer = (id: string, c: Choice) => {
    set((s) => ({ rooms: { ...s.rooms, [id]: c } })); buzz()
    if (c === 'ok') { sfx.good(); fx.burst(...center(), 'heart', 8) } else { sfx.pop(); toast('ได้เลย! ข้อนี้เก็บไว้คุยกันอีกทีนะ ไม่ต้องฝืนตกลงเลย') }
    const next = ROOMS.find((x) => !save.rooms[x.id] && x.id !== id)
    if (next) setTimeout(() => setRoom(next.id), 500)
  }
  return (
    <Scene img="level-07-home" title={levelTitle(7)} hint="เลือก “วิธีดูแลกัน” ที่บาสสบายใจจะทำร่วมกัน — ไม่เห็นด้วยก็บอกได้เลย"
      art={<>
        <HiddenHeart id="h-l7" style={{ left: '52%', top: '14%' }} />
        <Hotspot x={22} y={52} w={56} h={34} label="สองตัวนอนกอดกัน" onTap={(e) => { sfx.purr(); fx.rise(e.clientX, e.clientY, 5); toast('ชู่ว์... สองตัวกำลังหลับฝันดี') }} />
        <Hotspot x={58} y={40} w={24} h={22} label="เตาผิง" onTap={() => { sfx.sparkle(); toast('อุ่นจัง 🔥 บ้านคือที่ที่เป็นตัวเองได้ทั้งคู่') }} />
      </>}>
      {phase === 'rooms' && <>
        <div className="mb-2 flex justify-between gap-1">
          {ROOMS.map((x) => (
            <button key={x.id} onClick={() => { setRoom(x.id); sfx.tick() }} aria-label={x.t} className={`relative grid flex-1 place-items-center rounded-2xl border-2 border-white py-2 ${room === x.id ? 'ring-2 ring-pinkd' : ''}`} style={{ background: x.c }}>
              <x.I size={22} /><span className="text-[10px] font-bold">{x.t}</span>
              {save.rooms[x.id] && <span className="absolute -right-1 -top-1 grid h-5 w-5 place-items-center rounded-full bg-white text-[11px] shadow">{save.rooms[x.id] === 'ok' ? '💗' : '💬'}</span>}
            </button>
          ))}
        </div>
        <AnimatePresence mode="wait">
          <motion.div key={r.id} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="rounded-3xl border-2 border-white p-3 text-center" style={{ background: r.c }}>
            <div className="text-xs font-bold text-rose">ข้อตกลงประจำ{r.t}</div>
            <div className="my-2 text-base font-bold">“{r.a}”</div>
            <div className="flex justify-center"><OkTalk v={save.rooms[r.id]} on={(c) => answer(r.id, c)} /></div>
          </motion.div>
        </AnimatePresence>
        <div className="mt-3 text-center"><button className="btn" disabled={!allRooms} onClick={() => { setPhase('ben'); sfx.pop() }}>{allRooms ? 'ดูคำสัญญาของเบญ ▶' : `เดินให้ครบทุกห้องก่อนนะ (${Object.keys(save.rooms).length}/5)`}</button></div>
      </>}
      {phase === 'ben' && <>
        <div className="title-font mb-2 text-center text-lg font-bold text-rose">คำสัญญาของเบญ 🐱</div>
        <div className="space-y-1.5 rounded-3xl border-2 border-white bg-[#FFF3E4]/90 p-3">
          {BEN_PROMISES.map((p, i) => (
            <motion.div key={p} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.22 }} className="flex gap-2 text-[13px] leading-snug sm:text-sm">
              <span className="mt-0.5 grid h-5 w-5 flex-none place-items-center rounded-md bg-pinkd text-white"><Check size={14} strokeWidth={4} /></span>{p}
            </motion.div>
          ))}
        </div>
        <div className="mt-3 text-center"><button className="btn" onClick={() => { setPhase('asks'); sfx.pop() }}>สิ่งเล็ก ๆ ที่อยากขอจากบาส ▶</button></div>
      </>}
      {phase === 'asks' && <>
        <div className="title-font text-center text-lg font-bold text-rose">สิ่งเล็ก ๆ ที่อยากขอจากบาส 🐺</div>
        <p className="mb-2 text-center text-xs">เลือกเฉพาะข้อที่บาสสบายใจ ข้อไหนอยากปรับ กด “ขอคุยก่อน” ได้เลย ไม่มีข้อไหนบังคับ</p>
        <div className="space-y-1.5">
          {ASKS.map((a, i) => (
            <div key={a} className="flex items-center justify-between gap-2 rounded-2xl bg-white/70 px-2.5 py-1.5 text-[13px] leading-snug">
              <span>{a}</span><OkTalk v={save.asks[i]} on={(c) => { set((s) => ({ asks: { ...s.asks, [i]: c } })); sfx.pop(); buzz() }} />
            </div>
          ))}
        </div>
        <input value={save.ownAgreement} onChange={(e) => set({ ownAgreement: e.target.value })} maxLength={120} placeholder="บาสอยากเพิ่มข้อตกลงของตัวเองไหม? (ไม่บังคับ)" className="mt-2 w-full rounded-full border-2 border-white bg-white/85 px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-pinkd" />
        <div className="mt-3 text-center"><button className="btn" onClick={() => win(3)}>สัญญานะ ♡ รับกุญแจบ้าน</button></div>
      </>}
      {won && <Reward n={7} stars={3} quote="ค่อย ๆ ปรับเข้าหากันนะ" onNext={exit} />}
    </Scene>
  )
}

// ================================================================ LEVEL 8 — secret final
const FINAL_LINES = ['บาส...', 'หนูรู้ว่าบางทีหนูงอแงมากไป', 'หนูรู้ว่าบาสก็พยายามแล้ว', 'ขอโทษนะที่บางครั้งหนูทำให้บาสเหนื่อย', 'หนูไม่ได้อยากให้บาสเปลี่ยนตัวเองทั้งหมดเพื่อหนู', 'หนูแค่อยากให้เราค่อย ๆ เรียนรู้กัน', 'หนูจะพยายามเป็นแมวส้มที่เข้าใจบาสมากขึ้นนะ']
const RUN_LINES = ['เอ๊ะ บาสจะกดอะไรอะ!', 'ไม่ให้กดดดด', 'จับไม่ได้หรอก แบร่!', 'บาสสสส 🥺', 'กอดหนูก่อนได้ไหม']

export function Level8() {
  const { save, set, complete, go } = useGame()
  const [phase, setPhase] = useState<'gift' | 'talk' | 'ask' | 'yes' | 'later'>('gift')
  const [li, setLi] = useState(0)
  const [typed, setTyped] = useState(false)
  const [tries, setTries] = useState(0)
  const [pos, setPos] = useState<{ x: number; y: number; from: { x: number; y: number } } | null>(null)
  const runRef = useRef<HTMLButtonElement>(null)
  const timers = useRef<number[]>([])
  const music = useMusic()
  const duck = music.duck

  // the song gets quieter for the emotional question, and comes back when leaving
  useEffect(() => { duck(0.5); fx.petals(true); const t = timers.current; return () => { duck(1); fx.petals(false); t.forEach(clearTimeout) } }, [duck])

  const run = () => {
    const el = runRef.current
    if (!el) return
    const r = el.getBoundingClientRect()
    const W = window.innerWidth, H = window.innerHeight, m = 14
    let x = 0, y = 0
    for (let i = 0; i < 12; i++) { // pick a safe spot away from where the button is now
      x = m + Math.random() * (W - r.width - m * 2)
      y = 70 + Math.random() * (H - r.height - 150)
      if (Math.hypot(x - r.left, y - r.top) > Math.min(W, H) * 0.3) break
    }
    setPos({ x, y, from: { x: r.left, y: r.top } })
    setTries((t) => t + 1)
    sfx.whoosh(); buzz(25)
  }
  const yes = () => {
    set({ final: 'yes' }); complete(8, 3); setPhase('yes')
    sfx.win(); buzz([40, 60, 40, 60, 120])
    fx.confetti(200); fx.petals(true); duck(1.8, 3000)
    for (let i = 0; i < 12; i++) timers.current.push(window.setTimeout(() => { if (i % 2) fx.firework(); else fx.heartFirework(); if (i % 3 === 0) sfx.boom() }, 300 + i * 480))
    timers.current.push(window.setTimeout(() => fx.confetti(120), 1600))
  }
  const later = () => { if (save.final !== 'yes') set({ final: 'later' }); setPhase('later'); sfx.pop() }
  const img = phase === 'yes' ? 'ending-fireworks' : phase === 'gift' ? 'adventure-map' : 'level-08-final-question'
  const runBtn = (
    <button ref={runRef} className="btn btn-gray !px-7 text-lg" onPointerEnter={run} onTouchStart={(e) => { e.preventDefault(); run() }} onFocus={run} onClick={run}>ทิ้ง</button>
  )

  return (
    <div className="absolute inset-0 flex flex-col overflow-hidden">
      <BlurBg img={img} />
      <header className="relative z-20 flex items-start gap-2 px-3 pt-[max(.6rem,env(safe-area-inset-top))]">
        <button className="btn btn-soft !px-3 !py-1.5 text-xs" onClick={() => go({ name: 'map' })}>← กลับแผนที่</button>
        <div className="ribbon title-font min-w-0 flex-1 truncate px-4 py-1.5 text-center text-[15px] font-bold text-rose sm:text-lg">{phase === 'gift' ? '🎁 ภารกิจลับสุดท้าย' : phase === 'yes' ? 'แมวส้มคืนดีแล้ว! ♡' : 'ด่านสุดท้าย: อย่าทิ้งหนูได้ไหม ♡'}</div>
        <SoundToggle />
      </header>

      <div className="scene-body relative z-10">
        {phase === 'gift' ? (
          <div className="m-auto flex flex-col items-center gap-4 text-center">
            <div className="glass px-5 py-3"><div className="title-font text-xl font-bold text-rose">บาสผ่านมาครบทุกด่านและบทพิเศษแล้ว!</div><div className="text-sm">ดึงริบบิ้นทั้งสองข้าง แล้วแตะตราหัวใจเพื่อเปิดนะ</div></div>
            <GiftBox onOpen={() => setPhase('talk')} />
          </div>
        ) : <>
          <Art img={img} big zoom={phase === 'yes' ? { scale: 1.12, x: 0, y: 3 } : undefined} slow>
            {phase === 'yes' && <motion.div initial={{ scale: 0, rotate: -12 }} animate={{ scale: 1, rotate: -4 }} transition={{ type: 'spring', delay: 0.4 }} className="ribbon absolute left-1/2 top-[4%] -translate-x-1/2 whitespace-nowrap px-4 py-1.5 text-sm font-bold text-rose">🏆 Achievement: แมวส้มคืนดีแล้ว!</motion.div>}
            {phase === 'ask' && tries > 0 && <div className="absolute inset-x-[4%] top-[4%]"><Bubble key={tries} side="left" className="!py-2 !text-sm">{RUN_LINES[Math.min(tries, 5) - 1]}</Bubble></div>}
            {phase === 'yes' && <div className="pointer-events-none absolute inset-x-0 bottom-[-6%] flex h-[46%] items-end justify-center">
              <motion.div initial={{ x: -140, y: -10, rotate: -20 }} animate={{ x: [-140, -40, 18], y: [-10, -120, 0], rotate: [-20, 10, -6] }} transition={{ duration: 1.3, times: [0, 0.55, 1], ease: 'easeOut' }} className="relative z-10 -mr-10">
                <Critter species="cat" expr="love" pose="hug" size={150} />
              </motion.div>
              <motion.div initial={{ x: 60, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.6 }}><Critter species="husky" expr="love" pose="hug" size={168} facing={-1} wag /></motion.div>
            </div>}
            {(phase === 'talk' || phase === 'ask') && <div className="pointer-events-none absolute bottom-[2%] right-[2%]"><Critter species="cat" expr={phase === 'ask' ? (tries > 2 ? 'askhug' : 'cry') : li < 3 ? 'cry' : li < 5 ? 'miss' : 'askhug'} pose={phase === 'ask' && tries > 2 ? 'askhug' : 'idle'} size={110} facing={-1} /></div>}
            {(phase === 'talk' || phase === 'ask') && <Hotspot x={8} y={44} w={54} h={44} label="ปลอบแมวส้ม" onTap={(e) => { sfx.purr(); fx.rise(e.clientX, e.clientY, 4) }} />}
          </Art>

          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} className="glass scene-panel scroll-y p-4 text-center sm:p-5">
            {phase === 'talk' && <>
              <div className="min-h-[112px] space-y-1.5 text-left">
                {li > 0 && <p className="text-sm opacity-50">“{FINAL_LINES[li - 1]}”</p>}
                <p className="text-lg font-semibold leading-relaxed">“<Typewriter key={li} text={FINAL_LINES[li]} speed={55} onDone={() => setTyped(true)} />”</p>
              </div>
              <div className="mt-3 flex justify-center gap-2">
                <button className="btn" disabled={!typed} onClick={() => { sfx.tick(); setTyped(false); if (li < FINAL_LINES.length - 1) setLi(li + 1); else setPhase('ask') }}>{li < FINAL_LINES.length - 1 ? 'ฟังต่อ ▶' : '...แล้วไงต่อ?'}</button>
                <button className="btn btn-soft !py-1.5 text-xs" onClick={() => setPhase('ask')}>ข้าม</button>
              </div>
            </>}
            {phase === 'ask' && <>
              <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring' }}>
                <div className="title-font text-[clamp(1.5rem,6vw,2rem)] font-bold text-rose">บาสคะ... เราดีกันนะ?</div>
                <div className="mt-1 text-[15px] font-semibold leading-relaxed">เราลองค่อย ๆ เรียนรู้วิธีอยู่ด้วยกันอีกครั้งได้ไหม</div>
                <div className="title-font mt-1 text-2xl font-bold">อย่าทิ้งหนูได้ไหมคะ 🥺</div>
              </motion.div>
              <div className="mt-5 flex items-center justify-center gap-4">
                <span style={{ visibility: pos ? 'hidden' : 'visible' }}>{!pos ? runBtn : <span className="btn btn-gray !px-7 text-lg">ทิ้ง</span>}</span>
                <motion.button className="btn !px-8 !py-3 text-xl" animate={{ scale: [1, 1.08, 1] }} transition={{ repeat: Infinity, duration: 1.1 }} onClick={yes}>ไม่ทิ้ง 💗</motion.button>
              </div>
              <p className="mt-3 text-[11px] opacity-70">(จับให้ได้สิ! &gt;.&lt;)</p>
              {/* an honest answer is always available, not only after chasing the runaway button */}
              <div className={`mt-3 flex flex-wrap justify-center gap-2 ${tries >= 5 ? '' : 'opacity-80'}`}>
                <button className="rounded-full bg-white/80 px-3 py-1 text-[12.5px] font-semibold underline decoration-dotted underline-offset-4" onClick={later}>ขอเวลาคิดก่อนนะ</button>
                <button className="rounded-full bg-white/80 px-3 py-1 text-[12.5px] font-semibold underline decoration-dotted underline-offset-4" onClick={later}>เค้ามีเรื่องอยากคุยกันก่อน</button>
              </div>
            </>}
            {phase === 'yes' && <>
              <div className="title-font text-2xl font-bold text-rose">เย้! จบเกมแล้ววว</div>
              <p className="my-1 text-base font-semibold">มาบอกรักหนูด้วยนะคะ</p>
              <p className="mb-2 text-base font-bold text-rose">แล้วก็ขอกอดจริง ๆ ด้วย! 🤗</p>
              <Meter value={100} label="มาตรวัดความรัก" />
              <div className="mb-3 text-xs font-bold">มาตรวัดความรัก 100% 💗</div>
              <motion.button className="btn a-glow text-lg" animate={{ scale: [1, 1.05, 1] }} transition={{ repeat: Infinity, duration: 1.4 }} onClick={() => { sfx.pop(); go({ name: 'letter' }) }}>💌 มีจดหมายถึงบาส</motion.button>
              <button className="btn btn-soft mt-2 !py-1.5 text-sm" onClick={() => { sfx.pop(); go({ name: 'game', id: 'home' }) }}>🏡 ไปเล่นในบ้านของเราต่อ</button>
            </>}
            {phase === 'later' && <>
              <Sticker {...STK.cat} size={84} className="mx-auto" />
              <div className="title-font mt-2 text-xl font-bold text-rose">ได้เลยนะ ไม่ต้องรีบตอบ</div>
              <p className="my-2 text-sm leading-relaxed">นี่เป็นแค่เกมน่ารัก ๆ ไม่ใช่ข้อผูกมัดอะไรเลย หนูรอได้ ไว้เราค่อยคุยกันตอนที่บาสพร้อมนะ ขอบคุณที่เล่นมาถึงตรงนี้ ♡</p>
              <div className="flex flex-wrap justify-center gap-2">
                <button className="btn" onClick={() => go({ name: 'map' })}>กลับแผนที่</button>
                <button className="btn btn-soft" onClick={() => { setPhase('ask'); setPos(null); setTries(0) }}>กลับไปที่คำถาม</button>
              </div>
            </>}
          </motion.div>
        </>}
      </div>

      {phase === 'ask' && pos && (
        <motion.div key="free" className="fixed left-0 top-0 z-[60]" initial={{ x: pos.from.x, y: pos.from.y }} animate={{ x: pos.x, y: pos.y, rotate: [0, -8, 8, 0] }} transition={{ x: { type: 'spring', stiffness: 260, damping: 16 }, y: { type: 'spring', stiffness: 260, damping: 16 }, rotate: { duration: 0.4 } }}>
          {runBtn}
        </motion.div>
      )}
    </div>
  )
}

// ================================================================ FINAL LOVE LETTER
const LETTER = [
  'ขอบคุณนะที่พยายามกับหนูมาตลอด',
  'หนูรู้ว่าบางทีการอยู่กับแมวส้มตัวนี้อาจจะเหนื่อย เพราะหนูคิดมาก งอนเก่ง แล้วก็ชอบกลัวอะไรที่ยังไม่เกิดขึ้น',
  'หนูขอโทษนะ',
  'หนูไม่ได้อยากให้บาสต้องเป็นหวานใจที่สมบูรณ์แบบ หนูแค่อยากให้เราค่อย ๆ เข้าใจกันมากขึ้น',
  'บาสเป็นตัวของตัวเองได้เลยนะ หนูก็จะพยายามกลับมาดูแลความสุขและความรู้สึกของตัวเองให้ดีขึ้น',
  'หนูอยากให้เรามีความสุขด้วยกัน ไม่ใช่ต้องอดทนเพื่ออยู่ด้วยกัน',
  'ชอบบาสมาก ๆ นะ',
]

export function wrapThai(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const Seg = (Intl as unknown as { Segmenter?: new (l: string, o: object) => { segment: (s: string) => Iterable<{ segment: string }> } }).Segmenter
  const lines: string[] = []
  for (const para of text.split('\n')) {
    const words = Seg ? Array.from(new Seg('th', { granularity: 'word' }).segment(para), (s) => s.segment) : Array.from(para)
    let line = ''
    for (const w of words) {
      if (ctx.measureText(line + w).width > maxW && line) { lines.push(line); line = w.trimStart() } else line += w
    }
    lines.push(line)
  }
  return lines
}
async function makeCard(msg: string): Promise<string> {
  const W = 1080, H = 1350
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H
  const c = cv.getContext('2d')!
  await document.fonts?.load('700 48px Mali').catch(() => {})
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#FFE1EA'); g.addColorStop(0.6, '#FFF6E9'); g.addColorStop(1, '#E6DBFA')
  c.fillStyle = g; c.fillRect(0, 0, W, H)
  const img = new Image(); img.src = asset('ending-fireworks')
  await img.decode().catch(() => {})
  const S = 620, ix = (W - S) / 2, iy = 150
  c.save(); c.shadowColor = 'rgba(217,90,135,.45)'; c.shadowBlur = 50; c.fillStyle = '#fff'; c.beginPath(); c.roundRect(ix - 14, iy - 14, S + 28, S + 28, 60); c.fill(); c.restore()
  c.save(); c.beginPath(); c.roundRect(ix, iy, S, S, 48); c.clip(); if (img.naturalWidth) c.drawImage(img, ix, iy, S, S); c.restore()
  c.textAlign = 'center'; c.fillStyle = '#D95A87'; c.font = '700 60px Kodchasan, Mali, sans-serif'; c.fillText('ถึงยัยแมวส้มของบาส ♡', W / 2, 100)
  c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.roundRect(70, 820, W - 140, 400, 50); c.fill()
  c.fillStyle = '#77534B'; c.font = '600 44px Mali, sans-serif'
  const lines = wrapThai(c, msg || 'ไม่ทิ้งหนูแน่นอน ♡', W - 240).slice(0, 6)
  lines.forEach((l, i) => c.fillText(l, W / 2, 1020 - ((lines.length - 1) * 58) / 2 + i * 58))
  c.fillStyle = '#D95A87'; c.font = '600 36px Mali, sans-serif'; c.fillText('จาก บาส — เจ้าหมาไซบีเรียนของหนู', W / 2, 1290)
  return cv.toDataURL('image/png')
}

export function Letter() {
  const { go } = useGame()
  const [open, setOpen] = useState(false)
  const [done, setDone] = useState(false)
  const [msg, setMsg] = useState('')
  const [card, setCard] = useState<string | null>(null)
  const text = `ถึงยัยแมวส้มของบาส ♡\n${msg.trim() || 'ไม่ทิ้งหนูแน่นอน ♡'}\n— จาก บาส`
  useEffect(() => { fx.petals(true); return () => fx.petals(false) }, [])
  const unseal = () => { if (open) return; setOpen(true); sfx.sparkle(); buzz(30); fx.burst(...center(), 'heart', 26) }
  const build = async () => { sfx.good(); setCard(await makeCard(msg.trim())); fx.burst(...center(), 'heart', 30) }
  const copy = async () => { try { await navigator.clipboard.writeText(text); toast('คัดลอกข้อความแล้ว! เอาไปวางส่งให้เบญได้เลย') } catch { toast('คัดลอกไม่ได้ ลองกดค้างที่ข้อความเพื่อคัดลอกเองนะ') } }
  const share = async () => {
    try {
      const blob = await (await fetch(card!)).blob()
      const file = new File([blob], 'love-card.png', { type: 'image/png' })
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], text })
      else if (navigator.share) await navigator.share({ text })
      else await copy()
    } catch { /* user cancelled */ }
  }
  return (
    <div className="absolute inset-0 flex flex-col overflow-hidden">
      <BlurBg img="ending-fireworks" />
      <header className="relative z-20 flex items-start gap-2 px-3 pt-[max(.6rem,env(safe-area-inset-top))]">
        <button className="btn btn-soft !px-3 !py-1.5 text-xs" onClick={() => go({ name: 'map' })}>← กลับแผนที่</button>
        <div className="ribbon title-font flex-1 px-4 py-1.5 text-center text-[15px] font-bold text-rose sm:text-lg">💌 จดหมายจากยัยแมวส้ม</div>
        <SoundToggle />
      </header>
      <div className="scroll-y relative z-10 flex-1 px-4 pb-8 pt-4">
        <div className="mx-auto flex max-w-xl flex-col items-center">
          {!open ? (
            <motion.div initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="mt-[8dvh] flex flex-col items-center">
              <div className="relative h-56 w-80 max-w-[86vw] rounded-3xl border-4 border-white bg-gradient-to-b from-[#FFF6E9] to-[#FFE1EA] shadow-[0_20px_50px_rgba(60,20,70,.45),0_0_40px_rgba(255,170,200,.6)]">
                <svg viewBox="0 0 320 224" className="absolute inset-0 h-full w-full" aria-hidden><path d="M6 8 L160 124 L314 8" fill="#FFD0DE" stroke="#fff" strokeWidth="5" strokeLinejoin="round" /><path d="M6 216 L120 110 M314 216 L200 110" stroke="#fff" strokeWidth="4" /></svg>
                <motion.button aria-label="ลากตราหัวใจเพื่อเปิดจดหมาย" drag dragSnapToOrigin whileDrag={{ scale: 1.2 }} onDragEnd={(_, i) => { if (Math.hypot(i.offset.x, i.offset.y) > 55) unseal() }}
                  className="a-pulse absolute left-1/2 top-[52%] grid h-20 w-20 -translate-x-1/2 -translate-y-1/2 touch-none place-items-center" onKeyDown={(e) => e.key === 'Enter' && unseal()}>
                  <svg viewBox="-16 -16 32 32" className="h-full w-full drop-shadow-[0_4px_6px_rgba(150,40,90,.5)]"><path d="M0 11 C-20 -4 -10 -17 0 -7 C10 -17 20 -4 0 11Z" fill="#E8517E" stroke="#fff" strokeWidth="2" /></svg>
                </motion.button>
              </div>
              <div className="glass mt-5 px-5 py-2 text-center text-sm font-semibold">ลากตราหัวใจออกไป เพื่อเปิดจดหมาย ♡</div>
              <button className="mt-2 text-xs text-white underline decoration-dotted underline-offset-4" onClick={unseal}>ลากไม่ได้? แตะตรงนี้เพื่อเปิด</button>
            </motion.div>
          ) : (
            <>
              <motion.div initial={{ y: 80, opacity: 0, rotate: -2 }} animate={{ y: 0, opacity: 1, rotate: -0.6 }} transition={{ type: 'spring', stiffness: 70 }}
                className="w-full rounded-[28px] border-4 border-white p-5 shadow-[0_20px_50px_rgba(60,20,70,.4)] sm:p-7"
                style={{ background: 'repeating-linear-gradient(#FFFBF3 0 33px, #F9DDE6 33px 34px)' }}>
                <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="title-font text-xl font-bold leading-[34px] text-rose">ถึงบาส หวานใจของหนู</motion.p>
                {LETTER.map((p, i) => (
                  <motion.p key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 + i * 0.9 }} onAnimationComplete={() => i === LETTER.length - 1 && setDone(true)} className="mt-[34px] text-[16px] font-medium leading-[34px]">{p}</motion.p>
                ))}
                <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 + LETTER.length * 0.9 }} className="mt-[34px] text-right text-[17px] font-bold leading-[34px] text-rose">จาก ยัยแมวส้มของบาส ♡</motion.p>
              </motion.div>
              {!done && <button className="mt-3 text-xs text-white underline decoration-dotted" onClick={() => setDone(true)}>ข้ามแอนิเมชัน</button>}
              {done && (
                <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} className="mt-6 flex w-full flex-col items-center">
                  <Art img="ending-fireworks" className="!w-[min(80vw,340px)]">
                    <div className="absolute inset-x-[4%] top-[4%]"><Bubble side="left" className="!py-2 text-center"><b className="title-font text-rose">จบเกมแล้ววว!</b><br />เกมจบแล้ว แต่หนูยังอยากรักบาสต่อไปนะ<br /><b>มาบอกรักหนูด้วยนะคะ แล้วก็ขอกอดจริง ๆ ด้วย! ♡</b></Bubble></div>
                  </Art>
                  <div className="glass mt-4 w-full p-4 text-center">
                    <textarea value={msg} onChange={(e) => { setMsg(e.target.value); setCard(null) }} maxLength={160} rows={3} placeholder="มีอะไรอยากบอกแมวส้มไหม..." aria-label="ข้อความถึงแมวส้ม"
                      className="w-full resize-none rounded-2xl border-2 border-white bg-white/85 px-4 py-2.5 text-base outline-none focus:ring-2 focus:ring-pinkd" />
                    <div className="mb-2 text-right text-[10px] opacity-60">{msg.length}/160 (ไม่พิมพ์ก็ได้นะ)</div>
                    <button className="btn text-lg" onClick={build}>ส่งความรักให้หนู 💌</button>
                    {card && (
                      <motion.div initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="mt-4">
                        <img src={card} alt="การ์ดบอกรักถึงแมวส้ม" className="mx-auto w-56 rounded-2xl border-4 border-white shadow-lg" />
                        <p className="mx-auto mt-2 max-w-xs rounded-2xl bg-white/70 px-3 py-1.5 text-[11px] leading-relaxed">การ์ดพร้อมแล้ว! เว็บนี้ไม่มีระบบส่งข้อความอัตโนมัติ ข้อความจะ<b>ยังไม่ถึงเบญ</b>จนกว่าบาสจะกดส่งเองด้วยปุ่มด้านล่างนะ</p>
                        <div className="mt-2 flex flex-wrap justify-center gap-2">
                          <a className="btn !px-4 !py-2 text-sm" style={{ background: 'linear-gradient(#3ed46a,#06C755)', boxShadow: '0 5px 0 #05a046' }} href={`https://line.me/R/share?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer"><MessageCircleHeart size={16} className="mr-1 inline" />ส่งทาง LINE</a>
                          <a className="btn btn-blue !px-4 !py-2 text-sm" href={card} download="love-card-for-ben.png"><Download size={16} className="mr-1 inline" />ดาวน์โหลดการ์ด</a>
                          <button className="btn btn-soft !px-4 !py-2 text-sm" onClick={copy}><Copy size={16} className="mr-1 inline" />คัดลอกข้อความ</button>
                          {'share' in navigator && <button className="btn btn-soft !px-4 !py-2 text-sm" onClick={share}><Share2 size={16} className="mr-1 inline" />แชร์</button>}
                        </div>
                      </motion.div>
                    )}
                  </div>
                  <div className="mt-4 flex flex-wrap justify-center gap-2">
                    <button className="btn btn-blue" onClick={() => go({ name: 'handbook' })}>📖 คู่มือเลี้ยงแมวส้ม (ปลดล็อกแล้ว!)</button>
                    <button className="btn btn-soft" onClick={() => go({ name: 'play' })}>🏠 ห้องนั่งเล่น</button>
                  </div>
                </motion.div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}

/** Gift box: drag (or tap) both ribbon tails to untie, then tap the heart seal three times. Kitty pops out. */
function GiftBox({ onOpen }: { onOpen: () => void }) {
  const [untied, setUntied] = useState<[boolean, boolean]>([false, false])
  const [seal, setSeal] = useState(0)
  const [open, setOpen] = useState(false)
  const free = untied[0] && untied[1]
  const pull = (i: 0 | 1) => { if (untied[i]) return; sfx.whoosh(); buzz(20); setUntied((u) => (i ? [u[0], true] : [true, u[1]])) }
  const tapSeal = () => {
    if (!free || open) { if (!free) { sfx.soft(); toast('ดึงริบบิ้นให้หลุดก่อนนะ') } return }
    const n = seal + 1; setSeal(n); sfx.pop(); buzz(25)
    if (n >= 3) { setOpen(true); sfx.sparkle(); fx.burst(...center(), 'star', 40, ['#FFD75E', '#FFF3C4', '#fff']); fx.burst(...center(), 'heart', 30); setTimeout(onOpen, 1900) }
  }
  return (
    <div className="relative h-64 w-64">
      <motion.div className="absolute inset-x-6 bottom-0 top-16 rounded-[28px] border-4 border-white bg-gradient-to-b from-[#FFE9A8] to-[#FFC24B] shadow-[0_0_60px_rgba(255,215,94,.85)]" animate={open ? { scaleY: 0.9 } : { rotate: [0, -2, 2, 0] }} transition={open ? {} : { repeat: Infinity, duration: 2.2 }}>
        <div className="absolute inset-y-0 left-1/2 w-8 -translate-x-1/2 bg-[#F06A93]" style={{ opacity: free ? 0.25 : 1, transition: 'opacity .6s' }} />
      </motion.div>
      <motion.div className="absolute inset-x-2 top-10 h-14 rounded-[22px] border-4 border-white bg-gradient-to-b from-[#FFF1C4] to-[#FFD46B]" animate={open ? { y: -150, rotate: -25, opacity: 0 } : {}} transition={{ duration: 0.9 }}>
        <div className="absolute inset-y-0 left-1/2 w-8 -translate-x-1/2 bg-[#F06A93]" style={{ opacity: free ? 0.25 : 1 }} />
      </motion.div>
      {([0, 1] as const).map((i) => !untied[i] && (
        <motion.button key={i} aria-label={i ? 'ดึงริบบิ้นขวา' : 'ดึงริบบิ้นซ้าย'} drag="x" dragSnapToOrigin dragConstraints={{ left: -90, right: 90 }} dragElastic={0.2}
          onDragEnd={(_, inf) => { if (Math.abs(inf.offset.x) > 45) pull(i) }} onClick={() => pull(i)}
          className="absolute top-2 h-14 w-20 touch-none" style={{ [i ? 'right' : 'left']: 34 } as React.CSSProperties}
          exit={{ opacity: 0 }} animate={{ rotate: i ? [8, 14, 8] : [-8, -14, -8] }} transition={{ repeat: Infinity, duration: 1.2 }}>
          <svg viewBox="0 0 80 56" className="h-full w-full"><path d={i ? 'M8 34 C30 0 70 4 74 22 C70 40 34 44 8 34Z' : 'M72 34 C50 0 10 4 6 22 C10 40 46 44 72 34Z'} fill="#F06A93" stroke="#fff" strokeWidth="3" /><path d={i ? 'M10 34 L30 54' : 'M70 34 L50 54'} stroke="#F06A93" strokeWidth="8" strokeLinecap="round" /></svg>
        </motion.button>
      ))}
      {!open && <motion.button aria-label="แตะตราหัวใจ" onClick={tapSeal} className="absolute left-1/2 top-[94px] z-10 grid h-16 w-16 -translate-x-1/2 place-items-center rounded-full border-4 border-white bg-gradient-to-b from-[#FF9DB5] to-[#E8517E] text-white shadow-lg"
        animate={free ? { scale: [1, 1.15, 1], rotate: seal * 12 } : {}} transition={{ repeat: free ? Infinity : 0, duration: 0.9 }}>
        <svg viewBox="-12 -12 24 24" className="w-8"><path d="M0 8 C-14 -3 -7 -12 0 -5 C7 -12 14 -3 0 8Z" fill="#fff" /></svg>
        {seal > 0 && <span className="absolute -bottom-6 text-xs font-bold text-white drop-shadow">{3 - seal}</span>}
      </motion.button>}
      {open && <motion.div className="absolute left-1/2 top-6 z-20 -translate-x-1/2" initial={{ y: 80, scale: 0.4, opacity: 0 }} animate={{ y: -30, scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 140, damping: 9 }}>
        <Critter species="cat" expr="excited" pose="jump" size={150} />
      </motion.div>}
      <div className="absolute -bottom-9 inset-x-0 text-center text-xs font-bold text-white drop-shadow">{!free ? `ริบบิ้น ${untied.filter(Boolean).length}/2` : open ? 'เปิดแล้ว!' : 'แตะตราหัวใจ 3 ครั้ง'}</div>
    </div>
  )
}
