import { AnimatePresence, motion } from 'framer-motion'
import { ChevronDown, ExternalLink, Pause, Play, Volume2, VolumeX } from 'lucide-react'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useGame } from './state'
import { STK, Sticker } from './ui'

/**
 * OUR LOVE SOUNDTRACK — "Sure Thing" by Miguel, played through the official YouTube IFrame Player API.
 * One persistent player lives at the app root, so the song never restarts when scenes change.
 * The audio is only ever streamed by YouTube's own embedded player (nothing is extracted or downloaded).
 */
const VIDEO_ID = 'q4GJVOMjCC4'
const VIDEO_URL = `https://www.youtube.com/watch?v=${VIDEO_ID}`
type Status = 'loading' | 'ready' | 'playing' | 'paused' | 'blocked' | 'error'

type YTPlayer = {
  playVideo(): void; pauseVideo(): void; seekTo(s: number, allow: boolean): void
  setVolume(v: number): void; mute(): void; unMute(): void; getPlayerState(): number
}
type YTWindow = Window & { YT?: { Player: new (el: HTMLElement, o: object) => YTPlayer }; onYouTubeIframeAPIReady?: () => void }

type MusicCtx = { status: Status; start: () => void; toggle: () => void; duck: (factor: number, ms?: number) => void }
const Ctx = createContext<MusicCtx>({ status: 'loading', start: () => {}, toggle: () => {}, duck: () => {} })
export const useMusic = () => useContext(Ctx)

