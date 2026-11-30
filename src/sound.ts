// Original soft sound effects + generative lullaby, all synthesised with WebAudio (no audio files).
let ctx: AudioContext | null = null
let master: GainNode | null = null
let enabled = true
let musicTimer: number | null = null
let musicGain: GainNode | null = null
let step = 0
let nextTime = 0
let musicMood: 'cozy' | 'night' = 'cozy'

function ac(): AudioContext | null {
  if (!enabled) return null
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AC) return null
    ctx = new AC()
    master = ctx.createGain()
    master.gain.value = 0.9
    master.connect(ctx.destination)
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

export function setSoundEnabled(on: boolean) {
  enabled = on
  if (!on) stopMusic()
  if (master && ctx) master.gain.setTargetAtTime(on ? 0.9 : 0, ctx.currentTime, 0.05)
}

type ToneOpt = { type?: OscillatorType; vol?: number; slide?: number; delay?: number; out?: AudioNode }
function tone(freq: number, dur: number, o: ToneOpt = {}) {
  const c = ac()
  if (!c || !master) return
  const t0 = c.currentTime + (o.delay ?? 0)
  const osc = c.createOscillator()
  const g = c.createGain()
  osc.type = o.type ?? 'sine'
  osc.frequency.setValueAtTime(freq, t0)
  if (o.slide) osc.frequency.exponentialRampToValueAtTime(o.slide, t0 + dur)
  const v = o.vol ?? 0.12
  g.gain.setValueAtTime(0.0001, t0)
  g.gain.exponentialRampToValueAtTime(v, t0 + 0.015)
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  osc.connect(g)
  g.connect(o.out ?? master)
  osc.start(t0)
  osc.stop(t0 + dur + 0.05)
}

export const sfx = {
  pop: () => tone(520, 0.12, { slide: 880, vol: 0.1 }),
  tick: () => tone(900, 0.04, { type: 'triangle', vol: 0.05 }),
  type: () => tone(640 + Math.random() * 120, 0.03, { type: 'triangle', vol: 0.025 }),
  good: () => { tone(660, 0.18, { vol: 0.1 }); tone(880, 0.25, { vol: 0.1, delay: 0.1 }) },
  soft: () => { tone(392, 0.22, { vol: 0.08 }); tone(330, 0.3, { vol: 0.07, delay: 0.14 }) },
  sparkle: () => [1320, 1760, 2090, 2640].forEach((f, i) => tone(f, 0.25, { vol: 0.04, delay: i * 0.06 })),
  win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.4, { type: 'triangle', vol: 0.1, delay: i * 0.11 })),
  meow: () => { tone(700, 0.16, { type: 'triangle', slide: 1050, vol: 0.09 }); tone(1050, 0.3, { type: 'triangle', slide: 620, vol: 0.09, delay: 0.15 }) },
  purr: () => { for (let i = 0; i < 6; i++) tone(70 + (i % 2) * 8, 0.07, { type: 'sawtooth', vol: 0.035, delay: i * 0.07 }) },
  woof: () => { tone(260, 0.1, { type: 'square', slide: 150, vol: 0.05 }); tone(240, 0.12, { type: 'square', slide: 130, vol: 0.05, delay: 0.16 }) },
  whoosh: () => tone(300, 0.25, { slide: 900, vol: 0.05, type: 'triangle' }),
  kiss: () => { tone(1400, 0.07, { slide: 700, vol: 0.08 }); tone(900, 0.1, { slide: 1500, vol: 0.06, delay: 0.08 }) },
  boom: () => { tone(180, 0.5, { slide: 50, vol: 0.14, type: 'triangle' }); sfx.sparkle() },
}

// --- gentle generative music: slow arpeggios with a soft piano-like envelope ---
const CHORDS: Record<'cozy' | 'night', number[][]> = {
  cozy: [[261.6, 329.6, 392, 493.9], [220, 261.6, 329.6, 392], [174.6, 261.6, 329.6, 440], [196, 293.7, 392, 493.9]],
  night: [[220, 261.6, 329.6, 493.9], [174.6, 220, 329.6, 440], [261.6, 329.6, 392, 523.3], [196, 246.9, 293.7, 440]],
}
const PATTERN = [0, 2, 1, 3, 2, 1, 3, 2]

function pianoNote(freq: number, t: number, vol: number) {
  if (!ctx || !musicGain) return
  for (const [mult, v, type] of [[1, vol, 'triangle'], [2, vol * 0.25, 'sine']] as const) {
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = type
    o.frequency.value = freq * mult
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(v, t + 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 2.2)
    o.connect(g); g.connect(musicGain)
    o.start(t); o.stop(t + 2.3)
  }
}

export function startMusic(mood: 'cozy' | 'night' = 'cozy') {
  musicMood = mood
  const c = ac()
  if (!c || !master || musicTimer !== null) return
  musicGain = c.createGain()
  musicGain.gain.value = 0.5
  musicGain.connect(master)
  nextTime = c.currentTime + 0.1
  step = 0
  const beat = 0.42
  musicTimer = window.setInterval(() => {
    if (!ctx) return
    while (nextTime < ctx.currentTime + 0.6) {
      const bar = Math.floor(step / 8) % 4
      const chord = CHORDS[musicMood][bar]
      const i = step % 8
      pianoNote(chord[PATTERN[i]] * (i === 4 ? 2 : 1), nextTime, 0.045)
      if (i === 0) pianoNote(chord[0] / 2, nextTime, 0.05)
      nextTime += beat * (musicMood === 'night' ? 1.25 : 1)
      step++
    }
  }, 200)
}

export function stopMusic() {
  if (musicTimer !== null) { clearInterval(musicTimer); musicTimer = null }
  if (musicGain && ctx) {
    const g = musicGain
    g.gain.setTargetAtTime(0, ctx.currentTime, 0.2)
    setTimeout(() => g.disconnect(), 1200)
    musicGain = null
  }
}
export const setMusicMood = (m: 'cozy' | 'night') => { musicMood = m }
