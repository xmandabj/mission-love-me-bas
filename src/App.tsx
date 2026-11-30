import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { useEffect } from 'react'
import { CatchGame, Handbook, PlayRoom } from './extras'
import { FxLayer, fx } from './fx'
import { MusicProvider } from './music'
import { Level1, Level2, Level3, Level4 } from './levels'
import { Letter, Level5, Level6, Level7, Level8 } from './levels2'
import { Prologue } from './prologue'
import { Intro, Loading, MapScreen, Title } from './screens'
import { GameProvider, reducedMotion, useGame } from './state'
import { ToastHost } from './ui'

const LEVELS = [Level1, Level2, Level3, Level4, Level5, Level6, Level7, Level8]

function Router() {
  const { screen, save } = useGame()
  const key = screen.name === 'level' ? `level-${screen.n}` : screen.name
  let view
  switch (screen.name) {
    case 'loading': view = <Loading />; break
    case 'title': view = <Title />; break
    case 'prologue': view = <Prologue />; break
    case 'intro': view = <Intro />; break
    case 'map': view = <MapScreen />; break
    case 'level': {
      // guard against opening a locked level
      const unlocked = screen.n === 1 || save.done.includes(screen.n - 1) || save.done.includes(screen.n)
      const L = LEVELS[screen.n - 1]
      view = unlocked && L ? <L /> : <MapScreen />
      break
    }
    case 'letter': view = <Letter />; break
    case 'play': view = <PlayRoom />; break
    case 'catch': view = <CatchGame />; break
    case 'handbook': view = <Handbook />; break
  }
  // gentle cherry blossoms drift over every story scene
  useEffect(() => {
    const on = ['title', 'intro', 'map', 'level', 'play', 'handbook'].includes(screen.name) && !reducedMotion()
    fx.petals(on)
  }, [screen.name])
  return (
    <AnimatePresence mode="wait">
      <motion.div key={key} className="absolute inset-0" initial={{ opacity: 0, scale: 1.03, filter: 'blur(8px)' }} animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }} exit={{ opacity: 0, scale: 0.98, filter: 'blur(8px)' }} transition={{ duration: 0.45 }}>
        {view}
      </motion.div>
    </AnimatePresence>
  )
}

export default function App() {
  // parallax: expose pointer position as CSS variables (--px / --py in -1..1)
  useEffect(() => {
    if (reducedMotion()) return
    const root = document.documentElement
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      root.style.setProperty('--px', ((e.clientX / window.innerWidth) * 2 - 1).toFixed(3))
      root.style.setProperty('--py', ((e.clientY / window.innerHeight) * 2 - 1).toFixed(3))
    }
    window.addEventListener('pointermove', move, { passive: true })
    return () => window.removeEventListener('pointermove', move)
  }, [])
  return (
    <MotionConfig reducedMotion="user">
      <GameProvider>
        <MusicProvider>
          <main className="fixed inset-0 overflow-hidden">
            <Router />
          </main>
        </MusicProvider>
        <FxLayer />
        <ToastHost />
      </GameProvider>
    </MotionConfig>
  )
}
