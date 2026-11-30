import { AnimatePresence, motion } from 'framer-motion'
import { ImagePlus, Moon, Sun, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState, type PointerEvent as RPointer } from 'react'
import { fx } from './fx'
import { sfx } from './sound'
import { buzz, useGame } from './state'
import { Art, BlurBg, Bubble, Hotspot, Modal, STK, Scene, SoundToggle, Sticker, toast, type ArtName } from './ui'

const center = () => [window.innerWidth / 2, window.innerHeight / 2] as const

// ================================================================ Living room (bonus interactions)
const NOTES = [
  'ครั้งแรกที่บาสยิ้มให้ หนูจำได้จนถึงวันนี้เลยนะ', 'เวลาบาสพิมพ์มาว่า “กินข้าวยัง” หนูใจฟูทุกครั้ง', 'หนูชอบเสียงหัวเราะของบาสที่สุดในโลก',
  'ขอบคุณที่อดทนกับแมวส้มขี้งอนตัวนี้นะ', 'หนูภูมิใจในตัวบาสเสมอ แม้ในวันที่บาสไม่ภูมิใจในตัวเอง', 'อยู่ข้างบาสแล้วหนูรู้สึกปลอดภัย',
  'ถ้าวันไหนบาสเหนื่อย มาพิงหนูได้นะ ตัวหนูนุ่ม', 'หนูไม่ต้องการแฟนที่เพอร์เฟกต์ หนูต้องการแค่บาส', 'สัญญาว่าจะงอนให้น้อยลง (นิดนึง)', 'โน้ตสุดท้าย: หนูชอบบาสมากกว่าปลาทูอีกนะ ซึ่งนั่นคือที่สุดแล้ว',
]
const MOODS = [
  { e: '😴', t: 'เหนื่อย', r: 'วันนี้บาสเหนื่อยเหรอ... พักเยอะ ๆ นะ หนูไม่กวนเลย เดี๋ยวส่งกำลังใจไปให้' },
  { e: '😐', t: 'เฉย ๆ', r: 'เฉย ๆ ก็ไม่เป็นไรน้า อยากให้หนูเล่าเรื่องตลกให้ฟังไหม' },
  { e: '🙂', t: 'โอเค', r: 'โอเคก็ดีแล้ว! ขอให้วันนี้ดีขึ้นเรื่อย ๆ นะ' },
  { e: '😊', t: 'ดี', r: 'ดีใจด้วยนะ! หนูชอบเวลาบาสอารมณ์ดีที่สุดเลย' },
  { e: '🥰', t: 'ดีมาก', r: 'เย้! งั้นวันนี้ขอกอดสิบทีเลยได้ไหม' },
]
async function shrink(file: File): Promise<string> {
  const bmp = await createImageBitmap(file)
  const s = Math.min(1, 520 / Math.max(bmp.width, bmp.height))
  const cv = document.createElement('canvas'); cv.width = bmp.width * s; cv.height = bmp.height * s
  cv.getContext('2d')!.drawImage(bmp, 0, 0, cv.width, cv.height)
  return cv.toDataURL('image/jpeg', 0.72)
}

