import { AnimatePresence, motion } from 'framer-motion'
import { BookOpen, CalendarHeart, ChevronLeft, ChevronRight, Clock, Ear, Gift, Heart, MessageCircleHeart, MousePointerClick, Puzzle, SkipForward, Sprout } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { fx } from './fx'
import { Critter, type Expr } from './rig'
import { useMusic } from './music'
import { sfx } from './sound'
import { buzz, useGame } from './state'
import { Art, BlurBg, Bubble, Modal, STK, SoundToggle, Sticker, Typewriter, type ArtName } from './ui'

/**
 * BEFORE OUR ADVENTURE — เรื่องที่หนูอยากให้บาสเข้าใจ
 * A seven-scene cinematic prologue shown before the character intro.
 * All artwork comes from Ben's supplied illustrations in /public/assets.
 */

const center = () => [window.innerWidth / 2, window.innerHeight / 2] as const

type SceneDef = { title: string; lines: string[] }
const SCENES: SceneDef[] = [
  {
    title: 'เมื่อคืนที่เราคุยกัน',
    lines: [
      'บาส... จำที่เมื่อคืนเราคุยกันได้ไหม',
      'เธอถามเค้าว่า เราจะเรียนรู้วิธีการอยู่ด้วยกันได้ยังไง',
      'เธอบอกเค้าว่า เรามีเหตุผลมากมายที่จะไปกันต่อ แต่เธอไม่รู้ว่าเราจะอยู่ด้วยกันยังไง',
      'เค้ากลับมาคิดเรื่องนี้เยอะมากเลยนะ',
      'เค้าเองก็อยากหาคำตอบให้เราเหมือนกัน',
    ],
  },
  {
    title: 'ทำไมเค้าถึงเป็นแมวส้มแบบนี้',
    lines: [
      'ก่อนที่เค้าจะมาเจอเธอ เค้าเคยเจอแมวตัวเก่าที่ทำร้ายความรู้สึกเค้ามาเยอะมาก',
      'บางเรื่องมันผ่านไปแล้ว แต่ความรู้สึกบางอย่างยังติดอยู่กับเค้า',
      'เค้าเลยกลายเป็นแมวส้มที่ Insecure มากกว่าที่ตัวเองอยากจะเป็น',
      'กลัวการถูกทิ้ง กลัวว่าอีกคนจะหมดใจ กลัวว่าวันหนึ่งตัวเองจะไม่สำคัญอีกแล้ว',
      'บางครั้งแค่เรื่องเล็ก ๆ สมองเค้าก็พาเค้ากลับไปกลัวเรื่องเดิม ๆ',
    ],
  },
  {
    title: 'แต่บาสไม่ใช่แมวตัวเก่า',
    lines: [
      'แต่เค้ารู้นะ ว่าเธอไม่ใช่แมวตัวเก่า',
      'เธอคือบาส เจ้าหมาไซบีเรียนที่เค้าชอบมาก ๆ',
      'เค้ารู้ว่าเธอก็พยายามแล้ว',
      'เค้าขอโทษนะ ที่บางครั้งเค้าเอาความกลัวจากอดีตมาปะปนกับสิ่งที่เธอทำในวันนี้',
      'เธอไม่ควรต้องรับผิดชอบกับเรื่องที่คนอื่นเคยทำกับเค้า',
      'เค้าเองก็อยากเรียนรู้ที่จะเชื่อใจเธอ และจัดการความรู้สึกตัวเองให้ดีขึ้น',
    ],
  },
  {
    title: 'จริง ๆ แล้วแมวส้มต้องการอะไร',
    lines: ['แล้วจริง ๆ แมวส้มต้องการอะไรกันนะ?', 'เค้าเขียนไว้ในสมุดหัวใจเล่มนี้ ลองเปิดอ่านทีละหน้าได้เลย ♡'],
  },
  {
    title: 'เค้าไม่ได้อยากให้เธอปรับอยู่คนเดียว',
    lines: ['เค้าไม่ได้อยากให้เธอปรับอยู่คนเดียวนะ', 'เรามาค่อย ๆ ขยับเข้าหากัน คนละนิดก็พอ'],
  },
  {
    title: 'ทำไมเค้าถึงสร้างเกมนี้ให้เธอ',
    lines: [
      'เมื่อคืนเธอบอกว่าเธอไม่รู้แล้วว่าจะรับมือกับเค้ายังไง',
      'เค้าเลยลองทำเกมนี้ขึ้นมาให้เธอ',
      'ไม่ใช่ข้อสอบ ไม่ใช่คู่มือที่เธอต้องทำตามทุกอย่าง',
      'แต่มันคือคำตอบเล็ก ๆ ของเค้า สำหรับคำถามที่ว่า เราจะเรียนรู้วิธีอยู่ด้วยกันได้ยังไง',
      'เค้าไม่รู้หรอกว่าทุกอย่างจะดีขึ้นทันทีไหม',
      'แต่ถ้าเธอยังอยากไปต่อกับเค้า เค้าก็อยากลองพยายามไปด้วยกันนะ',
      'เค้าอยากให้เราเป็นทีมเดียวกัน',
    ],
  },
  { title: 'Mission: Learn to Love Us', lines: ['นี่คือคู่มือภารกิจของเรา ♡'] },
]

