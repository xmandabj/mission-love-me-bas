import { AnimatePresence, motion } from 'framer-motion'
import { BookHeart, Gift, Heart, Home, Lock, Mail, RotateCcw, SkipForward, Star } from 'lucide-react'
import { Fragment, useEffect, useState } from 'react'
import { fx } from './fx'
import { useMusic } from './music'
import { sfx } from './sound'
import { LEVELS, buzz, useGame } from './state'
import { Critter, type Expr, type Pose } from './rig'
import { Art, asset, BlurBg, Bubble, HiddenHeart, Hotspot, Meter, Modal, STK, Scene, SoundToggle, Sticker, toast } from './ui'

// ---------------------------------------------------------------- Loading
const LOAD_MSGS = ['กำลังรวบรวมความรัก...', 'กำลังโหลดความขี้งอน...', 'กำลังตามหาเจ้าหมาไซบีเรียน...', 'พบหวานใจแล้ว! ♡']

export function Loading() {
  const { go } = useGame()
  const [p, setP] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setP((v) => Math.min(100, v + 1.5)), 70)
    return () => clearInterval(t)
  }, [])
  useEffect(() => {
    if (p >= 100) { const t = setTimeout(() => go({ name: 'title' }), 800); return () => clearTimeout(t) }
  }, [p, go])
  const msg = LOAD_MSGS[Math.min(3, Math.floor(p / 26))]
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center overflow-hidden px-6">
      <BlurBg img="level-06-bridge" />
      <div className="relative z-10 flex w-full max-w-md flex-col items-center">
        <div className="title-font stroke-w mb-10 text-center text-3xl font-bold text-pinkd drop-shadow-[0_4px_0_rgba(90,50,110,.4)] sm:text-4xl">Mission: Love Me, Bas!</div>
        <div className="relative h-24 w-full">
          <motion.div className="a-walk absolute bottom-1" animate={{ left: `calc(${p * 0.78}% )` }} transition={{ ease: 'linear', duration: 0.1 }}>
            <Sticker {...STK.catRun} size={78} />
          </motion.div>
          <AnimatePresence>
            {p >= 78 && (
              <motion.div className="absolute bottom-1 right-0" initial={{ x: 60, opacity: 0, scale: 0.6 }} animate={{ x: 0, opacity: 1, scale: 1 }} transition={{ type: 'spring' }}>
                <Sticker {...STK.huskyRun} size={78} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <div className="h-6 w-full overflow-hidden rounded-full border-[3px] border-white bg-white/50 shadow-[0_0_18px_rgba(255,160,195,.8)]" role="progressbar" aria-valuenow={Math.round(p)} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full rounded-full bg-gradient-to-r from-pink to-pinkd transition-[width] duration-100" style={{ width: `${p}%` }} />
        </div>
        <AnimatePresence mode="wait">
          <motion.div key={msg} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="glass mt-5 px-5 py-1.5 font-semibold">{msg}</motion.div>
        </AnimatePresence>
      </div>
      <button className="btn btn-soft absolute bottom-6 right-5 z-10 flex items-center gap-1 !px-4 !py-2 text-sm" onClick={() => go({ name: 'title' })}>
        <SkipForward size={16} /> ข้ามแอนิเมชัน
      </button>
    </div>
  )
}