export function PlayRoom() {
  const { save, set, go } = useGame()
  const [tab, setTab] = useState<'play' | 'notes' | 'album'>('play')
  const [over, setOver] = useState<ArtName | null>(null)
  const [line, setLine] = useState('แตะ ลูบ หรือป้อนขนมให้เราสองตัวได้เลยนะ ♡')
  const [wiggle, setWiggle] = useState<{ k: number; type: 'roll' | 'wag' | 'hop' }>({ k: 0, type: 'hop' })
  const [kisses, setKisses] = useState<{ id: number; x: number; y: number }[]>([])
  const [fly, setFly] = useState<{ id: number; e: string; to: [number, number] } | null>(null)
  const lastPurr = useRef(0)
  const slot = useRef(0)
  const fileRef = useRef<HTMLInputElement>(null)
  const img: ArtName = over ?? (save.night ? 'level-07-home' : 'character-introduction')
  const allDone = save.final === 'yes'
  const act = (type: 'roll' | 'wag' | 'hop') => setWiggle((w) => ({ k: w.k + 1, type }))
  const flash = (a: ArtName, ms = 3200) => { setOver(a); setTimeout(() => setOver(null), ms) }

  const rub = (e: RPointer) => {
    const now = performance.now()
    if (now - lastPurr.current < 260) return
    lastPurr.current = now
    sfx.purr(); buzz(8); fx.rise(e.clientX, e.clientY, 2)
    set((s) => ({ pets: s.pets + 1 }))
    setLine(save.pets > 20 ? 'ครืดดด... ลูบเก่งจัง หนูจะหลับแล้วนะ' : 'ครืดดด... ตรงนั้นแหละ ลูบอีกกก')
  }
  const hug = () => { flash('ending-fireworks'); sfx.win(); buzz([30, 30, 60]); fx.burst(...center(), 'heart', 40); setLine('กอดดดดด แน่น ๆ เลยนะ ♡') }
  const kiss = () => {
    sfx.kiss(); buzz(20)
    const k = { id: Date.now(), x: 18 + Math.random() * 60, y: 30 + Math.random() * 40 }
    setKisses((a) => [...a, k]); setTimeout(() => setKisses((a) => a.filter((q) => q.id !== k.id)), 2600)
    setLine('จุ๊บ! ...ติดลิปสติกเลยอะ แต่เอาอีก')
  }
  const feed = (who: 'cat' | 'husky') => {
    if (save.night) { toast('ชู่ว์... สองตัวหลับอยู่ เปลี่ยนเป็นกลางวันก่อนค่อยป้อนนะ'); return }
    setFly({ id: Date.now(), e: who === 'cat' ? '🐟' : '🦴', to: who === 'cat' ? [30, 58] : [67, 40] })
    setTimeout(() => {
      setFly(null); act('hop')
      if (who === 'cat') { sfx.meow(); set((s) => ({ fish: s.fish + 1 })); setLine(`งั่ม ๆ อร่อย! (กินปลาไปแล้ว ${save.fish + 1} ตัว)`) }
      else { sfx.woof(); set((s) => ({ treats: s.treats + 1 })); setLine(`โฮ่ง! ขอบคุณครับ (ขนมชิ้นที่ ${save.treats + 1})`) }
    }, 650)
  }
  const pickPhoto = async (f?: File) => {
    if (!f) return
    try { const url = await shrink(f); set((s) => ({ album: s.album.map((a, i) => (i === slot.current ? url : a)) })); sfx.sparkle() } catch { toast('เปิดรูปนี้ไม่ได้ ลองรูปอื่นดูนะ') }
  }
  const wiggleAnim = wiggle.type === 'roll' ? { rotate: [0, -10, 370, 360] } : wiggle.type === 'wag' ? { x: [0, -8, 8, -8, 8, 0] } : { y: [0, -16, 0] }

  return (
    <Scene img={img} title="🏠 ห้องนั่งเล่นของเราสองตัว" hint="ของเล่นลับ ๆ และอีสเตอร์เอ้กทั้งหมดอยู่ที่นี่"
      art={<>
        <motion.div key={wiggle.k} className="pointer-events-none absolute inset-0" />
        {!over && !save.night && <>
          <Hotspot x={10} y={34} w={42} h={28} label="ลูบหัวแมวส้ม" onRub={rub} onTap={(e) => rub(e as unknown as RPointer)} />
          <Hotspot x={12} y={64} w={38} h={24} label="จิ้มพุงแมวส้ม" onTap={() => { act('roll'); sfx.meow(); buzz(20); setLine('ว้าย! พลิกพุงให้แล้วนะ เกาพุงหน่อยยย') }} />
          <Hotspot x={48} y={12} w={42} h={40} label="ลูบหัวไซบีเรียน" onTap={(e) => { sfx.woof(); fx.rise(e.clientX, e.clientY, 4); setLine('แฮ่ก ๆ ชอบให้ลูบหัวเหมือนกันนะครับ') }} />
          <Hotspot x={84} y={54} w={16} h={30} label="หางไซบีเรียน" onTap={() => { act('wag'); sfx.woof(); buzz([10, 20, 10, 20, 10]); setLine('หางกระดิกดุ๊กดิ๊ก ๆ ๆ — แปลว่ามีความสุขมาก!') }} />
        </>}
        {!over && save.night && <Hotspot x={20} y={50} w={60} h={36} label="สองตัวกำลังหลับ" onTap={(e) => { sfx.purr(); fx.rise(e.clientX, e.clientY, 3); setLine('zzz... (ฝันถึงกันและกันอยู่)') }} />}
        {kisses.map((k) => (
          <motion.svg key={k.id} viewBox="0 0 60 40" className="pointer-events-none absolute w-[16%]" style={{ left: `${k.x}%`, top: `${k.y}%` }} initial={{ scale: 2.4, opacity: 0, rotate: -20 }} animate={{ scale: 1, opacity: 0.9, rotate: -12 }} exit={{ opacity: 0 }}>
            <path d="M4 18 Q16 4 24 12 Q30 6 36 12 Q44 4 56 18 Q30 26 4 18Z" fill="#E5285F" /><path d="M4 20 Q30 44 56 20 Q30 28 4 20Z" fill="#E5285F" />
          </motion.svg>
        ))}
        <AnimatePresence>
          {fly && <motion.div key={fly.id} className="pointer-events-none absolute text-3xl" initial={{ left: '50%', top: '105%', scale: 1.4 }} animate={{ left: `${fly.to[0]}%`, top: `${fly.to[1]}%`, scale: 0.5, rotate: 360 }} exit={{ opacity: 0 }} transition={{ duration: 0.6 }}>{fly.e}</motion.div>}
        </AnimatePresence>
        <motion.div key={`w${wiggle.k}`} className="pointer-events-none absolute inset-0 rounded-[30px] ring-4 ring-white/0" animate={wiggle.k ? { boxShadow: ['0 0 0 0 rgba(255,150,190,.9)', '0 0 0 26px rgba(255,150,190,0)'] } : {}} transition={{ duration: 0.7 }} />
        <div className="pointer-events-none absolute inset-x-[3%] bottom-[3%]"><Bubble key={line} side="none" className="!py-2 !text-[13px]">{line}</Bubble></div>
      </>}>
      <motion.div key={wiggle.k} animate={wiggle.k ? wiggleAnim : {}} transition={{ duration: 0.7 }}>
        <div className="mb-3 flex justify-center gap-1.5">
          {([['play', 'เล่นด้วยกัน'], ['notes', `โน้ตลับ ${Math.min(save.hearts.length, 10)}/10`], ['album', 'อัลบั้มรูป']] as const).map(([k, t]) => (
            <button key={k} className={`btn !px-3.5 !py-1.5 text-xs ${tab === k ? '' : 'btn-soft'}`} onClick={() => { setTab(k); sfx.tick() }}>{t}</button>
          ))}
          <button className="icon-btn !h-9 !w-9" aria-label={save.night ? 'เปลี่ยนเป็นกลางวัน' : 'เปลี่ยนเป็นกลางคืน'} onClick={() => { set({ night: !save.night }); sfx.sparkle(); setLine(save.night ? 'เช้าแล้ว! ตื่น ๆ ๆ' : 'ราตรีสวัสดิ์นะ... zzz') }}>{save.night ? <Sun size={17} /> : <Moon size={17} />}</button>
        </div>
        {tab === 'play' && <>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <button className="btn !px-2 text-sm" onClick={hug}>🤗 กอด</button>
            <button className="btn !px-2 text-sm" onClick={kiss}>💋 จุ๊บ</button>
            <button className="btn btn-soft !px-2 text-sm" onClick={() => feed('cat')}>🐟 ป้อนปลาแมวส้ม</button>
            <button className="btn btn-soft !px-2 text-sm" onClick={() => feed('husky')}>🦴 ให้ขนมไซบีเรียน</button>
            <button className="btn btn-blue col-span-2 !px-2 text-sm sm:col-span-1" onClick={() => { sfx.pop(); go({ name: 'catch' }) }}>🎮 ภารกิจจับแมวส้ม{save.caught ? ` (ชนะ ${save.caught})` : ''}</button>
          </div>
          <div className="mt-3 rounded-3xl border-2 border-white bg-white/60 p-2.5 text-center">
            <div className="text-xs font-bold">มาตรวัดอารมณ์: วันนี้บาสรู้สึกยังไง?</div>
            <div className="mt-1 flex justify-center gap-1.5">
              {MOODS.map((m, i) => (
                <button key={m.t} aria-label={m.t} aria-pressed={save.mood === i} onClick={() => { set({ mood: i }); sfx.pop(); buzz(); setLine(m.r) }} className={`grid h-11 w-11 place-items-center rounded-full border-2 border-white text-xl transition ${save.mood === i ? 'scale-110 bg-pink shadow-[0_0_14px_rgba(255,143,177,.9)]' : 'bg-white/80'}`}>{m.e}</button>
              ))}
            </div>
            <div className="mt-1 text-[11px]">{MOODS[save.mood].t} — {['หนูจะอยู่เงียบ ๆ ข้าง ๆ นะ', 'โอเคน้า', 'ดีแล้ว ๆ', 'เย้', 'เย้เย้เย้!'][save.mood]}</div>
          </div>
          <div className={`mt-3 rounded-3xl border-2 border-white p-3 text-center ${allDone ? 'a-glow bg-gradient-to-b from-[#FFF8DC] to-[#FFE9A8]' : 'bg-white/40 opacity-70'}`}>
            {allDone ? <>
              <div className="text-2xl">👑</div><div className="title-font font-bold text-[#A66A1E]">ใบประกาศเกียรติคุณ</div>
              <div className="text-sm">ขอมอบตำแหน่ง <b>“ผู้เชี่ยวชาญด้านแมวส้มระดับสูงสุด”</b> ให้แก่ บาส<br /><span className="text-xs">สิทธิพิเศษ: กอดได้ไม่จำกัดตลอดชีพ ♾️</span></div>
            </> : <div className="text-xs">🔒 รางวัลลับ — ปลดล็อกเมื่อผ่านครบทุกด่าน</div>}
          </div>
          <p className="mt-2 text-center text-[11px] opacity-70">ลองลูบหัวแมวส้ม • จิ้มพุง • แตะหางไซบีเรียน ในภาพดูสิ</p>
        </>}
        {tab === 'notes' && (
          <div className="grid gap-1.5 sm:grid-cols-2">
            {NOTES.map((n, i) => i < save.hearts.length
              ? <motion.div key={i} initial={{ rotateY: 90 }} animate={{ rotateY: 0 }} transition={{ delay: i * 0.05 }} className="rounded-2xl border-2 border-white bg-[#FFF6E9] px-3 py-2 text-[13px] leading-snug shadow-sm">💌 {n}</motion.div>
              : <div key={i} className="rounded-2xl border-2 border-dashed border-white bg-white/35 px-3 py-2 text-center text-xs opacity-70">🔒 โน้ตลับ #{i + 1} — หาหัวใจที่ซ่อนอยู่อีก {i + 1 - save.hearts.length} ดวง</div>)}
          </div>
        )}
        {tab === 'album' && <>
          <div className="grid grid-cols-3 gap-2">
            {save.album.map((a, i) => (
              <div key={i} className="relative aspect-square overflow-hidden rounded-2xl border-[3px] border-white bg-white/50 shadow-sm" style={{ rotate: `${(i % 3) - 1}deg` }}>
                {a ? <>
                  <img src={a} alt={`รูปที่ ${i + 1}`} className="h-full w-full object-cover" />
                  <button aria-label="ลบรูป" className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-white/90" onClick={() => set((s) => ({ album: s.album.map((x, j) => (j === i ? null : x)) }))}><Trash2 size={13} /></button>
                </> : <button className="grid h-full w-full place-items-center text-pinkd" aria-label={`เพิ่มรูปช่องที่ ${i + 1}`} onClick={() => { slot.current = i; fileRef.current?.click() }}><span className="flex flex-col items-center text-[10px] font-bold"><ImagePlus size={24} />เพิ่มรูปของเรา</span></button>}
              </div>
            ))}
          </div>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { void pickPhoto(e.target.files?.[0]); e.target.value = '' }} />
          <p className="mt-2 text-center text-[11px] opacity-70">รูปจะถูกเก็บไว้ในเครื่องนี้เท่านั้น ไม่ได้อัปโหลดไปที่ไหนเลย</p>
        </>}
      </motion.div>
    </Scene>
  )
}

// ================================================================ Mini-game: catch the orange cat
export function CatchGame() {
  const { go, set } = useGame()
  const [state, setState] = useState<'ready' | 'play' | 'win' | 'lose'>('ready')
  const [t, setT] = useState(15)
  const [cat, setCat] = useState({ x: 50, y: 50 })
  const [dog, setDog] = useState({ x: 50, y: 80 })
  const arena = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (state !== 'play') return
    const move = setInterval(() => { setCat({ x: 8 + Math.random() * 84, y: 10 + Math.random() * 78 }); sfx.tick() }, 780)
    const tick = setInterval(() => setT((v) => { if (v <= 1) { setState('lose'); sfx.soft(); return 0 } return v - 1 }), 1000)
    return () => { clearInterval(move); clearInterval(tick) }
  }, [state])
  const start = () => { setT(15); setState('play'); sfx.pop() }
  const caught = () => {
    if (state !== 'play') return
    setState('win'); set((s) => ({ caught: s.caught + 1 })); sfx.win(); buzz([30, 30, 80]); fx.burst(...center(), 'heart', 40)
  }
  const follow = (e: RPointer) => {
    const r = arena.current?.getBoundingClientRect()
    if (r) setDog({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 })
  }
  return (
    <div className="absolute inset-0 flex flex-col overflow-hidden">
      <BlurBg img="opening-bedroom" />
      <header className="relative z-20 flex items-start gap-2 px-3 pt-[max(.6rem,env(safe-area-inset-top))]">
        <button className="btn btn-soft !px-3 !py-1.5 text-xs" onClick={() => go({ name: 'play' })}>← กลับ</button>
        <div className="ribbon title-font flex-1 px-4 py-1.5 text-center text-[15px] font-bold text-rose sm:text-lg">🎮 ภารกิจจับแมวส้ม {state === 'play' && <span className={t <= 5 ? 'text-red-500' : ''}>— {t} วิ</span>}</div>
        <SoundToggle />
      </header>
      <div ref={arena} className="relative z-10 m-3 flex-1 overflow-hidden rounded-[30px] border-4 border-white/80 bg-white/15 backdrop-blur-[2px]" onPointerMove={follow} onPointerDown={follow} style={{ touchAction: 'none' }}>
        {state === 'play' && <>
          <motion.div className="pointer-events-none absolute -ml-9 -mt-9" animate={{ left: `${dog.x}%`, top: `${dog.y}%` }} transition={{ type: 'spring', stiffness: 60, damping: 14 }}><Sticker {...STK.huskyRun} size={72} /></motion.div>
          <motion.button aria-label="จับแมวส้ม" className="absolute -ml-10 -mt-10" animate={{ left: `${cat.x}%`, top: `${cat.y}%` }} transition={{ type: 'spring', stiffness: 150, damping: 15 }} onPointerDown={(e) => { e.stopPropagation(); caught() }}>
            <Sticker {...STK.catRun} size={80} className="a-walk" />
          </motion.button>
        </>}
        {state !== 'play' && (
          <div className="absolute inset-0 grid place-items-center p-4">
            <motion.div initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="glass flex max-w-sm flex-col items-center p-5 text-center">
              {state === 'ready' && <>
                <div className="flex"><Sticker {...STK.catRun} size={76} /><Sticker {...STK.huskyRun} size={76} className="-ml-3" /></div>
                <div className="title-font mt-2 text-xl font-bold text-rose">แมวส้มวิ่งหนีไปทั่วห้อง!</div>
                <p className="my-2 text-sm">ช่วยไซบีเรียนจับแมวส้มเบา ๆ ให้ได้ภายใน 15 วินาที (แตะที่แมวส้ม)</p>
                <button className="btn text-lg" onClick={start}>เริ่มเลย!</button>
              </>}
              {state === 'win' && <>
                <Art img="ending-fireworks" className="!w-52" />
                <div className="mt-3"><Bubble side="none" tone="pink"><b>“จับได้แล้วก็ต้องกอดหนูด้วย!”</b></Bubble></div>
                <div className="mt-3 flex gap-2"><button className="btn" onClick={() => { sfx.win(); fx.burst(...center(), 'heart', 40); toast('กอดดดดด ♡') }}>🤗 กอดเลย</button><button className="btn btn-soft" onClick={start}>เล่นอีกรอบ</button></div>
              </>}
              {state === 'lose' && <>
                <Sticker {...STK.catRun} size={84} />
                <div className="title-font mt-2 text-xl font-bold text-rose">หมดเวลา! แมวส้มหนีเก่งจัง</div>
                <p className="my-2 text-sm">ไม่เป็นไรน้า จริง ๆ หนูแอบอยากให้จับได้อยู่นะ ลองอีกทีไหม?</p>
                <button className="btn" onClick={start}>ลองใหม่!</button>
              </>}
            </motion.div>
          </div>
        )}
      </div>
    </div>
  )
}

