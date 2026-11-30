import { AnimatePresence, motion } from 'framer-motion'
import { Lock, Map as MapIcon, RotateCcw, Star } from 'lucide-react'
import { Suspense, lazy, useCallback, useState, type ComponentType } from 'react'
import { useChVal } from './chapter'
import type { GameProps } from './gamekit'
import { CAT_GALLERY, Critter, HUSKY_GALLERY, type Expr, type Pose } from './rig'
import { sfx } from './sound'
import { useGame } from './state'
import { BlurBg, Modal, SoundToggle, toast } from './ui'

/**
 * สวนสนุกของเรา — the game park. Mini-games are lazy-loaded (each its own chunk).
 * Games unlock in tiers as you win; winning also unlocks expression cards in the gallery.
 * Stars reward playing, never "how good a partner" anyone is.
 */
type GameDef = { id: string; title: string; th: string; tier: 0 | 1 | 2; cat: Expr; catPose?: Pose; husky: Expr; huskyPose?: Pose; bg: string; cards: string[]; load: () => Promise<{ default: ComponentType<GameProps> }> }
const L = <K extends string>(p: () => Promise<Record<K, ComponentType<GameProps>>>, k: K) => () => p().then((m) => ({ default: m[k] }))

export const GAMES: GameDef[] = [
  { id: 'catch', title: 'จับแมวส้มให้ได้!', th: 'วิ่งไล่จับแมวส้มทั่วห้องนอน', tier: 0, cat: 'laugh', catPose: 'run', husky: 'excited', huskyPose: 'run', bg: 'linear-gradient(#FFE1EA,#FFD3C2)', cards: ['c:laugh', 'h:surprised'], load: L(() => import('./games/catch'), 'CatchKitty') },
  { id: 'hug', title: 'กอดหนูหน่อย', th: 'กดค้างเพื่อกอดให้หายงอน', tier: 0, cat: 'askhug', catPose: 'askhug', husky: 'love', huskyPose: 'hug', bg: 'linear-gradient(#FDE2F0,#E9D8FB)', cards: ['c:askhug', 'h:love'], load: L(() => import('./games/hug'), 'HugSim') },
  { id: 'claw', title: 'ตู้คีบความรัก', th: 'คีบของขวัญน่ารัก ๆ (เล่นฟรี)', tier: 0, cat: 'excited', catPose: 'jump', husky: 'happy', bg: 'linear-gradient(#FFE6F2,#D9ECFA)', cards: ['c:excited', 'h:happy'], load: L(() => import('./games/claw'), 'ClawMachine') },
  { id: 'platform', title: 'เก็บหัวใจกระโดดดึ๋ง', th: 'แพลตฟอร์มกระโดดเก็บหัวใจ', tier: 1, cat: 'happy', catPose: 'jump', husky: 'laugh', huskyPose: 'jump', bg: 'linear-gradient(#DDEBFF,#FFE3EE)', cards: ['c:happy', 'h:laugh'], load: L(() => import('./games/platform'), 'HeartCollector') },
  { id: 'garden', title: 'สวนดอกไม้แห่งรัก', th: 'ลากเครื่องมือมาปลูกดอกไม้ 8 ดอก', tier: 1, cat: 'blush', husky: 'happy', huskyPose: 'wave', bg: 'linear-gradient(#E3F6DA,#FFE9F0)', cards: ['c:blush', 'h:blush'], load: L(() => import('./games/garden'), 'LoveGarden') },
  { id: 'jigsaw', title: 'ประกอบหัวใจของเรา', th: 'จิ๊กซอว์หัวใจ 10 ชิ้น ลาก หมุน วาง', tier: 1, cat: 'cry', husky: 'worried', bg: 'linear-gradient(#E9DDFB,#FFE1D6)', cards: ['c:cry', 'h:worried'], load: L(() => import('./games/jigsaw'), 'HealHearts') },
  { id: 'carry', title: 'ประคองหัวใจข้ามสะพาน', th: 'ช่วยกันเดิน ประคองหัวใจแก้ว', tier: 2, cat: 'worried', catPose: 'carry', husky: 'thoughtful', huskyPose: 'carry', bg: 'linear-gradient(#FBE0EC,#E0E6FB)', cards: ['c:embarrassed', 'h:thoughtful'], load: L(() => import('./games/carry'), 'CarryHeart') },
  { id: 'argue', title: 'หลังทะเลาะกัน', th: 'ใช้ของในห้องดูแลหัวใจกัน', tier: 2, cat: 'pout', husky: 'tired', bg: 'linear-gradient(#DCD6EE,#F6D9E4)', cards: ['c:pout', 'h:tired'], load: L(() => import('./games/argue'), 'AfterArgument') },
  { id: 'home', title: 'แต่งบ้านหลังน้อยของเรา', th: 'ลากเฟอร์นิเจอร์มาแต่งบ้าน', tier: 2, cat: 'love', husky: 'blush', bg: 'linear-gradient(#FFF1DE,#FFE1EA)', cards: ['c:love', 'h:sleep'], load: L(() => import('./games/home'), 'BuildHome') },
]
const LAZY = Object.fromEntries(GAMES.map((g) => [g.id, lazy(g.load)]))
// gallery cards always unlocked from the start, the rest come from games / story
const FREE_CARDS = ['c:pout', 'h:happy']
const STORY_CARDS: Record<string, string> = { 'c:miss': 'ผ่านบทนำ', 'c:jealous': 'ผ่านด่าน 2', 'c:angry': 'ผ่านด่าน 3', 'c:confused': 'ผ่านด่าน 4', 'c:lonely': 'ผ่านบทพิเศษ', 'c:sleep': 'จบเกม', 'h:confused': 'ผ่านด่าน 1', 'h:sleep': 'จบเกม' }

