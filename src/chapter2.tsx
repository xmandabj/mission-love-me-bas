import { AnimatePresence, motion } from 'framer-motion'
import { Check, Copy, Download, MessageCircleHeart, Plus, Share2, X } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { ChShell, Choice, Dialogue, Note, Tears, center, useChVal, useStageFinish } from './chapter'
import { fx } from './fx'
import { wrapThai } from './levels2'
import { Paw } from './prologue'
import { sfx } from './sound'
import { buzz, useGame } from './state'
import { Bubble, Draggable, STK, Sticker, Typewriter, asset, toast, type ArtName } from './ui'

const input = 'w-full rounded-2xl border-2 border-white bg-white/85 px-3 py-2 text-[14px] outline-none focus:ring-2 focus:ring-pinkd'

// ================================================================ 5. PLEASE SEE MY EFFORT TOO
const BAS_TRIES = ['ใจเย็นกับเค้ามากขึ้น', 'อยู่ข้าง ๆ เค้าในวันที่เค้างอแง', 'พยายามเข้าใจแมวส้มขี้งอนตัวนี้', 'ยังเลือกอยู่ตรงนี้ด้วยกัน']
const BEN_TRIES = ['พยายามจัดการความคิดมากของตัวเอง', 'เขียนจดหมายบอกความรู้สึกตรง ๆ', 'คิดหาวิธีให้เราอยู่ด้วยกันได้', 'พยายามเข้าใจมุมของบาส', 'ตั้งใจทำเกมนี้ให้บาสทุกฉาก']
export function StageEffort() {
  const { save } = useGame()
  const [basAdd, setBasAdd] = useChVal<string[]>('basTries', [])
  const [appr, setAppr] = useChVal<string>('appreciate', '')
  const [wish, setWish] = useChVal<string>('wishBen', '')
  const [mems, setMems] = useChVal<string[]>('memories', [])
  const [draft, setDraft] = useState('')
  const [mem, setMem] = useState('')
  const [lines, setLines] = useState(false)
  const [swap, setSwap] = useState(false)
  const { finish, modal } = useStageFinish(5)
  const photos = save.album.filter(Boolean).slice(0, 2) as string[]
  const book = (title: string, items: string[], color: string, paw: string, stk: { img: ArtName; cx: number; cy: number; r: number }, extra?: ReactNode) => (
    <motion.div initial={{ rotateY: -70, opacity: 0 }} animate={{ rotateY: 0, opacity: 1 }} transition={{ duration: 0.8 }} style={{ transformPerspective: 800 }}
      className="notebook relative rounded-3xl border-[3px] border-white p-3 shadow-[0_8px_20px_rgba(119,83,75,.2)]">
      <div className="absolute inset-y-3 left-0 w-2 rounded-l-3xl" style={{ background: color }} />
      <div className="mb-1 flex items-center gap-1.5 pl-1 text-[13px] font-bold"><Sticker {...stk} size={30} />{title}</div>
      {items.map((t, i) => (
        <motion.div key={t + i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 + i * 0.15 }} className="flex gap-1.5 pl-1 text-[12.5px] leading-[30px]">
          <Paw color={paw} className="mt-2 h-3.5 w-3.5 flex-none" />{t}
        </motion.div>
      ))}
      {extra}
    </motion.div>
  )
  return (
    <ChShell k={5} img="level-07-home" zoom={{ scale: 1.7, x: 22, y: 26 }}>
      <Dialogue className="mb-2" onDone={() => setLines(true)} lines={['เธอคอยบอกเค้าว่า เธอทำให้เค้าเยอะแล้ว เธอพยายามให้เค้ามากแล้ว', 'เค้าเห็นสิ่งที่เธอทำนะ และเค้าขอบคุณจริง ๆ', 'แต่เค้าอยากให้เธอลองมองกลับมาที่เค้าบ้าง', 'แล้วสิ่งที่เค้าพยายามเพื่อเธอล่ะ', 'เค้าเต็มที่กับเธอมาก ๆ เลยนะ', 'เค้าพยายามเข้าใจเธอ พยายามปรับตัว และพยายามหาวิธีให้เราอยู่ด้วยกันได้', 'แม้แต่เกมนี้ เค้าก็ตั้งใจทำขึ้นมา เพราะเค้าอยากหาทางออกให้กับเราสองคน', 'เค้าไม่ได้อยากแข่งว่าใครทำให้ใครมากกว่า', 'เค้าแค่อยากให้เธอมองเห็นความพยายามของเค้าบ้างเหมือนกัน']} />
      <div className="grid gap-2 sm:grid-cols-2">
        {book('สิ่งที่บาสพยายามเพื่อเรา', [...BAS_TRIES, ...basAdd], '#9AA3BE', '#9AA3BE', STK.husky,
          <div className="mt-1 flex gap-1 pl-1">
            <input value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={80} placeholder="บาสเพิ่มเองได้นะ..." className={`${input} !py-1 text-[12px]`} />
            <button aria-label="เพิ่ม" className="icon-btn !h-8 !w-8" onClick={() => { if (draft.trim()) { setBasAdd((a) => [...a, draft.trim()]); setDraft(''); sfx.pop() } }}><Plus size={15} /></button>
          </div>)}
        {book('สิ่งที่เบญพยายามเพื่อเรา', BEN_TRIES, '#F8A95A', '#F8A95A', STK.cat)}
      </div>
      {(photos.length > 0 || mems.length > 0) && (
        <div className="mt-2 flex flex-wrap items-start justify-center gap-2">
          {photos.map((p, i) => <motion.img key={i} src={p} alt="ความทรงจำของเรา" initial={{ scale: 0, rotate: -10 }} animate={{ scale: 1, rotate: i ? 4 : -4 }} className="h-20 w-20 rounded-md border-4 border-white object-cover shadow" />)}
          {mems.map((m, i) => <motion.div key={m + i} initial={{ scale: 0 }} animate={{ scale: 1, rotate: (i % 3) - 1 }} className="max-w-[45%] rounded-md border-4 border-white bg-[#FFF6E9] px-2 py-1 text-[11.5px] shadow">📷 {m}</motion.div>)}
        </div>
      )}
      <div className="mt-3 space-y-2 rounded-3xl border-2 border-white bg-white/50 p-2.5">
        <label className="block text-[12px] font-bold">💗 สิ่งที่บาสชื่นชมในตัวเบญ<textarea value={appr} onChange={(e) => setAppr(e.target.value)} rows={2} maxLength={200} className={`${input} mt-1 resize-none font-normal`} placeholder="เช่น ชอบที่เบญ..." /></label>
        <label className="block text-[12px] font-bold">💬 สิ่งที่บาสอยากให้เบญเข้าใจในตัวบาส<textarea value={wish} onChange={(e) => setWish(e.target.value)} rows={2} maxLength={200} className={`${input} mt-1 resize-none font-normal`} placeholder="บอกได้เลย เค้าอยากรู้" /></label>
        <div className="text-[12px] font-bold">📷 เพิ่มความทรงจำของเรา</div>
        <div className="flex gap-1"><input value={mem} onChange={(e) => setMem(e.target.value)} maxLength={80} placeholder="เช่น วันแรกที่เราไปคาเฟ่ด้วยกัน" className={`${input} !py-1.5 text-[13px]`} />
          <button aria-label="เพิ่มความทรงจำ" className="icon-btn !h-9 !w-9" onClick={() => { if (mem.trim()) { setMems((a) => [...a, mem.trim()]); setMem(''); sfx.sparkle() } }}><Plus size={16} /></button></div>
        <p className="text-[10.5px] opacity-70">ทุกอย่างที่พิมพ์เก็บไว้ในเครื่องนี้เท่านั้น จะไม่ถูกส่งไปไหนเลย</p>
      </div>
      <div className="mt-2 text-center"><button className="btn btn-soft !py-1.5 text-sm" onClick={() => { setSwap(true); sfx.kiss() }}>แลกจดหมายขอบคุณกัน 💌</button></div>
      <AnimatePresence>
        {swap && (
          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="mt-2 grid gap-2 sm:grid-cols-2">
            <div className="rounded-2xl border-2 border-white bg-[#FFF1E2] p-2.5 text-[13px] leading-relaxed"><b>จากแมวส้ม 🐱</b><br />ขอบคุณที่ใจเย็นกับเค้า ขอบคุณที่ยังอยู่ตรงนี้ และขอบคุณที่ลองเล่นเกมนี้จนถึงตรงนี้นะ เค้าเห็นความพยายามของเธอเสมอ ♡</div>
            <div className="rounded-2xl border-2 border-white bg-[#E8F0FC] p-2.5 text-[13px] leading-relaxed"><b>จากบาส 🐺</b><br />{appr.trim() || 'ขอบคุณที่พยายามเพื่อเรามากขนาดนี้นะ (บาสพิมพ์ข้อความของตัวเองด้านบนได้เลย)'}</div>
          </motion.div>
        )}
      </AnimatePresence>
      {lines && <div className="mt-3 text-center"><button className="btn" onClick={finish}>เก็บสมุดไว้ด้วยกัน 📖</button></div>}
      {modal}
    </ChShell>
  )
}