const PRO_EXPR: Expr[][] = [
  ['miss', 'thoughtful', 'worried', 'cry', 'cry'],
  ['lonely', 'cry', 'embarrassed', 'cry', 'worried'],
  ['blush', 'love', 'happy', 'cry', 'thoughtful', 'excited'],
  ['thoughtful', 'excited'],
  ['blush', 'happy'],
  ['thoughtful', 'excited', 'normal', 'blush', 'worried', 'askhug', 'love'],
  ['excited'],
]
const NEEDS = [
  { t: 'ความชัดเจน', I: MessageCircleHeart, img: 'level-02-detective' as ArtName, stk: STK.cat, c: '#FFE1EA', body: 'ถ้าเธอไม่ว่าง แค่บอกเค้าตรง ๆ เค้าจะได้ไม่ต้องคิดไปเอง' },
  { t: 'ความสม่ำเสมอ', I: Clock, img: 'opening-bedroom' as ArtName, stk: STK.catMusic, c: '#EBDDFB', body: 'เค้าไม่ได้อยากคุยกับเธอตลอดเวลา แต่อยากรู้สึกว่าเรายังมีพื้นที่ให้กัน' },
  { t: 'การเป็นฝ่ายเข้าหากัน', I: CalendarHeart, img: 'level-04-date' as ArtName, stk: { img: 'level-04-date' as ArtName, cx: 50, cy: 52, r: 26 }, c: '#FFE3C2', body: 'บางครั้งเค้าก็อยากให้เธอเป็นฝ่ายชวนนัด ชวนเจอ หรือชวนคุยบ้าง เพราะมันทำให้เค้ารู้ว่าเธอก็อยากใช้เวลากับเค้า' },
  { t: 'ความเข้าใจ', I: Ear, img: 'level-01-feelings' as ArtName, stk: STK.catCry, c: '#D5E8FB', body: 'เวลาเค้างอน ลองถามเค้าหน่อยได้ไหมว่า จริง ๆ แล้วเค้ากำลังรู้สึกอะไร' },
  { t: 'พื้นที่ของเราทั้งคู่', I: Sprout, img: 'level-05-personal-space' as ArtName, stk: { img: 'level-05-personal-space' as ArtName, cx: 50, cy: 50, r: 40 }, c: '#DDF5E3', body: 'เธอมีชีวิตของเธอได้เต็มที่เลยนะ เค้าก็จะพยายามกลับมามีความสุขกับชีวิตตัวเองเหมือนกัน' },
]
const CAT_TRY = ['จะไม่คิดว่าเธอไม่ว่างแปลว่าเธอไม่รัก', 'จะพยายามบอกความต้องการตรง ๆ', 'จะงอนให้น้อยลง และคุยให้มากขึ้น', 'จะไม่ใช้ความกลัวมากดดันเธอ', 'จะให้พื้นที่ส่วนตัวกับเธอ', 'จะมองเห็นความพยายามของเธอ', 'จะค่อย ๆ เรียนรู้ที่จะเชื่อใจเธอ']
const HUSKY_HELP = ['ช่วยสื่อสารกับเค้าให้ชัดเจนขึ้น', 'ชวนนัดเจอหรือชวนคุยบ้าง', 'ถ้าเหนื่อยหรืออยากมีพื้นที่ บอกเค้าได้เลย', 'ช่วยให้ความมั่นใจกันในวันที่ทำได้', 'บอกเค้าตรง ๆ เมื่อรู้สึกกดดัน', 'ค่อย ๆ ปรับเข้าหากัน โดยไม่ต้องฝืนเป็นคนอื่น']
const OBJECTIVES = ['เข้าใจหัวใจของแมวส้ม', 'เข้าใจความรู้สึกของเจ้าหมาไซบีเรียน', 'เรียนรู้วิธีรับมือกับความคิดมาก', 'ฝึกสื่อสารโดยไม่กดดันกัน', 'สร้างความมั่นคงและความไว้ใจ', 'รักษาพื้นที่ส่วนตัวของกันและกัน', 'ค้นหาวิธีอยู่ด้วยกันที่เราทั้งคู่มีความสุข']
const HOWTO = [
  { I: BookOpen, t: 'อ่านเรื่องราวในแต่ละด่าน' }, { I: MousePointerClick, t: 'เลือกคำตอบตามความรู้สึกของตัวเอง' },
  { I: Puzzle, t: 'เล่น Mini Games และทำภารกิจ' }, { I: Heart, t: 'เก็บหัวใจเพื่อปลดล็อกด่านต่อไป' }, { I: Gift, t: 'เปิดของขวัญลับในด่านสุดท้าย' },
]
const LETTER = [
  'เค้าไม่ได้อยากให้เธอเดินระวังทุกก้าว เพราะกลัวว่าเค้าจะเสียใจ',
  'เค้าอยากเรียนรู้ที่จะเดินข้างเธอ โดยไม่กลัวว่าเธอจะหายไป',
  'เค้าจะพยายามเข้าใจเธอให้มากขึ้น เธอช่วยเรียนรู้หัวใจของเค้าไปด้วยกันหน่อยนะ',
  'ไม่ต้องสมบูรณ์แบบทั้งคู่ก็ได้',
]

