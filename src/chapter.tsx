import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, Lock, Map as MapIcon, Phone, PhoneOff, RotateCcw } from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { fx } from './fx'
import { sfx } from './sound'
import { Critter, type Expr } from './rig'
import { buzz, useGame } from './state'
import { Art, BlurBg, Bubble, Meter, Modal, STK, SoundToggle, Sticker, Typewriter, asset, toast, type ArtName } from './ui'

/**
 * SPECIAL CHAPTER — LITTLE THINGS THAT MEAN A LOT ♡
 * Sits between level 7 and the final question. Twelve stages, played in any order.
 * Everything Bas types is stored only in this browser (localStorage) unless he chooses to share it.
 */

export const center = () => [window.innerWidth / 2, window.innerHeight / 2] as const

export const STAGES: { key: string; title: string; th: string; img: ArtName; reward?: string; icon: string }[] = [
  { key: 'open', title: 'Please See My Heart Too', th: 'มีอีกเรื่องที่เค้าอยากให้เธอเข้าใจ', img: 'ch-cry', icon: '🥺' },
  { key: 'eyes', title: 'Through My Eyes', th: 'มาลองสลับมุมกันดูนะ', img: 'level-01-feelings', reward: 'Heart of Empathy', icon: '💞' },
  { key: 'little', title: 'Little Things That Mean a Lot', th: 'เรื่องเล็ก ๆ ของบาส ที่มีความหมายกับเค้ามาก', img: 'character-introduction', reward: 'Eight Little Hearts of Care', icon: '💗' },
  { key: 'after', title: 'After the Argument', th: 'ทะเลาะจบแล้ว อย่าลืมกลับมาดูแลหัวใจกันนะ', img: 'ch-after', reward: 'Heart Repair Kit', icon: '🩹' },
  { key: 'gentle', title: 'A Little More Gentleness', th: 'ถือหัวใจแก้วไปด้วยกันเบา ๆ', img: 'character-introduction', reward: 'Gentle Hearts Badge', icon: '🫧' },
  { key: 'effort', title: 'Please See My Effort Too', th: 'สมุดความพยายามของเราสองคน', img: 'level-07-home', reward: 'Mutual Appreciation Book', icon: '📖' },
  { key: 'real', title: 'My Feelings Are Real Too', th: 'ความรู้สึกของเค้าก็เป็นของจริงนะ', img: 'level-02-detective', reward: 'Understanding My Heart', icon: '💝' },
  { key: 'paw', title: 'Sometimes I Want You to Hold My Paw', th: 'บางครั้งเค้าก็อยากให้เธอรั้งเค้าไว้', img: 'level-06-bridge', reward: 'A Paw to Hold', icon: '🐾' },
  { key: 'plan', title: 'Our Little Weekly Plan', th: 'แผนเล็ก ๆ ของเราประจำสัปดาห์', img: 'level-04-date', reward: 'Our Little Weekly Plan', icon: '📅' },
  { key: 'heal', title: 'Heal Our Hearts Together', th: 'ประกอบหัวใจของเรากลับมาด้วยกัน', img: 'level-07-home', reward: 'Heal Our Hearts Together', icon: '❤️‍🩹' },
  { key: 'promise', title: 'Mutual Promises', th: 'คำสัญญาของเราทั้งคู่', img: 'character-introduction', reward: 'Mutual Promises', icon: '🤝' },
  { key: 'letter', title: 'A Letter From My Heart', th: 'จดหมายถึงบาส หวานใจของเค้า', img: 'sunrise-together', icon: '💌' },
]

/** A value persisted inside the save file (localStorage only). */
export function useChVal<T>(key: string, init: T): [T, (v: T | ((p: T) => T)) => void] {
  const { save, set } = useGame()
  const val = (save.chv[key] as T | undefined) ?? init
  const update = (v: T | ((p: T) => T)) => set((s) => {
    const prev = (s.chv[key] as T | undefined) ?? init
    return { chv: { ...s.chv, [key]: typeof v === 'function' ? (v as (p: T) => T)(prev) : v } }
  })
  return [val, update]
}

// ---------------------------------------------------------------- shared pieces
/** Typewriter dialogue that plays line after line. Tap to reveal everything. */
export function Dialogue({ lines, onDone, who = 'cat', className = '', expr }: { lines: string[]; onDone?: () => void; who?: 'cat' | 'husky'; className?: string; expr?: Expr | Expr[] }) {
  const [li, setLi] = useState(0)
  const [typed, setTyped] = useState(false)
  const [all, setAll] = useState(false)
  const done = all || (li >= lines.length - 1 && typed)
  const exprs: Expr[] = Array.isArray(expr) ? expr : [expr ?? (who === 'cat' ? 'pout' : 'happy')]
  const curExpr = exprs[Math.min(all ? lines.length - 1 : li, exprs.length - 1)]
  const cb = useRef(onDone)
  cb.current = onDone
  useEffect(() => { if (done) cb.current?.() }, [done])
  useEffect(() => {
    if (all || !typed || li >= lines.length - 1) return
    const t = setTimeout(() => { setLi(li + 1); setTyped(false) }, 1600)
    return () => clearTimeout(t)
  }, [typed, li, all, lines.length])
  return (
    <div className={`flex items-end gap-1.5 ${className}`}
      onClick={() => { if (done) return; if (!typed) { setTyped(true); return } if (li < lines.length - 1) { setLi(li + 1); setTyped(false) } }}>
      <div className="-mb-1 flex-none"><Critter species={who} expr={curExpr} pose={curExpr === 'askhug' ? 'askhug' : 'idle'} size={62} /></div>
      <div className="relative min-w-0 flex-1 rounded-2xl bg-white/80 px-3 py-2 shadow-sm">
        {li > 0 && !all && <p className="line-clamp-1 text-[12px] opacity-45">“{lines[li - 1]}”</p>}
        <AnimatePresence mode="wait">
          <motion.p key={all ? 'all' : li} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="text-[15px] font-semibold leading-relaxed">
            “{all ? lines[lines.length - 1] : <Typewriter text={lines[li]} speed={40} onDone={() => setTyped(true)} />}”
          </motion.p>
        </AnimatePresence>
        <div className="mt-0.5 flex items-center justify-between text-[10px] opacity-55">
          <span>{Math.min(li + 1, lines.length)}/{lines.length}</span>
          {!done && <button className="underline" onClick={(e) => { e.stopPropagation(); setAll(true) }}>ข้าม ⏭</button>}
        </div>
      </div>
    </div>
  )
}

export function Tears({ spots }: { spots: [number, number, number?][] }) {
  return <>{spots.map(([x, y, d = 0], i) => (
    <div key={i} className="pointer-events-none absolute w-[3.4%]" style={{ left: `${x}%`, top: `${y}%` }}>
      <svg viewBox="0 0 10 16" className="a-tear w-full overflow-visible" style={{ animationDelay: `${d}s`, animationDuration: '2.2s' }}><path d="M5 0 C7 5 10 8 10 11 A5 5 0 0 1 0 11 C0 8 3 5 5 0Z" fill="#9AD6FF" stroke="#fff" strokeWidth=".8" /></svg>
    </div>
  ))}</>
}

const RATIO: Partial<Record<ArtName, string>> = { 'ch-cry': '285 / 150', 'ch-after': '185 / 176', 'ch-hug': '194 / 169', 'sunrise-together': '440 / 182' }

/** Frame for every stage: blurred art, header with progress, sharp art and a glass panel with stage navigation. */
export function ChShell({ k, img, zoom, filter, overlay, children }: { k: number; img: ArtName; zoom?: { scale: number; x: number; y: number }; filter?: string; overlay?: ReactNode; children: ReactNode }) {
  const { go, save } = useGame()
  const S = STAGES[k]
  const panel = useRef<HTMLDivElement>(null)
  const ratio = RATIO[img]
  return (
    <div className="absolute inset-0 flex flex-col overflow-hidden">
      <BlurBg img={img} />
      <header className="relative z-20 flex items-center gap-2 px-3 pt-[max(.6rem,env(safe-area-inset-top))]">
        <button className="icon-btn" aria-label="กลับหน้าบทพิเศษ" onClick={() => { sfx.tick(); go({ name: 'chapter' }) }}><ChevronLeft size={20} /></button>
        <div className="ribbon min-w-0 flex-1 px-3 py-1.5 text-center">
          <div className="text-[10px] font-bold tracking-wide text-rose sm:text-[11px]">บทพิเศษ ♡ {k + 1}/{STAGES.length}</div>
          <div className="title-font truncate text-[14px] font-bold sm:text-lg">{S.title}</div>
          <div className="mt-1 flex justify-center gap-[3px]" aria-hidden>
            {STAGES.map((x, i) => <span key={x.key} className={`h-1.5 rounded-full ${i === k ? 'w-5 bg-pinkd' : save.chDone.includes(x.key) ? 'w-2 bg-pink' : 'w-2 bg-white/80'}`} />)}
          </div>
        </div>
        <SoundToggle />
      </header>
      <div className="scene-body relative z-10">
        <Art img={img} zoom={zoom} filter={filter} slow style={ratio ? { aspectRatio: ratio } : undefined}>{overlay}</Art>
        <motion.div ref={panel} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="glass scene-panel scroll-y flex flex-col p-3.5 sm:p-5 [&>*]:shrink-0">
          <div className="mb-2 text-center text-[12px] font-semibold text-rose">{S.th}</div>
          {children}
          <div className="mt-auto flex items-center justify-between gap-1 whitespace-nowrap pt-3 text-xs">
            <button className="ml-12 flex items-center gap-0.5 rounded-full bg-white/75 px-2.5 py-1 font-semibold min-[880px]:ml-0" onClick={() => go(k > 0 ? { name: 'stage', k: k - 1 } : { name: 'chapter' })}><ChevronLeft size={14} />ก่อนหน้า</button>
            <button className="flex items-center gap-1 rounded-full bg-white/75 px-2.5 py-1 font-semibold" onClick={() => { sfx.tick(); go({ name: 'stage', k, r: Date.now() }) }}><RotateCcw size={12} />เล่นใหม่</button>
            <button className="flex items-center gap-0.5 rounded-full bg-white/75 px-2.5 py-1 font-semibold" onClick={() => go(k < STAGES.length - 1 ? { name: 'stage', k: k + 1 } : { name: 'chapter' })}>{k < STAGES.length - 1 ? 'ถัดไป' : 'หน้าบท'}<ChevronRight size={14} /></button>
          </div>
        </motion.div>
      </div>
    </div>
  )
}

