import * as T from 'three'
import deskURL from '../textures/desk.webp'
import posterURL from '../textures/imitation-game-ru.webp'
import normalURL from '../textures/desk-n.webp'
import {
  V,
  pi,
  tau,
  group,
  mat,
  paint,
  mesh,
  box,
  cylinder,
  ring,
  ball,
  pipe,
  rod,
  plane,
  disc,
  shadow,
  batch,
  clamp,
  smooth,
  mix,
  brass,
  gold,
  bronze,
  steel,
  iron,
  black,
  cream,
  glow,
  texture,
  printed,
  seed,
  textures,
  surfaceMaps,
} from './shapes.mjs'
import { letter, N } from './cipher.mjs'

const ink = mat(0x15161a, 0.26, 0.27)
const copper = mat(0xa56531, 0.38, 0.72)
const copperLight = mat(0xfac37f, 0.32, 0.72)
const dark = mat(0x42281b, 0.46, 0.38)
const wax = mat(0x931405, 0.39, 0.11)
const varnish = mat(0x371811, 0.3, 0.08)

export const loadMaps = () => surfaceMaps({ desk: deskURL, deskNormal: normalURL, poster: posterURL })
function shade(g, x, z, size, opacity = 0.65, y = 0.018) {
  shadow(g, x + 0.07, y, z - 0.1, size * 1.78, size * 1.65, opacity, 0x0b0604)
}
function paperTexture(pattern) {
  const rand = seed(17352)
  return texture(760, 1024, (c, w, h) => {
    const gradient = c.createRadialGradient(356, 518, 165, 356, 518, 651)
    gradient.addColorStop(0, '#e3cf9f')
    gradient.addColorStop(0.7, '#c7ae7d')
    gradient.addColorStop(0.97, '#96734b')
    gradient.addColorStop(1, '#674525')
    c.fillStyle = gradient
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 320; i++) {
      const px = rand() * w,
        py = rand() * h,
        r = rand() * 113 + 2
      const stain = c.createRadialGradient(px, py, 0, px, py, r)
      stain.addColorStop(0, rand() > 0.5 ? '#3818091a' : '#ffe6b827')
      stain.addColorStop(1, '#ffe6b800')
      c.fillStyle = stain
      c.fillRect(px - r, py - r, r * 2, r * 2)
    }
    for (let i = 0; i < 78000; i++) {
      c.fillStyle = rand() > 0.5 ? '#30171115' : '#ffffee19'
      c.fillRect(rand() * w, rand() * h, 2 * rand() + 0.8, rand() + 0.8)
    }
    if (!pattern) return
    c.fillStyle = c.strokeStyle = '#423424'
    c.lineWidth = 2
    c.strokeRect(45, 42, w - 90, h - 84)
    c.strokeRect(47, 44, w - 94, 105)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = '600 26px Georgia, serif'
    c.fillText('А Р Х И В   ·   №   0 4 2 6', 381, 96)
    c.font = 'bold 19px monospace'
    for (let i = 0; i < 12; i++) {
      let row = ''
      for (let j = 0; j < 39; j++) row += j % 6 === 5 ? '   ' : letter(((N - 1) * rand()) | 0)
      c.fillText(row, w / 2, 582 + 30 * i)
    }
    c.beginPath()
    for (let i = 0; i < 4; i++) {
      c.moveTo(48, 560 + i * 90)
      c.lineTo(w - 48, 560 + i * 90)
    }
    c.stroke()
    for (let j = 0; j < 3; j++) {
      c.save()
      c.translate(182 + j * 199, 329)
      for (let i = 0; i < N; i++) {
        c.rotate(tau / N)
        c.fillText(letter(i), 0, 105)
        c.beginPath()
        c.arc(0, 78, 3, 0, tau)
        c.stroke()
        c.beginPath()
        c.moveTo(0, 81)
        const a = tau * rand()
        c.quadraticCurveTo(0, 0, Math.sin(a) * 78, Math.cos(a) * 78)
        c.stroke()
      }
      for (const r of [55, 88, 123]) {
        c.beginPath()
        c.arc(0, 0, r, 0, tau)
        c.stroke()
      }
      c.restore()
    }
    c.font = 'italic 29px Georgia, serif'
    c.fillText('I      ·      II      ·      III', 380, 510)
    c.lineWidth = 5
    c.strokeStyle = '#702912'
    c.fillStyle = c.strokeStyle
    c.save()
    c.translate(576, 867)
    c.rotate(-0.27)
    c.strokeRect(-129, -44, 258, 88)
    c.lineWidth = 2
    c.strokeRect(-122, -37, 244, 74)
    c.font = 'bold 33px Georgia,serif'
    c.fillText('СЕКРЕТНО', 0, 2)
    c.restore()
  })
}