// ---------------------------------------------------------------- little visual pieces
function Rain({ style, n = 34 }: { style?: CSSProperties; n?: number }) {
  const drops = useMemo(() => Array.from({ length: n }, (_, i) => ({ x: (i * 37) % 100, d: ((i * 13) % 17) / 10, s: 0.7 + ((i * 7) % 5) / 10 })), [n])
  return (
    <div className="pointer-events-none absolute overflow-hidden" style={style} aria-hidden>
      {drops.map((r, i) => <span key={i} className="rain-drop" style={{ left: `${r.x}%`, animationDelay: `${r.d}s`, animationDuration: `${r.s}s` }} />)}
    </div>
  )
}
function Tear({ x, y, delay = 0 }: { x: number; y: number; delay?: number }) {
  return (
    <motion.div className="pointer-events-none absolute w-[3.2%]" style={{ left: `${x}%`, top: `${y}%` }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1.2 }}>
      <svg viewBox="0 0 10 16" className="a-tear w-full overflow-visible" style={{ animationDelay: `${delay}s`, animationDuration: '2.2s' }}><path d="M5 0 C7 5 10 8 10 11 A5 5 0 0 1 0 11 C0 8 3 5 5 0Z" fill="#9AD6FF" stroke="#fff" strokeWidth=".8" /></svg>
    </motion.div>
  )
}
function BrokenHearts() {
  const bits = [[8, 70, 0], [86, 62, 1.2], [20, 30, 2.1], [70, 82, 0.6], [92, 22, 1.7]]
  return (
    <>{bits.map(([x, y, d], i) => (
      <motion.svg key={i} viewBox="-12 -12 24 24" className="pointer-events-none absolute w-[7%]" style={{ left: `${x}%`, top: `${y}%` }}
        animate={{ y: [0, -24, 0], rotate: [-10, 12, -10], opacity: [0.35, 0.8, 0.35] }} transition={{ repeat: Infinity, duration: 5, delay: d }}>
        <path d="M0 8 C-14 -2 -7 -12 0 -5 L-2 -1 L2 2 L-1 5Z" fill="#C9B6E8" /><path d="M1 8 C15 -2 8 -12 1 -5 L3 -1 L-1 2 L2 5Z" fill="#B3A0D6" transform="translate(2 1) rotate(8)" />
      </motion.svg>
    ))}</>
  )
}
function Polaroid({ img, style, rot, caption, show }: { img: ArtName; style: CSSProperties; rot: number; caption: string; show: boolean }) {
  return (
    <AnimatePresence>
      {show && (
        <motion.figure className="pointer-events-none absolute rounded-md bg-[#efe9f3] p-[2.5%] pb-[1%] shadow-[0_8px_22px_rgba(30,20,50,.55)]" style={style}
          initial={{ opacity: 0, scale: 0.6, rotate: rot * 2 }} animate={{ opacity: 0.92, scale: 1, rotate: rot, y: [0, -5, 0] }} exit={{ opacity: 0, scale: 1.15, filter: 'blur(8px)' }}
          transition={{ duration: 1.1, y: { repeat: Infinity, duration: 4 } }}>
          <img src={`${import.meta.env.BASE_URL}assets/${img}.png`} alt="" className="block w-full rounded-sm" style={{ filter: 'grayscale(.75) brightness(.85) contrast(.95)' }} draggable={false} />
          <figcaption className="py-0.5 text-center text-[clamp(8px,1.6vw,11px)] font-semibold text-[#6e6380]">{caption}</figcaption>
        </motion.figure>
      )}
    </AnimatePresence>
  )
}
function GlowHeart({ style }: { style: CSSProperties }) {
  return (
    <motion.svg viewBox="-14 -14 28 28" className="pointer-events-none absolute overflow-visible" style={{ ...style, filter: 'drop-shadow(0 0 8px #ffd1e0) drop-shadow(0 0 18px #ff8fb1)' }}
      initial={{ scale: 0, y: 20 }} animate={{ scale: [1, 1.15, 1], y: 0 }} transition={{ scale: { repeat: Infinity, duration: 1.4 }, y: { duration: 1 } }}>
      <path d="M0 9 C-16 -3 -8 -14 0 -6 C8 -14 16 -3 0 9Z" fill="#FF9DB5" stroke="#fff" strokeWidth="2" />
    </motion.svg>
  )
}
export const Paw = ({ color, className = '', style }: { color: string; className?: string; style?: CSSProperties }) => (
  <svg viewBox="0 0 32 32" className={className} style={style} aria-hidden>
    <g fill={color} stroke="#fff" strokeWidth="1.4"><ellipse cx="16" cy="21" rx="7.5" ry="6.5" /><ellipse cx="6.5" cy="13" rx="3" ry="4" /><ellipse cx="12.5" cy="7" rx="3" ry="4" /><ellipse cx="19.5" cy="7" rx="3" ry="4" /><ellipse cx="25.5" cy="13" rx="3" ry="4" /></g>
  </svg>
)

/** Press and hold for `ms` to trigger. Works with mouse, touch and keyboard. */
function HoldButton({ ms = 3000, onDone, children, done }: { ms?: number; onDone: () => void; children: ReactNode; done: boolean }) {
  const [p, setP] = useState(0)
  const raf = useRef(0)
  const t0 = useRef(0)
  const lastSec = useRef(0)
  const step = () => {
    const v = Math.min(1, (performance.now() - t0.current) / ms)
    setP(v)
    const sec = Math.floor(v * 3)
    if (sec > lastSec.current) { lastSec.current = sec; sfx.tick(); buzz(12) }
    if (v >= 1) { onDone(); return }
    raf.current = requestAnimationFrame(step)
  }
  const start = () => { if (done || raf.current) return; t0.current = performance.now(); lastSec.current = 0; sfx.purr(); raf.current = requestAnimationFrame(step) }
  const stop = () => { cancelAnimationFrame(raf.current); raf.current = 0; if (!done) setP(0) }
  useEffect(() => () => cancelAnimationFrame(raf.current), [])
  return (
    <button className="btn relative overflow-hidden !px-7 !py-3 text-lg" style={{ touchAction: 'none', WebkitTouchCallout: 'none' }} disabled={done}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); start() }} onPointerUp={stop} onPointerCancel={stop} onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); start() } }} onKeyUp={stop}
      aria-label="กดค้างไว้ 3 วินาทีเพื่อกอดกัน">
      <span className="absolute inset-y-0 left-0 bg-white/45" style={{ width: `${p * 100}%` }} />
      <span className="relative">{children}{p > 0 && p < 1 ? ` (${Math.ceil(3 - p * 3)})` : ''}</span>
    </button>
  )
}