/** Marks a stage done and shows its reward. */
export function useStageFinish(k: number) {
  const { set, go } = useGame()
  const [shown, setShown] = useState(false)
  const finish = () => {
    set((s) => ({ chDone: s.chDone.includes(STAGES[k].key) ? s.chDone : [...s.chDone, STAGES[k].key] }))
    if (STAGES[k].reward) setShown(true)
    else go({ name: 'stage', k: k + 1 })
  }
  const modal = shown ? <ChReward k={k} onNext={() => go(k < STAGES.length - 1 ? { name: 'stage', k: k + 1 } : { name: 'chapter' })} onHub={() => go({ name: 'chapter' })} /> : null
  return { finish, modal }
}

function ChReward({ k, onNext, onHub }: { k: number; onNext: () => void; onHub: () => void }) {
  const S = STAGES[k]
  useEffect(() => { sfx.win(); buzz([30, 40, 60]); fx.burst(...center(), 'heart', 34); fx.burst(...center(), 'star', 14, ['#FFD75E', '#FFE9A8', '#fff']) }, [])
  return (
    <Modal>
      <div className="text-center">
        <div className="text-xs font-bold tracking-widest text-rose">✦ ได้รับรางวัลแล้ว ✦</div>
        <motion.div className="a-glow mx-auto my-3 grid h-24 w-24 place-items-center rounded-full border-4 border-white bg-gradient-to-b from-[#FFF3C4] to-[#FFD98A] text-5xl shadow-lg" initial={{ rotate: -180, scale: 0 }} animate={{ rotate: 0, scale: 1 }} transition={{ type: 'spring', delay: 0.15 }}>{S.icon}</motion.div>
        <div className="title-font text-xl font-bold">{S.reward}</div>
        <div className="mb-3 text-sm text-rose">{S.th}</div>
        <div className="flex justify-center gap-2">
          <button className="btn btn-soft" onClick={onHub}>หน้าบทพิเศษ</button>
          <button className="btn" onClick={() => { sfx.pop(); onNext() }}>ด่านถัดไป ▶</button>
        </div>
      </div>
    </Modal>
  )
}

export const Choice = ({ on, children, onClick, tone = 'pink', className = '' }: { on?: boolean; children: ReactNode; onClick: () => void; tone?: 'pink' | 'blue' | 'green'; className?: string }) => (
  <motion.button whileTap={{ scale: 0.95 }} onClick={onClick} aria-pressed={on}
    className={`chip text-left text-[13px] leading-snug ${on ? (tone === 'blue' ? '!bg-[#DDEBFC] ring-2 ring-[#7fb6e8]' : tone === 'green' ? '!bg-[#DDF5E3] ring-2 ring-[#7CC796]' : '!bg-[#FFE1EA] ring-2 ring-pinkd') : ''} ${className}`}>{children}</motion.button>
)
export const Note = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={`rounded-2xl bg-[#FFF3C4]/85 px-3 py-2 text-[13px] leading-relaxed ${className}`}>{children}</motion.div>
)

// ================================================================ HUB
export function ChapterHub() {
  const { save, go } = useGame()
  const n = save.chDone.length
  const unlocked = save.done.includes(7)
  return (
    <div className="absolute inset-0 flex flex-col overflow-hidden">
      <BlurBg img="level-04-date" />
      <header className="relative z-20 flex items-center gap-2 px-3 pt-[max(.6rem,env(safe-area-inset-top))]">
        <button className="icon-btn" aria-label="กลับแผนที่" onClick={() => go({ name: 'map' })}><MapIcon size={19} /></button>
        <div className="ribbon min-w-0 flex-1 px-3 py-1.5 text-center">
          <div className="title-font truncate text-[15px] font-bold text-rose sm:text-xl">Little Things That Mean a Lot ♡</div>
          <div className="truncate text-[11px] sm:text-xs">บทพิเศษ: เรื่องเล็ก ๆ ของบาส ที่มีความหมายกับเค้ามากนะ</div>
        </div>
        <SoundToggle />
      </header>
      <div className="scroll-y relative z-10 flex-1 px-3 pb-20 pt-3">
        <div className="mx-auto max-w-4xl">
          <div className="glass mb-3 flex flex-wrap items-center gap-3 p-3">
            <img src={asset('ch-hug')} alt="" className="h-16 w-16 rounded-2xl border-2 border-white object-cover" />
            <div className="min-w-[180px] flex-1">
              <div className="text-sm font-bold">ความคืบหน้าบทพิเศษ {n}/{STAGES.length}</div>
              <Meter value={(n / STAGES.length) * 100} label="ความคืบหน้าบทพิเศษ" />
              <div className="mt-1 text-[11px] opacity-75">เล่นด่านไหนก่อนก็ได้ จบที่จดหมายแล้วคำถามสุดท้ายจะปลดล็อกนะ</div>
            </div>
            {!unlocked && <div className="flex items-center gap-1 rounded-full bg-white/80 px-3 py-1 text-xs font-bold"><Lock size={13} />ผ่านด่าน 7 ก่อนนะ</div>}
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
            {STAGES.map((s, i) => {
              const done = save.chDone.includes(s.key)
              return (
                <motion.button key={s.key} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }} whileTap={{ scale: 0.96 }}
                  disabled={!unlocked} onClick={() => { sfx.pop(); go({ name: 'stage', k: i }) }}
                  className={`glass relative overflow-hidden !rounded-[22px] p-1.5 text-left ${!unlocked ? 'opacity-60 grayscale' : ''}`}>
                  <div className="relative aspect-[4/3] overflow-hidden rounded-[16px]">
                    <img src={asset(s.img)} alt="" className="h-full w-full object-cover" draggable={false} />
                    <span className="absolute left-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full bg-white/90 text-[11px] font-bold text-rose">{i + 1}</span>
                    {done && <span className="absolute right-1.5 top-1.5 rounded-full bg-white/90 px-1.5 text-sm">{s.icon}</span>}
                  </div>
                  <div className="px-1 pb-0.5 pt-1.5">
                    <div className="title-font truncate text-[12.5px] font-bold">{s.title}</div>
                    <div className="truncate text-[10.5px] opacity-75">{done ? '✓ ผ่านแล้ว' : s.th}</div>
                  </div>
                </motion.button>
              )
            })}
          </div>
          {save.chDone.includes('letter') && (
            <div className="mt-4 text-center"><button className="btn text-lg" onClick={() => go({ name: 'level', n: 8 })}>ไปที่คำถามสุดท้าย ♡</button></div>
          )}
        </div>
      </div>
    </div>
  )
}

