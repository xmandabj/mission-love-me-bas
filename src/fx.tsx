import { useEffect, useRef } from 'react'
import { reducedMotion } from './state'

type Kind = 'heart' | 'star' | 'petal' | 'confetti' | 'spark' | 'drop'
type P = { k: Kind; x: number; y: number; vx: number; vy: number; g: number; r: number; rot: number; vr: number; life: number; max: number; c: string }

const parts: P[] = []
let canvas: HTMLCanvasElement | null = null
let raf = 0
let petalsOn = false
let petalTick = 0
const PINKS = ['#F5ADC4', '#E8799F', '#FF8FB1', '#FFC6A8', '#DCCCF4', '#fff']
const CONF = ['#F5ADC4', '#FFC6A8', '#B9D9F5', '#DCCCF4', '#FFE08A', '#E8799F', '#BFE8CF']
const rnd = (a: number, b: number) => a + Math.random() * (b - a)
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)]
const scale = () => (reducedMotion() ? 0.2 : 1)

function heartPath(c: CanvasRenderingContext2D, s: number) {
  c.beginPath()
  c.moveTo(0, s * 0.35)
  c.bezierCurveTo(-s * 1.2, -s * 0.5, -s * 0.5, -s * 1.2, 0, -s * 0.45)
  c.bezierCurveTo(s * 0.5, -s * 1.2, s * 1.2, -s * 0.5, 0, s * 0.35)
  c.closePath()
}
function starPath(c: CanvasRenderingContext2D, s: number) {
  c.beginPath()
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI / 5) * i - Math.PI / 2
    const r = i % 2 ? s * 0.45 : s
    c.lineTo(Math.cos(a) * r, Math.sin(a) * r)
  }
  c.closePath()
}

function loop() {
  raf = 0
  if (!canvas) return
  const c = canvas.getContext('2d')!
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  const w = window.innerWidth, h = window.innerHeight
  if (canvas.width !== w * dpr || canvas.height !== h * dpr) { canvas.width = w * dpr; canvas.height = h * dpr }
  c.setTransform(dpr, 0, 0, dpr, 0, 0)
  c.clearRect(0, 0, w, h)
  if (petalsOn && ++petalTick % 16 === 0 && parts.length < 160) {
    parts.push({ k: 'petal', x: rnd(-40, w), y: -20, vx: rnd(0.3, 1.4), vy: rnd(0.8, 1.8), g: 0, r: rnd(5, 9), rot: rnd(0, 6), vr: rnd(-0.05, 0.05), life: 0, max: 700, c: pick(['#F9C5D5', '#F5ADC4', '#FFE1EA']) })
  }
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i]
    p.life++
    p.vy += p.g
    p.x += p.vx + (p.k === 'petal' ? Math.sin(p.life / 22) * 0.6 : 0)
    p.y += p.vy
    p.rot += p.vr
    if (p.life > p.max || p.y > h + 40) { parts.splice(i, 1); continue }
    const a = Math.min(1, (p.max - p.life) / 25)
    c.save()
    c.globalAlpha = a
    c.translate(p.x, p.y)
    c.rotate(p.rot)
    c.fillStyle = p.c
    if (p.k === 'heart') { heartPath(c, p.r); c.fill() }
    else if (p.k === 'star') { starPath(c, p.r); c.fill() }
    else if (p.k === 'petal') { c.beginPath(); c.ellipse(0, 0, p.r, p.r * 0.55, 0, 0, Math.PI * 2); c.fill() }
    else if (p.k === 'confetti') { c.fillRect(-p.r, -p.r * 0.4, p.r * 2, p.r * 0.8 * Math.cos(p.life / 6)) }
    else if (p.k === 'drop') { c.beginPath(); c.ellipse(0, 0, p.r * 0.6, p.r, 0, 0, Math.PI * 2); c.fill() }
    else { c.beginPath(); c.arc(0, 0, p.r, 0, Math.PI * 2); c.fill() }
    c.restore()
  }
  if (parts.length || petalsOn) raf = requestAnimationFrame(loop)
}
const kick = () => { if (!raf) raf = requestAnimationFrame(loop) }