// ---------------------------------------------------------------- main
export function Prologue() {
  const { go, save } = useGame()
  const { duck } = useMusic()
  const [sc, setSc] = useState(0)
  const [li, setLi] = useState(0)
  const [typed, setTyped] = useState(false)
  const [instant, setInstant] = useState(false)
  const [petted, setPetted] = useState(false)
  const [hugged, setHugged] = useState(false)
  const [openCard, setOpenCard] = useState<number | null>(null)
  const [seen, setSeen] = useState<number[]>([])
  const [stamped, setStamped] = useState(false)
  const [letter, setLetter] = useState(false)
  const panel = useRef<HTMLDivElement>(null)
  const S = SCENES[sc]
  const linesDone = instant || (li >= S.lines.length - 1 && typed)

  // auto-play the dialogue: pause a little after each line, then type the next
  useEffect(() => {
    if (instant || !typed || li >= S.lines.length - 1) return
    const t = setTimeout(() => { setLi(li + 1); setTyped(false) }, 1300)
    return () => clearTimeout(t)
  }, [typed, li, instant, S.lines.length])
  useEffect(() => { panel.current?.scrollTo({ top: panel.current.scrollHeight, behavior: 'smooth' }) }, [li, linesDone, openCard, stamped])

  // emotional lighting for the music + petals
  useEffect(() => {
    duck(sc === 1 ? 0.55 : sc === 0 ? 0.8 : 1)
    fx.petals(sc >= 2 && !(sc === 2 && !hugged && li < 2))
  }, [sc, duck, hugged, li])
  useEffect(() => () => { duck(1); fx.petals(false) }, [duck])

  const goScene = (n: number) => {
    if (n < 0) { go({ name: 'title' }); return }
    if (n >= SCENES.length) { setLetter(true); return }
    sfx.whoosh()
    setSc(n); setLi(0); setTyped(false); setInstant(false)
  }
  const finish = () => { sfx.pop(); go({ name: save.done.length ? 'map' : 'intro' }) }
  const showAll = () => { setInstant(true); setLi(S.lines.length - 1); setTyped(true) }

  // ---------- per-scene visuals
  let art: ArtName = 'level-01-feelings'
  let zoom: { scale: number; x: number; y: number } | undefined
  let filter: string | undefined
  let overlay: ReactNode = null
  let artStyle: CSSProperties | undefined
  let artClass = ''
  if (sc === 0) {
    art = li < 2 ? 'level-01-feelings' : 'level-03-comfort'
    zoom = [{ scale: 1, x: 0, y: 0 }, { scale: 1.18, x: -6, y: -3 }, { scale: 1, x: 0, y: 0 }, { scale: 1.28, x: 10, y: -9 }, { scale: 1.12, x: 4, y: -4 }][li]
    overlay = <>
      {art === 'level-01-feelings' && <Rain style={{ left: '55%', top: 0, width: '42%', height: '74%' }} />}
      {art === 'level-03-comfort' && li >= 3 && <><Tear x={30} y={60} /><Tear x={54.5} y={59} delay={0.8} /></>}
      {art === 'level-03-comfort' && li >= 4 && <Tear x={31.5} y={62} delay={1.4} />}
    </>
  } else if (sc === 1) {
    art = petted ? 'level-07-home' : 'level-01-feelings'
    zoom = petted ? { scale: 2, x: 24, y: -32 } : [{ scale: 1, x: 0, y: 0 }, { scale: 1.1, x: 2, y: 0 }, { scale: 1.22, x: -2, y: 4 }, { scale: 1.3, x: -3, y: 2 }, { scale: 1.36, x: -3, y: 4 }][li]
    filter = petted ? 'grayscale(.35) brightness(.95)' : 'grayscale(.85) brightness(.75) contrast(.95)'
    artClass = petted ? '' : 'a-tremble'
    overlay = <>
      <div className="pointer-events-none absolute inset-0 rounded-[30px] transition-opacity duration-[1600ms]" style={{ background: 'linear-gradient(#4b3a7a,#7a5a9e)', mixBlendMode: 'multiply', opacity: petted ? 0.2 : 0.55 }} />
      {!petted && <Rain style={{ inset: 0 }} n={46} />}
      {!petted && <BrokenHearts />}
      <Polaroid img="memory-old-cat" show={!petted && li >= 0} rot={7} caption="แมวตัวเก่า" style={{ right: '4%', top: '5%', width: '27%' }} />
      <Polaroid img="memory-crying" show={!petted && li >= 1} rot={-6} caption="ความทรงจำที่ยังเจ็บอยู่" style={{ left: '4%', top: '7%', width: '40%' }} />
      {!petted && li >= 2 && <><Tear x={46} y={60} /><Tear x={66} y={59} delay={0.9} /></>}
      {petted && (
        <motion.div className="pointer-events-none absolute left-[34%] top-[22%] w-[22%]" initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 1, 0], x: [-20, 20, -20, 20, -10] }} transition={{ duration: 3 }}>
          <Paw color="#FFC6A8" className="w-full drop-shadow-lg" />
        </motion.div>
      )}
    </>
  } else if (sc === 2) {
    art = hugged ? 'ending-fireworks' : 'level-06-bridge'
    zoom = hugged ? { scale: 1, x: 0, y: 0 } : [{ scale: 1.5, x: 26, y: 10 }, { scale: 1.5, x: -22, y: 12 }, { scale: 1.25, x: 0, y: 6 }, { scale: 1.3, x: 10, y: 6 }, { scale: 1.15, x: -4, y: 4 }, { scale: 1, x: 0, y: 0 }][li]
    filter = hugged ? undefined : li < 1 ? 'grayscale(.6) brightness(.85)' : undefined
    overlay = <>
      <div className="pointer-events-none absolute inset-0 rounded-[30px] transition-opacity duration-[1800ms]" style={{ background: 'radial-gradient(circle at 70% 45%, rgba(255,190,210,.55), transparent 60%)', opacity: li >= 1 || hugged ? 1 : 0 }} />
      {!hugged && li >= 1 && <GlowHeart style={{ left: '64%', top: '44%', width: '12%' }} />}
    </>
  } else if (sc === 3) {
    art = openCard !== null ? NEEDS[openCard].img : 'level-07-home'
    zoom = { scale: 1.04, x: 0, y: 0 }
  } else if (sc === 4) {
    art = 'level-05-personal-space'
    zoom = stamped ? { scale: 1, x: 0, y: 0 } : { scale: 1.08, x: 0, y: 0 }
    overlay = stamped && (
      <>{[0, 1, 2, 3, 4, 5].map((i) => (
        <motion.div key={i} className="pointer-events-none absolute w-[8%]" style={{ left: `${10 + i * 14}%`, top: `${i % 2 ? 84 : 78}%`, rotate: '90deg' }} initial={{ opacity: 0, scale: 0 }} animate={{ opacity: 0.9, scale: 1 }} transition={{ delay: i * 0.25 }}>
          <Paw color={i % 2 ? '#9AA3BE' : '#F8A95A'} className="w-full" />
        </motion.div>
      ))}</>
    )
  } else if (sc === 5) {
    art = 'sunrise-together'
    artStyle = { aspectRatio: '440 / 182' }
    zoom = { scale: 1 + li * 0.035, x: 0, y: -li * 0.6 }
    overlay = (
      <div className="pointer-events-none absolute inset-0 rounded-[30px] transition-opacity duration-[2000ms]" style={{ background: 'radial-gradient(circle at 58% 30%, rgba(255,225,160,.65), transparent 55%)', opacity: 0.25 + li * 0.1 }} />
    )
  } else {
    art = 'adventure-map'
    overlay = (
      <motion.div className="ribbon absolute left-1/2 top-[4%] w-[92%] -translate-x-1/2 px-2 py-1.5 text-center" initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.4 }}>
        <div className="title-font whitespace-nowrap text-[clamp(.8rem,3.4vw,1.35rem)] font-bold leading-tight text-rose">♡ MISSION: LEARN TO LOVE US ♡</div>
        <div className="text-[clamp(.6rem,2.4vw,.8rem)] leading-snug">ภารกิจเรียนรู้วิธีอยู่ด้วยกันของแมวส้มกับเจ้าหมาไซบีเรียน</div>
      </motion.div>
    )
  }

  const pageTint = ['rgba(30,30,90,.3)', 'rgba(40,25,70,.55)', hugged ? 'rgba(255,160,190,.12)' : 'rgba(90,60,110,.2)', 'rgba(0,0,0,0)', 'rgba(0,0,0,0)', 'rgba(255,190,120,.16)', 'rgba(0,0,0,0)'][sc]
  const bgFilter = sc === 1 && !petted ? 'grayscale(.85) brightness(.7)' : 'none'

  // ---------- main action for the scene
  let action: ReactNode
  if (sc === 0) action = <button className="btn text-lg" onClick={() => goScene(1)}>ฟังหนูต่ออีกนิดนะ ♡</button>
  else if (sc === 1) action = !petted
    ? <button className="btn text-lg" onClick={() => { setPetted(true); sfx.purr(); buzz([20, 40, 20]); setTimeout(() => sfx.purr(), 700); fx.rise(...center(), 8) }}>ลูบหัวแมวส้มหน่อย 🐾</button>
    : <button className="btn" onClick={() => goScene(2)}>ไปต่อนะ ▶</button>
  else if (sc === 2) action = !hugged
    ? <HoldButton done={hugged} onDone={() => { setHugged(true); sfx.win(); buzz([40, 40, 100]); fx.burst(...center(), 'heart', 46); fx.heartFirework(window.innerWidth / 2, window.innerHeight * 0.35) }}>กอดกันหน่อยได้ไหม 🤗</HoldButton>
    : <button className="btn" onClick={() => goScene(3)}>ไปต่อนะ ▶</button>
  else if (sc === 3) action = <button className="btn" onClick={() => goScene(4)}>{seen.length >= NEEDS.length ? 'ไปต่อนะ ▶' : `อ่านแล้ว ${seen.length}/5 — ไปต่อ ▶`}</button>
  else if (sc === 4) action = !stamped
    ? <button className="btn text-lg" onClick={() => { setStamped(true); sfx.pop(); setTimeout(sfx.pop, 350); setTimeout(() => { sfx.sparkle(); fx.burst(...center(), 'heart', 30) }, 800); buzz([20, 60, 20]) }}>ประทับรอยเท้าด้วยกัน 🐾</button>
    : <button className="btn" onClick={() => goScene(5)}>ไปต่อนะ ▶</button>
  else if (sc === 5) action = <button className="btn" onClick={() => goScene(6)}>เปิดคู่มือภารกิจ ▶</button>
  else action = <button className="btn !px-8 !py-3 text-lg" onClick={() => { sfx.sparkle(); setLetter(true) }}>เริ่มภารกิจของเรากันเลย ♡</button>

  return (
    <div className="absolute inset-0 flex flex-col overflow-hidden">
      <div className="absolute inset-0 transition-[filter] duration-[1600ms]" style={{ filter: bgFilter }}><BlurBg img={art} /></div>
      <div className="pointer-events-none absolute inset-0 transition-colors duration-[1600ms]" style={{ background: pageTint }} />

      <header className="relative z-20 flex items-center gap-2 px-3 pt-[max(.6rem,env(safe-area-inset-top))]">
        <button className="icon-btn" aria-label="ย้อนกลับ" onClick={() => goScene(sc - 1)}><ChevronLeft size={20} /></button>
        <div className="ribbon min-w-0 flex-1 px-3 py-1.5 text-center">
          <div className="text-[10px] font-bold tracking-wide text-rose sm:text-[11px]">BEFORE OUR ADVENTURE ♡ ฉากที่ {sc + 1}/7</div>
          <div className="title-font truncate text-[14px] font-bold sm:text-lg">{S.title}</div>
          <div className="mt-1 flex justify-center gap-1" role="progressbar" aria-valuemin={1} aria-valuemax={7} aria-valuenow={sc + 1} aria-label="ความคืบหน้าของบทนำ">
            {SCENES.map((x, i) => (
              <button key={i} aria-label={`ไปฉากที่ ${i + 1}: ${x.title}`} onClick={() => i <= sc && goScene(i)}
                className={`h-1.5 rounded-full transition-all ${i === sc ? 'w-6 bg-pinkd' : i < sc ? 'w-3 bg-pink' : 'w-3 bg-white/80'}`} />
            ))}
          </div>
        </div>
        <SoundToggle />
      </header>

      <div className="scene-body relative z-10">
        <Art img={art} zoom={zoom} filter={filter} slow style={artStyle} className={artClass} big={sc === 5}>
          {overlay}
        </Art>

        <motion.div key={sc} ref={panel} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="glass scene-panel scroll-y flex flex-col p-4 sm:p-5 [&>*]:shrink-0">
          {/* dialogue */}
          <div className="space-y-2" onClick={() => { if (!linesDone) showAll() }}>
            <div className="flex items-end gap-2">
              <motion.div key={`${sc}-${li}-${petted}-${hugged}`} initial={{ scale: 0.85, y: 6 }} animate={{ scale: 1, y: 0 }} className="-mb-1 flex-none">
                <Critter species="cat" size={70} expr={PRO_EXPR[sc][Math.min(instant ? S.lines.length - 1 : li, PRO_EXPR[sc].length - 1)] === 'cry' && sc === 1 && petted ? 'sleep' : sc === 2 && hugged ? 'love' : PRO_EXPR[sc][Math.min(instant ? S.lines.length - 1 : li, PRO_EXPR[sc].length - 1)]} />
              </motion.div>
              <div className="min-w-0 flex-1 rounded-2xl bg-white/70 px-3 py-2">
                {(instant ? S.lines.length > 1 : li > 0) && <p className="line-clamp-1 text-[12.5px] opacity-50">“{S.lines[(instant ? S.lines.length - 1 : li) - 1]}”</p>}
                {instant
                  ? <p className="text-[16.5px] font-semibold leading-relaxed sm:text-lg">“{S.lines[S.lines.length - 1]}”</p>
                  : <p className="text-[16.5px] font-semibold leading-relaxed sm:text-lg">“<Typewriter key={`${sc}-${li}`} text={S.lines[li]} speed={sc === 1 ? 52 : 44} onDone={() => setTyped(true)} />”</p>}
                <div className="text-right text-[10px] opacity-50">{Math.min(li + 1, S.lines.length)}/{S.lines.length}</div>
              </div>
            </div>
            
          </div>

          {/* scene content */}
          <AnimatePresence>
            {linesDone && (
              <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="mt-3">
                {sc === 1 && petted && <p className="rounded-2xl bg-white/70 px-3 py-2 text-center text-sm">แมวส้มค่อย ๆ หลับตา... หายใจช้าลง แล้วก็สงบลงแล้ว ♡</p>}
                {sc === 2 && (
                  <div className="relative mb-2 h-16 overflow-hidden rounded-2xl border-2 border-white bg-white/50">
                    <motion.div className="absolute top-2" initial={{ left: '4%' }} animate={{ left: hugged ? '38%' : '24%' }} transition={{ duration: hugged ? 1 : 4, ease: 'easeInOut' }}><Sticker {...STK.catRun} size={46} className={hugged ? '' : 'a-walk'} /></motion.div>
                    <motion.div className="absolute top-2" initial={{ right: '4%' }} animate={{ right: hugged ? '38%' : '14%' }} transition={{ duration: hugged ? 1 : 3 }}><Sticker {...STK.huskyRun} size={46} /></motion.div>
                    {hugged && <motion.div className="absolute left-1/2 top-0 -translate-x-1/2 text-2xl" initial={{ scale: 0 }} animate={{ scale: [0, 1.4, 1] }}>💗</motion.div>}
                  </div>
                )}
                {sc === 2 && hugged && <p className="mb-1 text-center text-sm font-semibold text-rose">อุ่นจัง... ขอบคุณที่กอดเค้านะ ♡</p>}
                {sc === 2 && !hugged && <p className="mb-2 text-center text-[11px] opacity-70">กดปุ่มค้างไว้ 3 วินาทีนะ</p>}

                {sc === 3 && (
                  <div className="notebook relative rounded-3xl border-[3px] border-white p-3 pt-6 shadow-[0_6px_18px_rgba(119,83,75,.18)]">
                    <div className="absolute -top-4 left-1/2 grid h-9 w-9 -translate-x-1/2 place-items-center rounded-full border-[3px] border-white bg-pinkd text-white shadow"><Heart size={18} fill="#fff" /></div>
                    <div className="title-font mb-2 text-center font-bold text-rose">สมุดหัวใจของแมวส้ม</div>
                    <div className="space-y-2">
                      {NEEDS.map((n, i) => {
                        const on = openCard === i
                        return (
                          <div key={n.t} className="overflow-hidden rounded-2xl border-2 border-white shadow-sm" style={{ background: n.c }}>
                            <button className="flex w-full items-center gap-2.5 px-2.5 py-2 text-left" aria-expanded={on}
                              onClick={() => { setOpenCard(on ? null : i); setSeen((s) => (s.includes(i) ? s : [...s, i])); sfx.pop(); buzz(10) }}>
                              <Sticker {...n.stk} size={38} />
                              <span className="flex-1 text-sm font-bold"><span className="mr-1 text-rose">{i + 1}.</span>{n.t}</span>
                              <motion.span animate={on ? { rotate: [0, -12, 12, 0], scale: 1.15 } : { scale: 1 }} transition={{ duration: 0.6 }}><n.I size={20} className="text-rose" /></motion.span>
                              {seen.includes(i) && !on && <span className="text-xs">💗</span>}
                            </button>
                            <AnimatePresence initial={false}>
                              {on && (
                                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35 }}>
                                  <p className="mx-2.5 mb-2.5 rounded-xl bg-white/80 px-3 py-2 text-[14px] leading-relaxed">“{n.body}”</p>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}

                {sc === 4 && <>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <div className="rounded-3xl border-2 border-white bg-[#FFF1E2]/90 p-3">
                      <div className="mb-1.5 flex items-center gap-2 text-sm font-bold"><Sticker {...STK.cat} size={32} />สิ่งที่แมวส้มจะพยายาม</div>
                      {CAT_TRY.map((t, i) => (
                        <motion.div key={t} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.15 }} className="flex gap-1.5 py-0.5 text-[13px] leading-snug">
                          <Paw color="#F8A95A" className="mt-0.5 h-4 w-4 flex-none" />{t}
                        </motion.div>
                      ))}
                    </div>
                    <div className="rounded-3xl border-2 border-white bg-[#E8F0FC]/90 p-3">
                      <div className="flex items-center gap-2 text-sm font-bold"><Sticker {...STK.husky} size={32} />สิ่งเล็ก ๆ ที่อยากให้เจ้าหมาไซบีเรียนช่วย</div>
                      <div className="mb-1 pl-10 text-[10.5px] opacity-70">(ทำเท่าที่สบายใจนะ ไม่บังคับเลย)</div>
                      {HUSKY_HELP.map((t, i) => (
                        <motion.div key={t} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4 + i * 0.15 }} className="flex gap-1.5 py-0.5 text-[13px] leading-snug">
                          <Paw color="#9AA3BE" className="mt-0.5 h-4 w-4 flex-none" />{t}
                        </motion.div>
                      ))}
                    </div>
                  </div>
                  <p className="mt-3 rounded-2xl bg-[#FFE9F0] px-3 py-2.5 text-center text-[14px] font-semibold leading-relaxed">“เค้าไม่ได้ขอให้เธอรักษาแผลทั้งหมดของเค้า แต่อยากให้เราค่อย ๆ เรียนรู้ที่จะดูแลความรู้สึกของกันและกัน”</p>
                  <div className="relative mx-auto mt-3 h-28 w-32">
                    <svg viewBox="-16 -15 32 28" className="absolute inset-0 h-full w-full"><path d="M0 11 C-20 -4 -10 -17 0 -7 C10 -17 20 -4 0 11Z" fill="#FFD0DE" stroke="#fff" strokeWidth="1.6" /></svg>
                    <AnimatePresence>
                      {stamped && <>
                        <motion.div className="absolute left-[16%] top-[26%] w-[32%]" initial={{ scale: 2.4, opacity: 0, rotate: -30 }} animate={{ scale: 1, opacity: 1, rotate: -12 }} transition={{ type: 'spring', stiffness: 300, damping: 14 }}><Paw color="#F8A95A" className="w-full" /></motion.div>
                        <motion.div className="absolute right-[16%] top-[26%] w-[32%]" initial={{ scale: 2.4, opacity: 0, rotate: 30 }} animate={{ scale: 1, opacity: 1, rotate: 12 }} transition={{ type: 'spring', stiffness: 300, damping: 14, delay: 0.35 }}><Paw color="#8E98B4" className="w-full" /></motion.div>
                      </>}
                    </AnimatePresence>
                  </div>
                  {stamped && <p className="text-center text-xs font-semibold text-rose">ประทับแล้ว! หัวใจดวงนี้เป็นของเราสองตัว ♡</p>}
                </>}

                {sc === 6 && (
                  <div className="notebook relative rounded-3xl border-[3px] border-white p-3 pl-7 shadow-[0_6px_18px_rgba(119,83,75,.18)]">
                    <div className="absolute inset-y-4 left-2 flex flex-col justify-between">{Array.from({ length: 7 }, (_, i) => <span key={i} className="h-3 w-3 rounded-full border-2 border-[#d9b8c4] bg-white" />)}</div>
                    <div className="title-font mb-1 font-bold text-rose">♡ เป้าหมายของภารกิจ</div>
                    {OBJECTIVES.map((o, i) => (
                      <motion.div key={o} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.12 }} className="flex items-center gap-1.5 text-[13px] leading-[30px]">
                        <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.3 + i * 0.12, type: 'spring' }} className="grid h-4 w-4 place-items-center rounded bg-pinkd text-[10px] text-white">✓</motion.span>{o}
                      </motion.div>
                    ))}
                    <div className="title-font mb-1 mt-2 font-bold text-rose">♡ วิธีเล่น</div>
                    <div className="grid grid-cols-5 gap-1">
                      {HOWTO.map((h, i) => (
                        <motion.div key={h.t} initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.9 + i * 0.12 }} className="flex flex-col items-center rounded-xl border-2 border-white bg-white/80 px-0.5 py-1.5 text-center">
                          <span className="mb-0.5 text-[10px] font-bold text-rose">{i + 1}</span><h.I size={18} className="text-pinkd" />
                          <span className="mt-0.5 text-[9.5px] leading-tight sm:text-[10.5px]">{h.t}</span>
                        </motion.div>
                      ))}
                    </div>
                    <p className="mt-2 rounded-xl bg-[#FFF3C4]/80 px-2.5 py-1.5 text-center text-[12.5px] leading-relaxed">“ไม่มีคะแนนความเป็นแฟนที่ดี ไม่มีคำตอบที่ต้องสมบูรณ์แบบ แค่ลองเรียนรู้กันก็พอแล้ว”</p>
                  </div>
                )}
                {sc === 6 && (
                  <div className="mt-3 flex items-end gap-2">
                    <Sticker {...STK.cat} size={52} />
                    <Bubble side="left" className="!py-2 !text-[13.5px]">พร้อมจะเรียนรู้วิธีอยู่กับแมวส้มตัวนี้หรือยังคะ หวานใจของหนู</Bubble>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* controls */}
          <div className="sticky -bottom-4 -mx-4 mt-auto bg-gradient-to-t from-[#fbeaf1] via-[#fbeaf1] via-80% to-transparent px-4 pb-1 pt-5 sm:-bottom-5 sm:-mx-5 sm:px-5">
            <div className="flex flex-col items-center gap-2">
              {linesDone ? action : <button className="btn btn-soft !py-1.5 text-sm" onClick={showAll}>ข้ามบทพูด ⏭</button>}
              <div className="flex w-full items-center justify-between text-xs">
                <button className="ml-12 flex items-center gap-0.5 rounded-full bg-white/70 px-2.5 py-1 font-semibold min-[880px]:ml-0" onClick={() => goScene(sc - 1)}><ChevronLeft size={14} />{sc === 0 ? 'หน้าแรก' : 'ย้อนกลับ'}</button>
                <button className="flex items-center gap-1 rounded-full bg-white/70 px-2.5 py-1 font-semibold" onClick={finish}><SkipForward size={13} />ข้ามบทนำ</button>
                <button className="flex items-center gap-0.5 rounded-full bg-white/70 px-2.5 py-1 font-semibold" onClick={() => goScene(sc + 1)}>ถัดไป<ChevronRight size={14} /></button>
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      <AnimatePresence>
        {letter && (
          <Modal onClose={() => setLetter(false)}>
            <div className="flex flex-col items-center text-center">
              <div className="relative w-full overflow-hidden rounded-3xl border-4 border-white shadow-lg" style={{ aspectRatio: '16 / 10' }}>
                <motion.img src={`${import.meta.env.BASE_URL}assets/level-07-home.png`} alt="แมวส้มกับไซบีเรียนนอนกอดกัน" className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: '50% 72%' }}
                  initial={{ scale: 1.25 }} animate={{ scale: 1.08 }} transition={{ duration: 6 }} />
              </div>
              <div className="title-font mt-3 text-lg font-bold text-rose">Dear Bas, my favorite Husky ♡</div>
              <div className="mt-1 space-y-2.5">
                {LETTER.map((l, i) => <motion.p key={l} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 + i * 0.7 }} className="text-[14.5px] leading-relaxed">{l}</motion.p>)}
              </div>
              <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 3.4 }}>
                <div className="title-font mt-3 text-2xl font-bold leading-tight text-rose">Just you, me, and a little more understanding. ♡</div>
                <div className="mt-1 text-sm opacity-80">From your little orange kitty 🍊</div>
                <button className="btn mt-4 text-lg" onClick={() => { fx.burst(...center(), 'heart', 40); finish() }}>ไปเรียนรู้ด้วยกันเลย ♡</button>
              </motion.div>
            </div>
          </Modal>
        )}
      </AnimatePresence>
    </div>
  )
}