// ---------------------------------------------------------------- Title
export function Title() {
  const { go, save, reset } = useGame()
  const music = useMusic()
  const [started, setStarted] = useState(false)
  const [about, setAbout] = useState(false)
  const [line, setLine] = useState<{ who: 'cat' | 'husky'; t: string } | null>(null)
  const begin = (to: 'prologue' | 'map') => {
    if (started) return
    setStarted(true)
    music.start(); sfx.meow(); buzz([20, 30, 40])
    const w = window.innerWidth, h = window.innerHeight
    for (let i = 0; i < 7; i++) setTimeout(() => fx.burst(w * (0.15 + Math.random() * 0.7), h * (0.2 + Math.random() * 0.6), 'heart', 18), i * 130)
    setTimeout(() => go({ name: to }), 1400)
  }
  const hasSave = save.done.length > 0
  return (
    <div className="absolute inset-0 flex flex-col items-center overflow-hidden">
      <BlurBg img="opening-bedroom" />
      <div className="absolute right-3 top-[max(.6rem,env(safe-area-inset-top))] z-20"><SoundToggle /></div>
      <div className="scroll-y relative z-10 flex h-full w-full flex-col items-center gap-3 px-4 pb-5 pt-[max(1.6rem,env(safe-area-inset-top))]">
        <motion.div initial={{ y: -40, opacity: 0, rotate: -3 }} animate={{ y: 0, opacity: 1, rotate: -1.5 }} transition={{ type: 'spring', delay: 0.2 }} className="text-center">
          <h1 className="title-font stroke-w px-10 text-[clamp(1.5rem,6.6vw,3.4rem)] font-bold leading-tight text-pinkd drop-shadow-[0_5px_0_rgba(90,50,110,.45)]">MISSION: LOVE ME, BAS!</h1>
          <div className="ribbon mx-auto mt-1.5 inline-block px-5 py-1.5 text-[clamp(.8rem,3.3vw,1.1rem)] font-bold">ภารกิจง้อเจ้าหมาไซบีเรียนของยัยแมวส้ม ♡</div>
        </motion.div>
        <motion.div className="my-auto" animate={started ? { y: [0, -46, 0, -22, 0], rotate: [0, -3, 3, 0] } : {}} transition={{ duration: 1.1 }}>
          <Art img="opening-bedroom" big className="!w-[min(88vw,50dvh,560px)]">
            <HiddenHeart id="h-title" style={{ left: '4%', top: '40%' }} />
            <Hotspot x={18} y={44} w={46} h={36} label="แมวส้ม" onTap={() => { sfx.meow(); buzz(); setLine({ who: 'cat', t: 'งอนอยู่นะ... รีบกดเริ่มเลยสิ!' }) }} />
            <Hotspot x={52} y={26} w={44} h={40} label="ไซบีเรียน" onTap={() => { sfx.woof(); buzz(); setLine({ who: 'husky', t: 'zzz... หืม? เริ่มภารกิจแล้วเหรอ' }) }} />
            <AnimatePresence>
              {line && (
                <motion.div key={line.t} exit={{ opacity: 0 }} className="absolute top-[6%] max-w-[70%]" style={line.who === 'cat' ? { left: '4%' } : { right: '4%' }}>
                  <Bubble side={line.who === 'cat' ? 'left' : 'right'} tone={line.who === 'cat' ? 'cream' : 'blue'} className="!py-2 !text-[13px]">{line.t}</Bubble>
                </motion.div>
              )}
            </AnimatePresence>
          </Art>
        </motion.div>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9 }} className="glass-dark px-4 py-1 text-center text-[13px] sm:text-base">
          เว็บไซต์นี้สร้างขึ้นเพื่อหวานใจของหนูเพียงคนเดียว ♡
        </motion.p>
        <motion.button initial={{ scale: 0 }} animate={{ scale: [1, 1.05, 1] }} transition={{ delay: 1.2, scale: { repeat: Infinity, duration: 1.8 } }} className="btn !px-10 !py-3 text-xl" onClick={() => begin(hasSave ? 'map' : 'prologue')}>
          {hasSave ? 'เล่นต่อเลย! ♥' : 'เริ่มภารกิจเลย! ♥'}
        </motion.button>
        <div className="flex gap-2">
          {hasSave && <button className="btn btn-soft !py-1.5 text-sm" onClick={() => begin('prologue')}>ดูบทนำอีกครั้ง ♡</button>}
          {hasSave && <button className="btn btn-soft !py-1.5 text-sm" onClick={() => { reset(); toast('เริ่มใหม่ตั้งแต่ต้นแล้วนะ') }}>เริ่มใหม่</button>}
          <button className="btn btn-soft !py-1.5 text-sm" onClick={() => setAbout(true)}>เกี่ยวกับเกม</button>
        </div>
      </div>
      <AnimatePresence>
        {about && (
          <Modal onClose={() => setAbout(false)}>
            <h2 className="title-font mb-2 text-center text-xl font-bold text-rose">เกี่ยวกับเกมนี้ ♡</h2>
            <p className="text-sm leading-relaxed">เกมนี้เบญ (ยัยแมวส้ม) ทำให้บาส (เจ้าหมาไซบีเรียน) เพียงคนเดียว มีทั้งหมด 8 ด่าน ใช้เวลาเล่นประมาณ 10–15 นาที</p>
            <ul className="my-2 list-disc space-y-1 pl-5 text-sm">
              <li>ตอบผิดไม่เป็นไรเลย ลองใหม่ได้เรื่อย ๆ ไม่มีเกมโอเวอร์</li>
              <li>เกมบันทึกความคืบหน้าไว้ในเครื่องนี้อัตโนมัติ</li>
              <li>มีหัวใจซ่อนอยู่ 10 ดวง และลองแตะตัวละครในภาพดูนะ</li>
              <li>บาสพักหรือออกจากเกมได้ทุกเมื่อ ไม่มีอะไรบังคับ</li>
            </ul>
            <div className="text-center"><button className="btn mt-2" onClick={() => setAbout(false)}>โอเค!</button></div>
          </Modal>
        )}
      </AnimatePresence>
    </div>
  )
}

