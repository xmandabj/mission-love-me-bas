import { AnimatePresence, motion } from 'framer-motion'
import { Check } from 'lucide-react'
import { useRef, useState } from 'react'
import { fx } from './fx'
import { sfx } from './sound'
import { buzz, useGame } from './state'
import { Bubble, Draggable, HiddenHeart, Hotspot, Meter, Reward, Scene, Typewriter, levelTitle, toast } from './ui'

/** Counts gentle "misses" and turns them into 1-3 stars. Nobody ever fails. */
export function useStars() {
  const miss = useRef(0)
  return { miss: () => { miss.current++; sfx.soft(); buzz(12) }, stars: () => (miss.current <= 1 ? 3 : miss.current <= 3 ? 2 : 1) }
}
export function useFinish(n: number) {
  const { complete, go } = useGame()
  const [won, setWon] = useState(false)
  return { won, win: (stars: number) => { complete(n, stars); setWon(true) }, exit: () => go({ name: 'map' }) }
}
const center = () => [window.innerWidth / 2, window.innerHeight / 2] as const

// ================================================================ LEVEL 1
const L1_OPTS = [
  { t: 'หนูน้อยใจ', ok: true, ex: 'ใช่เลย... หนูน้อยใจง่าย แต่ก็หายเร็วมากถ้าบาสมาถามสักคำ' },
  { t: 'หนูกลัวบาสหมดใจ', ok: true, ex: 'อันนี้คือความกลัวลึก ๆ ของหนูเลย หนูกลัวเสียบาสไป' },
  { t: 'หนูอยากรู้สึกว่าสำคัญ', ok: true, ex: 'แค่บาสบอกว่านึกถึง หนูก็ใจฟูไปทั้งวันแล้ว' },
  { t: 'หนูอยากให้บาสมีความสุขเหมือนกัน', ok: true, ex: 'จริงนะ หนูอยากให้บาสมีความสุขด้วย ไม่ใช่แค่หนูคนเดียว' },
  { t: 'หนูอยากทะเลาะทุกวัน', ok: false, ex: 'ไม่ใช่เลยยย หนูไม่เคยอยากทะเลาะกับบาสเลยนะ ลองเลือกใหม่น้า' },
]
export function Level1() {
  const [sel, setSel] = useState<number[]>([])
  const [ex, setEx] = useState<string | null>(null)
  const [reveal, setReveal] = useState(false)
  const { miss, stars } = useStars()
  const { won, win, exit } = useFinish(1)
  const pick = (i: number) => {
    const o = L1_OPTS[i]
    setEx(o.ex)
    if (!o.ok) { miss(); return }
    sfx.pop(); buzz()
    setSel((s) => (s.includes(i) ? s.filter((x) => x !== i) : [...s, i]))
  }
  const submit = () => {
    if (sel.length < 4) { miss(); toast(`ยังมีอีก ${4 - sel.length} ข้อที่หนูรู้สึกจริง ๆ นะ ลองดูอีกนิด ♡`); return }
    sfx.good(); setReveal(true); fx.burst(...center(), 'heart', 24)
  }
  return (
    <Scene img="level-01-feelings" title={levelTitle(1)} hint="ตอนนี้เบญรู้สึกยังไงนะ?"
      art={<>
        <HiddenHeart id="h-l1" style={{ left: '34%', top: '9%' }} />
        <Hotspot x={38} y={36} w={50} h={44} label="ลูบแมวส้ม" onTap={(e) => { sfx.purr(); fx.rise(e.clientX, e.clientY, 4); toast('ฮึก... ขอบคุณที่ลูบหัวหนูนะ') }} />
        <div className="absolute inset-x-[3%] top-[3%]">
          <Bubble side="right" className="!text-[13px] sm:!text-[15px]">
            <Typewriter text={reveal ? 'จริง ๆ หนูแค่ชอบบาสมาก จนบางครั้งหนูกลัวว่าจะเสียบาสไป แต่หนูจะพยายามไม่ให้ความกลัวของหนูกลายเป็นความกดดันของบาสนะ' : 'บาสรู้ไหม... บางทีที่หนูงอน หนูไม่ได้อยากทะเลาะกับบาสเลยนะ'} />
          </Bubble>
        </div>
      </>}>
      {!reveal ? <>
        <div className="mb-2 text-center font-bold">บาสคิดว่าจริง ๆ แล้วหนูรู้สึกอะไร?<div className="text-xs font-normal opacity-70">(เลือกได้มากกว่า 1 ข้อ)</div></div>
        <div className="grid gap-2 sm:grid-cols-2">
          {L1_OPTS.map((o, i) => {
            const on = sel.includes(i)
            return (
              <motion.button key={i} whileTap={{ scale: 0.96 }} onClick={() => pick(i)} aria-pressed={on}
                className={`chip flex items-center gap-2 text-left text-sm ${on ? '!bg-[#FFE1EA] ring-2 ring-pinkd' : ''}`}>
                <span className={`grid h-5 w-5 flex-none place-items-center rounded-md border-2 ${on ? 'border-pinkd bg-pinkd text-white' : 'border-[#d9b8a8] bg-white'}`}>{on && <Check size={14} strokeWidth={4} />}</span>{o.t}
              </motion.button>
            )
          })}
        </div>
        <AnimatePresence mode="wait">
          {ex && <motion.div key={ex} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-2 rounded-2xl bg-white/70 px-3 py-2 text-[13px]">🐱 {ex}</motion.div>}
        </AnimatePresence>
        <div className="mt-3 text-center"><button className="btn" onClick={submit}>ตอบคำถาม! ♡</button></div>
      </> : (
        <div className="text-center">
          <div className="title-font mb-1 text-lg font-bold text-rose">บาสเข้าใจหนูแล้ว ♡</div>
          <p className="mb-3 text-sm leading-relaxed">เวลาหนูงอน ข้างในมันคือ “น้อยใจ + กลัว + อยากรู้สึกว่าสำคัญ” ไม่ใช่อยากชวนทะเลาะเลย และหนูก็อยากให้บาสมีความสุขเหมือนกันนะ</p>
          <button className="btn" onClick={() => win(stars())}>รับรางวัล ✨</button>
        </div>
      )}
      {won && <Reward n={1} stars={stars()} quote="หนูจะพยายามไม่ให้ความกลัวของหนูกลายเป็นความกดดันของบาสนะ" onNext={exit} />}
    </Scene>
  )
}

// ================================================================ LEVEL 2
const ZONES = [
  { id: 'fact', t: 'สิ่งที่เกิดขึ้นจริง', c: '#DDEEFF', e: '📌' },
  { id: 'imagine', t: 'สิ่งที่แมวส้มคิดไปเอง', c: '#EBDDFB', e: '💭' },
  { id: 'need', t: 'สิ่งที่แมวส้มต้องการจริง ๆ', c: '#FFE1EA', e: '💗' },
]
const CARDS = [
  { id: 1, t: 'วันนี้บาสไม่ได้ชวนนัดเจอ', z: 'fact' }, { id: 2, t: 'บาสไม่รักหนูแล้วแน่เลย', z: 'imagine' },
  { id: 3, t: 'หนูอยากให้บาสชวนเจอบ้าง', z: 'need' }, { id: 4, t: 'บาสกำลังทำงาน', z: 'fact' },
  { id: 5, t: 'บาสเบื่อหนูแล้วหรือเปล่า', z: 'imagine' }, { id: 6, t: 'หนูอยากได้รับความมั่นใจ', z: 'need' },
]
const HINTS: Record<string, string> = { fact: 'อันนี้เป็นสิ่งที่เห็นได้ด้วยตา ไม่ต้องตีความเลยน้า', imagine: 'อืม... อันนี้ยังไม่มีหลักฐานเลยนะ สมองแมวส้มแต่งเองล้วน ๆ', need: 'อันนี้คือสิ่งที่หัวใจหนูอยากได้จริง ๆ ต่างหาก' }
const EPISODES = ['EP.1 — บาสตอบช้าไป 5 นาที', 'EP.2 — บาสต้องเบื่อหนูแน่เลย', 'EP.4 — บาสคงเจอแมวที่ไม่ขี้งอน', 'EP.6 — หนูต้องย้ายไปอยู่กับกองปลาทู', 'EP.9 — แก่ตัวไปกับไหมพรมหนึ่งก้อน', 'EP.10 (ตอนจบ) — ความจริง: บาสแค่อาบน้ำอยู่ 🚿']

export function Level2() {
  const [placed, setPlaced] = useState<Record<number, string>>({})
  const [picked, setPicked] = useState<number | null>(null)
  const [phase, setPhase] = useState<'play' | 'series' | 'end'>('play')
  const [ep, setEp] = useState(0)
  const { miss, stars } = useStars()
  const { won, win, exit } = useFinish(2)
  const drop = (id: number, zone: string) => {
    const c = CARDS.find((x) => x.id === id)!
    setPicked(null)
    if (c.z !== zone) { miss(); toast(HINTS[c.z]); return }
    sfx.good(); buzz()
    const next = { ...placed, [id]: zone }
    setPlaced(next)
    if (Object.keys(next).length === CARDS.length) {
      setTimeout(() => {
        setPhase('series'); sfx.sparkle()
        EPISODES.forEach((_, i) => setTimeout(() => { setEp(i); sfx.tick(); if (i === EPISODES.length - 1) { sfx.good(); setTimeout(() => setPhase('end'), 2200) } }, i * 1300))
      }, 600)
    }
  }
  const left = CARDS.filter((c) => !placed[c.id])
  return (
    <Scene img="level-02-detective" title={levelTitle(2)} hint="ลากการ์ดไปวางในหมวดที่ถูกต้อง (หรือแตะการ์ดแล้วแตะหมวด)" zoom={phase === 'series' ? { scale: 1.7, x: 6, y: 24 } : undefined}
      art={<>
        <HiddenHeart id="h-l2" style={{ left: '86%', top: '82%' }} />
        <Hotspot x={18} y={40} w={48} h={50} label="นักสืบแมวส้ม" onTap={() => { sfx.meow(); toast('นักสืบแมวส้มกำลังสืบคดี “บาสรักหนูไหม” อยู่!') }} />
        {phase !== 'play' && (
          <div className="absolute inset-x-[4%] bottom-[5%]">
            <AnimatePresence mode="wait">
              {phase === 'series'
                ? <motion.div key={ep} initial={{ rotateX: 90, opacity: 0 }} animate={{ rotateX: 0, opacity: 1 }} exit={{ rotateX: -90, opacity: 0 }} className="glass-dark px-3 py-2 text-center text-sm font-bold">📺 ซีรีส์ในหัวแมวส้ม<br />{EPISODES[ep]}</motion.div>
                : <Bubble key="end" side="none"><Typewriter text="บางทีสมองหนูก็สร้างซีรีส์ไปสิบตอน ทั้งที่เรื่องจริงเพิ่งเริ่มตอนแรกเอง" /></Bubble>}
            </AnimatePresence>
          </div>
        )}
      </>}>
      {phase === 'play' && <>
        <div className="grid grid-cols-3 gap-1.5">
          {ZONES.map((z) => (
            <div key={z.id} data-drop={z.id} role="button" tabIndex={0} onClick={() => picked !== null && drop(picked, z.id)}
              className={`min-h-[92px] rounded-2xl border-2 border-dashed border-white p-1.5 transition ${picked !== null ? 'ring-2 ring-pinkd/60' : ''}`} style={{ background: z.c }}>
              <div className="mb-1 text-center text-[11px] font-bold leading-tight sm:text-xs">{z.e}<br />{z.t}</div>
              <div className="space-y-1">
                {CARDS.filter((c) => placed[c.id] === z.id).map((c) => (
                  <motion.div key={c.id} initial={{ scale: 0.5 }} animate={{ scale: 1 }} className="rounded-xl bg-white/90 px-1.5 py-1 text-center text-[10.5px] leading-tight sm:text-xs">{c.t}</motion.div>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          {left.map((c) => (
            <Draggable key={c.id} onDrop={(z) => drop(c.id, z)} onTap={() => { setPicked(picked === c.id ? null : c.id); sfx.tick() }} selected={picked === c.id} className="chip !px-2.5 !py-1.5 text-xs sm:text-sm">{c.t}</Draggable>
          ))}
        </div>
      </>}
      {phase === 'series' && <div className="py-6 text-center"><div className="title-font text-lg font-bold text-rose">กำลังฉายซีรีส์ในหัวแมวส้ม...</div><p className="text-sm">(สร้างจากเรื่องจริงแค่ 1%)</p></div>}
      {phase === 'end' && (
        <div className="text-center">
          <p className="mb-3 text-sm leading-relaxed">ถ้าบาสเห็นแมวส้มเริ่มฉายซีรีส์ในหัว แค่บอกความจริงสั้น ๆ ให้หนูมั่นใจ ซีรีส์ก็จบแล้วน้า ส่วนหนูก็จะฝึกแยก “เรื่องจริง” กับ “เรื่องที่คิดไปเอง” ให้เก่งขึ้น</p>
          <button className="btn" onClick={() => win(stars())}>รับรางวัล ✨</button>
        </div>
      )}
      {won && <Reward n={2} stars={stars()} quote="เรื่องจริงเพิ่งเริ่มตอนแรกเอง" onNext={exit} />}
    </Scene>
  )
}

// ================================================================ LEVEL 3
const L3_OPTS = [
  { k: 'A', t: 'อย่าคิดมากได้ไหม', good: false, ex: 'บาสอาจจะแค่อยากให้หนูสบายใจ แต่พอได้ยินแบบนี้ หนูจะรู้สึกว่าความรู้สึกของหนูไม่สำคัญ ลองอีกแบบดูไหม?' },
  { k: 'B', t: 'ก็บอกแล้วว่าไม่ว่าง', good: false, ex: 'เป็นความจริงนะ และบาสมีสิทธิ์ไม่ว่าง แต่ถ้าเติมอีกนิดว่ายังอยากเจอ หนูจะไม่คิดไปไกลเลย' },
  { k: 'C', t: 'ยังอยากเจอหนูนะ วันนี้ไม่สะดวก เราลองนัดวันอื่นกันไหม', good: true, ex: 'ได้ทั้งความมั่นใจ ได้ทั้งความชัดเจน แมวส้มใจฟูเลย ♡' },
  { k: 'D', t: 'ขอเวลาคิดก่อนนะ เดี๋ยวกลับมาคุยกัน', good: true, ex: 'การขอเวลาอย่างตรงไปตรงมาก็ช่วยได้มากนะ ขอบเขตที่ชัดเจนทำให้หนูรอได้อย่างสบายใจ' },
]
const CHUNKS = ['เค้าแคร์หนูนะ', 'แต่ตอนนี้เค้าเหนื่อย', 'ขอพักก่อน', 'แล้วเราค่อยกลับมาคุยกันได้ไหม']
const SHUFFLED = [2, 0, 3, 1]

export function Level3() {
  const [stage, setStage] = useState<1 | 2 | 3>(1)
  const [happy, setHappy] = useState(15)
  const [fb, setFb] = useState<(typeof L3_OPTS)[number] | null>(null)
  const [tried, setTried] = useState<string[]>([])
  const [built, setBuilt] = useState<number[]>([])
  const { miss, stars } = useStars()
  const { won, win, exit } = useFinish(3)
  const choose = (o: (typeof L3_OPTS)[number]) => {
    setFb(o)
    if (!tried.includes(o.k)) setTried((t) => [...t, o.k])
    if (o.good) { sfx.good(); buzz(); setHappy((h) => Math.min(70, h + 28)); fx.burst(...center(), 'heart', 12) } else miss()
  }
  const addChunk = (i: number) => {
    if (i !== built.length) { miss(); toast('เกือบแล้ว! ลองคิดดูว่าควรเริ่มจากบอกว่าแคร์ก่อนน้า'); return }
    sfx.pop(); buzz()
    const b = [...built, i]
    setBuilt(b)
    if (b.length === CHUNKS.length) { setHappy(100); sfx.good(); setTimeout(() => { setStage(3); fx.burst(...center(), 'heart', 26) }, 700) }
  }
  const catLine = stage === 1 ? (fb?.good ? 'จริงเหรอ... งั้นหนูรอได้นะ ♡' : 'ทำไมบาสไม่ชวนนัดล่วงหน้าเลยอะ ไม่อยากเจอหนูแล้วเหรอ?')
    : stage === 2 ? '(แมวส้มกำลังน้อยใจ... แต่วันนี้บาสก็เหนื่อยมากเหมือนกัน)' : 'โอเค หนูจะพยายามไม่คิดไปเอง ขอแค่บาสกลับมาคุยตามที่บอกนะ'
  return (
    <Scene img="level-03-comfort" title={levelTitle(3)} hint="ช่วยเลือกคำตอบที่ดีที่สุดให้บาสหน่อย!"
      art={<>
        <div className="absolute inset-x-[3%] top-[3%]"><Bubble key={catLine} side="left" className="!text-[13px] sm:!text-[15px]"><Typewriter text={catLine} /></Bubble></div>
        <Hotspot x={10} y={50} w={50} h={36} label="เช็ดน้ำตาแมวส้ม" onTap={(e) => { sfx.purr(); fx.rise(e.clientX, e.clientY, 5); toast('เช็ดน้ำตาให้แมวส้มแล้ว ♡') }} />
      </>}>
      <div className="mb-2"><div className="text-[11px] font-bold">ระดับความสบายใจของแมวส้ม {happy}%</div><Meter value={happy} label="ความสบายใจของแมวส้ม" /></div>
      {stage === 1 && <>
        <div className="space-y-2">
          {L3_OPTS.map((o) => (
            <motion.button key={o.k} whileTap={{ scale: 0.97 }} onClick={() => choose(o)}
              className={`chip flex w-full items-center gap-2 text-left text-sm ${fb?.k === o.k ? (o.good ? '!bg-[#DDF5E3] ring-2 ring-[#7CC796]' : '!bg-[#FFF1DC] ring-2 ring-[#F2C078]') : ''}`}>
              <span className="grid h-6 w-6 flex-none place-items-center rounded-full bg-pink text-xs font-bold text-white">{o.k}</span>{o.t}
              {tried.includes(o.k) && o.good && <Check size={18} className="ml-auto flex-none text-[#4FA36C]" strokeWidth={3} />}
            </motion.button>
          ))}
        </div>
        <AnimatePresence mode="wait">
          {fb && <motion.div key={fb.k} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-2 rounded-2xl bg-white/75 px-3 py-2 text-[13px] leading-relaxed">{fb.good ? '💗' : '💡'} {fb.ex}</motion.div>}
        </AnimatePresence>
        {tried.some((k) => k === 'C' || k === 'D') && (
          <div className="mt-3 text-center">
            <p className="mb-2 text-xs">ทั้ง C และ D ใช้ได้ทั้งคู่เลยนะ — ทั้งการให้ความมั่นใจ และการบอกขอบเขตอย่างตรงไปตรงมา</p>
            <button className="btn" onClick={() => { setStage(2); setFb(null); setHappy(40); sfx.pop() }}>ภารกิจถัดไป ▶</button>
          </div>
        )}
      </>}
      {stage === 2 && <>
        <p className="mb-2 text-center text-sm font-bold">แมวส้มกำลังน้อยใจ แต่บาสเหนื่อยมาก<br /><span className="font-normal">ลองเรียงประโยคนี้ให้บาสพูดดูนะ</span></p>
        <div className="mb-3 flex min-h-[84px] flex-wrap content-start gap-1.5 rounded-2xl border-2 border-dashed border-white bg-white/50 p-2">
          {built.map((i) => <motion.span key={i} initial={{ scale: 0 }} animate={{ scale: 1 }} className="rounded-xl bg-[#DDEEFF] px-2.5 py-1 text-sm font-semibold">{CHUNKS[i]}</motion.span>)}
          {built.length === 0 && <span className="m-auto text-xs opacity-60">แตะคำด้านล่างตามลำดับ</span>}
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          {SHUFFLED.filter((i) => !built.includes(i)).map((i) => <motion.button key={i} layout whileTap={{ scale: 0.94 }} className="chip text-sm" onClick={() => addChunk(i)}>{CHUNKS[i]}</motion.button>)}
        </div>
      </>}
      {stage === 3 && (
        <div className="text-center">
          <div className="mb-2 rounded-2xl bg-[#DDEEFF] px-3 py-2 text-sm font-semibold">🐺 “{CHUNKS.join(' ')}”</div>
          <p className="mb-3 text-sm leading-relaxed">บาสไม่ต้องฝืนคุยตอนเหนื่อยเลยนะ แค่บอกหนูแบบนี้ แล้วกลับมาคุยตามที่บอก หนูก็อุ่นใจแล้ว</p>
          <button className="btn" onClick={() => win(stars())}>รับรางวัล ✨</button>
        </div>
      )}
      {won && <Reward n={3} stars={stars()} quote="ขอแค่บาสกลับมาคุยตามที่บอกนะ" onNext={exit} />}
    </Scene>
  )
}

// ================================================================ LEVEL 4
const ACTS = [
  { id: 'date', e: '💗', t: 'เดต', c: '#FFD0DE' }, { id: 'call', e: '📞', t: 'โทรคุย', c: '#FFE3C2' },
  { id: 'me', e: '🎮', t: 'เวลาส่วนตัว', c: '#D5E8FB' }, { id: 'work', e: '💼', t: 'งาน', c: '#E4E0EA' },
  { id: 'friends', e: '🍻', t: 'เพื่อน', c: '#DDF5E3' }, { id: 'rest', e: '😴', t: 'พักผ่อน', c: '#EBDDFB' },
]
const DAYS = ['จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส', 'อา']
const GOALS = [{ id: 'date', t: 'มีเวลาเดตอย่างน้อย 1 ครั้ง' }, { id: 'call', t: 'มีเวลาโทรคุยอย่างน้อย 1 ครั้ง' }, { id: 'me', t: 'บาสมีเวลาส่วนตัวอย่างน้อย 1 ช่วง' }, { id: 'rest', t: 'มีเวลาพักผ่อนอย่างน้อย 1 ช่วง' }]
const IDEAS = ['ไปคาเฟ่น่ารัก ๆ', 'ดูหนังด้วยกัน', 'ปิกนิกในสวน', 'กินหมูกระทะ', 'เดินเล่นตอนเย็น', 'ทำอาหารด้วยกัน']

export function Level4() {
  const { save, set } = useGame()
  const [cells, setCells] = useState<Record<string, string>>({})
  const [brush, setBrush] = useState('date')
  const [phase, setPhase] = useState<'plan' | 'idea'>('plan')
  const [bounce, setBounce] = useState(0)
  const [custom, setCustom] = useState('')
  const { stars } = useStars()
  const { won, win, exit } = useFinish(4)
  const count = (id: string) => Object.values(cells).filter((v) => v === id).length
  const put = (key: string, act: string) => {
    if (cells[key] === act) { const c = { ...cells }; delete c[key]; setCells(c); sfx.tick(); return }
    setCells({ ...cells, [key]: act }); buzz()
    if (act === 'date') { sfx.meow(); setBounce((b) => b + 1); fx.burst(...center(), 'heart', 14); toast(count('date') >= 5 ? 'เย้! ...แต่ไม่ต้องให้เวลาหนูทั้งหมดก็ได้นะ บาสพักบ้างน้า' : 'เย้! มีนัดเดตแล้ว แมวส้มกระโดดดีใจ ♡') } else sfx.pop()
  }
  const ok = GOALS.every((g) => count(g.id) >= 1)
  return (
    <Scene img="level-04-date" title={levelTitle(4)} hint="จัดตารางสัปดาห์: แตะกิจกรรม แล้วแตะช่องในปฏิทิน (หรือลากไปวาง)"
      art={<>
        <HiddenHeart id="h-l4" style={{ left: '8%', top: '62%' }} />
        <motion.div key={bounce} className="pointer-events-none absolute inset-0" animate={bounce ? { y: [0, -14, 0] } : {}} />
        <Hotspot x={22} y={30} w={60} h={46} label="แมวส้มกับไซบีเรียน" onTap={(e) => { sfx.kiss(); fx.rise(e.clientX, e.clientY, 6) }} />
        <div className="absolute inset-x-[3%] bottom-[3%]"><Bubble side="none" className="!py-2 !text-[12.5px] sm:!text-sm">หนูไม่ได้อยากได้เวลาทั้งหมดของบาสนะ หนูแค่อยากรู้ว่าบาสก็อยากมีเวลาให้หนูเหมือนกัน</Bubble></div>
      </>}>
      {phase === 'plan' ? <>
        <div className="mb-2 flex flex-wrap justify-center gap-1.5">
          {ACTS.map((a) => (
            <Draggable key={a.id} onDrop={(z) => put(z, a.id)} onTap={() => { setBrush(a.id); sfx.tick() }} selected={brush === a.id} className="chip !px-2 !py-1 text-xs">
              <span style={{ background: a.c }} className="mr-1 rounded-md px-1">{a.e}</span>{a.t}
            </Draggable>
          ))}
        </div>
        <div className="grid grid-cols-[auto_repeat(7,1fr)] gap-1 text-center text-[11px]">
          <span />{DAYS.map((d) => <b key={d}>{d}</b>)}
          {['☀️', '🌙'].map((slot, r) => [
            <span key={slot} className="grid place-items-center" aria-label={r ? 'ช่วงเย็น' : 'ช่วงกลางวัน'}>{slot}</span>,
            ...DAYS.map((d, i) => {
              const key = `${r}-${i}`, a = ACTS.find((x) => x.id === cells[key])
              return (
                <motion.button key={key} data-drop={key} whileTap={{ scale: 0.9 }} onClick={() => put(key, brush)} aria-label={`${d} ${r ? 'เย็น' : 'กลางวัน'} ${a?.t ?? 'ว่าง'}`}
                  className="grid aspect-square place-items-center rounded-xl border-2 border-white text-lg shadow-sm" style={{ background: a?.c ?? 'rgba(255,255,255,.6)' }}>
                  {a?.e}
                </motion.button>
              )
            }),
          ])}
        </div>
        <div className="mt-2 grid gap-0.5 text-xs sm:grid-cols-2">
          {GOALS.map((g) => <div key={g.id} className={count(g.id) ? 'font-bold text-[#3f8f5c]' : 'opacity-70'}>{count(g.id) ? '✅' : '⬜'} {g.t}</div>)}
        </div>
        <p className="mt-1 text-center text-[11px] opacity-70">ไม่มีตารางที่ถูกแบบเดียว ช่องว่างเหลือไว้ได้ ขอแค่มีเวลาคุณภาพ + เวลาของตัวเอง</p>
        <div className="mt-2 text-center"><button className="btn" disabled={!ok} onClick={() => { sfx.good(); setPhase('idea') }}>ตารางนี้แหละ! ♡</button></div>
      </> : (
        <div className="text-center">
          <div className="title-font text-lg font-bold text-rose">แถมนิดนึง: เดตครั้งหน้าไปไหนดี?</div>
          <p className="mb-2 text-xs">(ไม่เลือกก็ได้นะ ไม่บังคับเลย)</p>
          <div className="flex flex-wrap justify-center gap-1.5">
            {IDEAS.map((t) => <button key={t} className={`chip text-sm ${save.dateIdea === t ? '!bg-[#FFE1EA] ring-2 ring-pinkd' : ''}`} onClick={() => { set({ dateIdea: save.dateIdea === t ? '' : t }); sfx.pop() }}>{t}</button>)}
          </div>
          <input value={custom} onChange={(e) => { setCustom(e.target.value); set({ dateIdea: e.target.value }) }} maxLength={60} placeholder="หรือพิมพ์ไอเดียของบาสเอง..." className="mt-2 w-full rounded-full border-2 border-white bg-white/80 px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-pinkd" />
          {save.dateIdea && <p className="mt-2 text-sm">🎟️ เดตครั้งหน้า: <b>{save.dateIdea}</b></p>}
          <button className="btn mt-3" onClick={() => win(stars())}>{save.dateIdea ? 'รับตั๋วเดต ✨' : 'ข้ามไปรับรางวัล ✨'}</button>
        </div>
      )}
      {won && <Reward n={4} stars={3} quote={save.dateIdea ? `เดตครั้งหน้า: ${save.dateIdea} นะ!` : 'หนูแค่อยากรู้ว่าบาสก็อยากมีเวลาให้หนูเหมือนกัน'} onNext={exit} />}
    </Scene>
  )
}