export function useUnlocked() {
  const { save } = useGame()
  const wins = Object.keys(save.games).length
  const tierOpen = (t: number) => t === 0 || (t === 1 && wins >= 2) || (t === 2 && wins >= 4)
  const cards = new Set<string>(FREE_CARDS)
  for (const g of GAMES) if (save.games[g.id]) g.cards.forEach((c) => cards.add(c))
  if (save.done.length > 0) cards.add('c:miss')
  if (save.done.includes(1)) cards.add('h:confused')
  if (save.done.includes(2)) cards.add('c:jealous')
  if (save.done.includes(3)) cards.add('c:angry')
  if (save.done.includes(4)) cards.add('c:confused')
  if (save.chDone.includes('letter')) cards.add('c:lonely')
  if (save.final === 'yes') { cards.add('c:sleep'); cards.add('h:sleep') }
  return { wins, tierOpen, cards }
}

export function GamePark() {
  const { save, go } = useGame()
  const { wins, tierOpen } = useUnlocked()
  const totalStars = Object.values(save.games).reduce((a, b) => a + b, 0)
  return (
    <div className="absolute inset-0 flex flex-col overflow-hidden">
      <BlurBg img="character-introduction" />
      <header className="relative z-20 flex items-center gap-2 px-3 pt-[max(.6rem,env(safe-area-inset-top))]">
        <button className="icon-btn" aria-label="กลับแผนที่" onClick={() => go({ name: 'map' })}><MapIcon size={19} /></button>
        <div className="ribbon min-w-0 flex-1 px-3 py-1.5 text-center">
          <div className="title-font truncate text-[16px] font-bold text-rose sm:text-xl">🎡 สวนสนุกของเรา</div>
          <div className="text-[11px]">ชนะแล้ว {wins}/{GAMES.length} เกม · ⭐ {totalStars}</div>
        </div>
        <SoundToggle />
      </header>
      <div className="scroll-y relative z-10 flex-1 px-3 pb-24 pt-3">
        <div className="mx-auto grid max-w-5xl grid-cols-2 gap-3 sm:grid-cols-3">
          {GAMES.map((g, i) => {
            const open = tierOpen(g.tier), stars = save.games[g.id] ?? 0
            return (
              <motion.button key={g.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} whileHover={{ y: -4 }} whileTap={{ scale: 0.96 }}
                onClick={() => { if (!open) { sfx.soft(); toast(g.tier === 1 ? 'ชนะอีก 2 เกมเพื่อปลดล็อกนะ' : 'ชนะ 4 เกมเพื่อปลดล็อกนะ'); return } sfx.pop(); go({ name: 'game', id: g.id }) }}
                className={`glass relative flex flex-col overflow-hidden !rounded-[24px] p-2 text-left ${open ? '' : 'grayscale-[.8]'}`}>
                <div className="relative flex h-28 items-end justify-center overflow-hidden rounded-[18px] sm:h-36" style={{ background: g.bg }}>
                  <Critter species="cat" expr={g.cat} pose={g.catPose} size={92} className="-mr-4" />
                  <Critter species="husky" expr={g.husky} pose={g.huskyPose} size={98} facing={-1} wag />
                  {!open && <div className="absolute inset-0 grid place-items-center bg-white/45"><Lock size={28} className="text-choco" /></div>}
                  {stars > 0 && <div className="absolute right-1.5 top-1.5 flex rounded-full bg-white/90 px-1.5 py-0.5">{[1, 2, 3].map((s) => <Star key={s} size={12} fill={s <= stars ? '#FFC24B' : '#e6d9cc'} color="none" />)}</div>}
                </div>
                <div className="px-1 pt-1.5">
                  <div className="title-font truncate text-[14px] font-bold">{g.title}</div>
                  <div className="truncate text-[11px] opacity-75">{g.th}</div>
                </div>
              </motion.button>
            )
          })}
          <motion.button whileTap={{ scale: 0.96 }} onClick={() => { sfx.pop(); go({ name: 'gallery' }) }} className="glass flex flex-col overflow-hidden !rounded-[24px] p-2 text-left">
            <div className="flex h-28 items-end justify-center gap-0 rounded-[18px] bg-gradient-to-b from-[#FFF3C4] to-[#FFE1EA] sm:h-36">
              {(['pout', 'love', 'cry'] as Expr[]).map((e, i) => <Critter key={e} species="cat" expr={e} size={i === 1 ? 84 : 66} />)}
            </div>
            <div className="px-1 pt-1.5"><div className="title-font text-[14px] font-bold">📸 คอลเลกชันหน้าตา</div><div className="text-[11px] opacity-75">การ์ดอารมณ์ของแมวส้มกับไซบีเรียน</div></div>
          </motion.button>
          {save.done.includes(7) && (
            <motion.button whileTap={{ scale: 0.96 }} onClick={() => { sfx.pop(); go({ name: 'chapter' }) }} className="glass flex flex-col overflow-hidden !rounded-[24px] p-2 text-left">
              <div className="flex h-28 items-end justify-center rounded-[18px] bg-gradient-to-b from-[#F3E6FF] to-[#FFE1EA] sm:h-36"><Critter species="cat" expr="thoughtful" size={88} /><Critter species="husky" expr="happy" pose="paw" size={90} facing={-1} /></div>
              <div className="px-1 pt-1.5"><div className="title-font text-[14px] font-bold">✨ แชท โทร นัดเดต แชร์ชีวิต</div><div className="text-[11px] opacity-75">มินิเกมในบท Little Things</div></div>
            </motion.button>
          )}
        </div>
      </div>
    </div>
  )
}