// ---------------------------------------------------------------- Character intro
const CAT_LINES = ['มองอะไรอะ ไม่กอดหนูเหรอ?', 'หนูไม่ได้งอนนะ... แค่นิดเดียว', 'เมี๊ยว (แปลว่า คิดถึง)', 'จิ้มอีกทีหนูจะงอนจริง ๆ แล้วนะ']
const HUSKY_LINES = ['ภารกิจนี้ดูจะไม่ง่ายแล้วสิ...', 'โฮ่ง! พร้อมลุยครับ', 'แมวส้มตัวนี้... น่ารักดีนะ', 'ขอขนมก่อนเริ่มภารกิจได้ไหม']

export function Intro() {
  const { go } = useGame()
  const [ci, setCi] = useState(-1)
  const [hi, setHi] = useState(-1)
  const [last, setLast] = useState<'cat' | 'husky' | null>(null)
  const [tab, setTab] = useState<'cat' | 'husky'>('cat')
  const row = (k: string, v: string) => (
    <div key={k} className="flex gap-1.5 text-[13px] leading-snug sm:text-sm"><Heart size={13} className="mt-1 flex-none text-pinkd" fill="#F5ADC4" /><span><b>{k}:</b> {v}</span></div>
  )
  const tapCat = () => { setCi((v) => v + 1); setLast('cat'); setTab('cat'); sfx.meow(); buzz() }
  const tapHusky = () => { setHi((v) => v + 1); setLast('husky'); setTab('husky'); sfx.woof(); buzz() }
  return (
    <Scene img="character-introduction" title="รู้จักตัวละครกันก่อน! ♡" hint="แตะที่แมวส้มกับไซบีเรียนในภาพดูสิ" back={false}
      art={<>
        <HiddenHeart id="h-intro" style={{ right: '5%', top: '6%' }} />
        <Hotspot x={8} y={36} w={44} h={50} label="แตะแมวส้ม" onTap={(e) => { tapCat(); fx.rise(e.clientX, e.clientY, 4) }} />
        <Hotspot x={46} y={12} w={46} h={46} label="แตะไซบีเรียน" onTap={(e) => { tapHusky(); fx.rise(e.clientX, e.clientY, 4) }} />
        <AnimatePresence mode="wait">
          {last === 'cat' && <motion.div key={`c${ci}`} exit={{ opacity: 0 }} className="absolute left-[3%] top-[12%] max-w-[58%]"><Bubble side="left" className="!py-2 !text-[13px]">{CAT_LINES[ci % 4]}</Bubble></motion.div>}
          {last === 'husky' && <motion.div key={`h${hi}`} exit={{ opacity: 0 }} className="absolute bottom-[8%] right-[3%] max-w-[60%]"><Bubble side="none" tone="blue" className="!py-2 !text-[13px]">{HUSKY_LINES[hi % 4]}</Bubble></motion.div>}
        </AnimatePresence>
      </>}>
      <div className="mb-3 flex justify-center gap-2">
        <button className={`btn !py-1.5 text-sm ${tab === 'cat' ? '' : 'btn-soft'}`} onClick={() => { setTab('cat'); sfx.tick() }}>เบญ (แมวส้ม)</button>
        <button className={`btn !py-1.5 text-sm ${tab === 'husky' ? 'btn-blue' : 'btn-soft'}`} onClick={() => { setTab('husky'); sfx.tick() }}>บาส (ไซบีเรียน)</button>
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={tab} initial={{ opacity: 0, x: tab === 'cat' ? -30 : 30, rotate: tab === 'cat' ? -2 : 2 }} animate={{ opacity: 1, x: 0, rotate: 0 }} exit={{ opacity: 0 }} className="rounded-3xl border-2 border-white p-3.5"
          style={{ background: tab === 'cat' ? 'linear-gradient(#FFF3E4,#FFE7D2)' : 'linear-gradient(#EEF6FF,#E3EAFB)' }}>
          <div className="mb-2 flex items-center gap-3">
            <Sticker {...(tab === 'cat' ? STK.cat : STK.husky)} size={68} />
            <div><div className="title-font text-xl font-bold text-rose">{tab === 'cat' ? 'เบญ' : 'บาส'}</div><div className="text-xs">{tab === 'cat' ? 'ยัยแมวส้ม 🍊' : 'เจ้าหมาไซบีเรียน'}</div></div>
          </div>
          <div className="space-y-1.5">
            {tab === 'cat'
              ? <>{row('สายพันธุ์', 'แมวส้มขี้งอน')}{row('ความสามารถพิเศษ', 'คิดไปไกลภายใน 0.01 วินาที')}{row('จุดอ่อน', 'บาสไม่สนใจ')}{row('สิ่งที่ชอบที่สุด', 'บาส')}{row('สิ่งที่ต้องการ', 'ความรัก ความชัดเจน และอ้อมกอด')}</>
              : <>{row('สายพันธุ์', 'ไซบีเรียนของหนู')}{row('ตำแหน่ง', 'หวานใจ')}{row('ภารกิจ', 'เรียนรู้วิธีอยู่กับแมวส้ม โดยไม่ต้องสูญเสียความเป็นตัวเอง')}{row('อาวุธพิเศษ', 'รอยยิ้ม อ้อมกอด และการสื่อสาร')}</>}
          </div>
        </motion.div>
      </AnimatePresence>
      <p className="my-3 text-center text-[13px] leading-relaxed">เกมนี้คือภารกิจที่บาสจะได้เรียนรู้ “วิธีอยู่กับแมวส้ม”<br />เพื่อให้เราอยู่ด้วยกันได้นาน ๆ ♡</p>
      <div className="text-center"><button className="btn text-lg" onClick={() => { sfx.pop(); go({ name: 'map' }) }}>ไปลุยกันเลย! ▶</button></div>
    </Scene>
  )
}