export function MusicProvider({ children }: { children: ReactNode }) {
  const { save, set } = useGame()
  const [status, setStatus] = useState<Status>('loading')
  const [open, setOpen] = useState(false)
  const [started, setStarted] = useState(false)
  const host = useRef<HTMLDivElement>(null)
  const player = useRef<YTPlayer | null>(null)
  const created = useRef(false)
  const want = useRef(false)
  const pref = useRef(save)
  pref.current = save
  const fade = useRef<number | null>(null)
  const checkT = useRef<number | null>(null)
  const closeT = useRef<number | null>(null)

  // if playback has not actually begun shortly after we asked for it, the browser blocked it
  const verify = useCallback(() => {
    if (checkT.current) clearTimeout(checkT.current)
    checkT.current = window.setTimeout(() => {
      const s = player.current?.getPlayerState?.()
      if (want.current && s !== 1 && s !== 3) setStatus((cur) => (cur === 'error' ? cur : 'blocked'))
    }, 3000)
  }, [])

  useEffect(() => {
    if (created.current) return
    created.current = true
    const w = window as YTWindow
    const create = () => {
      if (!host.current || !w.YT) return
      const el = document.createElement('div')
      host.current.appendChild(el)
      player.current = new w.YT.Player(el, {
        videoId: VIDEO_ID, width: '100%', height: '100%',
        playerVars: { playsinline: 1, loop: 1, playlist: VIDEO_ID, rel: 0, origin: window.location.origin },
        events: {
          onReady: () => {
            player.current?.setVolume(pref.current.musicVol)
            if (pref.current.musicMuted) player.current?.mute()
            setStatus('ready')
            if (want.current) { player.current?.playVideo(); verify() }
          },
          onStateChange: (e: { data: number }) => {
            if (e.data === 1) setStatus('playing')
            else if (e.data === 2) setStatus('paused')
            else if (e.data === 0) { player.current?.seekTo(0, true); player.current?.playVideo() } // loop
          },
          onError: () => setStatus('error'),
          onAutoplayBlocked: () => setStatus('blocked'),
        },
      })
    }
    if (w.YT?.Player) create()
    else {
      const prev = w.onYouTubeIframeAPIReady
      w.onYouTubeIframeAPIReady = () => { prev?.(); create() }
      const s = document.createElement('script')
      s.src = 'https://www.youtube.com/iframe_api'
      s.async = true
      s.onerror = () => setStatus('error')
      document.head.appendChild(s)
    }
    const t = window.setTimeout(() => setStatus((cur) => (cur === 'loading' ? 'error' : cur)), 15000)
    return () => clearTimeout(t)
  }, [verify])

  const play = useCallback(() => {
    want.current = true
    set({ music: true })
    if (player.current?.playVideo) { player.current.playVideo(); verify() }
  }, [set, verify])

  /** Called from the "เริ่มภารกิจเลย" tap (a real user gesture, which mobile browsers require). */
  const start = useCallback(() => {
    setStarted(true)
    if (!pref.current.music) return // respect a previous "music off" choice
    setOpen(true)
    play()
    if (closeT.current) clearTimeout(closeT.current)
    closeT.current = window.setTimeout(() => setOpen(false), 7000)
  }, [play])

  const toggle = useCallback(() => {
    if (closeT.current) clearTimeout(closeT.current)
    if (status === 'playing') { want.current = false; set({ music: false }); player.current?.pauseVideo() } else play()
  }, [status, play, set])

  /** Smoothly move the volume to (saved volume × factor). No-op where the platform controls volume (iOS). */
  const duck = useCallback((factor: number, ms = 1800) => {
    if (fade.current) clearInterval(fade.current)
    const target = Math.max(0, Math.min(100, pref.current.musicVol * factor))
    let cur = pref.current.musicVol * (duckRef.current ?? 1)
    duckRef.current = factor
    const stepN = Math.max(1, Math.round(ms / 100)), d = (target - cur) / stepN
    let i = 0
    fade.current = window.setInterval(() => {
      cur += d
      try { player.current?.setVolume(Math.round(cur)) } catch { /* not ready */ }
      if (++i >= stepN && fade.current) { clearInterval(fade.current); fade.current = null }
    }, 100)
  }, [])
  const duckRef = useRef<number | null>(null)

  const setVol = (v: number) => { set({ musicVol: v, musicMuted: false }); try { player.current?.unMute(); player.current?.setVolume(Math.round(v * (duckRef.current ?? 1))) } catch { /* not ready */ } }
  const toggleMute = () => { const m = !save.musicMuted; set({ musicMuted: m }); try { if (m) player.current?.mute(); else player.current?.unMute() } catch { /* not ready */ } }

  const value = useMemo(() => ({ status, start, toggle, duck }), [status, start, toggle, duck])
  const playing = status === 'playing'
  const message = status === 'error' ? 'ฝังเพลงไม่ได้ในตอนนี้ เล่นเกมต่อแบบเงียบ ๆ ได้เลยนะ'
    : status === 'blocked' ? 'เบราว์เซอร์ยังไม่ยอมให้เล่นเพลงเอง แตะปุ่มด้านล่างหน่อยนะ'
      : playing ? 'เปิดเพลงแล้ววว มาเล่นกับหนูนะบาส'
        : status === 'paused' ? 'พักเพลงได้ แต่ห้ามลืมคิดถึงหนูนะ' : 'กด ▶ เพื่อเปิดเพลงรักของเรา'

  return (
    <Ctx.Provider value={value}>
      {children}
      <div className="fixed bottom-[max(.6rem,env(safe-area-inset-bottom))] left-2 z-[80] flex flex-col items-start gap-2" style={{ visibility: started ? 'visible' : 'hidden' }}>
        {/* The panel (and the YouTube iframe inside it) stays mounted for the whole session. */}
        <motion.section aria-label="เครื่องเล่นเพลง" aria-hidden={!open}
          className="glass w-[min(276px,calc(100vw-1rem))] origin-bottom-left p-3"
          initial={false} animate={open ? { opacity: 1, scale: 1, y: 0 } : { opacity: 0, scale: 0.5, y: 30 }}
          transition={{ type: 'spring', stiffness: 260, damping: 22 }} style={{ pointerEvents: open ? 'auto' : 'none' }}>
          <div className="mb-1.5 flex items-start gap-2">
            <Sticker {...STK.catMusic} size={40} />
            <div className="min-w-0 flex-1">
              <div className="title-font truncate text-sm font-bold text-rose">Sure Thing — Miguel</div>
              <div className="text-[10.5px] leading-tight">เพลงรักของแมวส้มกับเจ้าหมาไซบีเรียน ♡</div>
            </div>
            <button className="icon-btn !h-7 !w-7" aria-label="ย่อเครื่องเล่นเพลง" onClick={() => setOpen(false)}><ChevronDown size={16} /></button>
          </div>
          <div className="relative aspect-video w-full overflow-hidden rounded-2xl border-2 border-white bg-black/80">
            <div ref={host} className="absolute inset-0 [&>iframe]:h-full [&>iframe]:w-full" />
            {status === 'error' && <div className="absolute inset-0 grid place-items-center p-2 text-center text-[11px] text-white">เล่นแบบฝังไม่ได้ 🥲</div>}
          </div>
          <AnimatePresence mode="wait">
            <motion.div key={message} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="my-1.5 rounded-xl bg-white/70 px-2 py-1 text-center text-[11px] font-semibold" aria-live="polite">{message}</motion.div>
          </AnimatePresence>
          {status === 'blocked' && <button className="btn mb-1.5 w-full !px-2 !py-1.5 text-xs" onClick={play}>แตะเพื่อเปิดเพลงรักของเรา ♡</button>}
          {status === 'error'
            ? <a className="btn btn-soft flex w-full items-center justify-center gap-1 !px-2 !py-1.5 text-xs" href={VIDEO_URL} target="_blank" rel="noreferrer"><ExternalLink size={13} /> เปิดเพลงใน YouTube ทางการ</a>
            : (
              <div className="flex items-center gap-1.5">
                <button className="icon-btn !h-9 !w-9" aria-label={playing ? 'หยุดเพลงชั่วคราว' : 'เล่นเพลง'} onClick={toggle} disabled={status === 'loading'}>{playing ? <Pause size={17} /> : <Play size={17} />}</button>
                <button className="icon-btn !h-9 !w-9" aria-label={save.musicMuted ? 'เปิดเสียงเพลง' : 'ปิดเสียงเพลง'} onClick={toggleMute}>{save.musicMuted ? <VolumeX size={17} /> : <Volume2 size={17} />}</button>
                <input type="range" min={0} max={100} value={save.musicMuted ? 0 : save.musicVol} onChange={(e) => setVol(+e.target.value)} aria-label="ระดับเสียงเพลง" className="h-2 min-w-0 flex-1 accent-[#E8799F]" />
              </div>
            )}
        </motion.section>

        <motion.button aria-label={open ? 'ย่อเครื่องเล่นเพลง' : 'เปิดเครื่องเล่นเพลง: Sure Thing — Miguel'} aria-expanded={open} whileTap={{ scale: 0.9 }}
          onClick={() => { if (closeT.current) clearTimeout(closeT.current); setOpen((o) => !o) }}
          className="relative grid h-12 w-12 place-items-center rounded-full border-[3px] border-white shadow-[0_4px_12px_rgba(90,40,80,.45),0_0_16px_rgba(255,160,195,.8)]"
          style={{ background: 'repeating-radial-gradient(circle, #3a2a3f 0 2px, #54405a 2px 4px)' }}>
          <motion.span className="grid h-full w-full place-items-center rounded-full" animate={playing ? { rotate: 360 } : { rotate: 0 }} transition={playing ? { repeat: Infinity, duration: 4, ease: 'linear' } : { duration: 0.4 }}>
            <span className="grid h-5 w-5 place-items-center rounded-full bg-pink text-[9px] text-white">♥</span>
          </motion.span>
          {status === 'blocked' && <span className="absolute -right-1 -top-1 h-3.5 w-3.5 animate-ping rounded-full bg-pinkd" />}
          {playing && ['♪', '♥', '♫'].map((n, i) => (
            <motion.span key={n} className="pointer-events-none absolute text-sm font-bold text-white drop-shadow-[0_1px_2px_rgba(150,40,90,.9)]" initial={{ opacity: 0 }}
              animate={{ opacity: [0, 1, 0], y: [-6, -40], x: [(i - 1) * 8, (i - 1) * 22] }} transition={{ repeat: Infinity, duration: 2.4, delay: i * 0.8 }}>{n}</motion.span>
          ))}
        </motion.button>
      </div>
    </Ctx.Provider>
  )
}