function lamp(parent) {
  const g = group(parent, -6.46, 0, -9.736)
  shade(g, 0, 0, 3.8, 0.98)
  const foot = group(g)
  cylinder(foot, bronze, 0, 0.187, 0, 1.63, 0.346, 'y', 64, 1.72)
  ring(foot, brass, 0, 0.292, 0, 1.634, 0.078)
  cylinder(foot, gold, 0, 0.432, 0, 1.35, 0.233, 'y', 64, 1.5)
  cylinder(foot, dark, 0, 0.638, 0, 0.811, 0.197, 'y', 64, 1.243)
  for (const [y, r] of [
    [0.096, 1.687],
    [0.456, 1.431],
    [0.684, 0.924],
    [0.823, 0.837],
    [1.056, 0.655],
  ])
    ring(foot, gold, 0, y, 0, r, 0.051)
  cylinder(foot, copper, 0, 0.883, 0, 0.631, 0.367, 'y', 56, 0.871)
  cylinder(foot, bronze, 0, 1.147, 0, 0.719, 0.177, 'y', 56, 0.573)
  cylinder(foot, copper, 0, 1.353, 0, 0.748, 0.224, 'y', 56, 0.692)
  ring(foot, brass, 0, 1.46, 0, 0.74, 0.075)
  const lit = paint(0xffb33e)
  cylinder(foot, lit, 0, 2.528, 0, 0.489, 2.12, 'y', 48, 0.701)
  ball(foot, paint(0xffdf8b), 0, 2.04, 0, 0.731, 0.712, 0.731, 40)
  for (let i = 0; i < 7; i++) {
    const a = (tau * i) / 7
    const rail = group(foot)
    rail.rotation.y = a
    pipe(
      rail,
      copper,
      [
        [0.687, 1.23, 0],
        [0.793, 1.76, 0],
        [0.784, 2.3, 0],
        [0.54, 3.397, 0],
        [0.545, 3.678, 0],
      ],
      0.041,
      16,
      8,
    )
    for (let j = 0; j < 4; j++) {
      const cap = group(rail)
      cap.rotation.y = (j * tau) / 28
      box(cap, iron, 0.755, 1.347, 0, 0.018, 0.116, 0.067, 0.009, 1)
    }
  }
  cylinder(foot, bronze, 0, 3.671, 0, 0.681, 0.224, 'y', 48, 0.614)
  ring(foot, gold, 0, 3.625, 0, 0.68, 0.054)
  cylinder(foot, bronze, 0, 3.953, 0, 0.33, 0.365, 'y', 48, 0.743)
  ring(foot, brass, 0, 4.117, 0, 0.369, 0.05)
  batch(foot)
  const point = new T.PointLight(0xffaa47, 96, 16, 2)
  point.position.set(0.56, 2.527, 0.48)
  g.add(point)
  const haze = glow(g, 0xff9834, 8.5, 0.56)
  haze.position.set(0.22, 2.4, 0.85)
  const core = glow(g, 0xffb639, 5.66, 1.2)
  core.position.set(-0.37, 2.986, 0.798)
  core.material.depthTest = false
  haze.material.depthTest = false
  return { point, haze }
}