// ---------------------------------------------------------------- Adventure map
// positions (in % of the illustration) of the heart plates painted on the map
const NODES = [[33, 93], [52, 78], [80.5, 72], [89.5, 64], [57, 53], [31.5, 40], [52, 32.5], [69.3, 25.5]] as const

export function MapScreen() {
  const { save, go, love, totalStars, reset } = useGame()
  const [confirm, setConfirm] = useState(false)
  const [badges, setBadges] = useState(false)
  const doneCount = save.done.length
  const current = Math.min(8, LEVELS.find((l) => !save.done.includes(l.id))?.id ?? 8)
  const [sel, setSel] = useState(current)
  const allDone = save.final === 'yes'
  const lv = LEVELS[sel - 1]
  const chUnlocked = save.done.includes(7)
  const chFinished = save.chDone.includes('letter')
  const chCurrent = chUnlocked && !chFinished && !save.done.includes(8)
  const isLocked = (n: number) => (n > current && !save.done.includes(n)) || (n === 8 && !chFinished && !save.done.includes(8))
  const openChapter = () => { if (!chUnlocked) { sfx.soft(); toast('บทพิเศษจะปลดล็อกหลังผ่านด่าน 7 นะ 🔒'); return } sfx.pop(); go({ name: 'chapter' }) }

  const open = (n: number) => {
    if (isLocked(n)) { sfx.soft(); buzz(10); toast(n === 8 && chUnlocked ? 'ไปเล่นบทพิเศษ “Little Things” ให้จบก่อนนะ ♡' : `ยังล็อกอยู่น้า ผ่านด่าน ${n - 1} ก่อนนะ ♡`); return }
    sfx.pop(); go({ name: 'level', n })
  }

  return (
    <div className="absolute inset-0 flex flex-col overflow-hidden">
      <BlurBg img="adventure-map" />
      {/* dusk slowly falls over the world as progress grows */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#2E2A6B] to-[#C77FB0] transition-opacity duration-[1500ms]" style={{ opacity: (doneCount / 8) * 0.45 }} />
      <div className="relative z-30 px-2 pt-[max(.5rem,env(safe-area-inset-top))]">
        <div className="glass mx-auto flex max-w-[820px] flex-wrap items-center gap-x-3 gap-y-1 !rounded-[22px] px-3 py-2">
          <div className="title-font w-full text-center text-sm font-bold text-rose sm:w-auto sm:text-base">แผนที่ภารกิจ: เรียนรู้ใจเจ้าแมวส้ม ♡</div>
          <div className="min-w-[100px] flex-1"><div className="text-[10px] font-bold">ความคืบหน้า {doneCount}/8</div><Meter value={(doneCount / 8) * 100} color="#8FBFF0" label="ความคืบหน้า" /></div>
          <div className="min-w-[100px] flex-1"><div className="text-[10px] font-bold">มาตรวัดความรัก {love}%</div><Meter value={love} label="มาตรวัดความรัก" /></div>
          <button className="flex items-center gap-1 text-sm font-bold" onClick={() => setBadges(true)} aria-label="ดาวและเหรียญรางวัล"><Star size={17} fill="#FFC24B" color="#E0A82E" />{totalStars}/24</button>
          <button className="flex items-center gap-1 text-sm font-bold" onClick={() => setBadges(true)} aria-label="หัวใจที่สะสม"><Heart size={16} fill="#F5ADC4" color="#E8799F" />{save.hearts.length}/10</button>
        </div>
      </div>

      <div className="scene-body relative z-10">
        <Art img="adventure-map" big>
          <div className="pointer-events-none absolute inset-0 rounded-[30px] bg-gradient-to-b from-[#2E2A6B] to-[#C77FB0] mix-blend-multiply transition-opacity duration-[1500ms]" style={{ opacity: (doneCount / 8) * 0.35 }} />
          <MapWalkers />
          <HiddenHeart id="h-map1" style={{ left: '8%', top: '22%' }} />
          <HiddenHeart id="h-map2" style={{ left: '88%', top: '88%' }} />
          {NODES.map(([x, y], i) => {
            const n = i + 1
            const done = save.done.includes(n), locked = isLocked(n), isCur = n === current && !done && !(n === 8 && chCurrent)
            return (
              <div key={n} className="absolute z-10 -translate-x-1/2 -translate-y-1/2" style={{ left: `${x}%`, top: `${y}%` }}>
                {isCur && (
                  <motion.div className="pointer-events-none absolute -top-[50px] left-1/2 flex -translate-x-1/2" animate={{ y: [0, -5, 0] }} transition={{ repeat: Infinity, duration: 1.2 }}>
                    <Sticker {...STK.cat} size={38} /><Sticker {...STK.husky} size={38} className="-ml-2" />
                  </motion.div>
                )}
                <motion.button aria-label={`ด่าน ${n} ${LEVELS[i].name}${locked ? ' (ล็อก)' : done ? ' (ผ่านแล้ว)' : ''}`}
                  onClick={() => { setSel(n); sfx.tick(); if (sel === n) open(n) }} whileTap={{ scale: 0.85 }}
                  animate={isCur ? { scale: [1, 1.14, 1] } : {}} transition={isCur ? { repeat: Infinity, duration: 1.2 } : {}}
                  className={`grid h-[clamp(34px,10.5vmin,54px)] w-[clamp(34px,10.5vmin,54px)] place-items-center rounded-full border-[3px] border-white text-base font-bold shadow-[0_4px_0_rgba(119,83,75,.3),0_0_16px_rgba(255,160,195,.9)] ${sel === n ? 'ring-4 ring-[#FFE08A]' : ''} ${n === 8 && !locked ? 'a-glow' : ''}`}
                  style={{ background: locked ? 'rgba(220,210,215,.92)' : n === 8 ? 'linear-gradient(#FFE9A8,#FFC24B)' : done ? 'linear-gradient(#ffb7cd,#e8799f)' : 'linear-gradient(#fff,#ffe1ea)', color: locked ? '#9a8f96' : '#D95A87' }}>
                  {locked ? <Lock size={18} /> : n === 8 ? <Gift size={22} color="#B5762A" /> : done ? <Heart size={20} fill="#fff" color="#fff" /> : n}
                </motion.button>
              </div>
            )
          })}
          <div className="absolute z-10 -translate-x-1/2 -translate-y-1/2" style={{ left: '60.6%', top: '29.2%' }}>
            {chCurrent && (
              <motion.div className="pointer-events-none absolute -top-[46px] left-1/2 flex -translate-x-1/2" animate={{ y: [0, -5, 0] }} transition={{ repeat: Infinity, duration: 1.2 }}>
                <Sticker {...STK.cat} size={34} /><Sticker {...STK.husky} size={34} className="-ml-2" />
              </motion.div>
            )}
            <motion.button aria-label={`บทพิเศษ Little Things That Mean a Lot${chUnlocked ? '' : ' (ล็อก)'}`} onClick={openChapter} whileTap={{ scale: 0.85 }}
              animate={chCurrent ? { scale: [1, 1.16, 1], rotate: [0, 8, -8, 0] } : {}} transition={chCurrent ? { repeat: Infinity, duration: 1.4 } : {}}
              className="grid h-[clamp(30px,9vmin,46px)] w-[clamp(30px,9vmin,46px)] place-items-center rounded-full border-[3px] border-white text-lg shadow-[0_4px_0_rgba(119,83,75,.3),0_0_18px_rgba(220,160,255,.95)]"
              style={{ background: chUnlocked ? 'linear-gradient(#F3E6FF,#C9A8F0)' : 'rgba(220,210,215,.92)' }}>
              {chUnlocked ? (save.chDone.includes('letter') ? '💞' : '✨') : <Lock size={15} color="#9a8f96" />}
            </motion.button>
          </div>
          {allDone && (
            <motion.button initial={{ scale: 0 }} animate={{ scale: 1 }} aria-label="อ่านจดหมายอีกครั้ง" className="a-glow absolute z-10 grid h-12 w-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-[3px] border-white bg-gradient-to-b from-[#fff] to-[#ffd0de] text-rose" style={{ left: '62.5%', top: '13%' }} onClick={() => go({ name: 'letter' })}>
              <Mail size={22} />
            </motion.button>
          )}
        </Art>

        <div className="scene-panel flex flex-col gap-2.5">
          {chUnlocked && (
            <motion.button initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} onClick={openChapter} className={`glass flex items-center gap-2.5 p-2.5 text-left ${chCurrent ? 'ring-4 ring-[#DCCCF4]' : ''}`}>
              <img src={asset('ch-hug')} alt="" className="h-12 w-12 flex-none rounded-2xl border-2 border-white object-cover" />
              <div className="min-w-0 flex-1">
                <div className="text-[10.5px] font-bold text-rose">✨ บทพิเศษก่อนคำถามสุดท้าย</div>
                <div className="title-font truncate text-[15px] font-bold">Little Things That Mean a Lot ♡</div>
                <div className="text-[11px]">เรื่องเล็ก ๆ ของบาส ที่มีความหมายกับเค้ามากนะ · {save.chDone.length}/12</div>
              </div>
              <span className="btn flex-none !px-3 !py-1.5 text-xs">{chCurrent ? 'ไปกันเลย ▶' : 'เปิดดู'}</span>
            </motion.button>
          )}
          <AnimatePresence mode="wait">
            <motion.div key={sel} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="glass p-3.5 text-center">
              <div className="text-xs font-bold text-rose">{sel === 8 ? '🎁 ภารกิจลับ' : `ด่าน ${sel} / 8`}</div>
              <div className="title-font text-xl font-bold">{isLocked(sel) && sel === 8 ? '???' : lv.name}</div>
              <div className="mt-0.5 flex items-center justify-center gap-1 text-xs">
                {save.done.includes(sel) ? <>{[1, 2, 3].map((s) => <Star key={s} size={15} fill={s <= (save.stars[sel] ?? 0) ? '#FFC24B' : '#e6d9cc'} color="none" />)}<span className="ml-1">{lv.icon} {lv.badge}</span></> : isLocked(sel) ? <><Lock size={12} /> ผ่านด่านก่อนหน้าเพื่อปลดล็อก</> : <>รางวัล: {lv.icon} {lv.badge}</>}
              </div>
              {sel === 8 && isLocked(8) && chUnlocked && <div className="mt-1 text-[11px]">เล่นบทพิเศษ “Little Things” ให้จบก่อน แล้วกล่องของขวัญจะเปิดได้นะ</div>}
              <button className={`btn mt-2.5 ${isLocked(sel) ? 'btn-gray' : ''}`} onClick={() => open(sel)}>{isLocked(sel) ? 'ยังล็อกอยู่ 🔒' : save.done.includes(sel) ? 'เล่นอีกครั้ง ♡' : sel === 8 ? 'เปิดกล่องของขวัญ ✨' : 'เริ่มด่านนี้เลย! ▶'}</button>
            </motion.div>
          </AnimatePresence>
          <div className="scroll-y flex gap-1.5 overflow-x-auto pb-1 lg:flex-wrap lg:justify-center">
            {LEVELS.map((l) => (
              <Fragment key={l.id}>
              {l.id === 8 && chUnlocked && <button onClick={openChapter} className="chip flex-none !bg-[#F3E6FF] !px-2.5 !py-1 text-[11px]">✨ บทพิเศษ {save.chDone.length}/12</button>}
              <button key={l.id} onClick={() => { setSel(l.id); sfx.tick() }} className={`chip flex-none !px-2.5 !py-1 text-[11px] ${sel === l.id ? '!bg-[#FFE1EA] ring-2 ring-pinkd' : ''} ${isLocked(l.id) ? 'opacity-60' : ''}`}>
                {isLocked(l.id) ? '🔒' : save.done.includes(l.id) ? '💗' : '▶'} {l.id}. {isLocked(l.id) && l.id === 8 ? '???' : l.name}
              </button>
              </Fragment>
            ))}
          </div>
          <div className="mt-auto flex flex-wrap justify-center gap-2 pb-[env(safe-area-inset-bottom)] pl-12 lg:pl-0">
            <button className="btn !px-4 !py-2 text-sm" onClick={() => { sfx.pop(); go({ name: 'park' }) }}>🎡 สวนสนุก</button>
            <button className="btn btn-soft !px-4 !py-2 text-sm" onClick={() => { sfx.pop(); go({ name: 'play' }) }}><Home size={16} className="mr-1 inline" />ห้องนั่งเล่น</button>
            <button className={`btn btn-blue !px-4 !py-2 text-sm ${allDone ? '' : 'opacity-80'}`} onClick={() => { if (allDone) { sfx.pop(); go({ name: 'handbook' }) } else { sfx.soft(); toast('คู่มือเลี้ยงแมวส้มจะปลดล็อกเมื่อจบเกมนะ 🔒') } }}>
              {allDone ? <BookHeart size={16} className="mr-1 inline" /> : <Lock size={14} className="mr-1 inline" />}คู่มือเลี้ยงแมวส้ม
            </button>
            <SoundToggle />
            <button className="icon-btn" aria-label="เริ่มเกมใหม่" onClick={() => setConfirm(true)}><RotateCcw size={18} /></button>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {confirm && (
          <Modal onClose={() => setConfirm(false)}>
            <div className="flex flex-col items-center text-center">
              <Sticker {...STK.catCry} size={96} />
              <h2 className="title-font mt-2 text-lg font-bold">จะเริ่มใหม่จริง ๆ เหรอ?</h2>
              <p className="text-sm">ความคืบหน้า ดาว และหัวใจทั้งหมดจะถูกล้างนะ</p>
              <div className="mt-3 flex justify-center gap-2">
                <button className="btn btn-soft" onClick={() => setConfirm(false)}>ไม่เอาดีกว่า</button>
                <button className="btn" onClick={() => { setConfirm(false); reset() }}>เริ่มใหม่เลย</button>
              </div>
            </div>
          </Modal>
        )}
        {badges && (
          <Modal onClose={() => setBadges(false)}>
            <h2 className="title-font mb-3 text-center text-lg font-bold text-rose">เหรียญรางวัลของบาส ♡</h2>
            <div className="grid grid-cols-2 gap-2">
              {LEVELS.map((l) => {
                const got = save.done.includes(l.id) && (l.id < 8 || allDone)
                return (
                  <div key={l.id} className={`flex items-center gap-2 rounded-2xl border-2 border-white p-2 ${got ? 'bg-[#FFF3C4]' : 'bg-[#eee6df] opacity-60 grayscale'}`}>
                    <span className="text-2xl">{got ? l.icon : '🔒'}</span>
                    <div className="min-w-0"><div className="truncate text-xs font-bold">{got ? l.badge : '???'}</div><div className="truncate text-[10px]">ด่าน {l.id}</div></div>
                  </div>
                )
              })}
            </div>
            <div className="mt-3 rounded-2xl bg-[#FFE9F0] p-2 text-center text-sm">
              คลังหัวใจ: {Array.from({ length: 10 }, (_, i) => <span key={i} className={i < save.hearts.length ? '' : 'opacity-25 grayscale'}>💗</span>)}
              <div className="text-[11px]">หัวใจแต่ละดวงปลดล็อกโน้ตลับในห้องนั่งเล่น</div>
            </div>
            <div className="mt-3 text-center"><button className="btn" onClick={() => setBadges(false)}>ปิด</button></div>
          </Modal>
        )}
      </AnimatePresence>
    </div>
  )
}