// ================================================================ 0. OPENING
const OPEN_LINES = [
  'บาสคะ... มีอีกเรื่องที่เค้าอยากให้เธอเข้าใจ',
  'เค้ารู้ว่าเค้าเป็นคนคิดมาก ขี้น้อยใจ แล้วก็ Insecure',
  'เค้ารู้ว่าเค้ามีหลายอย่างที่ต้องปรับ',
  'แต่เค้าอยากให้เธอเข้าใจว่า ไม่ใช่ทุกครั้งที่เค้าเสียใจจะเกิดจากความคิดมากของเค้า',
  'บางอย่างที่เธอทำ มันก็ทำร้ายความรู้สึกเค้าจริง ๆ นะคะ',
  'ต่อให้เค้าไม่ได้มีแผลจากอดีต เค้าก็อาจจะเสียใจกับบางเรื่องอยู่ดี',
  'เค้าไม่อยากให้ทุกครั้งที่เค้าเสียใจ กลายเป็นว่าเค้าคิดมากไปเองทั้งหมด',
  'เค้าอยากให้เธอลองมองจากมุมของเค้าบ้าง',
  'เค้าพยายามเต็มที่กับเธอมาก ๆ เลยนะ',
  'ช่วยนึกถึงหัวใจเค้าหน่อยนะคะ หวานใจ',
]
export function StageOpen() {
  const [done, setDone] = useState(false)
  const [n, setN] = useState(0)
  const { finish } = useStageFinish(0)
  // follow the dialogue: close-up while she confesses, then the two of them together
  useEffect(() => { const t = setInterval(() => setN((v) => v + 1), 4200); return () => clearInterval(t) }, [])
  const img: ArtName = done || n >= 5 ? 'level-03-comfort' : 'ch-cry'
  return (
    <ChShell k={0} img={img} zoom={img === 'ch-cry' ? { scale: 1 + Math.min(n, 4) * 0.05, x: 0, y: -Math.min(n, 4) } : { scale: 1.15, x: 6, y: -6 }}
      overlay={img === 'level-03-comfort' ? <Tears spots={[[30, 60], [54.5, 59, 0.8]]} /> : null}>
      <Dialogue lines={OPEN_LINES} onDone={() => setDone(true)} expr={['miss', 'embarrassed', 'thoughtful', 'pout', 'cry', 'cry', 'lonely', 'miss', 'askhug', 'askhug']} />
      {done && <div className="mt-4 text-center"><button className="btn text-lg" onClick={() => { sfx.pop(); finish() }}>ลองมองจากมุมของแมวส้มดูไหม ♡</button></div>}
    </ChShell>
  )
}

// ================================================================ 1. THROUGH MY EYES
const A_OPTS = ['อาจจะรู้สึกน้อยใจ', 'อาจจะสงสัยว่าอีกคนยุ่งอยู่หรือเปล่า', 'อาจจะรู้สึกว่าไม่สำคัญ', 'ไม่ได้รู้สึกอะไรเป็นพิเศษ', 'อยากให้อีกคนบอกสั้น ๆ ว่าไม่ว่าง']
const B_OPTS = ['เหนื่อยนิด ๆ ที่ต้องถามตลอด', 'น้อยใจ', 'สงสัยว่าอีกคนอยากเจอเราไหม', 'เฉย ๆ นะ', 'อยากให้อีกคนเป็นฝ่ายชวนบ้าง']
const C_OPTS = [
  { t: 'ใช่ ทะเลาะจบก็คือจบแล้ว', ex: 'บางครั้งก็ใช่นะ แต่บางครั้งที่เงียบไปเพราะเหนื่อย ไม่ได้แปลว่าความเสียใจหายไปแล้ว' },
  { t: 'ยังไม่แน่ ต้องลองถามอีกคนดู', ex: 'ใช่เลย การกลับมาถามคือวิธีเดียวที่จะรู้จริง ๆ ว่าอีกคนโอเคหรือยัง' },
  { t: 'ยัง ต้องกลับมาดูแลกันอีกนิด', ex: 'การหยุดทะเลาะคือแค่ครึ่งทาง อีกครึ่งคือการกลับมาดูแลหัวใจกันตอนใจเย็นแล้ว' },
  { t: 'ไม่แน่ใจเหมือนกัน', ex: 'ไม่แน่ใจก็ไม่เป็นไรเลย ถามกันได้เสมอนะ “ตอนนี้เธอโอเคขึ้นหรือยัง?”' },
]
const EFFORTS = [['✉️', 'เขียนจดหมายถึงบาสหลายฉบับ'], ['💭', 'คิดหาทางออกให้เราสองคน'], ['💬', 'พยายามสื่อสารแม้จะกลัว'], ['🎮', 'ตั้งใจทำเกมนี้ให้บาส']]

function Clock({ running }: { running: boolean }) {
  const [m, setM] = useState(19 * 60 + 2)
  useEffect(() => { if (!running) return; const t = setInterval(() => setM((v) => (v >= 22 * 60 + 47 ? v : v + 7)), 120); return () => clearInterval(t) }, [running])
  return <span className="font-bold tabular-nums">{String(Math.floor(m / 60)).padStart(2, '0')}:{String(m % 60).padStart(2, '0')}</span>
}