// ================================================================ Post-game handbook
type Guide = { t: string; e: string; img: ArtName; intro: string; bas: string[]; ben: string[] }
const GUIDES: Guide[] = [
  { t: 'แมวส้มกำลังงอน', e: '😾', img: 'level-01-feelings', intro: 'งอน = น้อยใจ + อยากรู้สึกว่าสำคัญ ไม่ใช่อยากทะเลาะ', bas: ['ถามสั้น ๆ ว่า “น้อยใจเรื่องอะไรเอ่ย”', 'ยังไม่ต้องรีบแก้ปัญหา แค่ฟังก่อน', 'บอกสักคำว่ายังแคร์อยู่นะ'], ben: ['บอกตรง ๆ ว่างอนเรื่องอะไร ไม่ให้บาสเดา', 'งอนได้ แต่ไม่เงียบหายนานเกินไป', 'จำไว้ว่าบาสอยู่ทีมเดียวกับหนู'] },
  { t: 'แมวส้มคิดมาก', e: '🌀', img: 'level-02-detective', intro: 'สมองแมวส้มกำลังฉายซีรีส์ 10 ตอนจากเรื่องจริงแค่ตอนเดียว', bas: ['ให้ข้อเท็จจริงสั้น ๆ เช่น “ทำงานอยู่ เดี๋ยวโทรหานะ”', 'ไม่ต้องอธิบายยาว แค่ชัดเจนก็พอ'], ben: ['แยก “เรื่องจริง” กับ “เรื่องที่คิดไปเอง”', 'ถามก่อนตัดสิน', 'หาอะไรทำระหว่างรอ ไม่นั่งจ้องมือถือ'] },
  { t: 'แมวส้มอยากเจอ', e: '🥺', img: 'level-04-date', intro: 'หนูไม่ได้อยากได้เวลาทั้งหมด แค่อยากรู้ว่าบาสก็อยากเจอเหมือนกัน', bas: ['ถ้าสะดวก ลองเป็นฝ่ายชวนก่อนบ้าง', 'ถ้าไม่ว่าง บอกตรง ๆ แล้วเสนอวันอื่น'], ben: ['พูดตรง ๆ ว่า “อยากเจอ” แทนการงอน', 'เข้าใจและไม่โกรธถ้าบาสไม่สะดวกจริง ๆ'] },
  { t: 'เจ้าหมาไซบีเรียนเหนื่อย', e: '😮‍💨', img: 'level-07-home', intro: 'บาสเหนื่อยได้ พักได้ และไม่ต้องรู้สึกผิดเลย', bas: ['บอกว่า “เหนื่อย ขอพักก่อน เดี๋ยวกลับมาคุยนะ”', 'กลับมาคุยตามที่บอกไว้'], ben: ['ให้พื้นที่บาสได้พัก ไม่ตีความว่าไม่รัก', 'ส่งกำลังใจสั้น ๆ แล้วไปทำเรื่องของตัวเอง'] },
  { t: 'เราทะเลาะกัน', e: '⛈️', img: 'level-06-bridge', intro: 'เป้าหมายไม่ใช่ชนะกัน แต่ชนะปัญหาไปด้วยกัน', bas: ['ขอเวลานอกได้ ถ้าอารมณ์เริ่มร้อน', 'พูดว่า “เค้ารู้สึก...” แทน “หนูน่ะ...”'], ben: ['ไม่ประชด ไม่ขุดเรื่องเก่า', 'ฟังให้จบก่อนตอบ', 'จำไว้ว่าทะเลาะกันไม่ได้แปลว่าจะเลิกกัน'] },
  { t: 'อยากคืนดีกัน', e: '🌈', img: 'level-03-comfort', intro: 'ใครเริ่มก่อนก็ได้ ไม่มีใครแพ้', bas: ['กอด หรือพิมพ์สั้น ๆ ว่า “ดีกันนะ”', 'บอกสิ่งที่อยากให้ปรับ แบบใจเย็น ๆ'], ben: ['ขอโทษในส่วนของตัวเองก่อน', 'ขอบคุณที่บาสกลับมาคุยกัน', 'คืนดีแล้วคือจบ ไม่งอนซ้ำ'] },
]
export function Handbook() {
  const { save } = useGame()
  const [g, setG] = useState<Guide | null>(null)
  const [hug, setHug] = useState(false)
  if (save.final !== 'yes') {
    return <Scene img="adventure-map" title="📖 คู่มือเลี้ยงแมวส้ม"><div className="py-6 text-center"><div className="text-4xl">🔒</div><p className="mt-2 text-sm">คู่มือนี้จะปลดล็อกหลังจบเกมนะ</p></div></Scene>
  }
  return (
    <Scene img={hug ? 'ending-fireworks' : 'character-introduction'} title="📖 คู่มือเลี้ยงแมวส้ม" hint="เปิดดูได้ทุกเมื่อ เวลาไม่รู้จะทำยังไงกับแมวส้ม (หรือกับไซบีเรียน)"
      art={<div className="pointer-events-none absolute inset-x-[3%] bottom-[3%]"><Bubble side="none" className="!py-2 !text-[13px]">{hug ? 'กอดดดดด ♡ ดีขึ้นเยอะเลย' : 'ตอนนี้เกิดอะไรขึ้นเอ่ย? เลือกสถานการณ์ได้เลย'}</Bubble></div>}>
      <div className="grid grid-cols-2 gap-2">
        {GUIDES.map((x) => (
          <motion.button key={x.t} whileTap={{ scale: 0.95 }} className="chip flex items-center gap-2 text-left text-[13px] sm:text-sm" onClick={() => { setG(x); sfx.pop() }}>
            <span className="text-2xl">{x.e}</span>{x.t}
          </motion.button>
        ))}
      </div>
      <motion.button whileTap={{ scale: 0.92 }} animate={{ scale: [1, 1.04, 1] }} transition={{ repeat: Infinity, duration: 1.4 }} className="btn mt-4 w-full !py-3 text-lg"
        style={{ background: 'linear-gradient(#ff8fa5,#e5486f)', boxShadow: '0 5px 0 #b8305a, 0 0 30px rgba(255,100,140,.9)' }}
        onClick={() => { setHug(true); sfx.win(); buzz([40, 40, 100]); fx.burst(...center(), 'heart', 50); fx.confetti(60); setTimeout(() => setHug(false), 4000) }}>
        🚨 ปุ่มฉุกเฉิน: กอดหนูหน่อย
      </motion.button>
      <AnimatePresence>
        {g && (
          <Modal onClose={() => setG(null)}>
            <div className="flex flex-col items-center">
              <Art img={g.img} className="!w-44" />
              <h2 className="title-font mt-3 text-xl font-bold text-rose">{g.e} {g.t}</h2>
              <p className="mb-2 text-center text-sm">{g.intro}</p>
              <div className="w-full space-y-2">
                <motion.div initial={{ x: -20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.2 }} className="rounded-2xl bg-[#E3EEFC] p-2.5">
                  <div className="mb-1 flex items-center gap-1.5 text-sm font-bold"><Sticker {...STK.husky} size={28} />สำหรับบาส</div>
                  <ul className="list-disc space-y-0.5 pl-5 text-[13px]">{g.bas.map((s) => <li key={s}>{s}</li>)}</ul>
                </motion.div>
                <motion.div initial={{ x: 20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.4 }} className="rounded-2xl bg-[#FFEBDD] p-2.5">
                  <div className="mb-1 flex items-center gap-1.5 text-sm font-bold"><Sticker {...STK.cat} size={28} />สำหรับเบญ</div>
                  <ul className="list-disc space-y-0.5 pl-5 text-[13px]">{g.ben.map((s) => <li key={s}>{s}</li>)}</ul>
                </motion.div>
              </div>
              <button className="btn mt-3" onClick={() => setG(null)}>เข้าใจแล้ว ♡</button>
            </div>
          </Modal>
        )}
      </AnimatePresence>
    </Scene>
  )
}