function magnifier(parent) {
  const g = group(parent, 7.013, 0.276, 1.724)
  g.rotation.y = 0.624
  const lens = group(g)
  cylinder(lens, gold, 0, 0, 1.247, 0.182, 0.467, 'z')
  cylinder(lens, bronze, 0, 0, 1.553, 0.148, 0.31, 'z')
  cylinder(lens, gold, 0, 0, 1.734, 0.2, 0.13, 'z')
  cylinder(lens, varnish, 0, 0, 2.749, 0.186, 2.022, 'z', 28, 0.166)
  for (const z of [1.777, 1.824, 1.969, 3.55, 3.62, 3.76]) ring(lens, brass, 0, 0, z, 0.175, 0.038, 'z')
  ball(lens, bronze, 0, 0, 3.802, 0.211, 0.211, 0.212)
  for (const [r, y, t, m] of [
    [1.141, 0, 0.093, bronze],
    [1.153, 0.093, 0.055, brass],
    [1.066, 0.054, 0.041, gold],
    [1.083, -0.085, 0.06, gold],
    [1.19, -0.04, 0.034, copperLight],
  ])
    ring(lens, m, 0, y, 0, r, t, 'y', 80)
  const glass = new T.MeshStandardMaterial({
    color: 0x708e8d,
    transparent: true,
    opacity: 0.26,
    roughness: 0.055,
    metalness: 0.67,
    depthWrite: false,
    envMapIntensity: 3.1,
  })
  ball(lens, glass, 0, 0, 0, 1.062, 0.129, 1.062, 52)
  batch(lens)
  shadow(g, 0.084, -0.116, 2.437, 0.804, 4.09, 0.61, 0x271513, 4)
  shadow(g, 0.075, -0.12, -0.06, 3.442, 3.302, 0.44, 0x50342b)
  ring(g, mat(0x624311, 0.71), 0.054, -0.127, 0, 1.15, 0.077, 'y', 60)
}
function pen(parent, x, z, y, angle) {
  const g = group(parent, x, y, z)
  g.rotation.y = angle
  const p = group(g)
  cylinder(p, ink, 0, 0, 0, 0.115, 3.73, 'z', 24, 0.134)
  cylinder(p, ink, 0, 0, -1.827, 0.134, 0.74, 'z', 24, 0.021)
  cylinder(p, gold, 0, 0, -2.253, 0.09, 0.618, 'z', 24, 0.005)
  for (const off of [-1.925, -1.833, -1.675, 0.699, 0.773, 1.711]) {
    ring(p, gold, 0, 0, off, 0.123, 0.02, 'z', 24, 6)
  }
  ball(p, ink, 0, 0, 1.84, 0.115, 0.115, 0.212)
  pipe(
    p,
    brass,
    [
      [0.008, 0.105, 1.79],
      [0.01, 0.188, 1.662],
      [0.01, 0.176, 0.981],
      [0.01, 0.137, 0.977],
    ],
    0.024,
    14,
  )
  batch(p)
  shadow(g, 0.082, -0.116, 0.061, 0.635, 5.082, 0.86, 0x372113, 5)
}

function envelope(parent, paper) {
  const g = group(parent, -5.921, 0.049, 1.04)
  g.rotation.y = 0.7
  const sheets = group(g)
  box(sheets, mat(0xc5ad7f), 0, 0.017, 0, 3.329, 0.046, 2.141, 0.017)
  plane(sheets, paper, 0, 0.042, 0, 3.32, 2.138, true)
  const seam = mat(0x755a34, 0.92)
  for (const k of [-1, 1]) {
    rod(sheets, seam, [1.615 * k, 0.049, 1.032], [0, 0.049, -0.206], 0.008, 5)
    rod(sheets, seam, [1.641 * k, 0.056, -1.041], [0, 0.056, 0.326], 0.014, 6)
  }
  const flap = new T.Shape()
  flap.moveTo(-1.628, 1.046)
  flap.lineTo(1.628, 1.046)
  flap.lineTo(0.126, -0.224)
  flap.quadraticCurveTo(0, -0.303, -0.126, -0.224)
  flap.closePath()
  mesh(sheets, new T.ShapeGeometry(flap), mat(0xe4c898), 0, 0.061, 0).rotation.x = -pi / 2
  cylinder(sheets, wax, 0, 0.098, 0.153, 0.342, 0.085, 'y', 31)
  ring(sheets, wax, 0, 0.147, 0.153, 0.273, 0.045)
  ring(sheets, mat(0xbd3110, 0.54), 0, 0.164, 0.153, 0.204, 0.014)
  const stamp = texture(136, 136, (c, w, h) => {
    c.fillStyle = '#8c1905'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#450901'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = 'bold 97px Georgia,serif'
    c.fillText('Э', 68, 75)
    c.fillStyle = '#d5491a'
    c.fillText('Э', 68, 70)
  })
  disc(sheets, printed(stamp), 0, 0.164, 0.153, 0.194, true)
  batch(sheets)
  shadow(g, 0.11, -0.037, -0.05, 4.199, 2.87, 0.94, 0x130c06, 9)
  return g
}