const HUSKY_VIEW = [
  'ฝั่งบาส: บางทีบาสอาจยุ่งหรือเหนื่อยจนลืมตอบ ไม่ได้แปลว่าไม่สนใจ',
  'ฝั่งบาส: บาสอาจคิดว่าใครชวนก็ได้ ไม่รู้ว่าเรื่องนี้สำคัญกับแมวส้มขนาดนี้',
  'ฝั่งบาส: บาสอาจคิดว่าเงียบแล้วคือจบ เพราะไม่อยากทะเลาะต่อ',
  'ฝั่งบาส: บาสเองก็พยายามในแบบของตัวเองเหมือนกัน',
]
const A_EXPR: Expr[] = ['miss', 'confused', 'lonely', 'normal', 'thoughtful']
export function StageEyes() {
  const [step, setStep] = useState(0)
  const [as, setAs] = useState<'cat' | 'husky'>('cat')
  const [a, setA] = useChVal<string[]>('eyesA', [])
  const [aDone, setADone] = useState(false)
  const [asks, setAsks] = useState(1)
  const [b, setB] = useChVal<string>('eyesB', '')
  const [c, setC] = useState<number | null>(null)
  const [dDone, setDDone] = useState(false)
  const { finish, modal } = useStageFinish(1)
  const img: ArtName = ['level-01-feelings', 'level-02-detective', 'ch-after', 'level-05-personal-space'][step] as ArtName
  return (
    <ChShell k={1} img={img} zoom={step === 3 ? { scale: 1.5, x: 22, y: 2 } : step === 1 ? { scale: 1.3, x: 0, y: 14 } : undefined}
      overlay={step === 0 && <Tears spots={[[46, 60], [66, 59, 0.9]]} />}>
      <div className={`mb-2 flex items-center gap-1.5 rounded-2xl border-2 border-white px-2 py-1 ${as === 'cat' ? 'bg-[#FFE9DA]' : 'bg-[#E3EEFC]'}`}>
        <motion.div key={as + step + a.length + b + c} initial={{ scale: 0.6, rotate: -10 }} animate={{ scale: 1, rotate: 0 }} className="-my-2 flex-none">
          <Critter species={as} size={64} expr={as === 'husky' ? (['thoughtful', 'confused', 'worried', 'blush'] as Expr[])[step] : step === 0 ? (a.length ? A_EXPR[A_OPTS.indexOf(a[a.length - 1])] : 'miss') : step === 1 ? (b ? 'lonely' : 'pout') : step === 2 ? 'cry' : 'excited'} />
        </motion.div>
        <div className="min-w-0 flex-1 text-[12px] leading-tight"><b>🎭 ตอนนี้บาสเล่นเป็น{as === 'cat' ? 'แมวส้ม' : 'ไซบีเรียน (ตัวเอง)'}</b><br />{as === 'cat' ? 'ลองยืนในมุมของเค้าดูนะ' : 'ความรู้สึกของบาสก็สำคัญเหมือนกัน'}</div>
        <div className="flex flex-none flex-col gap-1">
          <button onClick={() => { setAs('cat'); sfx.meow() }} aria-pressed={as === 'cat'} className={`rounded-full border-2 border-white px-2 text-[11px] font-bold ${as === 'cat' ? 'bg-pinkd text-white' : 'bg-white/80'}`}>🐱 แมวส้ม</button>
          <button onClick={() => { setAs('husky'); sfx.woof() }} aria-pressed={as === 'husky'} className={`rounded-full border-2 border-white px-2 text-[11px] font-bold ${as === 'husky' ? 'bg-[#7fb6e8] text-white' : 'bg-white/80'}`}>🐺 บาส</button>
        </div>
      </div>
      {as === 'husky' && <motion.div key={step} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-2 rounded-2xl bg-[#E3EEFC] px-3 py-1.5 text-[12.5px]">🐺 {HUSKY_VIEW[step]}</motion.div>}
      <div className="mb-2 flex justify-center gap-1">
        {['A', 'B', 'C', 'D'].map((x, i) => <button key={x} onClick={() => setStep(i)} className={`h-7 w-9 rounded-full border-2 border-white text-xs font-bold ${step === i ? 'bg-pinkd text-white' : 'bg-white/70'}`}>{x}</button>)}
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={step} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
          {step === 0 && <>
            <div className="mb-2 overflow-hidden rounded-3xl border-[3px] border-white bg-[#F6F1FA]">
              <div className="flex items-center gap-2 bg-[#F5ADC4] px-3 py-1.5 text-sm font-bold text-white"><Sticker {...STK.husky} size={26} />บาส 🐺 <span className="ml-auto text-[11px] font-normal">ตอนนี้ <Clock running /></span></div>
              <div className="space-y-1.5 p-2.5 text-[13px]">
                <div className="ml-auto w-fit max-w-[80%] rounded-2xl rounded-br-sm bg-[#FFD0DE] px-3 py-1.5">ถึงบ้านยังคะ 🥺 <span className="text-[10px] opacity-60">19:02</span></div>
                <div className="ml-auto w-fit max-w-[80%] rounded-2xl rounded-br-sm bg-[#FFD0DE] px-3 py-1.5">วันนี้ยุ่งไหมคะ <span className="text-[10px] opacity-60">20:15</span></div>
                <motion.div className="text-center text-[11px] opacity-60" animate={{ opacity: [0.3, 0.8, 0.3] }} transition={{ repeat: Infinity, duration: 2 }}>…ยังไม่มีข้อความตอบกลับ และไม่รู้ว่าอีกคนจะว่างตอนไหน…</motion.div>
              </div>
            </div>
            <div className="mb-1.5 text-center text-sm font-bold">“ถ้าบาสเป็นแมวส้ม บาสจะรู้สึกยังไง?”<div className="text-[11px] font-normal opacity-70">(เลือกได้หลายข้อ ตอบตามจริงได้เลย)</div></div>
            <div className="grid gap-1.5">{A_OPTS.map((o) => <Choice key={o} on={a.includes(o)} onClick={() => { sfx.pop(); setA((p) => (p.includes(o) ? p.filter((x) => x !== o) : [...p, o])) }}>{o}</Choice>)}</div>
            {!aDone ? <div className="mt-2 text-center"><button className="btn" disabled={!a.length} onClick={() => { setADone(true); sfx.good() }}>นี่แหละความรู้สึก ♡</button></div>
              : <Note className="mt-2">ไม่มีคำตอบผิดเลยนะ คนเราเจอเรื่องเดียวกันก็รู้สึกต่างกันได้ สำหรับแมวส้ม ข้อความสั้น ๆ ว่า “ยุ่งอยู่นะ เดี๋ยวว่างแล้วมาคุย” ช่วยให้ใจเค้าเบาลงได้เยอะมากเลย
                <div className="mt-1.5 text-right"><button className="btn !py-1 text-sm" onClick={() => setStep(1)}>ฉาก B ▶</button></div></Note>}
          </>}
          {step === 1 && <>
            <div className="mb-2 space-y-1 rounded-3xl border-[3px] border-white bg-white/70 p-2.5">
              {Array.from({ length: asks }, (_, i) => (
                <motion.div key={i} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="flex items-center gap-2 text-[12.5px]">
                  <span className="w-14 flex-none rounded-lg bg-[#EBDDFB] px-1 text-center text-[10.5px] font-bold">วีคที่ {i + 1}</span>
                  <span className="rounded-2xl bg-[#FFD0DE] px-2.5 py-1">🐱 วีคนี้เจอกันวันไหนดีคะ?</span>
                </motion.div>
              ))}
            </div>
            {asks < 4 ? <div className="text-center"><button className="btn" onClick={() => { setAsks(asks + 1); sfx.tick() }}>เป็นแมวส้มเปิดปฏิทินถามอีกวีค 📅</button><div className="mt-1 text-[11px] opacity-70">อีกคนแทบไม่เคยเป็นฝ่ายชวนก่อนเลย…</div></div> : <>
              <div className="mb-1.5 text-center text-sm font-bold">“ถ้าเป็นบาสที่ต้องคอยถามตลอดว่าเราจะเจอกันวันไหน บาสจะรู้สึกยังไง?”</div>
              <div className="grid gap-1.5">{B_OPTS.map((o) => <Choice key={o} on={b === o} onClick={() => { setB(o); sfx.pop() }}>{o}</Choice>)}</div>
              {b && <Note className="mt-2">“บางครั้งเค้าไม่ได้เสียใจเพราะเราไม่ได้เจอกัน แต่เสียใจเพราะเค้าอยากรู้สึกว่าเธอก็อยากเจอเค้าเหมือนกัน”
                <div className="mt-1.5 text-right"><button className="btn !py-1 text-sm" onClick={() => setStep(2)}>ฉาก C ▶</button></div></Note>}
            </>}
          </>}
          {step === 2 && <>
            <p className="mb-2 rounded-2xl bg-white/70 px-3 py-2 text-[13px]">เพิ่งทะเลาะกันจบ บทสนทนาหยุดลงแล้ว… แต่แมวส้มยังนั่งเงียบ ๆ น้ำตาคลออยู่</p>
            <div className="mb-1.5 text-center text-sm font-bold">“การหยุดทะเลาะกัน หมายความว่าความรู้สึกของทั้งคู่ได้รับการดูแลแล้วหรือยัง?”</div>
            <div className="grid gap-1.5">{C_OPTS.map((o, i) => <Choice key={o.t} on={c === i} onClick={() => { setC(i); sfx.pop() }}>{o.t}</Choice>)}</div>
            {c !== null && <Note className="mt-2">{C_OPTS[c].ex}<div className="mt-1.5 text-right"><button className="btn !py-1 text-sm" onClick={() => setStep(3)}>ฉาก D ▶</button></div></Note>}
          </>}
          {step === 3 && <>
            <div className="mb-2 grid grid-cols-2 gap-1.5">
              {EFFORTS.map(([e, t], i) => (
                <motion.div key={t} initial={{ opacity: 0, scale: 0.6, rotate: -6 }} animate={{ opacity: 1, scale: 1, rotate: i % 2 ? 2 : -2 }} transition={{ delay: i * 0.5 }} className="rounded-2xl border-2 border-white bg-[#FFF6E9] p-2 text-center text-[12px] shadow-sm">
                  <div className="text-2xl">{e}</div>{t}
                </motion.div>
              ))}
            </div>
            <Dialogue lines={['เค้าเองก็พยายามมากเหมือนกันนะ', 'บางครั้งเค้าก็อยากให้เธอเห็นความพยายามของเค้าบ้าง', 'บางครั้งหนูคิดมากจริง ๆ แต่บางครั้งสิ่งที่เกิดขึ้นก็ทำให้หนูเสียใจจริง ๆ เหมือนกันนะ']} expr={['excited', 'miss', 'cry']} onDone={() => setDDone(true)} />
            {dDone && <div className="mt-3 text-center"><button className="btn" onClick={finish}>เข้าใจมุมของแมวส้มแล้ว ♡</button></div>}
          </>}
        </motion.div>
      </AnimatePresence>
      {modal}
    </ChShell>
  )
}

// ================================================================ 2. LITTLE THINGS (8 hearts)
const HEARTS = [
  { t: 'การตอบแชท', e: '💬', img: 'level-05-personal-space' as ArtName },
  { t: 'ชวนกันนัดเจอ', e: '📅', img: 'level-04-date' as ArtName },
  { t: 'โทรหากันบ้าง', e: '📞', img: 'opening-bedroom' as ArtName },
  { t: 'Emotional Check-in', e: '🫶', img: 'level-03-comfort' as ArtName },
  { t: 'บอกกันเมื่อแผนเปลี่ยน', e: '🔁', img: 'level-02-detective' as ArtName },
  { t: 'แชร์ชีวิตประจำวัน', e: '📔', img: 'adventure-map' as ArtName },
  { t: 'ใส่ใจรายละเอียดเล็ก ๆ', e: '💌', img: 'level-07-home' as ArtName },
  { t: 'เป็นฝ่ายเข้าหากันบ้าง', e: '🐾', img: 'level-06-bridge' as ArtName },
]
export function StageLittle() {
  const [got, setGot] = useChVal<number[]>('hearts8', [])
  const [open, setOpen] = useState<number | null>(null)
  const { finish, modal } = useStageFinish(2)
  const collect = (i: number) => {
    if (got.includes(i)) return
    sfx.sparkle(); buzz(25); fx.burst(...center(), 'heart', 18)
    setGot((g) => (g.includes(i) ? g : [...g, i]))
    toast(`ได้หัวใจ “${HEARTS[i].t}” แล้ว! (${got.length + 1}/8) ♡`)
  }
  const Comp = open !== null ? HEART_GAMES[open] : null
  return (
    <ChShell k={2} img={open !== null ? HEARTS[open].img : 'character-introduction'}
      overlay={open === null && (
        <div className="pointer-events-none absolute inset-x-[4%] bottom-[4%] flex justify-center gap-[1.5%]">
          {HEARTS.map((h, i) => <motion.span key={h.t} animate={got.includes(i) ? { scale: [1, 1.3, 1] } : {}} transition={{ repeat: Infinity, duration: 1.6, delay: i * 0.1 }} className={`text-[clamp(14px,4vw,26px)] ${got.includes(i) ? '' : 'opacity-35 grayscale'}`}>💗</motion.span>)}
        </div>
      )}>
      {open === null ? <>
        <p className="mb-2 text-center text-[12px] opacity-80">สวนหัวใจ 8 ดวง แต่ละดวงคือเรื่องเล็ก ๆ ที่ช่วยให้แมวส้มรู้สึกว่ามีคนใส่ใจ<br /><b>ไม่ใช่ข้อบังคับ และไม่ใช่ตัววัดว่ารักมากแค่ไหนนะ</b></p>
        <div className="grid grid-cols-2 gap-2">
          {HEARTS.map((h, i) => (
            <motion.button key={h.t} whileTap={{ scale: 0.95 }} onClick={() => { setOpen(i); sfx.pop() }}
              className={`relative flex items-center gap-2 rounded-2xl border-2 border-white p-2 text-left shadow-sm ${got.includes(i) ? 'bg-[#FFE1EA]' : 'bg-white/75'}`}>
              <span className="text-2xl">{h.e}</span>
              <span className="text-[12.5px] font-bold leading-tight"><span className="text-rose">{i + 1}.</span> {h.t}</span>
              <span className="ml-auto text-lg">{got.includes(i) ? '💗' : '🤍'}</span>
            </motion.button>
          ))}
        </div>
        <div className="mt-3 text-center"><button className="btn" disabled={got.length < 8} onClick={finish}>{got.length < 8 ? `เก็บหัวใจแล้ว ${got.length}/8` : 'เก็บครบ 8 ดวงแล้ว! ♡'}</button></div>
      </> : <>
        <button className="mb-2 w-fit rounded-full bg-white/80 px-3 py-1 text-xs font-bold" onClick={() => setOpen(null)}>← กลับสวนหัวใจ</button>
        <div className="title-font mb-2 text-center text-lg font-bold text-rose">{HEARTS[open].e} {open + 1}. {HEARTS[open].t} {got.includes(open) && '💗'}</div>
        {Comp && <Comp onCollect={() => collect(open)} collected={got.includes(open)} />}
        {got.includes(open) && open < 7 && <div className="mt-3 text-center"><button className="btn !py-1.5 text-sm" onClick={() => setOpen(open + 1)}>หัวใจดวงถัดไป ▶</button></div>}
        {got.includes(open) && open === 7 && <div className="mt-3 text-center"><button className="btn !py-1.5 text-sm" onClick={() => setOpen(null)}>กลับสวนหัวใจ ♡</button></div>}
      </>}
      {modal}
    </ChShell>
  )
}

type HG = { onCollect: () => void; collected: boolean }
const Bub = ({ me, children, time }: { me?: boolean; children: ReactNode; time?: string }) => (
  <motion.div initial={{ opacity: 0, y: 8, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} className={`flex items-end gap-1.5 ${me ? 'justify-end' : ''}`}>
    {!me && <Sticker {...STK.cat} size={24} />}
    <div className={`max-w-[78%] rounded-2xl px-3 py-1.5 text-[13px] ${me ? 'rounded-br-sm bg-[#C6E9FF]' : 'rounded-bl-sm bg-[#FFE1EA]'}`}>{children}{time && <span className="ml-1 text-[10px] opacity-50">{time}</span>}</div>
  </motion.div>
)
const CHAT_OPTS = ['วันนี้เค้ายุ่งนิดหน่อยนะ เดี๋ยวว่างแล้วมาคุยกัน', 'ถึงบ้านแล้วนะ', 'วันนี้อาจจะตอบช้าหน่อยนะคะ']
const CAT_REPLIES = ['แค่เธอบอกกัน เค้าก็สบายใจขึ้นเยอะแล้ว ♡', 'ดีใจที่บอกกันนะ ไปพักผ่อนเลย ♡', 'ได้เลยค่ะ ขอบคุณที่บอกนะ ♡']
function H1({ onCollect }: HG) {
  const [msgs, setMsgs] = useState<{ me: boolean; t: string }[]>([{ me: false, t: 'บาสถึงบ้านยังคะ 🥺' }])
  const send = (i: number) => {
    sfx.pop(); setMsgs((m) => [...m, { me: true, t: CHAT_OPTS[i] }])
    setTimeout(() => { sfx.meow(); setMsgs((m) => [...m, { me: false, t: CAT_REPLIES[i] }]); onCollect() }, 900)
  }
  return <>
    <div className="mb-2 overflow-hidden rounded-3xl border-[3px] border-white bg-[#F7F3FA]">
      <div className="flex items-center gap-2 bg-[#F5ADC4] px-3 py-1.5 text-sm font-bold text-white"><Sticker {...STK.cat} size={24} />ยัยแมวส้ม 🍊</div>
      <div className="max-h-52 space-y-1.5 overflow-y-auto p-2.5">{msgs.map((m, i) => <Bub key={i} me={m.me} time={m.me ? 'อ่านแล้ว' : undefined}>{m.t}</Bub>)}</div>
    </div>
    <div className="text-[11px] font-bold">พิมพ์ส่งเป็นบาส:</div>
    <div className="mt-1 grid gap-1.5">{CHAT_OPTS.map((o, i) => <Choice key={o} tone="blue" onClick={() => send(i)}>✉️ {o}</Choice>)}</div>
    <Note className="mt-2">“เค้าไม่ได้ขอให้เธอตอบแชททันทีตลอดเวลา แค่อยากให้เธอใส่ใจการสื่อสารกับเค้ามากขึ้นอีกนิด”</Note>
  </>
}
const DAYS = ['จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส', 'อา']
const TIMES = ['เช้า', 'กลางวัน', 'เย็น', 'ค่ำ']
const ACTS = ['ไปกินข้าว', 'ดูหนัง', 'เดินเล่น', 'คาเฟ่', 'อยู่ด้วยกันเฉย ๆ', 'ไปเที่ยว', 'กอดแมวส้ม']
function H2({ onCollect, collected }: HG) {
  const [p, setP] = useChVal<{ days: number[]; time: string; acts: string[]; alt: number | null; unsure: boolean }>('h2plan', { days: [], time: '', acts: [], alt: null, unsure: false })
  const ok = (p.days.length > 0 && p.acts.length > 0) || p.unsure
  useEffect(() => { if (ok && !collected) onCollect() }, [ok, collected, onCollect])
  const tog = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v])
  return <>
    <Dialogue lines={['เค้าไม่รู้หรอกว่าเธออยากเจอเค้าวันไหน ถ้าเธอไม่เคยเป็นคนบอก', 'เค้าอยากให้เธอเป็นฝ่ายชวนเค้าบ้าง ไม่ใช่ให้เค้าต้องคอยถามอยู่คนเดียว', 'มันทำให้เค้ารู้สึกว่าการเจอกันเป็นสิ่งที่เราทั้งคู่ตั้งใจ']} className="mb-2" />
    <div className="notebook rounded-3xl border-[3px] border-white p-3">
      <div className="mb-1 text-center text-sm font-bold">“วีคนี้บาสอยากเจอแมวส้มวันไหนบ้าง?”</div>
      <div className="grid grid-cols-7 gap-1">{DAYS.map((d, i) => <button key={d} onClick={() => { setP({ ...p, days: tog(p.days, i), unsure: false }); sfx.pop() }} aria-pressed={p.days.includes(i)} className={`aspect-square rounded-xl border-2 border-white text-xs font-bold ${p.days.includes(i) ? 'bg-pinkd text-white' : 'bg-white/80'}`}>{d}{p.days.includes(i) && <div>♡</div>}</button>)}</div>
      <div className="mt-2 text-[11px] font-bold">ช่วงเวลา</div>
      <div className="flex flex-wrap gap-1">{TIMES.map((t) => <Choice key={t} on={p.time === t} className="!px-2 !py-1 text-xs" onClick={() => setP({ ...p, time: t })}>{t}</Choice>)}</div>
      <div className="mt-2 text-[11px] font-bold">อยากทำอะไรด้วยกัน</div>
      <div className="flex flex-wrap gap-1">{ACTS.map((t) => <Choice key={t} on={p.acts.includes(t)} className="!px-2 !py-1 text-xs" onClick={() => { setP({ ...p, acts: tog(p.acts, t), unsure: false }); sfx.pop() }}>{t}</Choice>)}</div>
      <div className="mt-2 text-[11px] font-bold">วันสำรอง (ถ้าแผนเปลี่ยน)</div>
      <div className="flex flex-wrap gap-1">{DAYS.map((d, i) => <Choice key={d} on={p.alt === i} className="!px-2 !py-1 text-xs" onClick={() => setP({ ...p, alt: p.alt === i ? null : i })}>{d}</Choice>)}</div>
      <Choice on={p.unsure} tone="blue" className="mt-2 w-full text-center" onClick={() => setP({ ...p, unsure: !p.unsure })}>ยังไม่แน่ใจ ขอคุยกันก่อน 💬</Choice>
    </div>
    {ok && <Note className="mt-2">{p.unsure ? 'ได้เลยค่ะ เดี๋ยวเรามาคุยกันนะ แค่บาสเป็นคนเริ่มชวนคุย เค้าก็ดีใจแล้ว ♡' : <>🐱 เย้! บาสชวนเจอ <b>{p.days.map((d) => DAYS[d]).join(', ')}</b>{p.time && ` ช่วง${p.time}`} — {p.acts.join(', ')}{p.alt !== null && ` (สำรอง: ${DAYS[p.alt]})`} ♡</>}</Note>}
  </>
}
const CALL_OPTS = ['โทรสั้น ๆ', 'ส่ง Voice Message', 'นัดเวลาคุยกัน', 'Video Call บางวัน', 'เลือกวิธีที่เราทั้งคู่สบายใจ']
function H3({ onCollect, collected }: HG) {
  const [state, setState] = useState<'ring' | 'on' | 'off'>('ring')
  const [sec, setSec] = useState(0)
  const [pick, setPick] = useChVal<string[]>('h3call', [])
  useEffect(() => { if (state !== 'on') return; const t = setInterval(() => setSec((s) => s + 1), 1000); return () => clearInterval(t) }, [state])
  useEffect(() => { if (pick.length && !collected) onCollect() }, [pick.length, collected, onCollect])
  return <>
    <div className="mx-auto mb-2 w-44 rounded-[32px] border-[5px] border-white bg-gradient-to-b from-[#F7C4D6] to-[#E9A6C2] p-3 text-center text-white shadow-[0_10px_26px_rgba(160,60,110,.35)]">
      <div className="mx-auto mb-2 h-1.5 w-12 rounded-full bg-white/60" />
      <motion.div animate={state === 'ring' ? { rotate: [0, -6, 6, -6, 0] } : {}} transition={{ repeat: Infinity, duration: 0.9 }} className="mx-auto w-fit"><Sticker {...STK.husky} size={70} /></motion.div>
      <div className="mt-1 font-bold">บาส</div>
      <div className="text-xs">{state === 'ring' ? 'กำลังโทร...' : state === 'on' ? `กำลังคุย ${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}` : 'วางสายแล้ว'}</div>
      {state === 'ring' && <div className="mt-3 flex justify-center gap-6">
        <button aria-label="ปฏิเสธสาย" className="grid h-11 w-11 place-items-center rounded-full bg-[#F06A7A]" onClick={() => { setState('off'); sfx.soft() }}><PhoneOff size={20} /></button>
        <button aria-label="รับสาย" className="grid h-11 w-11 place-items-center rounded-full bg-[#4CC76B]" onClick={() => { setState('on'); sfx.good(); fx.rise(...center(), 6) }}><Phone size={20} /></button>
      </div>}
      {state === 'on' && <button className="mt-3 rounded-full bg-white/30 px-3 py-1 text-xs" onClick={() => setState('off')}>วางสาย</button>}
    </div>
    {state === 'on' && <Bubble side="none" tone="pink" className="mb-2 !py-1.5 text-center !text-[13px]">ได้ยินเสียงบาสแล้ว ดีใจจัง ♡</Bubble>}
    {state === 'off' && <p className="mb-2 text-center text-xs">ไม่เป็นไรนะ ลองวิธีอื่นที่สบายใจกว่าก็ได้ <button className="underline" onClick={() => { setState('ring'); setSec(0) }}>โทรใหม่</button></p>}
    <Dialogue lines={['เค้ารู้ว่าเธอไม่ชอบโทร', 'แต่ช่วยปรับให้กันอีกนิดได้ไหมคะ', 'เค้าไม่ได้อยากโทรเป็นชั่วโมง บางวันแค่ได้ยินเสียงเธอ 5–10 นาที เค้าก็มีความสุขแล้ว']} className="mb-2" />
    <div className="text-[11px] font-bold">บาสสะดวกแบบไหน? (เลือกได้หลายแบบ)</div>
    <div className="mt-1 flex flex-wrap gap-1.5">{CALL_OPTS.map((o) => <Choice key={o} on={pick.includes(o)} tone="blue" onClick={() => { sfx.pop(); setPick((p) => (p.includes(o) ? p.filter((x) => x !== o) : [...p, o])) }}>{o}</Choice>)}</div>
  </>
}
const CHECK_Q = ['วันนี้โอเคไหม?', 'มีอะไรในใจหรือเปล่า?', 'ช่วงนี้เค้าทำอะไรให้ไม่สบายใจไหม?', 'วันนี้เหนื่อยไหม?', 'มีอะไรที่อยากให้เราเข้าใจกันมากขึ้นหรือเปล่า?']
const CAT_ANS = ['โอเคขึ้นเยอะเลย ที่เธอถาม ♡', 'มีนิดนึง... ขอเล่าให้ฟังได้ไหม', 'มีเรื่องเล็ก ๆ อยู่ ขอบคุณที่เปิดโอกาสให้เล่านะ', 'เหนื่อยนิดหน่อย แต่ได้คุยกับเธอก็หายเหนื่อย', 'อยากให้เราถามกันแบบนี้บ่อย ๆ จัง']
function H4({ onCollect, collected }: HG) {
  const [side, setSide] = useState<'h' | 'c'>('h')
  const [flipped, setFlipped] = useState<string[]>([])
  useEffect(() => { if (flipped.length >= 3 && !collected) onCollect() }, [flipped.length, collected, onCollect])
  return <>
    <div className="mb-2 flex justify-center gap-1.5">
      <button className={`btn !px-3 !py-1 text-xs ${side === 'h' ? 'btn-blue' : 'btn-soft'}`} onClick={() => setSide('h')}>🐺 บาสถามแมวส้ม</button>
      <button className={`btn !px-3 !py-1 text-xs ${side === 'c' ? '' : 'btn-soft'}`} onClick={() => setSide('c')}>🐱 แมวส้มถามบาส</button>
    </div>
    <div className="grid gap-1.5">
      {CHECK_Q.map((q, i) => {
        const id = side + i, on = flipped.includes(id)
        return (
          <motion.button key={id} onClick={() => { sfx.pop(); setFlipped((f) => (f.includes(id) ? f : [...f, id])) }} animate={{ rotateX: on ? [90, 0] : 0 }} transition={{ duration: 0.35 }}
            className={`rounded-2xl border-2 border-white px-3 py-2 text-left text-[13px] shadow-sm ${side === 'h' ? 'bg-[#E3EEFC]' : 'bg-[#FFE9DA]'}`}>
            <b>💬 {q}</b>
            {on && <div className="mt-1 text-[12.5px]">{side === 'h' ? `🐱 “${CAT_ANS[i]}”` : '🐺 (ลองตอบแมวส้มในใจ หรือพิมพ์บอกเค้าตอนจบเกมก็ได้นะ ♡)'}</div>}
          </motion.button>
        )
      })}
    </div>
    <Note className="mt-2">“เค้าอยากให้เราคอย Recheck ความรู้สึกของกันและกันบ้าง ไม่จำเป็นต้องรอให้ทะเลาะกันก่อน”</Note>
    <p className="mt-1 text-center text-[11px] opacity-70">เปิดการ์ดแล้ว {Math.min(flipped.length, 3)}/3</p>
  </>
}
const RESCHED = [
  { t: 'ยังไม่บอก ปล่อยไปก่อน', cat: 'cry' as const, r: 'หนูรอเก้อ… แล้วก็ไม่รู้ว่าเกิดอะไรขึ้น ใจเลยวิ่งไปคิดหลายเรื่องเลย' },
  { t: 'บอกตอนใกล้ถึงเวลานัด', cat: 'cat' as const, r: 'ขอบคุณที่บอกนะ แต่ถ้าบอกเร็วขึ้นอีกนิด เค้าจะได้ไม่เตรียมตัวเก้อและวางแผนใหม่ทัน' },
  { t: 'บอกเลยว่าไม่สะดวก ขอโทษ แล้วชวนหาวันใหม่', cat: 'happy' as const, r: '' },
]
function H5({ onCollect }: HG) {
  const [pick, setPick] = useState<number | null>(null)
  return <>
    <p className="mb-2 rounded-2xl bg-white/75 px-3 py-2 text-[13px]">📅 เสาร์นี้มีนัดกันไว้ แต่บาสติดธุระกะทันหัน… บาสจะทำยังไง?</p>
    <div className="grid gap-1.5">{RESCHED.map((o, i) => <Choice key={o.t} on={pick === i} tone={i === 2 ? 'green' : 'pink'} onClick={() => { setPick(i); if (i === 2) { sfx.good(); onCollect() } else sfx.soft() }}>{o.t}</Choice>)}</div>
    {pick !== null && pick < 2 && <div className="mt-2 flex items-start gap-2"><Sticker {...(RESCHED[pick].cat === 'cry' ? STK.catCry : STK.cat)} size={40} /><Note className="flex-1">{RESCHED[pick].r}</Note></div>}
    {pick === 2 && <div className="mt-2 space-y-1.5 rounded-3xl border-[3px] border-white bg-[#F7F3FA] p-2.5">
      <Bub me>วันนี้เค้าไม่สะดวกแล้วนะ ขอโทษด้วย เราหาวันอื่นเจอกันไหม?</Bub>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 }}><Bub>โอเคค่ะ เค้าเข้าใจ ขอบคุณที่บอกกันนะ ♡</Bub></motion.div>
    </div>}
    <Note className="mt-2">การบอกเมื่อแผนเปลี่ยน ทำให้อีกคนไม่ต้องอยู่กับความไม่แน่นอน ไม่ต้องเดา และยังรู้สึกว่าตัวเองสำคัญ แม้วันนั้นจะเจอกันไม่ได้ก็ตาม</Note>
  </>
}
const LIFE = [
  ['💼', 'ไปทำงาน', 'งานวันนี้เหนื่อยมากเลย'], ['🍜', 'ไปกินข้าว', 'วันนี้ไปกินข้าวกับเพื่อนนะ'], ['🍻', 'ไปเจอเพื่อน', 'เย็นนี้ไปเจอเพื่อนนะ เดี๋ยวกลับมาเล่าให้ฟัง'],
  ['🎮', 'เล่นเกม', 'ขอเล่นเกมสักตาก่อนนะ แล้วจะมาคุย'], ['🏋️', 'ออกกำลังกาย', 'ไปออกกำลังกายมา เหนื่อยแต่สดชื่น'], ['🧳', 'ไปเที่ยว', 'ที่นี่วิวสวยมาก อยากพาหนูมาด้วย'],
  ['🏠', 'กลับบ้าน', 'กลับบ้านแล้วนะ'], ['😴', 'พักผ่อน', 'ขอนอนพักแป๊บนึงนะ'], ['😂', 'เรื่องตลก', 'มีเรื่องตลกอยากเล่าให้ฟังด้วย!'],
]
function H6({ onCollect, collected }: HG) {
  const [seen, setSeen] = useState<number[]>([])
  useEffect(() => { if (seen.length >= 3 && !collected) onCollect() }, [seen.length, collected, onCollect])
  return <>
    <div className="notebook grid grid-cols-3 gap-1.5 rounded-3xl border-[3px] border-white p-2.5">
      {LIFE.map(([e, t, m], i) => (
        <motion.button key={t} whileTap={{ scale: 0.94 }} onClick={() => { sfx.pop(); setSeen((s) => (s.includes(i) ? s : [...s, i])) }} style={{ rotate: `${(i % 3) - 1}deg` }}
          className={`rounded-xl border-2 border-white p-1.5 text-center shadow-sm ${seen.includes(i) ? 'bg-[#FFF3C4]' : 'bg-white/85'}`}>
          <div className="text-xl">{e}</div><div className="text-[11px] font-bold">{t}</div>
          {seen.includes(i) && <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="mt-0.5 rounded-lg bg-[#C6E9FF] px-1 py-0.5 text-[10.5px] leading-snug">“{m}”</motion.div>}
        </motion.button>
      ))}
    </div>
    <Dialogue className="mt-2" lines={['เค้าอยากให้เธอแชร์ให้เค้าฟังบ้างว่าไปไหน ทำอะไร หรือวันนี้มีอะไรเกิดขึ้น', 'เค้าไม่ได้อยากรู้ทุกความเคลื่อนไหวของเธอนะคะ', 'เค้าแค่อยากรู้สึกว่าเราสองคนได้แชร์ชีวิตให้กัน', 'มันไม่ได้ลำบากเธอเกินไปใช่ไหมคะ ถ้ามีอะไรที่ไม่สะดวกเรามาคุยกันได้นะ']} />
    <p className="mt-1 text-center text-[11px] opacity-70">นี่ไม่ใช่การรายงานตัว ไม่มีการติดตามตำแหน่งใด ๆ — แชร์เท่าที่อยากแชร์เท่านั้นนะ</p>
  </>
}
const AFFECTION = ['คิดถึงนะ', 'กินข้าวหรือยัง', 'ฝันดีนะ', 'อยากเจอแล้ว', 'วันนี้เหนื่อยไหม', 'เป็นยังไงบ้าง', 'อยากกอดหนูจัง', 'ถึงบ้านแล้วนะ', 'วันนี้มีความสุขไหม']
function H7({ onCollect, collected }: HG) {
  const [got, setGot] = useState<number[]>([])
  const all = got.length === AFFECTION.length
  useEffect(() => { if (all && !collected) onCollect() }, [all, collected, onCollect])
  return <>
    <div className="mb-2 flex items-center justify-center gap-3">
      <motion.div key={got.length} animate={{ scale: [1, 1.12, 1], rotate: [0, -4, 4, 0] }}><Sticker {...(all ? STK.catHappy : STK.cat)} size={72} /></motion.div>
      <div className="text-sm font-bold">{all ? 'แมวส้มยิ้มแก้มแดงไปหมดแล้ว ☺️💗' : `เก็บการ์ดแล้ว ${got.length}/9`}<Meter value={(got.length / 9) * 100} label="การ์ดความใส่ใจ" /></div>
    </div>
    <div className="flex flex-wrap justify-center gap-1.5">
      {AFFECTION.map((t, i) => (
        <motion.button key={t} whileTap={{ scale: 0.9 }} animate={got.includes(i) ? { y: [0, -10, 0] } : { y: [0, -3, 0] }} transition={got.includes(i) ? { duration: 0.4 } : { repeat: Infinity, duration: 2 + (i % 3) * 0.4 }}
          onClick={(e) => { if (got.includes(i)) return; sfx.kiss(); fx.rise(e.clientX, e.clientY, 3); setGot((g) => [...g, i]) }}
          className={`rounded-2xl border-2 border-white px-3 py-1.5 text-[13px] font-semibold shadow-sm ${got.includes(i) ? 'bg-pink text-white' : 'bg-white/85'}`}>
          {got.includes(i) ? '💗' : '💌'} {t}
        </motion.button>
      ))}
    </div>
  </>
}
function H8({ onCollect }: HG) {
  const [met, setMet] = useState(false)
  const [done, setDone] = useState(false)
  return <>
    <div className="relative mb-2 h-24 overflow-hidden rounded-3xl border-2 border-white bg-gradient-to-r from-[#FFE9DA] to-[#E3EEFC]">
      <motion.div className="absolute top-3" animate={met ? { left: '30%' } : { left: ['4%', '28%', '4%'] }} transition={met ? { duration: 1 } : { repeat: Infinity, duration: 3.2 }}><Sticker {...STK.catRun} size={56} className="a-walk" /></motion.div>
      <motion.div className="absolute top-3" initial={{ right: '4%' }} animate={{ right: met ? '30%' : '4%' }} transition={{ duration: 1.8, ease: 'easeInOut' }}><Sticker {...STK.huskyRun} size={56} className={met ? 'a-walk' : ''} /></motion.div>
      {met && <motion.div className="absolute left-1/2 top-1 -translate-x-1/2 text-2xl" initial={{ scale: 0 }} animate={{ scale: [0, 1.5, 1] }} transition={{ delay: 1.6 }}>💗</motion.div>}
    </div>
    {!met ? <>
      <p className="mb-2 text-center text-[12px] opacity-80">ที่ผ่านมา… แมวส้มเป็นฝ่ายเดินเข้าหาอยู่ฝ่ายเดียวตลอดเลย</p>
      <div className="text-center"><button className="btn" onClick={() => { setMet(true); sfx.woof(); setTimeout(() => { sfx.sparkle(); fx.burst(...center(), 'heart', 20); onCollect() }, 1700) }}>ให้ไซบีเรียนเดินเข้าหาแมวส้มบ้าง 🐾</button></div>
    </> : <Dialogue lines={['เค้าไม่ได้อยากเป็นฝ่ายเข้าหาเธออยู่คนเดียว', 'เค้าอยากให้เธอเดินมาหาเค้าบ้าง ด้วยความเต็มใจของเธอเอง']} onDone={() => setDone(true)} />}
    {done && <p className="mt-2 text-center text-sm font-semibold text-rose">เจอกันตรงกลางแล้ว ♡</p>}
  </>
}
const HEART_GAMES = [H1, H2, H3, H4, H5, H6, H7, H8]