export const fx = {
  burst(x: number, y: number, k: Kind = 'heart', n = 14, colors = PINKS) {
    n = Math.ceil(n * scale())
    for (let i = 0; i < n; i++) {
      const a = rnd(0, Math.PI * 2), s = rnd(1.5, 6)
      parts.push({ k, x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 2, g: 0.12, r: rnd(4, 10), rot: rnd(-0.5, 0.5), vr: rnd(-0.08, 0.08), life: 0, max: rnd(45, 85), c: pick(colors) })
    }
    kick()
  },
  at(el: Element | null, k: Kind = 'heart', n = 14) {
    if (!el) return
    const r = el.getBoundingClientRect()
    fx.burst(r.left + r.width / 2, r.top + r.height / 2, k, n)
  },
  rise(x: number, y: number, n = 6) {
    n = Math.ceil(n * scale())
    for (let i = 0; i < n; i++) parts.push({ k: 'heart', x: x + rnd(-30, 30), y: y + rnd(-10, 10), vx: rnd(-0.4, 0.4), vy: rnd(-2.2, -1), g: -0.005, r: rnd(5, 10), rot: rnd(-0.3, 0.3), vr: 0, life: 0, max: rnd(50, 90), c: pick(PINKS) })
    kick()
  },
  trail(x: number, y: number) {
    if (reducedMotion() || parts.length > 160) return
    parts.push({ k: 'heart', x, y: y + 14, vx: rnd(-0.3, 0.3), vy: rnd(-0.9, -0.3), g: 0, r: rnd(3, 5.5), rot: rnd(-0.4, 0.4), vr: 0, life: 0, max: 38, c: pick(['#F5ADC4', '#FF9EBB', '#FFC6A8']) })
    kick()
  },
  drops(x: number, y: number) {
    for (let i = 0; i < Math.ceil(8 * scale()); i++) parts.push({ k: 'drop', x: x + rnd(-14, 14), y, vx: rnd(-0.5, 0.5), vy: rnd(1, 3), g: 0.15, r: rnd(3, 5), rot: 0, vr: 0, life: 0, max: 40, c: '#8FCBF5' })
    kick()
  },
  confetti(n = 160) {
    const w = window.innerWidth, h = window.innerHeight
    n = Math.ceil(n * scale())
    for (let i = 0; i < n; i++) {
      const left = i % 2 === 0
      parts.push({ k: i % 3 === 0 ? 'heart' : 'confetti', x: left ? -10 : w + 10, y: h * rnd(0.5, 0.9), vx: (left ? 1 : -1) * rnd(3, 13), vy: rnd(-17, -6), g: 0.25, r: rnd(5, 10), rot: rnd(0, 6), vr: rnd(-0.2, 0.2), life: 0, max: rnd(120, 200), c: pick(CONF) })
    }
    kick()
  },
  firework(x?: number, y?: number) {
    const w = window.innerWidth, h = window.innerHeight
    const cx = x ?? rnd(w * 0.15, w * 0.85), cy = y ?? rnd(h * 0.12, h * 0.45)
    const col = pick(CONF)
    const n = Math.ceil(46 * scale())
    for (let i = 0; i < n; i++) {
      const a = (Math.PI * 2 * i) / n, s = rnd(3, 6.5)
      parts.push({ k: i % 4 === 0 ? 'star' : 'spark', x: cx, y: cy, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: 0.05, r: rnd(2, 4.5), rot: 0, vr: 0.1, life: 0, max: rnd(50, 80), c: i % 5 === 0 ? '#fff' : col })
    }
    kick()
  },
  /** Firework whose sparks fly out in the shape of a heart. */
  heartFirework(x?: number, y?: number) {
    const w = window.innerWidth, h = window.innerHeight
    const cx = x ?? rnd(w * 0.2, w * 0.8), cy = y ?? rnd(h * 0.15, h * 0.45)
    const n = Math.ceil(54 * scale()), sp = rnd(0.2, 0.3)
    for (let i = 0; i < n; i++) {
      const t = (Math.PI * 2 * i) / n
      const hx = 16 * Math.sin(t) ** 3, hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))
      parts.push({ k: i % 3 === 0 ? 'heart' : 'spark', x: cx, y: cy, vx: hx * sp, vy: hy * sp, g: 0.012, r: rnd(2.5, 5), rot: 0, vr: 0, life: 0, max: rnd(60, 85), c: pick(['#FF8FB1', '#F5ADC4', '#fff', '#FFC6A8']) })
    }
    kick()
  },
  petals(on: boolean) { petalsOn = on; if (on) kick() },
  clear() { parts.length = 0; petalsOn = false },
}

export function FxLayer() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    canvas = ref.current
    let last = 0
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      const now = performance.now()
      if (now - last < 55) return
      last = now
      fx.trail(e.clientX, e.clientY)
    }
    window.addEventListener('pointermove', move, { passive: true })
    return () => { window.removeEventListener('pointermove', move); canvas = null; cancelAnimationFrame(raf); raf = 0 }
  }, [])
  return <canvas ref={ref} className="pointer-events-none fixed inset-0 z-[90] h-full w-full" aria-hidden />
}