function watch(parent) {
  const g = group(parent, 7.11, 0.147, -5.284)
  g.rotation.y = -0.46
  const w = group(g)
  cylinder(w, bronze, 0, 0, 0, 0.922, 0.22, 'y', 64)
  for (const [r, y, t, m] of [
    [0.91, 0, 0.089, gold],
    [0.842, 0.125, 0.061, brass],
    [0.762, 0.15, 0.032, bronze],
    [0.946, -0.069, 0.021, brass],
  ])
    ring(w, m, 0, y, 0, r, t, 'y', 78)
  cylinder(w, gold, 0, 0.014, -1.081, 0.124, 0.38, 'z', 16)
  ring(w, brass, 0, 0.014, -1.322, 0.242, 0.043, 'y')
  const dial = texture(384, 384, (c, w, h) => {
    c.fillStyle = '#e3c697'
    c.fillRect(0, 0, w, h)
    c.translate(192, 192)
    c.fillStyle = c.strokeStyle = '#24180d'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = 'bold 31px Georgia,serif'
    for (let i = 0; i < 60; i++) {
      c.rotate(tau / 60)
      c.fillRect(-1, -183, i % 5 === 4 ? 5 : 3, i % 5 === 4 ? 19 : 10)
      if (i % 5 === 4)
        c.fillText(
          ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'][(i - 4) / 5],
          0,
          -137,
        )
    }
    c.lineWidth = 4
    c.beginPath()
    c.arc(0, 0, 108, 0, tau)
    c.stroke()
    c.font = 'italic 17px Georgia,serif'
    c.fillText('Время', 0, -44)
  })
  disc(w, printed(dial), 0, 0.127, 0, 0.757, true, 64)
  for (const [x, z] of [
    [-0.313, -0.241],
    [0.559, -0.337],
  ])
    rod(w, ink, [0, 0.15, 0], [x, 0.15, z], 0.021, 12, 0.006)
  cylinder(w, copper, 0, 0.156, 0, 0.065, 0.037)
  const chain = [
    V(0, 0.01, -1.51),
    V(0.31, -0.043, -2.17),
    V(1.09, -0.09, -2.16),
    V(2.07, -0.09, -1.039),
    V(3.616, -0.09, -0.967),
    V(4.01, -0.09, -2.804),
    V(2.589, -0.09, -3.866),
  ]
  const path = new T.CatmullRomCurve3(chain)
  for (let j = 0; j < 91; j++) {
    const v = path.getPointAt(j / 90)
    const link = ring(w, gold, v.x, v.y, v.z, 0.071, 0.019, j % 2 ? 'z' : 'y', 12, 6)
    if (j % 2) link.rotation.y = j * 0.146
  }
  batch(w)
  shade(g, 0, 0, 2.3, 0.96, -0.13)
}

// A loose print, lit by the same oil lamp as the case. Its lower right
// corner is slightly lifted so the thickness also reads in grazing light.
function makePoster(desk) {
  const prop = group(desk)
  const paper = group(prop)
  const printWidth = 3.12
  const printHeight = printWidth * 1.5
  const photo = textures.poster
  photo.colorSpace = T.SRGBColorSpace
  photo.wrapS = photo.wrapT = T.ClampToEdgeWrapping
  photo.anisotropy = 8
  const ink = new T.MeshStandardMaterial({
    map: photo,
    roughness: 0.805,
    metalness: 0,
    emissiveMap: photo,
    emissive: 0xfff0d7,
    emissiveIntensity: 0.39,
  })
  const stock = mat(0xeed6aa, 0.84)
  function leaf(material, xSize, zSize, offset) {
    const geo = new T.PlaneGeometry(xSize, zSize, 16, 24)
    geo.rotateX(-pi / 2)
    const p = geo.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        z = p.getZ(i)
      const bow =
        0.109 * Math.max(0, (x + z - 2.58) / 1.44) ** 2 +
        0.052 * Math.max(0, (-x - z - 2.67) / 1.25) ** 2
      p.setY(i, offset + bow + 0.014 * (x / 1.6) ** 4)
    }
    geo.computeVertexNormals()
    const o = mesh(paper, geo, material)
    o.userData.filmPrint = true
    return o
  }
  leaf(stock, printWidth + 0.113, printHeight + 0.116, 0.02)
  const face = leaf(ink, printWidth, printHeight, 0.024)
  shadow(prop, 0.039, 0.006, -0.028, 3.98, 5.75, 0.9, 0x0e0904, 10)
  shadow(prop, 0.081, 0.009, 0.014, 4.35, 6.1, 0.46, 0x1c0c05, 9)
  const print = document.getElementById('filmPrint')
  const miniature = document.createElement('canvas')
  miniature.setAttribute('aria-hidden', 'true')
  print.append(miniature)
  function mipmap(scale) {
    const w = clamp(Math.round((scale * window.devicePixelRatio) / 16) * 16, 64, 512)
    if (miniature.width === w) return
    miniature.width = w
    miniature.height = w * 1.5
    const ctx = miniature.getContext('2d')
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(photo.image, 0, 0, w, w * 1.5)
  }
  // The lightweight renderer reuses the same physical sheet and camera.
  // Map print pixels to the tabletop, project into clip space, then pixels.
  const unit = printWidth / 512
  const toDesk = new T.Matrix4().set(
    unit,
    0,
    0,
    -265 * unit,
    0,
    0,
    1,
    0.024,
    0,
    unit,
    0,
    -393 * unit,
    0,
    0,
    0,
    1,
  )
  const screenMatrix = new T.Matrix4()
  function pose(camera, screen, state, cached) {
    const small = screen.tight
    prop.visible = !state.bake
    if (small) {
      prop.position.set(1.54, 0.008, 5.305)
      prop.rotation.y = -0.148
      prop.scale.setScalar(0.566)
    } else {
      prop.position.set(-6.19, 0.008, -4.035)
      prop.rotation.y = -0.088
      prop.scale.setScalar(1)
    }
    const fade = 1 - smooth(1.03, 1.42, state.depth)
    print.hidden = state.bake || !fade
    if (print.hidden) return
    prop.updateWorldMatrix(true, false)
    const { w, h } = screen
    if (cached) mipmap((2.94 * prop.scale.x * h) / camera.userData.size)
    screenMatrix
      .set(w / 2, 0, 0, w / 2, 0, -h / 2, 0, h / 2, 0, 0, 0.0001, 0, 0, 0, 0, 1)
      .multiply(camera.projectionMatrix)
      .multiply(camera.matrixWorldInverse)
      .multiply(prop.matrixWorld)
      .multiply(toDesk)
    const norm = screenMatrix.elements[15]
    if (norm <= 0) {
      print.hidden = true
      return
    }
    const transform =
      'matrix3d(' + screenMatrix.elements.map((n) => Number((n / norm).toFixed(10))).join(',') + ')'
    if (print.style.transform !== transform) print.style.transform = transform
    print.style.opacity = String(fade)
    print.classList.toggle('on-canvas', !cached)
    print.classList.toggle('under-lamp', !small)
  }
  return { prop, face, pose }
}