/** Hosts one lazy-loaded game; records best stars on win. */
export function GameHost({ id, r }: { id: string; r?: number }) {
  const { set, go } = useGame()
  const G = LAZY[id]
  const def = GAMES.find((g) => g.id === id)
  // stable identity: games may list onWin in effect deps
  const onWin = useCallback((stars: number) => {
    const st = Math.max(1, Math.min(3, Math.round(stars) || 1))
    let fresh = false
    set((s) => { fresh = !s.games[id]; return { games: { ...s.games, [id]: Math.max(s.games[id] ?? 0, st) } } })
    setTimeout(() => { if (fresh) toast('ปลดล็อกการ์ดหน้าตาใหม่ในคอลเลกชันแล้ว! 📸') }, 1400)
  }, [id, set])
  const onExit = useCallback(() => go({ name: 'park' }), [go])
  if (!G || !def) return null
  return (
    <Suspense fallback={<div className="absolute inset-0 grid place-items-center"><div className="glass flex flex-col items-center gap-2 px-6 py-4"><Critter species="cat" expr="excited" pose="run" size={90} /><div className="text-sm font-bold">กำลังโหลดเกม...</div></div></div>}>
      <G key={r ?? 0} onWin={onWin} onExit={onExit} />
    </Suspense>
  )
}

