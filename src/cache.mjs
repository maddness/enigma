import { V, tau, clamp, smooth, mix } from './shapes.mjs'
import { letter, N } from './cipher.mjs'
import { contactTimes } from './rotors.mjs'
import closed from '../textures/level0.webp'
import top from '../textures/level1.webp'
import opened from '../textures/level2.webp'
import rotors from '../textures/level3.webp'
import path from '../textures/level4.webp'
import topBare from '../textures/bare1.webp'
import openedBare from '../textures/bare2.webp'
import pathBare from '../textures/bare4.webp'
import movieURL from '../textures/opening.webm'

const colors = ['#68fffb', '#ffd168']
const cores = ['#dbfffe', '#fff2ab']

// The offline atlas is rendered with this very same Three scene, camera and
// light rig. It saves software GL from tracing the whole desk every frame.
// All projections, lettering, key travel and current are still evaluated live.
export async function makeCache(layer, wire, wheels, machine) {
  const sources = [closed, top, opened, rotors, path, topBare, openedBare, pathBare]
  const atlas = await Promise.all(
    sources.map(async (src) => {
      const pic = new Image()
      pic.src = src
      await pic.decode()
      return pic
    }),
  )
  const ctx = layer.getContext('2d', { alpha: false })
  const video = document.createElement('video')
  video.preload = 'auto'
  video.muted = true
  video.playsInline = true
  video.src = movieURL
  let opening = false
  function startFilm(rate) {
    if (!video.canPlayType('video/webm; codecs="vp9"') || video.error) return
    video.currentTime = 0
    video.playbackRate = rate
    video
      .play()
      .then(() => {
        opening = true
      })
      .catch(() => {
        opening = false
      })
  }
  function stopFilm() {
    video.pause()
    opening = false
  }
  function drawBackground(pic, cx, cy, ratio, rotation, alpha = 1) {
    const w = pic.videoWidth || pic.naturalWidth
    const h = pic.videoHeight || pic.naturalHeight
    const worldH = 15.6 * ratio,
      worldW = (worldH * w) / h
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(rotation)
    ctx.globalAlpha = alpha
    ctx.drawImage(pic, -worldW * 0.5, -worldH * 0.5, worldW, worldH)
    // Blend the edges of the offscreen render into the desk in portrait mode.
    for (const k of [-1, 1]) {
      const fill = ctx.createLinearGradient(0, k * worldH * 0.358, 0, k * worldH * 0.5)
      fill.addColorStop(0, 'rgba(10,9,9,0)')
      fill.addColorStop(1, '#0a0909')
      ctx.fillStyle = fill
      ctx.fillRect(-worldW / 2, k < 0 ? -worldH / 2 : worldH * 0.358, worldW, worldH * 0.142 + 1)
      const sides = ctx.createLinearGradient(k * worldW * 0.405, 0, k * worldW * 0.5, 0)
      sides.addColorStop(0, 'rgba(10,9,9,0)')
      sides.addColorStop(1, '#0a0909')
      ctx.fillStyle = sides
      ctx.fillRect(k < 0 ? -worldW / 2 : worldW * 0.405, -worldH / 2, worldW * 0.095 + 1, worldH)
    }
    ctx.restore()
  }
  function localFrame(p, dx, dy) {
    ctx.save()
    ctx.transform(dx.x - p.x, dx.y - p.y, dy.x - p.x, dy.y - p.y, p.x, p.y)
  }
  function circle(x, y, r, fill) {
    ctx.beginPath()
    ctx.arc(x, y, r, 0, tau)
    ctx.fillStyle = fill
    ctx.fill()
  }
  function mark(f, point, letter, project, progress, isLight = false) {
    if (progress < 0.01) return
    const base = point.clone()
    const size = isLight ? 0.242 : 0.277
    base.y += isLight ? 0.056 : 0.068
    const down = isLight ? 0 : progress * 0.164
    const p = project(base)
    const right = project(base.clone().add(V(size, 0, 0)))
    const front = project(base.clone().add(V(0, 0, size)))
    const center = project(base.clone().add(V(0, -down, 0)))
    ctx.save()
    ctx.globalAlpha = f
    if (!isLight) {
      localFrame(p, right, front)
      circle(0, 0, 0.987, '#151616')
      ctx.restore()
    }
    const a = project(base.clone().add(V(size, -down, 0)))
    const b = project(base.clone().add(V(0, -down, size)))
    localFrame(center, a, b)
    const tone = isLight ? '#ffd146' : '#52fff4'
    ctx.shadowColor = tone
    ctx.shadowBlur = isLight ? 16 : 9
    circle(0, 0, 1.05, tone)
    ctx.shadowBlur = 0
    const grd = ctx.createRadialGradient(-0.2, -0.25, 0, 0, 0, 1)
    grd.addColorStop(0, isLight ? '#fff9a3' : '#12c1cc')
    grd.addColorStop(1, isLight ? '#ffd239' : '#00616d')
    circle(0, 0, 0.98, grd)
    ctx.font = 'bold 1.24px Arial, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = isLight ? '#281000' : '#ffffff'
    ctx.fillText(letter, 0, 0.077, 1.62)
    ctx.restore()
    ctx.restore()
  }
  function windows(s, project) {
    for (let i = 0; i < 3; i++) {
      const n = s.rotations[i],
        x = (i - 1) * 1.263 - 0.135
      const p = V(x, 2.315, -1.873)
      localFrame(
        project(p),
        project(p.clone().add(V(0.23, 0, 0))),
        project(p.clone().add(V(0, 0, 0.256))),
      )
      ctx.beginPath()
      ctx.rect(-1, -1, 2, 2)
      ctx.clip()
      ctx.fillStyle = '#ffefcc'
      ctx.fillRect(-1, -1, 2, 2)
      ctx.font = 'bold 1.48px Arial, sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = '#201a14'
      for (let j = Math.floor(n); j <= Math.floor(n) + 1; j++)
        ctx.fillText(letter(j), 0, 0.085 + (j - n) * 2.1)
      ctx.restore()
    }
  }
  // Letter positions are sampled on a rotating cylinder, not a flat strip.
  function indexes(s, project, camera) {
    const { centers: C, radius: r, flat: f } = wheels.data
    const cameraY = Math.atan2(camera.position.y - C[0].y, camera.position.z - C[0].z)
    const width = r * 0.132 * mix(1.04, 0.845, f)
    for (let i = 0; i < 3; i++) {
      const c = C[i + 1]
      const n = s.rotations[i]
      if (n === 0 && !s.bake) continue
      const loc = (x, a) =>
        project(V(c.x + width * x, c.y - Math.sin(a) * r * 0.981, c.z + Math.cos(a) * r * 0.981))
      const half = tau / (2 * N)
      for (let k = 0; k < N; k++) {
        const a = -0.787 + ((k - n) * tau) / N
        const d = Math.cos(a + cameraY)
        if (d < 0.105) continue
        const pts = [loc(-1, a - half), loc(1, a - half), loc(1, a + half), loc(-1, a + half)]
        const l = Math.round(28 + 43 * d)
        ctx.beginPath()
        pts.forEach((v, j) => (j ? ctx.lineTo(v.x, v.y) : ctx.moveTo(v.x, v.y)))
        ctx.closePath()
        ctx.fillStyle = 'hsl(35 48% ' + l + '%)'
        ctx.fill()
        ctx.strokeStyle = '#7d5f3d'
        ctx.lineWidth = 0.48
        ctx.stroke()
        localFrame(loc(0, a), loc(1, a), loc(0, a + half))
        ctx.font = 'bold 1.43px Georgia, serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillStyle = '#352216'
        ctx.fillText(letter(k), 0, 0.063, 1.65)
        ctx.restore()
      }
    }
  }
  let paths,
    previous = ''
  function signal(s, v) {
    const size = v.screen.h / v.camSize
    const stroke = clamp(size * (s.level === 1 ? 0.061 : 0.092), 1.7, 8)
    const key = [s.level, s.frame.path.join(''), size, v.pose.cx, v.pose.cy, v.pose.roll].join(',')
    if (previous !== key) {
      paths = wire.tracks.map((track) =>
        Array.from({ length: 65 }, (_, i) => v.project(track.point(i / 64))),
      )
      previous = key
    }
    const draw = (pts, progress, color, width) => {
      const n = progress * (pts.length - 1)
      ctx.beginPath()
      ctx.moveTo(pts[0].x, pts[0].y)
      for (let j = 1; j <= n; j++) ctx.lineTo(pts[j].x, pts[j].y)
      if (n < pts.length - 1) {
        const a = pts[Math.floor(n)],
          b = pts[Math.floor(n) + 1]
        ctx.lineTo(mix(a.x, b.x, n % 1), mix(a.y, b.y, n % 1))
      }
      ctx.strokeStyle = color
      ctx.lineWidth = width
      ctx.stroke()
    }
    ctx.save()
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    let particle
    for (let i = 0; i < 9; i++) {
      const fraction = clamp((s.signal - contactTimes[i]) / (contactTimes[i + 1] - contactTimes[i]))
      const side = i < 5 ? 0 : 1,
        color = colors[side]
      const pts = paths[i]
      draw(pts, 1, color + '61', stroke * 0.55)
      if (fraction < 0.001) continue
      ctx.shadowColor = color
      ctx.shadowBlur = stroke * 1.7
      draw(pts, fraction, color + '72', stroke * 1.9)
      draw(pts, fraction, color, stroke * 0.806)
      ctx.shadowBlur = 0
      draw(pts, fraction, cores[side], stroke * 0.37)
      if (i > 0 && s.level < 3) {
        ctx.shadowColor = color
        ctx.shadowBlur = stroke * 1.57
        circle(pts[0].x, pts[0].y, stroke * 1.1, color)
        ctx.shadowBlur = 0
      }
      if (fraction < 1) particle = { point: v.project(wire.tracks[i].point(fraction)), color }
    }
    if (particle) {
      const { point: p, color } = particle
      ctx.shadowColor = color
      ctx.shadowBlur = stroke * 2.4
      circle(p.x, p.y, stroke * 1.68, color)
      circle(p.x, p.y, stroke * 1.15, '#fffced')
    }
    ctx.restore()
  }
  function draw(s, v, camera) {
    const {
      screen: { w, h },
      pose: { cx, cy, roll },
      camSize,
      project,
    } = v
    const dpr = Math.min(Math.max(1.14, window.devicePixelRatio), Math.sqrt(3270000 / (w * h)))
    if (layer.width !== Math.round(w * dpr) || layer.height !== Math.round(h * dpr)) {
      layer.width = Math.round(w * dpr)
      layer.height = Math.round(h * dpr)
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.fillStyle = '#0a0909'
    ctx.fillRect(0, 0, w, h)
    const ratio = h / camSize
    const cut = (i) => (!s.plugged ? ({ 1: 5, 2: 6, 4: 7 }[i] ?? i) : i)
    if (opening && video.readyState >= 2 && s.depth < 0 && (s.intro || s.level === 0)) {
      drawBackground(video, cx, cy, ratio, 0)
    } else if (Math.abs(s.depth - Math.round(s.depth)) > 0.002) {
      const low = Math.floor(s.depth) + 1
      drawBackground(atlas[cut(low)], cx, cy, ratio, roll)
      drawBackground(atlas[cut(low + 1)], cx, cy, ratio, roll, smooth(0.16, 0.84, s.depth + 1 - low))
    } else {
      const level = Math.round(s.depth)
      drawBackground(atlas[cut(level + 1)], cx, cy, ratio, roll)
      if (level === 0) windows(s, project)
      if (level === 1 || level === 0) {
        mark(1, machine.keyPositions[s.frame.input], s.frame.input, project, s.amount)
        mark(s.lit, machine.lampPositions[s.frame.output], s.frame.output, project, s.lit, true)
      }
      if (level >= 1) {
        indexes(s, project, camera)
        if (wire.root.visible) signal(s, v)
      }
      if (opening && level >= 0) stopFilm()
    }
  }
  return {
    draw,
    startFilm,
    stopFilm,
    video,
    get running() {
      return opening
    },
  }
}
