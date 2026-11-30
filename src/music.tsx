import { AnimatePresence, motion } from 'framer-motion'
import { ChevronDown, ExternalLink, Pause, Play, Repeat, SkipBack, SkipForward, Volume2, VolumeX } from 'lucide-react'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useGame } from './state'
import { STK, Sticker } from './ui'

/**
 * OUR LOVE SOUNDTRACK — a Miguel playlist played through the official YouTube IFrame Player API.
 * One persistent player lives at the app root, so the music never restarts when scenes change.
 * Audio is only ever streamed by YouTube's own embedded player (nothing is extracted or downloaded).
 */
export const TRACKS = [
  { id: 'q4GJVOMjCC4', title: 'Sure Thing', artist: 'Miguel' },
  { id: '8dM5QYdTo08', title: 'Adorn', artist: 'Miguel' },
  { id: 'n7PVhQPaFNY', title: 'All I Want Is You', artist: 'Miguel ft. J. Cole' },
  { id: '9Z55sZ2oVY4', title: 'Coffee', artist: 'Miguel' },
]
const IDS = TRACKS.map((t) => t.id)
const watchUrl = (id: string) => `https://www.youtube.com/watch?v=${id}`
const CUTE = ['หนูเลือกเพลงพวกนี้ให้บาสโดยเฉพาะเลยนะ', 'ฟังเพลงไป เล่นเกมไป คิดถึงหนูไปด้วยนะคะ', 'เพลงเปลี่ยนได้ แต่หนูยังชอบบาสคนเดิมนะ ♡']
type Status = 'loading' | 'ready' | 'playing' | 'paused' | 'blocked' | 'error'