// ================================================================ 3. AFTER THE ARGUMENT
const REPAIR = [
  { t: 'ถามว่าโอเคขึ้นหรือยัง', r: 'ดีขึ้นนิดนึงแล้ว… ขอบคุณที่ถามนะ', m: 15 },
  { t: 'ถามว่ายังมีเรื่องค้างในใจไหม', r: 'มีนิดนึง… ขอเล่าให้ฟังได้ไหมคะ', m: 15 },
  { t: 'ขอโทษถ้าพูดแรงไป', r: 'เค้าก็ขอโทษเหมือนกันนะ ที่บางคำพูดของเค้าก็แรงไป', m: 18 },
  { t: 'รับฟังโดยไม่รีบเถียง', r: 'รู้สึกเหมือนเธอฟังเค้าจริง ๆ เลย ♡', m: 18 },
  { t: 'กอดกันถ้าทั้งคู่พร้อม', r: 'พร้อมแล้วค่ะ… กอดหน่อยนะ', m: 20 },
  { t: 'ขอเวลาพักและกลับมาคุยตามที่ตกลง', r: 'ได้เลยค่ะ เค้ารอได้ ขอแค่กลับมาคุยกันตามที่บอกนะ', m: 12 },
  { t: 'ถามความรู้สึกของบาสด้วย', r: '(แมวส้มหันมาถาม) แล้วบาสล่ะ โอเคขึ้นหรือยัง? เค้าอยากรู้ความรู้สึกของเธอด้วยนะ', m: 12 },
]
export function StageAfter() {
  const [picked, setPicked] = useState<number[]>([])
  const [last, setLast] = useState<number | null>(null)
  const [endDone, setEndDone] = useState(false)
  const { finish, modal } = useStageFinish(3)
  const mood = Math.min(100, 10 + picked.reduce((a, i) => a + REPAIR[i].m, 0))
  const hug = picked.includes(4) || mood >= 85
  return (
    <ChShell k={3} img={hug ? 'ch-hug' : 'ch-after'} filter={hug ? undefined : `saturate(${0.55 + mood / 220}) brightness(${0.85 + mood / 700})`}
      overlay={!hug && mood < 50 && <Tears spots={[[22, 40], [33, 41, 1]]} />}>
      <Dialogue lines={['บางครั้งที่เราหยุดทะเลาะกัน ไม่ได้แปลว่าเค้าโอเคแล้วนะ', 'เค้าอยากให้เธอกลับมา Recheck ความรู้สึกเค้าหน่อย หลังจากที่เราทั้งคู่ใจเย็นลงแล้ว']} className="mb-2" />
      <div className="mb-2"><div className="text-[11px] font-bold">หัวใจของเราตอนนี้ {mood}%</div><Meter value={mood} label="หัวใจหลังทะเลาะ" /></div>
      <div className="grid gap-1.5 sm:grid-cols-2">
        {REPAIR.map((a, i) => <Choice key={a.t} on={picked.includes(i)} tone="blue" onClick={() => { setLast(i); if (!picked.includes(i)) { setPicked((p) => [...p, i]); sfx.good(); buzz(12); if (i === 4) fx.burst(...center(), 'heart', 24) } }}>{a.t}</Choice>)}
      </div>
      <AnimatePresence mode="wait">
        {last !== null && <motion.div key={last} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-2 flex items-start gap-2"><Sticker {...(mood >= 60 ? STK.catHappy : STK.catCry)} size={40} /><Bubble side="none" className="flex-1 !py-1.5 !text-[13px]">{REPAIR[last].r}</Bubble></motion.div>}
      </AnimatePresence>
      {picked.length >= 4 && <>
        <Dialogue className="mt-3" lines={['เค้าไม่ได้อยากรื้อเรื่องเดิมมาทะเลาะ', 'เค้าแค่อยากให้เราจบปัญหาด้วยความเข้าใจ ไม่ใช่แค่หยุดพูดถึงมัน']} onDone={() => setEndDone(true)} />
        {endDone && <div className="mt-3 text-center"><button className="btn" onClick={finish}>รับชุดซ่อมหัวใจ 🩹</button></div>}
      </>}
      {picked.length < 4 && <p className="mt-2 text-center text-[11px] opacity-70">ลองเลือกวิธีดูแลหัวใจกันอย่างน้อย 4 อย่างนะ ({picked.length}/4)</p>}
      {modal}
    </ChShell>
  )
}

// ================================================================ 4. A LITTLE MORE GENTLENESS
const GENTLE = ['ใช้น้ำเสียงที่อ่อนโยน', 'ไม่ประชด', 'ไม่ลดทอนความรู้สึกของอีกคน', 'บอกตรง ๆ เมื่อไม่ไหว', 'ขอเวลาพัก', 'กลับมารับฟังกัน']
export function StageGentle() {
  const [pos, setPos] = useState(0)
  const [lastSide, setLastSide] = useState<'c' | 'h' | null>(null)
  const [wobble, setWobble] = useState(0)
  const [chips, setChips] = useState<number[]>([])
  const [lines, setLines] = useState(false)
  const { finish, modal } = useStageFinish(4)
  const glow = Math.min(1, pos / 100 * 0.6 + chips.length / GENTLE.length * 0.4)
  const step = (side: 'c' | 'h') => {
    if (pos >= 100) return
    if (side === lastSide) { setWobble((w) => w + 1); sfx.soft(); buzz(30); toast('ค่อย ๆ นะ ต้องช่วยกันก้าวทีละคน หัวใจจะได้ไม่สั่น'); return }
    setLastSide(side); sfx.tick(); buzz(8)
    setPos((p) => { const n = Math.min(100, p + 10); if (n === 100) { sfx.win(); fx.burst(...center(), 'heart', 30) } return n })
  }
  const heartStyle: CSSProperties = { filter: `drop-shadow(0 0 ${6 + glow * 22}px rgba(255,150,190,${0.4 + glow * 0.6}))` }
  return (
    <ChShell k={4} img="character-introduction" zoom={{ scale: 1.25, x: 0, y: -8 }}
      overlay={<motion.svg viewBox="-16 -15 32 28" className="pointer-events-none absolute left-1/2 top-[6%] w-[22%] -translate-x-1/2" style={heartStyle} animate={{ scale: [1, 1 + glow * 0.12, 1] }} transition={{ repeat: Infinity, duration: 1.6 }}>
        <defs><linearGradient id="glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".95" /><stop offset=".5" stopColor="#FFC9DA" stopOpacity={0.5 + glow * 0.4} /><stop offset="1" stopColor="#FF8FB1" stopOpacity={0.5 + glow * 0.5} /></linearGradient></defs>
        <path d="M0 11 C-20 -4 -10 -17 0 -7 C10 -17 20 -4 0 11Z" fill="url(#glass)" stroke="#fff" strokeWidth="1.2" />
        <path d="M-9 -7 Q-6 -11 -2 -8" stroke="#fff" strokeWidth="1.4" fill="none" strokeLinecap="round" />
      </motion.svg>}>
      <Dialogue lines={['เธอบอกเค้าว่าเธอใจเย็นกับเค้ามากแล้ว เค้ารับรู้และขอบคุณนะคะ', 'แต่สำหรับเค้า บางครั้งเค้ารู้สึกว่าเรายังอ่อนโยนต่อกันได้มากกว่านี้อีกนิด', 'เค้าเองก็จะพยายามใจเย็นกับเธอเหมือนกัน', 'เราไม่จำเป็นต้องพูดทุกอย่างให้ถูกใจอีกคน แต่เราสามารถเลือกวิธีพูดที่ไม่ทำร้ายกันเกินความจำเป็นได้']} onDone={() => setLines(true)} className="mb-2" />
      <div className="relative mb-2 h-24 overflow-hidden rounded-3xl border-2 border-white bg-gradient-to-b from-[#E3F4D9] to-[#C4E8B8]">
        <div className="absolute inset-x-0 bottom-2 flex justify-around text-sm opacity-80">🌸🌷🌼🌸🌷🌼🌸</div>
        <motion.div className="absolute top-2 flex items-center" animate={{ left: `calc((100% - 150px) * ${pos / 100} + 4px)` }} transition={{ type: 'spring', stiffness: 80 }}>
          <Sticker {...STK.catRun} size={44} />
          <motion.svg key={wobble} viewBox="-16 -15 32 28" className="mx-0.5 w-9" style={heartStyle} animate={wobble ? { rotate: [0, -18, 14, -8, 0] } : {}} transition={{ duration: 0.5 }}>
            <path d="M0 11 C-20 -4 -10 -17 0 -7 C10 -17 20 -4 0 11Z" fill="url(#glass)" stroke="#fff" strokeWidth="1.4" />
          </motion.svg>
          <Sticker {...STK.huskyRun} size={44} />
        </motion.div>
        <div className="absolute bottom-1 right-2 text-xl">🏡</div>
      </div>
      {pos < 100 ? <div className="flex justify-center gap-2">
        <button className="btn !px-4 !py-2 text-sm" onClick={() => step('c')}>🐱 แมวส้มก้าว</button>
        <button className="btn btn-blue !px-4 !py-2 text-sm" onClick={() => step('h')}>🐺 ไซบีเรียนก้าว</button>
      </div> : <p className="text-center text-sm font-bold text-rose">ถึงบ้านแล้ว! หัวใจแก้วปลอดภัยและเรืองแสงสวยเลย ✨</p>}
      <div className="mt-2 text-[11px] font-bold">เลือกวิธีพูดที่ช่วยให้หัวใจแก้วแข็งแรงขึ้น</div>
      <div className="mt-1 flex flex-wrap gap-1.5">{GENTLE.map((g, i) => <Choice key={g} on={chips.includes(i)} tone="green" onClick={() => { if (!chips.includes(i)) { setChips((c) => [...c, i]); sfx.sparkle() } }}>{g}</Choice>)}</div>
      {pos >= 100 && lines && <div className="mt-3 text-center"><button className="btn" onClick={finish}>รับเหรียญหัวใจอ่อนโยน 🫧</button></div>}
      {modal}
    </ChShell>
  )
}