export function makeDesk(scene) {
  const desk = group(scene)
  const { desk: map, deskNormal: normalMap, patina } = textures
  map.repeat.set(5, 5)
  normalMap.repeat.set(5, 5)
  patina.anisotropy = 2
  const top = new T.MeshStandardMaterial({
    color: 0x816662,
    map,
    normalMap,
    normalScale: new T.Vector2(0.53, 0.53),
    roughness: 0.8,
    metalness: 0.06,
  })
  const table = plane(desk, top, 0, 0, 0, 98, 98, true)
  table.userData.floor = true
  table.rotation.z = -0.19
  const paper = printed(paperTexture(false))
  const notes = printed(paperTexture(true))
  const stack = group(desk, 8.406, 0, 1.32)
  stack.rotation.y = -0.793
  for (let i = 0; i < 4; i++) {
    const item = group(stack, 0.067 * i, 0.025 + i * 0.028, 0.112 * i)
    item.rotation.y = i * 0.081
    box(item, mat(0x967447), 0, 0, 0, 4.796, 0.018, 6.303)
    plane(item, i === 3 ? notes : paper, 0, 0.0105, 0, 4.793, 6.298, true)
  }
  shadow(stack, 0.114, 0.008, -0.221, 7.1, 8.556, 0.94, 0x0e0904, 7)
  const { point, haze } = lamp(desk)
  const mail = envelope(desk, paper)
  const poster = makePoster(desk)

  pen(desk, 9.427, 0.16, 0.28, -0.647)
  magnifier(desk)
  watch(desk)
  function update({ time, depth, delivery, reduce }) {
    const dim = smooth(1.08, 1.99, depth)
    const flicker = reduce ? 0 : 0.021 * Math.sin(time * 1.86) + 0.013 * Math.sin(time * 5.82)
    point.intensity = (1 - dim * 0.88) * 99 * (1 + flicker)
    haze.material.opacity = 0.88 + flicker
    desk.position.y = -dim * 9.5
    desk.visible = dim < 0.975
    top.color.set(0x816662).multiplyScalar(1 - 0.823 * dim)
    mail.position.set(
      -6.219 - 9.16 * delivery,
      0.05 + 2.614 * Math.sin(delivery * 1.93),
      1.04 + 1.91 * delivery,
    )
    mail.rotation.x = delivery * -0.26
    mail.rotation.z = delivery * 0.26
    mail.rotation.y = 0.3 - delivery * 1.14
  }
  return { desk, mail, poster, update, light: point }
}
