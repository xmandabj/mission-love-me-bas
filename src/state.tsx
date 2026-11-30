import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { setSoundEnabled } from './sound'

export type Choice = 'ok' | 'talk'
export type Save = {
  done: number[]
  stars: Record<number, number>
  hearts: string[]
  sound: boolean
  night: boolean
  rooms: Record<string, Choice>
  asks: Record<number, Choice>
  ownAgreement: string
  dateIdea: string
  final: 'yes' | 'later' | null
  album: (string | null)[]
  mood: number
  caught: number
  fish: number
  treats: number
  pets: number
  music: boolean
  chDone: string[]
  games: Record<string, number>
  companion: boolean
  chv: Record<string, unknown>
  musicVol: number
  musicMuted: boolean
}

const KEY = 'mission-love-me-bas-v1'
const fresh = (): Save => ({
  done: [], stars: {}, hearts: [], sound: true, night: false, rooms: {}, asks: {}, ownAgreement: '',
  dateIdea: '', final: null, album: [null, null, null, null, null, null], mood: 2, caught: 0, fish: 0, treats: 0, pets: 0, music: true, chDone: [], chv: {}, games: {}, companion: true, musicVol: 30, musicMuted: false,
})

function load(): Save {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return { ...fresh(), ...JSON.parse(raw) }
  } catch { /* ignore */ }
  return fresh()
}

export const LEVELS = [
  { id: 1, name: 'ประตูหัวใจแมวส้ม', badge: 'Heart of Understanding', badgeTh: 'หัวใจแห่งความเข้าใจ', icon: '💗' },
  { id: 2, name: 'ถอดรหัสความขี้งอน', badge: 'Detective of Love', badgeTh: 'นักสืบแห่งรัก', icon: '🔍' },
  { id: 3, name: 'ห้องทดลองง้อแฟน', badge: 'Master of Communication', badgeTh: 'เจ้าแห่งการสื่อสาร', icon: '💬' },
  { id: 4, name: 'ภารกิจนัดเดต', badge: 'Golden Date Ticket', badgeTh: 'ตั๋วเดตทองคำ', icon: '🎟️' },
  { id: 5, name: 'สวนแห่งพื้นที่ส่วนตัว', badge: 'Garden of Trust', badgeTh: 'สวนแห่งความไว้ใจ', icon: '🌷' },
  { id: 6, name: 'สะพานแห่งการสื่อสาร', badge: 'Bridge of Love', badgeTh: 'สะพานแห่งรัก', icon: '🌉' },
  { id: 7, name: 'บ้านของเราสองตัว', badge: 'Key to Our Little Home', badgeTh: 'กุญแจบ้านหลังน้อยของเรา', icon: '🗝️' },
  { id: 8, name: 'ภารกิจลับสุดท้าย', badge: 'แมวส้มคืนดีแล้ว!', badgeTh: 'ความสำเร็จสูงสุด', icon: '🎁' },
] as const

export type Screen =
  | { name: 'loading' } | { name: 'title' } | { name: 'prologue' } | { name: 'park' } | { name: 'game'; id: string; r?: number } | { name: 'gallery' } | { name: 'chapter' } | { name: 'stage'; k: number; r?: number } | { name: 'intro' } | { name: 'map' }
  | { name: 'level'; n: number } | { name: 'letter' } | { name: 'play' } | { name: 'catch' } | { name: 'handbook' }

type Ctx = {
  save: Save
  set: (patch: Partial<Save> | ((s: Save) => Partial<Save>)) => void
  complete: (n: number, stars: number) => void
  findHeart: (id: string) => void
  reset: () => void
  love: number
  totalStars: number
  screen: Screen
  go: (s: Screen) => void
}
const GameCtx = createContext<Ctx>(null!)
export const useGame = () => useContext(GameCtx)

export function GameProvider({ children }: { children: ReactNode }) {
  const [save, setSave] = useState<Save>(load)
  const [screen, setScreen] = useState<Screen>({ name: 'loading' })

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(save)) } catch { /* storage full or blocked */ }
  }, [save])
  useEffect(() => { setSoundEnabled(save.sound) }, [save.sound])

  const set = useCallback<Ctx['set']>((patch) => {
    setSave((s) => ({ ...s, ...(typeof patch === 'function' ? patch(s) : patch) }))
  }, [])
  const complete = useCallback((n: number, stars: number) => {
    setSave((s) => ({
      ...s,
      done: s.done.includes(n) ? s.done : [...s.done, n],
      stars: { ...s.stars, [n]: Math.max(s.stars[n] ?? 0, stars) },
    }))
  }, [])
  const findHeart = useCallback((id: string) => {
    setSave((s) => (s.hearts.includes(id) ? s : { ...s, hearts: [...s.hearts, id] }))
  }, [])
  const reset = useCallback(() => {
    setSave((s) => ({ ...fresh(), sound: s.sound, music: s.music, musicVol: s.musicVol, musicMuted: s.musicMuted }))
    setScreen({ name: 'title' })
  }, [])

  const value = useMemo<Ctx>(() => {
    const base = save.done.filter((d) => d < 8).length * 10 + save.chDone.length
    const love = save.final === 'yes' ? 100 : Math.min(92, base + Math.min(8, save.hearts.length))
    const totalStars = Object.values(save.stars).reduce((a, b) => a + b, 0)
    return { save, set, complete, findHeart, reset, love, totalStars, screen, go: setScreen }
  }, [save, set, complete, findHeart, reset, screen])

  return <GameCtx.Provider value={value}>{children}</GameCtx.Provider>
}

export const buzz = (ms: number | number[] = 15) => {
  try { navigator.vibrate?.(ms) } catch { /* unsupported */ }
}
export const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