// ================================================================ 6. MY FEELINGS ARE REAL TOO
const ZONES = [
  { id: 'fact', t: 'สิ่งที่เกิดขึ้นจริง', e: '📌', c: '#DDEEFF' },
  { id: 'worry', t: 'ความกังวลหรือการตีความ', e: '💭', c: '#EBDDFB' },
  { id: 'need', t: 'ความต้องการและความรู้สึกที่ควรได้รับการรับฟัง', e: '💗', c: '#FFE1EA' },
]
const CARDS = [
  { t: 'เธอไม่ได้ตอบแชทเพราะกำลังทำงาน', z: ['fact'] },
  { t: 'เธอไม่รักเค้าแล้วแน่เลย', z: ['worry'] },
  { t: 'เค้าเสียใจที่แผนของเราถูกเปลี่ยนโดยไม่ได้บอก', z: ['need'] },
  { t: 'เค้าอยากให้เธอเป็นฝ่ายชวนนัดบ้าง', z: ['need'] },
  { t: 'เค้ากลัวว่าเธอจะหมดใจ', z: ['worry', 'need'], note: 'ความกลัวเป็นความรู้สึกจริงนะ ถึงสิ่งที่กลัวอาจยังไม่ได้เกิดขึ้นก็ตาม' },
  { t: 'เค้าเสียใจเมื่อความรู้สึกของเค้าถูกมองว่าเป็นแค่การคิดมาก', z: ['need'] },
  { t: 'เค้าอยากให้เรากลับมาคุยกันหลังทะเลาะ', z: ['need'] },
]
const HINT: Record<string, string> = { fact: 'อันนี้คือสิ่งที่เกิดขึ้นจริง ตรวจสอบได้เลยน้า', worry: 'อันนี้ยังเป็นการเดาหรือความกังวลนะ ยังไม่มีอะไรยืนยัน', need: 'อันนี้คือความรู้สึกและความต้องการที่อยากให้มีคนรับฟังต่างหาก' }
export function StageReal() {
  const [placed, setPlaced] = useState<Record<number, string>>({})
  const [picked, setPicked] = useState<number | null>(null)
  const [note, setNote] = useState<string | null>(null)
  const [lines, setLines] = useState(false)
  const { finish, modal } = useStageFinish(6)
  const all = Object.keys(placed).length === CARDS.length
  const drop = (i: number, z: string) => {
    setPicked(null)
    const c = CARDS[i]
    if (!c.z.includes(z)) { sfx.soft(); buzz(12); toast(HINT[c.z[0]]); return }
    sfx.good(); buzz(10)
    setPlaced((p) => ({ ...p, [i]: z }))
    if (c.note) setNote(c.note)
  }
  return (
    <ChShell k={6} img="level-02-detective" zoom={all ? { scale: 1, x: 0, y: 0 } : { scale: 1.6, x: -20, y: -8 }}>
      <p className="mb-2 text-center text-[12px] opacity-80">ลากการ์ดไปวางในหมวด (หรือแตะการ์ด แล้วแตะหมวด)</p>
      <div className="grid grid-cols-3 gap-1.5">
        {ZONES.map((z) => (
          <div key={z.id} data-drop={z.id} role="button" tabIndex={0} onClick={() => picked !== null && drop(picked, z.id)}
            className={`min-h-[96px] rounded-2xl border-2 border-dashed border-white p-1.5 ${picked !== null ? 'ring-2 ring-pinkd/60' : ''}`} style={{ background: z.c }}>
            <div className="mb-1 text-center text-[10.5px] font-bold leading-tight sm:text-[11.5px]">{z.e}<br />{z.t}</div>
            <div className="space-y-1">{CARDS.map((c, i) => placed[i] === z.id && <motion.div key={i} initial={{ scale: 0.5 }} animate={{ scale: 1 }} className="rounded-xl bg-white/90 px-1.5 py-1 text-center text-[10.5px] leading-tight">{c.t}</motion.div>)}</div>
          </div>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap justify-center gap-1.5">
        {CARDS.map((c, i) => placed[i] ? null : (
          <Draggable key={i} onDrop={(z) => drop(i, z)} onTap={() => { setPicked(picked === i ? null : i); sfx.tick() }} selected={picked === i} className="chip !px-2.5 !py-1.5 text-[12px]">{c.t}</Draggable>
        ))}
      </div>
      {note && <Note className="mt-2">💡 {note}</Note>}
      {all && <>
        <Note className="mt-2"><b>ความรู้สึกเป็นของจริงได้ แม้การตีความยังไม่แน่ใจ</b> — เราแยก “สิ่งที่เกิดขึ้น” กับ “สิ่งที่กลัว” ได้ แต่ความเสียใจและความต้องการยังควรมีคนรับฟังเสมอ</Note>
        <Dialogue className="mt-2" onDone={() => setLines(true)} lines={['เค้ายอมรับว่าบางครั้งเค้าก็คิดไปไกลจริง ๆ', 'แต่ไม่ได้หมายความว่าทุกความเสียใจของเค้าจะไม่มีเหตุผล', 'เค้าอยากให้เธอลองรับฟังเค้าก่อน แล้วเราค่อยช่วยกันดูว่าอะไรเกิดขึ้นจริง', 'เค้าอยากให้เธอมองเค้าเป็นคนที่มีความรู้สึก ไม่ใช่แค่แมวส้มที่คิดมากตลอดเวลา']} />
        {lines && <div className="mt-3 text-center"><button className="btn" onClick={finish}>เข้าใจหัวใจเค้าแล้ว 💝</button></div>}
      </>}
      {modal}
    </ChShell>
  )
}

// ================================================================ 7. HOLD MY PAW
const PAW_CHOICES: { t: string; img: ArtName; r: string; fx?: 'hug' | 'paw' | 'stay' }[] = [
  { t: 'เค้ายังอยากลองไปด้วยกัน', img: 'level-04-date', r: 'ได้ยินแบบนี้แล้วหัวใจพองโตเลย… ขอบคุณที่เลือกเค้านะ ♡', fx: 'stay' },
  { t: 'มาจับมือแล้วค่อย ๆ ปรับกันนะ', img: 'level-06-bridge', r: 'จับแน่น ๆ นะ ค่อย ๆ เดินไปด้วยกัน ♡', fx: 'paw' },
  { t: 'กอดกันก่อนนะ', img: 'ch-hug', r: 'กอดดดด… อุ่นที่สุดเลย', fx: 'hug' },
  { t: 'เค้ามีเรื่องที่อยากให้หนูเข้าใจเหมือนกัน', img: 'level-03-comfort', r: 'เล่าให้เค้าฟังได้เลยนะ เค้าอยากฟังจริง ๆ ความรู้สึกของเธอก็สำคัญเหมือนกัน' },
  { t: 'ขอเวลาคิดก่อน แล้วเราค่อยกลับมาคุยกัน', img: 'level-06-bridge', r: 'ได้เลยค่ะ เค้ารอได้ ขอบคุณที่บอกตรง ๆ นะ ไม่ต้องรีบเลย' },
]
export function StagePaw() {
  const [pick, setPick] = useChVal<number | null>('pawChoice', null)
  const [msg, setMsg] = useChVal<string>('pawNote', '')
  const [lines, setLines] = useState(false)
  const { finish, modal } = useStageFinish(7)
  const c = pick !== null ? PAW_CHOICES[pick] : null
  return (
    <ChShell k={7} img={c?.img ?? 'level-06-bridge'} zoom={c ? undefined : { scale: 1.45, x: 18, y: 6 }}
      overlay={<>
        {c?.fx === 'paw' && <div className="pointer-events-none absolute inset-x-0 bottom-[8%] flex justify-center">
          <motion.div initial={{ x: -60, rotate: -20 }} animate={{ x: 6, rotate: 20 }} transition={{ type: 'spring', stiffness: 60 }}><Paw color="#F8A95A" className="w-[min(16vw,70px)]" /></motion.div>
          <motion.div initial={{ x: 60, rotate: 20 }} animate={{ x: -6, rotate: -20 }} transition={{ type: 'spring', stiffness: 60 }}><Paw color="#8E98B4" className="w-[min(16vw,70px)]" /></motion.div>
        </div>}
        {!c && <Tears spots={[[34, 38]]} />}
      </>}>
      <Dialogue className="mb-2" onDone={() => setLines(true)} lines={['บางครั้งเค้าก็อยากให้เธอรั้งเค้าไว้บ้างนะ', 'อยากให้เธอบอกเค้าบ้างว่า เธอยังอยากมีเค้าอยู่ในชีวิต', 'อยากได้ยินว่าเธอก็อยากแก้ปัญหา และรักษาความสัมพันธ์นี้เหมือนกัน', 'เค้าไม่ได้อยากต้องพูดว่าจะไป เพื่อให้เธอรั้งเค้า', 'เค้าแค่อยากรู้สึกว่าเธอเลือกเค้าด้วยความเต็มใจ', 'แต่ถ้าเธอไม่อยากรั้งเค้าจริง ๆ เค้าก็เคารพการตัดสินใจของเธอทุกครั้งนะคะ']} />
      {lines && <>
        <div className="mb-1 text-center text-[12px] font-bold">บาสอยากตอบแมวส้มว่า… (ทุกคำตอบเป็นคำตอบที่ดี ถ้ามันจริงใจ)</div>
        <div className="grid gap-1.5">
          {PAW_CHOICES.map((o, i) => <Choice key={o.t} on={pick === i} tone="blue" onClick={() => { setPick(i); sfx.pop(); buzz(15); if (o.fx) { sfx.sparkle(); fx.burst(...center(), 'heart', o.fx === 'hug' ? 36 : 18) } }}>{o.t}</Choice>)}
        </div>
        {c && <motion.div key={pick} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-2 flex items-start gap-2">
          <Sticker {...(c.fx ? STK.catHappy : STK.cat)} size={42} /><Bubble side="none" className="flex-1 !py-1.5 !text-[13px]">{c.r}</Bubble>
        </motion.div>}
        {pick === 3 && <textarea value={msg} onChange={(e) => setMsg(e.target.value)} rows={3} maxLength={300} placeholder="พิมพ์สิ่งที่บาสอยากให้แมวส้มเข้าใจได้เลย (เก็บไว้ในเครื่องนี้เท่านั้น)" className={`${input} mt-2 resize-none`} />}
        {c && <div className="mt-3 text-center"><button className="btn" onClick={finish}>{pick === 4 ? 'ไว้ค่อยคุยกันนะ ♡' : 'จับอุ้งเท้ากันไว้นะ 🐾'}</button></div>}
      </>}
      {modal}
    </ChShell>
  )
}

// ================================================================ 8. OUR LITTLE WEEKLY PLAN
const DAYS = ['จันทร์', 'อังคาร', 'พุธ', 'พฤหัส', 'ศุกร์', 'เสาร์', 'อาทิตย์']
const KINDS = [
  { id: 'date', e: '💗', t: 'เจอกัน', c: '#FFD0DE' }, { id: 'call', e: '📞', t: 'โทร/Voice', c: '#FFE3C2' }, { id: 'check', e: '🫶', t: 'Check-in', c: '#FBE3F0' },
  { id: 'me', e: '🎮', t: 'เวลาส่วนตัว', c: '#D5E8FB' }, { id: 'work', e: '💼', t: 'งาน', c: '#E4E0EA' }, { id: 'friends', e: '🍻', t: 'เพื่อน', c: '#DDF5E3' }, { id: 'rest', e: '😴', t: 'พักผ่อน', c: '#EBDDFB' },
]
const PRACTICES = ['เป็นฝ่ายชวนนัดเจอกันบ้าง', 'คุยกันตามเวลาที่ทั้งคู่สะดวก', 'บอกกันเมื่อไม่ว่างหรือแผนเปลี่ยน', 'แชร์เรื่องราวในชีวิตประจำวัน', 'กลับมา Recheck ความรู้สึกหลังทะเลาะ', 'ให้พื้นที่ส่วนตัวของกันและกัน', 'ชื่นชมความพยายามของอีกฝ่าย', 'บอกความต้องการตรง ๆ', 'แสดงความรักด้วยความเต็มใจ']
type Plan = { cells: Record<string, string>; activity: string; callTime: string; alt: string; prac: Record<number, { s: 'ok' | 'mod' | 'alt'; t: string }> }
const EMPTY_PLAN: Plan = { cells: {}, activity: '', callTime: '', alt: '', prac: {} }

function planText(p: Plan) {
  const week = DAYS.map((d, i) => {
    const k = [p.cells[`${i}-0`], p.cells[`${i}-1`]].filter(Boolean).map((id) => KINDS.find((x) => x.id === id)!.t)
    return k.length ? `${d}: ${k.join(' / ')}` : ''
  }).filter(Boolean)
  const prac = PRACTICES.map((t, i) => {
    const v = p.prac[i]
    if (!v) return `• ${t}`
    return v.s === 'ok' ? `✓ ${t}` : v.s === 'mod' ? `✎ ${t} → ${v.t || '(ขอปรับนิดนึง)'}` : `↺ ข้อเสนอแทน: ${v.t || t}`
  })
  return ['Our Little Weekly Plan ♡', '', ...week, p.activity ? `กิจกรรมเดต: ${p.activity}` : null, p.callTime ? `เวลาคุย/โทร: ${p.callTime}` : null, p.alt ? `ถ้าแผนเปลี่ยน: ${p.alt}` : null, '', 'ข้อตกลงของเรา', ...prac, '', '— จาก บาส ถึงแมวส้ม ♡'].filter((x): x is string => typeof x === 'string').join('\n')
}
async function planCard(p: Plan): Promise<string> {
  const W = 1080
  await document.fonts?.load('700 40px Mali').catch(() => {})
  // pass 1: lay out the text so the card is exactly as tall as its content
  const meas = document.createElement('canvas').getContext('2d')!
  const rows: { t: string; head: boolean }[] = []
  for (const raw of planText(p).split('\n').slice(2)) {
    const head = raw === 'ข้อตกลงของเรา'
    meas.font = head ? '700 38px Mali, sans-serif' : '500 30px Mali, sans-serif'
    if (!raw) { rows.push({ t: '', head }); continue }
    for (const l of wrapThai(meas, raw, W - 220)) rows.push({ t: l, head })
  }
  const H = Math.max(760, 340 + rows.reduce((h, r) => h + (r.t ? 44 : 24), 0) + 110)
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H
  const c = cv.getContext('2d')!
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#FFE1EA'); g.addColorStop(1, '#E6DBFA')
  c.fillStyle = g; c.fillRect(0, 0, W, H)
  c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.roundRect(50, 50, W - 100, H - 100, 50); c.fill()
  const img = new Image(); img.src = asset('ch-hug'); await img.decode().catch(() => {})
  if (img.naturalWidth) { c.save(); c.beginPath(); c.roundRect(W - 330, 90, 220, 190, 30); c.clip(); c.drawImage(img, W - 330, 90, 220, 190); c.restore() }
  c.fillStyle = '#D95A87'; c.font = '700 64px Kodchasan, Mali, sans-serif'; c.fillText('Our Little', 100, 170); c.fillText('Weekly Plan ♡', 100, 245)
  let y = 340
  for (const r of rows) {
    if (!r.t) { y += 24; continue }
    c.font = r.head ? '700 38px Mali, sans-serif' : '500 30px Mali, sans-serif'
    c.fillStyle = r.head ? '#D95A87' : '#77534B'
    c.fillText(r.t, 100, y); y += 44
  }
  return cv.toDataURL('image/png')
}
export function StagePlan() {
  const [p, setP] = useChVal<Plan>('weekPlan', EMPTY_PLAN)
  const [brush, setBrush] = useState('date')
  const [card, setCard] = useState<string | null>(null)
  const { finish, modal } = useStageFinish(8)
  const put = (key: string) => {
    const next = { ...p.cells }
    if (next[key] === brush) delete next[key]; else next[key] = brush
    setP({ ...p, cells: next }); sfx.pop(); buzz(6)
    if (brush === 'date' && next[key]) fx.rise(...center(), 4)
    setCard(null)
  }
  const setPrac = (i: number, v: { s: 'ok' | 'mod' | 'alt'; t: string }) => { setP({ ...p, prac: { ...p.prac, [i]: v } }); setCard(null) }
  const text = planText(p)
  const make = async () => { sfx.good(); setCard(await planCard(p)); fx.burst(...center(), 'heart', 24) }
  const copy = async () => { try { await navigator.clipboard.writeText(text); toast('คัดลอกแผนแล้ว เอาไปวางส่งให้เบญได้เลย') } catch { toast('คัดลอกไม่ได้ ลองดาวน์โหลดการ์ดแทนนะ') } }
  const share = async () => {
    try {
      const file = new File([await (await fetch(card!)).blob()], 'our-weekly-plan.png', { type: 'image/png' })
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], text }); else if (navigator.share) await navigator.share({ text }); else await copy()
    } catch { /* cancelled */ }
  }
  return (
    <ChShell k={8} img="level-04-date">
      <div className="mb-2 flex flex-wrap justify-center gap-1">
        {KINDS.map((k) => <button key={k.id} onClick={() => { setBrush(k.id); sfx.tick() }} aria-pressed={brush === k.id} className={`rounded-full border-2 border-white px-2 py-1 text-[11px] font-bold ${brush === k.id ? 'ring-2 ring-pinkd' : ''}`} style={{ background: k.c }}>{k.e} {k.t}</button>)}
      </div>
      <div className="notebook rounded-3xl border-[3px] border-white p-2">
        <div className="grid grid-cols-[auto_repeat(7,1fr)] gap-1 text-center text-[10px]">
          <span />{DAYS.map((d) => <b key={d}>{d.slice(0, 2)}</b>)}
          {['☀️', '🌙'].map((s, r) => [
            <span key={s} className="grid place-items-center">{s}</span>,
            ...DAYS.map((d, i) => {
              const key = `${i}-${r}`, k = KINDS.find((x) => x.id === p.cells[key])
              return <motion.button key={key} whileTap={{ scale: 0.88 }} onClick={() => put(key)} aria-label={`${d} ${r ? 'เย็น' : 'กลางวัน'}: ${k?.t ?? 'ว่าง'}`} className="grid aspect-square place-items-center rounded-lg border-2 border-white text-base" style={{ background: k?.c ?? 'rgba(255,255,255,.7)' }}>{k?.e}</motion.button>
            }),
          ])}
        </div>
      </div>
      <div className="mt-2 grid gap-1.5 sm:grid-cols-3">
        <input className={`${input} !py-1.5 text-[12.5px]`} value={p.activity} maxLength={60} onChange={(e) => { setP({ ...p, activity: e.target.value }); setCard(null) }} placeholder="💗 อยากทำอะไรตอนเจอกัน" />
        <input className={`${input} !py-1.5 text-[12.5px]`} value={p.callTime} maxLength={60} onChange={(e) => { setP({ ...p, callTime: e.target.value }); setCard(null) }} placeholder="📞 เวลาโทร/Voice เช่น ก่อนนอน 10 นาที" />
        <input className={`${input} !py-1.5 text-[12.5px]`} value={p.alt} maxLength={60} onChange={(e) => { setP({ ...p, alt: e.target.value }); setCard(null) }} placeholder="🔁 ถ้าแผนเปลี่ยน เราจะ..." />
      </div>
      <div className="mt-2 text-[12px] font-bold">ข้อตกลงที่แนะนำ — บาสรับ ปรับ หรือเสนอแบบอื่นได้ทุกข้อ</div>
      <div className="mt-1 space-y-1.5">
        {PRACTICES.map((t, i) => {
          const v = p.prac[i]
          return (
            <div key={t} className="rounded-2xl bg-white/70 px-2.5 py-1.5">
              <div className="flex items-center gap-1.5 text-[12.5px]"><span className="flex-1">{t}</span>
                {(['ok', 'mod', 'alt'] as const).map((s) => <button key={s} onClick={() => { setPrac(i, { s, t: v?.t ?? '' }); sfx.pop() }} aria-pressed={v?.s === s}
                  className={`rounded-full border-2 border-white px-2 py-0.5 text-[10.5px] font-bold ${v?.s === s ? (s === 'ok' ? 'bg-pinkd text-white' : 'bg-[#7fb6e8] text-white') : 'bg-white'}`}>{s === 'ok' ? 'ตกลง' : s === 'mod' ? 'ขอปรับ' : 'เสนอแบบอื่น'}</button>)}
              </div>
              {v && v.s !== 'ok' && <input className={`${input} mt-1 !py-1 text-[12px]`} value={v.t} maxLength={80} onChange={(e) => setPrac(i, { ...v, t: e.target.value })} placeholder={v.s === 'mod' ? 'อยากปรับเป็นแบบไหนดี?' : 'บาสอยากเสนออะไรแทน?'} />}
            </div>
          )
        })}
      </div>
      <div className="mt-3 text-center"><button className="btn" onClick={make}>สร้างการ์ดแผนของเรา 📅</button></div>
      {card && <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="mt-3 text-center">
        <img src={card} alt="การ์ดแผนประจำสัปดาห์" className="mx-auto w-48 rounded-2xl border-4 border-white shadow-lg" />
        <p className="mx-auto mt-2 max-w-xs rounded-2xl bg-white/75 px-3 py-1.5 text-[11px]">การ์ดอยู่ในเครื่องนี้เท่านั้น จะถึงเบญก็ต่อเมื่อบาสกดส่งเองนะ</p>
        <div className="mt-2 flex flex-wrap justify-center gap-1.5">
          <a className="btn !px-3 !py-1.5 text-xs" style={{ background: 'linear-gradient(#3ed46a,#06C755)', boxShadow: '0 5px 0 #05a046' }} href={`https://line.me/R/share?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer"><MessageCircleHeart size={14} className="mr-1 inline" />LINE</a>
          <a className="btn btn-blue !px-3 !py-1.5 text-xs" href={card} download="our-weekly-plan.png"><Download size={14} className="mr-1 inline" />ดาวน์โหลด</a>
          <button className="btn btn-soft !px-3 !py-1.5 text-xs" onClick={copy}><Copy size={14} className="mr-1 inline" />คัดลอก</button>
          {'share' in navigator && <button className="btn btn-soft !px-3 !py-1.5 text-xs" onClick={share}><Share2 size={14} className="mr-1 inline" />แชร์</button>}
        </div>
        <button className="btn mt-3" onClick={finish}>บันทึกแผนของเรา ♡</button>
      </motion.div>}
      {modal}
    </ChShell>
  )
}

// ================================================================ 9. HEAL OUR HEARTS TOGETHER
const PIECES = ['การตอบแชทและสื่อสาร', 'การชวนนัดเจอ', 'การโทรหรือหาเวลาคุยกัน', 'การแชร์ชีวิตประจำวัน', 'การ Recheck ความรู้สึก', 'การดูแลหัวใจหลังทะเลาะ', 'ความใจเย็นและอ่อนโยน', 'การมองเห็นความพยายาม', 'การรับฟังความรู้สึกของกันและกัน', 'การเลือกเดินเข้าหากัน']
const HEART = 'M0 15 C-28 -4 -15 -24 0 -10 C15 -24 28 -4 0 15Z'
const wedge = (i: number) => {
  const a0 = -Math.PI / 2 + (i * Math.PI * 2) / 10, a1 = a0 + (Math.PI * 2) / 10
  const pts = [[0, -3]]
  for (let k = 0; k <= 6; k++) { const a = a0 + ((a1 - a0) * k) / 6; pts.push([Math.cos(a) * 40, -3 + Math.sin(a) * 40]) }
  return { d: `M${pts.map((p) => p.join(' ')).join(' L')}Z`, mid: [Math.cos((a0 + a1) / 2), Math.sin((a0 + a1) / 2)] }
}
export function StageHeal() {
  const [placed, setPlaced] = useChVal<number[]>('healPieces', [])
  const [picked, setPicked] = useState<number | null>(null)
  const [hug, setHug] = useState(false)
  const { finish, modal } = useStageFinish(9)
  const done = placed.length === PIECES.length
  const place = (i: number) => {
    setPicked(null)
    if (placed.includes(i)) return
    const n = placed.length + 1
    setPlaced((p) => (p.includes(i) ? p : [...p, i])); sfx.sparkle(); buzz(14)
    fx.burst(...center(), 'heart', 10); fx.burst(...center(), 'star', 6, ['#FFD75E', '#fff'])
    if (n === PIECES.length) setTimeout(() => { setHug(true); sfx.win(); fx.heartFirework(window.innerWidth / 2, window.innerHeight * 0.35); fx.confetti(90) }, 700)
  }
  useEffect(() => { if (done) setHug(true) }, [done])
  const face = placed.length < 4 ? STK.catCry : placed.length < 8 ? STK.cat : STK.catHappy
  return (
    <ChShell k={9} img={hug ? 'ending-fireworks' : 'level-07-home'} zoom={hug ? undefined : { scale: 1.2, x: 0, y: -4 }}>
      <div className="flex items-center gap-2">
        <motion.div key={placed.length} animate={{ scale: [1, 1.15, 1] }}><Sticker {...face} size={46} /></motion.div>
        <div className="flex-1 text-[12px]"><b>ประกอบหัวใจของเรากลับมาด้วยกัน {placed.length}/10</b><div className="text-[11px] opacity-75">แตะ/ลากชิ้นส่วนไปวางบนหัวใจ</div></div>
        <div className="text-lg tracking-tighter" aria-hidden>{Array.from({ length: placed.length }, (_, i) => <motion.span key={i} initial={{ scale: 0 }} animate={{ scale: 1 }}>🌷</motion.span>)}</div>
      </div>
      <div data-drop="heart" role="button" tabIndex={0} onClick={() => picked !== null && place(picked)} className={`relative mx-auto my-2 w-full max-w-[300px] ${picked !== null ? 'drop-shadow-[0_0_12px_rgba(255,143,177,.9)]' : ''}`}>
        <svg viewBox="-30 -26 60 44" className="w-full overflow-visible">
          <defs>
            <clipPath id="heartClip"><path d={HEART} /></clipPath>
            <linearGradient id="pieceG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFB7CD" /><stop offset="1" stopColor="#E8799F" /></linearGradient>
          </defs>
          <path d={HEART} fill="rgba(255,255,255,.45)" stroke="#fff" strokeWidth=".8" strokeDasharray="2 1.5" />
          <g clipPath="url(#heartClip)">
            {PIECES.map((_, i) => {
              const w = wedge(i), on = placed.includes(i)
              return <motion.path key={i} d={w.d} initial={false} animate={on ? { x: 0, y: 0, opacity: 1 } : { x: w.mid[0] * 3, y: w.mid[1] * 3, opacity: 0.18 }}
                transition={{ type: 'spring', stiffness: 160, damping: 14 }} fill={on ? 'url(#pieceG)' : '#fff'} stroke="#fff" strokeWidth=".7" />
            })}
          </g>
          {done && <motion.path d={HEART} fill="none" stroke="#fff" strokeWidth="1.2" initial={{ opacity: 0 }} animate={{ opacity: [0.4, 1, 0.4] }} transition={{ repeat: Infinity, duration: 1.6 }} style={{ filter: 'drop-shadow(0 0 3px #ff8fb1)' }} />}
        </svg>
      </div>
      {!done ? <div className="flex flex-wrap justify-center gap-1.5">
        {PIECES.map((t, i) => placed.includes(i) ? null : (
          <Draggable key={i} onDrop={(z) => z === 'heart' && place(i)} onTap={() => { if (picked === i) place(i); else { setPicked(i); sfx.tick() } }} selected={picked === i} className="chip !px-2.5 !py-1.5 text-[12px]">
            <span className="mr-1 font-bold text-rose">{i + 1}</span>{t}
          </Draggable>
        ))}
      </div> : <>
        <div className="flex flex-wrap justify-center gap-1">{PIECES.map((t, i) => <span key={t} className="rounded-full bg-[#FFE1EA] px-2 py-0.5 text-[10.5px]">{i + 1}. {t}</span>)}</div>
        <p className="mt-2 text-center text-sm font-semibold text-rose">หัวใจกลับมาครบแล้ว… สองตัวจับอุ้งเท้ากันแล้วกอดกันแน่นเลย ♡</p>
        <Note className="mt-2 text-center">หัวใจดวงนี้คือทักษะที่เราจะค่อย ๆ ฝึกไปด้วยกัน — ไม่ใช่คำสัญญาที่ผูกมัดใครนะ</Note>
        <div className="mt-3 text-center"><button className="btn" onClick={finish}>หัวใจของเรากลับมาแล้ว ❤️‍🩹</button></div>
      </>}
      {modal}
    </ChShell>
  )
}

// ================================================================ 10. MUTUAL PROMISES
const BEN_PROM = ['จะพยายามจัดการความคิดมากของตัวเอง', 'จะไม่ตีความว่าบาสไม่ว่างแปลว่าไม่รัก', 'จะบอกความต้องการตรง ๆ', 'จะไม่ประชดหรือให้บาสต้องเดาใจ', 'จะรับฟังความรู้สึกของบาส', 'จะใจเย็นกับบาสมากขึ้น', 'จะให้บาสมีพื้นที่ส่วนตัว', 'จะดูแลความสุขของตัวเอง', 'จะไม่ใช้ความกลัวจากอดีตมากดดันบาส', 'จะมองเห็นและขอบคุณความพยายามของบาส']
const BAS_PROM = ['ใส่ใจการตอบแชทมากขึ้น', 'เป็นฝ่ายชวนนัดเจอและชวนคุยบ้าง', 'บอกกันเมื่อไม่ว่าง', 'ลองปรับเรื่องการโทรหรือ Voice Message ให้กัน', 'แชร์เรื่องราวในชีวิตประจำวัน', 'กลับมา Recheck ความรู้สึกหลังทะเลาะ', 'ใจเย็นและอ่อนโยนต่อกัน', 'ไม่มองทุกความเสียใจว่าเกิดจากการคิดมาก', 'มองเห็นความพยายามของแมวส้ม', 'แสดงออกบ้างว่ายังอยากรักษาความสัมพันธ์นี้', 'บอกความรู้สึกและความต้องการของตัวเองตรง ๆ']
export function StagePromise() {
  const [mine, setMine] = useChVal<Record<number, 'ok' | 'talk'>>('basProm', {})
  const [own, setOwn] = useChVal<string[]>('basOwnProm', [])
  const [draft, setDraft] = useState('')
  const { finish, modal } = useStageFinish(10)
  const card = 'notebook relative flex flex-col rounded-3xl border-[3px] border-white p-3 shadow-[0_8px_20px_rgba(119,83,75,.18)]'
  return (
    <ChShell k={10} img="character-introduction">
      <div className="grid gap-2 sm:grid-cols-2">
        <motion.div initial={{ x: -30, opacity: 0 }} animate={{ x: 0, opacity: 1 }} className={card}>
          <div className="mb-1 flex items-center gap-2 text-[13.5px] font-bold"><Sticker {...STK.cat} size={36} />สิ่งที่แมวส้มจะพยายาม</div>
          {BEN_PROM.map((t, i) => (
            <motion.div key={t} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 + i * 0.1 }} className="flex gap-1.5 text-[12.5px] leading-[30px]">
              <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.4 + i * 0.1, type: 'spring' }} className="mt-2 grid h-4 w-4 flex-none place-items-center rounded bg-[#F8A95A] text-white"><Check size={11} strokeWidth={4} /></motion.span>{t}
            </motion.div>
          ))}
        </motion.div>
        <motion.div initial={{ x: 30, opacity: 0 }} animate={{ x: 0, opacity: 1 }} className={card}>
          <div className="flex items-center gap-2 text-[13.5px] font-bold"><Sticker {...STK.husky} size={36} />สิ่งที่อยากให้เจ้าหมาไซบีเรียนช่วย</div>
          <div className="mb-1 pl-11 text-[10.5px] opacity-70">เลือกเองได้ทุกข้อ ไม่มีข้อไหนบังคับ</div>
          {BAS_PROM.map((t, i) => (
            <div key={t} className="flex items-center gap-1 py-0.5 text-[12.5px] leading-snug">
              <span className="flex-1">{t}</span>
              <button onClick={() => { setMine({ ...mine, [i]: 'ok' }); sfx.pop() }} aria-pressed={mine[i] === 'ok'} className={`rounded-full border-2 border-white px-1.5 text-[10px] font-bold ${mine[i] === 'ok' ? 'bg-pinkd text-white' : 'bg-white'}`}>ได้ ♡</button>
              <button onClick={() => { setMine({ ...mine, [i]: 'talk' }); sfx.pop() }} aria-pressed={mine[i] === 'talk'} className={`rounded-full border-2 border-white px-1.5 text-[10px] font-bold ${mine[i] === 'talk' ? 'bg-[#7fb6e8] text-white' : 'bg-white'}`}>ขอคุยก่อน</button>
            </div>
          ))}
          <div className="mt-1.5 text-[11.5px] font-bold">คำสัญญาของบาสเอง</div>
          {own.map((t, i) => <div key={t + i} className="flex items-center gap-1 text-[12.5px] leading-[28px]"><Paw color="#8E98B4" className="h-3.5 w-3.5" /><span className="flex-1">{t}</span><button aria-label="ลบ" onClick={() => setOwn(own.filter((_, j) => j !== i))}><X size={13} /></button></div>)}
          <div className="mt-1 flex gap-1"><input value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={80} placeholder="บาสอยากสัญญาอะไรเพิ่ม..." className={`${input} !py-1 text-[12px]`} />
            <button aria-label="เพิ่มคำสัญญา" className="icon-btn !h-8 !w-8" onClick={() => { if (draft.trim()) { setOwn([...own, draft.trim()]); setDraft(''); sfx.sparkle() } }}><Plus size={15} /></button></div>
        </motion.div>
      </div>
      <div className="mt-3 text-center"><button className="btn" onClick={() => { fx.burst(...center(), 'heart', 30); finish() }}>สัญญาด้วยกันนะ 🤝</button></div>
      {modal}
    </ChShell>
  )
}

// ================================================================ 11. FINAL EMOTIONAL LETTER
const LETTER = [
  'ถึงบาส หวานใจของเค้า ♡',
  'เค้ารู้ว่าเค้าเป็นคนคิดมาก และเค้าก็รู้ว่ามีหลายอย่างที่เค้าต้องปรับตัว',
  'แต่เค้าอยากให้เธอเข้าใจว่า ไม่ใช่ทุกครั้งที่เค้าเสียใจจะเป็นเพราะเค้าคิดมากนะคะ',
  'บางอย่างที่เธอทำ มันก็ทำร้ายความรู้สึกเค้าจริง ๆ เหมือนกัน',
  'เค้าอยากให้เธอลองมองจากมุมของเค้าบ้าง',
  'เค้าไม่ได้ต้องการเวลาทั้งหมดของเธอ ไม่ได้ต้องการให้เธอเปลี่ยนตัวเองทั้งหมด',
  'เค้าแค่อยากให้เธอใส่ใจเค้ามากขึ้นอีกนิด',
  'ตอบแชทกันบ้าง ชวนเค้านัดเจอบ้าง แชร์เรื่องราวในชีวิตของเธอให้เค้าฟังบ้าง',
  'เค้าอยากรู้ว่าแต่ละวีคเธออยากเจอเค้าวันไหน ไม่ใช่ให้เค้าต้องเป็นฝ่ายคอยถามอยู่คนเดียว',
  'เค้ารู้ว่าเธอไม่ชอบโทร แต่ช่วยปรับให้กันอีกนิดได้ไหมคะ',
  'บางทีแค่ได้ยินเสียงเธอไม่กี่นาที เค้าก็มีความสุขแล้ว',
  'หลังทะเลาะกัน ช่วยกลับมาถามความรู้สึกเค้าหน่อยนะ ว่าเค้าโอเคขึ้นหรือยัง',
  'แล้วเค้าก็จะกลับมาถามความรู้สึกของเธอเหมือนกัน',
  'เธอบอกว่าเธอใจเย็นกับเค้ามากแล้ว เค้าขอบคุณนะคะ แต่เค้ารู้สึกว่าเรายังอ่อนโยนต่อกันได้มากกว่านี้อีกนิด',
  'เธอบอกว่าเธอทำให้เค้าเยอะแล้ว เธอพยายามมากแล้ว',
  'เค้าเห็นนะ แต่เค้าก็อยากให้เธอเห็นความพยายามของเค้าบ้างเหมือนกัน',
  'เค้าเต็มที่กับเธอมาก ๆ เลยนะบาส',
  'เค้าไม่ได้อยากให้เรามานับว่าใครทำให้ใครมากกว่า',
  'เค้าแค่อยากให้เราทั้งคู่รู้สึกว่าความพยายามของตัวเองมีความหมาย',
  'บางครั้งเค้าก็อยากให้เธอรั้งเค้าไว้บ้าง อยากได้ยินว่าเธอก็อยากรักษาเราเหมือนกัน',
  'แต่ถ้าเธอไม่ได้รู้สึกแบบนั้น เค้าก็จะเคารพความรู้สึกของเธอเสมอ',
  'เค้าไม่อยากต้องเก่งจนไม่ต้องการอะไรจากเธอเลย ถึงจะเป็นคนที่เธออยู่ด้วยแล้วสบายใจ',
  'เค้าอยากเป็นตัวเองที่ดีขึ้น เข้าใจเธอมากขึ้น และรักเธอได้ดีขึ้น',
  'แต่เค้าก็อยากได้รับความรัก ความใส่ใจ และความอ่อนโยนกลับมาบ้างเหมือนกัน',
  'เค้าไม่ได้อยากให้เธอสูญเสียความเป็นตัวเองเพื่อมารักเค้า',
  'และเค้าก็ไม่อยากสูญเสียความเป็นตัวเองทั้งหมดเพื่อรักษาเธอไว้เหมือนกัน',
  'เค้าพยายามเต็มที่แล้ว ช่วยนึกถึงหัวใจเค้าหน่อยนะคะ',
  'เรามาเจอกันตรงกลางนะ หวานใจ',
  'เค้าชอบบาสมาก ๆ เลยนะ',
  'จาก ยัยแมวส้มของเธอ ♡',
]
export function StageLetter() {
  const { set, go } = useGame()
  const [opened, setOpened] = useState(false)
  const [li, setLi] = useState(0)
  const [all, setAll] = useState(false)
  const done = all || li >= LETTER.length
  useEffect(() => { fx.petals(true); return () => fx.petals(false) }, [])
  const toFinal = () => {
    set((s) => ({ chDone: s.chDone.includes('letter') ? s.chDone : [...s.chDone, 'letter'] }))
    sfx.sparkle(); go({ name: 'level', n: 8 })
  }
  return (
    <ChShell k={11} img="sunrise-together" zoom={{ scale: 1 + Math.min(li, 29) * 0.006, x: 0, y: -Math.min(li, 29) * 0.15 }}
      overlay={<div className="pointer-events-none absolute inset-0 rounded-[30px] transition-opacity duration-[2000ms]" style={{ background: 'radial-gradient(circle at 58% 30%, rgba(255,225,160,.6), transparent 55%)', opacity: 0.2 + Math.min(li, 29) / 40 }} />}>
      {!opened ? (
        <div className="flex flex-col items-center py-2">
          <motion.button aria-label="เปิดจดหมาย" whileTap={{ scale: 0.92 }} animate={{ y: [0, -6, 0], rotate: [-2, 2, -2] }} transition={{ repeat: Infinity, duration: 2.4 }}
            onClick={() => { setOpened(true); sfx.sparkle(); buzz(30); fx.burst(...center(), 'heart', 24) }}
            className="relative h-36 w-56 rounded-3xl border-4 border-white bg-gradient-to-b from-[#FFF6E9] to-[#FFE1EA] shadow-[0_14px_36px_rgba(60,20,70,.35),0_0_30px_rgba(255,170,200,.6)]">
            <svg viewBox="0 0 224 144" className="absolute inset-0 h-full w-full"><path d="M4 6 L112 84 L220 6" fill="#FFD0DE" stroke="#fff" strokeWidth="4" strokeLinejoin="round" /></svg>
            <span className="a-pulse absolute left-1/2 top-[52%] -translate-x-1/2 -translate-y-1/2 text-4xl">💗</span>
          </motion.button>
          <p className="mt-3 text-sm font-semibold">แตะเพื่อเปิดจดหมายจากแมวส้ม</p>
        </div>
      ) : <>
        <motion.div initial={{ y: 40, opacity: 0, rotate: -1.5 }} animate={{ y: 0, opacity: 1, rotate: -0.5 }} className="rounded-[24px] border-4 border-white p-4 shadow-[0_12px_30px_rgba(60,20,70,.25)]"
          style={{ background: 'repeating-linear-gradient(#FFFBF3 0 31px, #F9DDE6 31px 32px)' }} onClick={() => !done && setAll(true)}>
          {LETTER.slice(0, all ? LETTER.length : li).map((l, i) => (
            <p key={i} className={`text-[15px] leading-[32px] ${i === 0 ? 'title-font text-lg font-bold text-rose' : i === LETTER.length - 1 ? 'text-right font-bold text-rose' : i >= LETTER.length - 3 ? 'font-bold' : ''}`}>{l}</p>
          ))}
          {!done && <p className="text-[15px] font-semibold leading-[32px]"><Typewriter key={li} text={LETTER[li]} speed={48} onDone={() => setTimeout(() => setLi((v) => v + 1), 450)} /></p>}
        </motion.div>
        {!done && <div className="mt-2 text-center"><button className="text-xs underline decoration-dotted underline-offset-4" onClick={() => setAll(true)}>แตะเพื่ออ่านทั้งหมด</button></div>}
        {done && <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-3 flex flex-col items-center gap-2">
          <Bubble side="none" tone="pink" className="!py-2 text-center"><b>บาสคะ... เราดีกันนะ?</b><br />เราลองค่อย ๆ เรียนรู้วิธีอยู่ด้วยกันอีกครั้งได้ไหม</Bubble>
          <button className="btn text-lg" onClick={toFinal}>ไปที่คำถามสุดท้าย ♡</button>
        </motion.div>}
      </>}
    </ChShell>
  )
}