// ---------------------------------------------------------------- emotion gallery
export function Gallery() {
  const { go } = useGame()
  const { cards } = useUnlocked()
  const [seenNew, setSeenNew] = useChVal<string[]>('gallery.seen', [])
  const [open, setOpen] = useState<{ sp: 'cat' | 'husky'; i: number } | null>(null)
  const [replay, setReplay] = useState(0)
  const list = (sp: 'cat' | 'husky') => (sp === 'cat' ? CAT_GALLERY : HUSKY_GALLERY)
  const idOf = (sp: 'cat' | 'husky', e: Expr) => `${sp === 'cat' ? 'c' : 'h'}:${e}`
  const total = CAT_GALLERY.length + HUSKY_GALLERY.length
  const got = [...CAT_GALLERY.map((c) => idOf('cat', c.e)), ...HUSKY_GALLERY.map((c) => idOf('husky', c.e))].filter((x) => cards.has(x)).length
  const cur = open ? list(open.sp)[open.i] : null
  return (
    <div className="absolute inset-0 flex flex-col overflow-hidden">
      <BlurBg img="opening-bedroom" />
      <header className="relative z-20 flex items-center gap-2 px-3 pt-[max(.6rem,env(safe-area-inset-top))]">
        <button className="icon-btn" aria-label="กลับสวนสนุก" onClick={() => go({ name: 'park' })}><MapIcon size={19} /></button>
        <div className="ribbon min-w-0 flex-1 px-3 py-1.5 text-center"><div className="title-font text-[16px] font-bold text-rose sm:text-xl">📸 คอลเลกชันหน้าตา</div><div className="text-[11px]">ปลดล็อกแล้ว {got}/{total} · แตะการ์ดเพื่อเล่นท่าซ้ำ</div></div>
        <SoundToggle />
      </header>
      <div className="scroll-y relative z-10 flex-1 px-3 pb-24 pt-3">
        {(['cat', 'husky'] as const).map((sp) => (
          <div key={sp} className="mx-auto mb-4 max-w-5xl">
            <div className="ribbon title-font mb-2 w-fit px-4 py-1 text-sm font-bold">{sp === 'cat' ? '🐱 แมวส้มเบญ' : '🐺 ไซบีเรียนบาส'}</div>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-6">
              {list(sp).map((c, i) => {
                const id = idOf(sp, c.e), on = cards.has(id), isNew = on && !seenNew.includes(id + c.t)
                return (
                  <motion.button key={c.t} whileTap={{ scale: 0.94 }} onClick={() => { if (!on) { sfx.soft(); toast(STORY_CARDS[id] ? `ปลดล็อกเมื่อ${STORY_CARDS[id]}` : 'ชนะมินิเกมในสวนสนุกเพื่อปลดล็อกนะ'); return } sfx.pop(); setOpen({ sp, i }); setReplay((r) => r + 1); if (isNew) setSeenNew((s) => [...s, id + c.t]) }}
                    className={`glass relative flex flex-col items-center !rounded-[20px] p-1.5 ${on ? '' : 'opacity-70'}`}>
                    <div className="grid h-24 w-full place-items-center rounded-[14px] bg-gradient-to-b from-white/80 to-[#FFE9F0]/80">
                      {on ? <Critter species={sp} expr={c.e} pose={c.pose} size={84} /> : <div className="text-3xl opacity-60" style={{ filter: 'grayscale(1) brightness(.4)' }}><Critter species={sp} expr={c.e} size={70} /></div>}
                    </div>
                    <div className="mt-1 line-clamp-1 text-center text-[11px] font-bold">{on ? c.t : '???'}</div>
                    {isNew && <span className="absolute -right-1 -top-1 rounded-full bg-pinkd px-1.5 text-[10px] font-bold text-white">ใหม่</span>}
                  </motion.button>
                )
              })}
            </div>
          </div>
        ))}
      </div>
      <AnimatePresence>
        {open && cur && (
          <Modal onClose={() => setOpen(null)}>
            <div className="flex flex-col items-center text-center">
              <motion.div key={replay} initial={{ scale: 0.3, rotate: -10, y: 30 }} animate={{ scale: 1, rotate: 0, y: 0 }} transition={{ type: 'spring', stiffness: 200, damping: 12 }}>
                <Critter species={open.sp} expr={cur.e} pose={cur.pose} size={200} wag />
              </motion.div>
              <div className="title-font text-xl font-bold text-rose">{cur.t}</div>
              <div className="text-sm">{cur.d}</div>
              <div className="mt-3 flex gap-2">
                <button className="btn btn-soft" onClick={() => { setReplay((r) => r + 1); sfx.pop() }}><RotateCcw size={14} className="mr-1 inline" />เล่นท่าอีกครั้ง</button>
                <button className="btn" onClick={() => setOpen(null)}>ปิด</button>
              </div>
            </div>
          </Modal>
        )}
      </AnimatePresence>
    </div>
  )
}