/** Little Kitty & Husky wandering on the map path so the world never feels frozen. */
function MapWalkers() {
  const [t, setT] = useState(0)
  useEffect(() => { const i = setInterval(() => setT((v) => v + 1), 2600); return () => clearInterval(i) }, [])
  const phase = t % 6
  const catX = [14, 24, 34, 40, 40, 24][phase], huskyX = [58, 58, 52, 46, 46, 58][phase]
  const catPose: Pose = phase === 3 || phase === 4 ? 'hug' : phase === 5 ? 'run' : 'walk'
  const catExpr: Expr = phase < 2 ? 'miss' : phase < 3 ? 'excited' : phase < 5 ? 'love' : 'happy'
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-[3%] z-[5] h-[16%]" aria-hidden>
      <motion.div className="absolute bottom-0" animate={{ left: `${catX}%` }} transition={{ duration: 2.4, ease: 'easeInOut' }}>
        <Critter species="cat" expr={catExpr} pose={catPose} size={58} facing={phase === 5 ? -1 : 1} />
      </motion.div>
      <motion.div className="absolute bottom-0" animate={{ left: `${huskyX}%` }} transition={{ duration: 2.4, ease: 'easeInOut' }}>
        <Critter species="husky" expr={phase >= 3 && phase < 5 ? 'love' : 'happy'} pose={phase === 3 || phase === 4 ? 'hug' : phase === 2 ? 'walk' : 'idle'} size={62} facing={-1} look={-1} wag />
      </motion.div>
    </div>
  )
}