type YTPlayer = {
  playVideo(): void; pauseVideo(): void; nextVideo(): void; previousVideo(): void; playVideoAt(i: number): void
  cuePlaylist(o: { playlist: string[]; index?: number }): void; loadPlaylist(o: { playlist: string[]; index?: number }): void
  setLoop(b: boolean): void; getPlaylistIndex(): number; getPlaylist(): string[] | null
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
  const [idx, setIdx] = useState(0)
  const [repeat, setRepeat] = useState(true)
  const [cute, setCute] = useState(0)
  const host = useRef<HTMLDivElement>(null)
  const player = useRef<YTPlayer | null>(null)
  const created = useRef(false)
  const want = useRef(false)
  const pref = useRef(save)
  pref.current = save
  const fade = useRef<number | null>(null)
  const duckRef = useRef(1)
  const checkT = useRef<number | null>(null)
  const closeT = useRef<number | null>(null)
  const errs = useRef(0)

  useEffect(() => { const t = setInterval(() => setCute((c) => (c + 1) % CUTE.length), 6000); return () => clearInterval(t) }, [])

  // if playback has not actually begun shortly after we asked for it, the browser blocked it
  const verify = useCallback(() => {
    if (checkT.current) clearTimeout(checkT.current)
    checkT.current = window.setTimeout(() => {
      const s = player.current?.getPlayerState?.()
      if (want.current && s !== 1 && s !== 3) setStatus((cur) => (cur === 'error' ? cur : 'blocked'))
    }, 3500)
  }, [])
  const syncIndex = () => { try { const i = player.current?.getPlaylistIndex(); if (typeof i === 'number' && i >= 0) setIdx(i) } catch { /* not ready */ } }

  useEffect(() => {
    if (created.current) return
    created.current = true
    const w = window as YTWindow
    const create = () => {
      if (!host.current || !w.YT) return
      const el = document.createElement('div')
      host.current.appendChild(el)
      player.current = new w.YT.Player(el, {
        width: '100%', height: '100%',
        playerVars: { playsinline: 1, rel: 0, origin: window.location.origin },
        events: {
          onReady: () => {
            const p = player.current!
            p.cuePlaylist({ playlist: IDS, index: 0 })
            p.setVolume(pref.current.musicVol)
            if (pref.current.musicMuted) p.mute()
            setStatus('ready')
            if (want.current) { p.loadPlaylist({ playlist: IDS, index: 0 }); verify() }
          },
          onStateChange: (e: { data: number }) => {
            syncIndex()
            if (e.data === 1) { errs.current = 0; setStatus('playing'); try { player.current?.setLoop(repeatRef.current) } catch { /* */ } }
            else if (e.data === 2) setStatus('paused')
            else if (e.data === 5 && want.current) { player.current?.playVideo() }
          },
          // an unavailable / non-embeddable video: skip to the next song; give up only if every song fails
          onError: () => {
            errs.current++
            if (errs.current >= TRACKS.length) { setStatus('error'); return }
            try { player.current?.nextVideo() } catch { setStatus('error') }
          },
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

  const repeatRef = useRef(repeat)
  repeatRef.current = repeat

  const play = useCallback(() => {
    want.current = true
    set({ music: true })
    const p = player.current
    if (!p?.playVideo) return
    // first play: load the whole playlist (starting with Sure Thing) and loop it forever
    if (!p.getPlaylist?.()?.length) p.loadPlaylist({ playlist: IDS, index: 0 })
    else p.playVideo()
    try { p.setLoop(repeatRef.current) } catch { /* */ }
    verify()
  }, [set, verify])

  /** Called from the start button tap (a real user gesture, which mobile browsers require). */
  const start = useCallback(() => {
    setStarted(true)
    if (!pref.current.music) return // respect a previous "music off" choice
    if (status === 'playing') return // already playing: never restart the song
    setOpen(true)
    play()
    if (closeT.current) clearTimeout(closeT.current)
    closeT.current = window.setTimeout(() => setOpen(false), 8000)
  }, [play, status])

  const toggle = useCallback(() => {
    if (closeT.current) clearTimeout(closeT.current)
    if (status === 'playing') { want.current = false; set({ music: false }); player.current?.pauseVideo() } else play()
  }, [status, play, set])

  const pick = (i: number) => {
    want.current = true; set({ music: true }); setIdx(i)
    const p = player.current
    if (!p) return
    if (!p.getPlaylist?.()?.length) p.loadPlaylist({ playlist: IDS, index: i }); else p.playVideoAt(i)
    verify()
  }
  const skip = (dir: 1 | -1) => {
    const p = player.current
    if (!p) return
    if (!p.getPlaylist?.()?.length) { pick(dir === 1 ? 1 : TRACKS.length - 1); return }
    want.current = true
    // wrap around by hand so prev/next always move even at the ends of the list
    const i = (idx + dir + TRACKS.length) % TRACKS.length
    p.playVideoAt(i); setIdx(i)
  }
  const toggleRepeat = () => { const r = !repeat; setRepeat(r); try { player.current?.setLoop(r) } catch { /* */ } }

  /** Smoothly move the volume to (saved volume × factor). No-op where the platform controls volume (iOS). */
  const duck = useCallback((factor: number, ms = 1800) => {
    if (fade.current) clearInterval(fade.current)
    const target = Math.max(0, Math.min(100, pref.current.musicVol * factor))
    let cur = Math.min(100, pref.current.musicVol * duckRef.current)
    duckRef.current = factor
    const n = Math.max(1, Math.round(ms / 100)), d = (target - cur) / n
    let i = 0
    fade.current = window.setInterval(() => {
      cur += d
      try { player.current?.setVolume(Math.round(cur)) } catch { /* not ready */ }
      if (++i >= n && fade.current) { clearInterval(fade.current); fade.current = null }
    }, 100)
  }, [])

  const setVol = (v: number) => { set({ musicVol: v, musicMuted: false }); try { player.current?.unMute(); player.current?.setVolume(Math.round(Math.min(100, v * duckRef.current))) } catch { /* not ready */ } }
  const toggleMute = () => { const m = !save.musicMuted; set({ musicMuted: m }); try { if (m) player.current?.mute(); else player.current?.unMute() } catch { /* not ready */ } }

  const value = useMemo(() => ({ status, start, toggle, duck }), [status, start, toggle, duck])
  const playing = status === 'playing'
  const track = TRACKS[idx] ?? TRACKS[0]
  const message = status === 'error' ? 'ฝังเพลงไม่ได้ในตอนนี้ เล่นเกมต่อแบบเงียบ ๆ ได้เลยนะ'
    : status === 'blocked' ? 'เบราว์เซอร์ยังไม่ยอมให้เล่นเพลงเอง แตะปุ่มด้านล่างหน่อยนะ'
      : playing ? CUTE[cute]
        : status === 'paused' ? 'พักเพลงได้ แต่ห้ามลืมคิดถึงหนูนะ' : 'กด ▶ เพื่อเปิดเพลงรักของเรา'

  return (
    <Ctx.Provider value={value}>
      {children}
      <div className="music-dock pointer-events-none fixed bottom-[max(.6rem,env(safe-area-inset-bottom))] left-2 z-[80] flex flex-col items-start gap-2" style={{ visibility: started ? 'visible' : 'hidden' }}>
        {/* The panel (and the YouTube iframe inside it) stays mounted for the whole session. */}
        <motion.section aria-label="เครื่องเล่นเพลง" aria-hidden={!open}
          className="glass scroll-y max-h-[calc(100dvh-5.5rem)] w-[min(300px,calc(100vw-1rem))] origin-bottom-left p-3"
          initial={false} animate={open ? { opacity: 1, scale: 1, y: 0 } : { opacity: 0, scale: 0.5, y: 30 }}
          transition={{ type: 'spring', stiffness: 260, damping: 22 }} style={{ pointerEvents: open ? 'auto' : 'none', visibility: open ? 'visible' : 'hidden' }}>
          <div className="mb-2 flex items-start gap-2">
            <div className="relative flex-none">
              <Sticker {...STK.catMusic} size={42} />
              <Sticker {...STK.husky} size={30} className="absolute -bottom-1 -right-3" />
            </div>
            <div className="min-w-0 flex-1 pl-2">
              <div className="title-font truncate text-[15px] font-bold text-rose">เพลงรักของเราสองตัว ♡</div>
              <div className="text-[10.5px] italic leading-tight opacity-80">Every love song reminds me of you, Bas.</div>
            </div>
            <button className="icon-btn !h-7 !w-7" aria-label="ย่อเครื่องเล่นเพลง" onClick={() => setOpen(false)}><ChevronDown size={16} /></button>
          </div>

          <div className="relative aspect-video w-full overflow-hidden rounded-2xl border-2 border-white bg-black/80">
            <div ref={host} className="absolute inset-0 [&>iframe]:h-full [&>iframe]:w-full" />
            {status === 'error' && <div className="absolute inset-0 grid place-items-center p-2 text-center text-[11px] text-white">เล่นแบบฝังไม่ได้ 🥲</div>}
          </div>

          <div className="mt-2 flex items-center gap-2">
            <motion.div className="grid h-9 w-9 flex-none place-items-center rounded-full" style={{ background: 'repeating-radial-gradient(circle, #F79BB9 0 2px, #E8799F 2px 4px)' }}
              animate={playing ? { rotate: 360 } : { rotate: 0 }} transition={playing ? { repeat: Infinity, duration: 4, ease: 'linear' } : { duration: 0.4 }}>
              <span className="h-2.5 w-2.5 rounded-full bg-white" />
            </motion.div>
            <div className="min-w-0 flex-1">
              <AnimatePresence mode="wait">
                <motion.div key={track.id} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }}>
                  <div className="truncate text-sm font-bold">{track.title}</div>
                  <div className="truncate text-[11px] opacity-75">{track.artist}</div>
                </motion.div>
              </AnimatePresence>
            </div>
            {playing && <div className="flex h-5 items-end gap-[2px]" aria-hidden>{[0, 1, 2, 3].map((i) => <motion.span key={i} className="w-[3px] rounded bg-pinkd" animate={{ height: ['30%', '100%', '45%', '80%', '30%'] }} transition={{ repeat: Infinity, duration: 1.1, delay: i * 0.15 }} />)}</div>}
          </div>

          <AnimatePresence mode="wait">
            <motion.div key={message} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="my-1.5 rounded-xl bg-white/70 px-2 py-1 text-center text-[11px] font-semibold" aria-live="polite">{message}</motion.div>
          </AnimatePresence>
          {status === 'blocked' && <button className="btn mb-1.5 w-full !px-2 !py-1.5 text-xs" onClick={play}>แตะเพื่อเปิดเพลงรักของเรา ♡</button>}

          {status === 'error'
            ? <a className="btn btn-soft flex w-full items-center justify-center gap-1 !px-2 !py-1.5 text-xs" href={watchUrl(track.id)} target="_blank" rel="noreferrer"><ExternalLink size={13} /> เปิดเพลงใน YouTube ทางการ</a>
            : <>
              <div className="flex items-center justify-center gap-1.5">
                <button className="icon-btn !h-8 !w-8" aria-label="เพลงก่อนหน้า" onClick={() => skip(-1)}><SkipBack size={15} /></button>
                <button className="icon-btn !h-10 !w-10 !bg-pink !text-white" aria-label={playing ? 'หยุดเพลงชั่วคราว' : 'เล่นเพลง'} onClick={toggle} disabled={status === 'loading'}>{playing ? <Pause size={18} /> : <Play size={18} />}</button>
                <button className="icon-btn !h-8 !w-8" aria-label="เพลงถัดไป" onClick={() => skip(1)}><SkipForward size={15} /></button>
                <button className={`icon-btn !h-8 !w-8 ${repeat ? '!bg-[#FFE1EA] !text-rose' : 'opacity-60'}`} aria-label={repeat ? 'วนเพลย์ลิสต์: เปิด' : 'วนเพลย์ลิสต์: ปิด'} aria-pressed={repeat} onClick={toggleRepeat}><Repeat size={15} /></button>
                <button className="icon-btn !h-8 !w-8" aria-label={save.musicMuted ? 'เปิดเสียงเพลง' : 'ปิดเสียงเพลง'} onClick={toggleMute}>{save.musicMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}</button>
              </div>
              <input type="range" min={0} max={100} value={save.musicMuted ? 0 : save.musicVol} onChange={(e) => setVol(+e.target.value)} aria-label="ระดับเสียงเพลง" className="mt-2 h-2 w-full accent-[#E8799F]" />
              <ol className="mt-2 space-y-1" aria-label="เพลย์ลิสต์">
                {TRACKS.map((t, i) => (
                  <li key={t.id}>
                    <button onClick={() => pick(i)} aria-current={i === idx} className={`flex w-full items-center gap-2 rounded-xl border-2 border-white px-2 py-1 text-left text-[12px] ${i === idx ? 'bg-[#FFE1EA] font-bold' : 'bg-white/60'}`}>
                      <span className="w-4 text-center text-rose">{i === idx && playing ? '♪' : i + 1}</span>
                      <span className="min-w-0 flex-1 truncate">{t.title} <span className="font-normal opacity-60">— {t.artist}</span></span>
                    </button>
                  </li>
                ))}
              </ol>
            </>}
        </motion.section>

        <motion.button aria-label={open ? 'ย่อเครื่องเล่นเพลง' : `เปิดเครื่องเล่นเพลง: ${track.title} — ${track.artist}`} aria-expanded={open} whileTap={{ scale: 0.9 }}
          onClick={() => { if (closeT.current) clearTimeout(closeT.current); setOpen((o) => !o) }}
          className="pointer-events-auto relative grid h-12 w-12 place-items-center rounded-full border-[3px] border-white shadow-[0_4px_12px_rgba(90,40,80,.45),0_0_16px_rgba(255,160,195,.8)]"
          style={{ background: 'repeating-radial-gradient(circle, #F79BB9 0 2px, #E8799F 2px 4px)' }}>
          <motion.span className="grid h-full w-full place-items-center rounded-full" animate={playing ? { rotate: 360 } : { rotate: 0 }} transition={playing ? { repeat: Infinity, duration: 4, ease: 'linear' } : { duration: 0.4 }}>
            <span className="grid h-5 w-5 place-items-center rounded-full bg-white text-[9px] text-pinkd">♥</span>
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
