import * as T from 'three'
import {
  pi,
  tau,
  V,
  mix,
  smooth,
  group,
  mat,
  paint,
  gold,
  brass,
  bronze,
  iron,
  ebony,
  steel,
  cream,
  black,
  box,
  ball,
  cylinder,
  ring,
  pipe,
  plane,
  disc,
  texture,
  printed,
  glyph,
  wood,
  shadow,
  glow,
  batch,
  seed,
} from './shapes.mjs'
import { keyboard, cords, letter, alphabet, wiring, N } from './cipher.mjs'

const lacquer = mat(0x252c39, 0.36, 0.33)
const panel = mat(0x303743, 0.5, 0.3)
const leather = mat(0x582e1c, 0.62)
const trim = mat(0x8c421d, 0.4)
const chassis = mat(0x171b27, 0.53, 0.2)
const rubber = mat(0x12141b, 0.69)
const ivory = mat(0xffedc4, 0.38, 0.08)
const blue = paint(0x018c94)
const yellow = paint(0xffcb29)
const half = 3.8
const back = -2.675
const front = 2.675
const pitch = 0.572

function bolt(g, x, y, z, axis = 'y', r = 0.058, m = steel) {
  const b = group(g, x, y, z)
  if (axis === 'z') b.rotation.x = pi / 2
  if (axis === 'x') b.rotation.z = pi / 2
  cylinder(b, m, 0, 0, 0, r, 0.032, 'y', 12)
  box(b, iron, 0, 0.017, 0, r * 1.35, 0.007, 0.012).rotation.y = (x + y + z) * 1.3
}

// A printed wiring card, kept as texture so the tiny rules stay sharp on zoom.
function cardMap() {
  return texture(1280, 508, (c, w, h) => {
    const rand = seed(51)
    const lin = c.createLinearGradient(0, 0, w, h)
    lin.addColorStop(0, '#e1c18b')
    lin.addColorStop(0.28, '#ffe9b8')
    lin.addColorStop(0.8, '#efd5a2')
    lin.addColorStop(1, '#d7ad79')
    c.fillStyle = lin
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 32000; i++) {
      c.fillStyle = rand() > 0.5 ? '#81572615' : '#ffffee19'
      c.fillRect(rand() * w, rand() * h, 1 + rand() * 2, 1.6)
    }
    const ink = '#332920'
    c.lineWidth = 5
    c.strokeStyle = ink
    c.strokeRect(25, 25, w - 50, h - 50)
    c.lineWidth = 2
    c.strokeRect(35, 35, w - 70, h - 70)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.lineWidth = 6
    c.fillStyle = ink
    c.beginPath()
    c.ellipse(640, 141, 272, 81, 0, 0, tau)
    c.stroke()
    c.font = 'bold 88px Georgia,serif'
    c.fillText('ЭНИГМА', 640, 146)
    for (const x of [70, 948]) {
      c.fillRect(x, 137, 261, 5)
      c.fillRect(x + 25, 151, 211, 2)
      c.font = 'bold 30px Georgia,serif'
      c.fillText(x === 70 ? 'МОДЕЛЬ  1' : '№  0426', x + 130, 105)
    }
    c.lineWidth = 3
    c.font = 'bold 25px monospace'
    for (let i = 0; i < N; i++) {
      const x = 94 + (i * 1092) / (N - 1)
      c.fillText(letter(i), x, 262)
      c.fillText(letter(i), x, 429)
      c.lineWidth = 2.5
      c.beginPath()
      c.arc(x, 290, 5, 0, tau)
      c.stroke()
      c.beginPath()
      c.arc(x, 399, 5, 0, tau)
      c.stroke()
      const x2 = 94 + (alphabet.indexOf(wiring[2][i]) * 1092) / (N - 1)
      c.beginPath()
      c.moveTo(x, 295)
      c.bezierCurveTo(x, 342, x2, 350, x2, 394)
      c.stroke()
    }
  })
}
function marquetry() {
  const pattern = texture(1440, 1000, (c, w, h) => {
    const ink = '#e1bb75'
    c.lineWidth = 6
    c.strokeStyle = ink
    c.fillStyle = ink
    for (const n of [67, 81]) {
      c.lineWidth = n === 67 ? 5 : 1.75
      c.strokeRect(n, n, w - n * 2, h - n * 2)
    }
    for (const x of [0, w])
      for (const y of [0, h]) {
        c.save()
        c.translate(x, y)
        c.scale(x ? -1 : 1, y ? -1 : 1)
        c.lineWidth = 3
        for (const size of [41, 58, 102]) {
          c.beginPath()
          c.arc(81, 81, size, 0, pi / 2)
          c.stroke()
        }
        for (let i = 0; i < 5; i++) {
          c.beginPath()
          c.arc(81 + Math.cos((i * pi) / 8) * 81, 81 + Math.sin((i * pi) / 8) * 81, 5, 0, tau)
          c.fill()
        }
        c.restore()
      }
    c.save()
    c.translate(w / 2, h / 2)
    for (const r of [272, 282, 312, 317]) {
      c.lineWidth = r === 282 ? 5 : 2
      c.beginPath()
      c.arc(0, 0, r, 0, tau)
      c.stroke()
    }
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    for (let i = 0; i < 2 * N; i++) {
      c.rotate(tau / (2 * N))
      c.fillRect(-2, 284, 4, i % 2 ? 24 : 12)
      if (i % 2 === 0) {
        c.beginPath()
        c.arc(0, 302, 4, 0, tau)
        c.fill()
      }
    }
    for (let i = 0; i < 2; i++) {
      c.lineWidth = 3
      c.beginPath()
      c.arc(0, 0, 211, 0.42, pi - 0.42)
      c.stroke()
      c.beginPath()
      c.arc(0, 0, 196, 0.46, pi - 0.46)
      c.stroke()
      c.rotate(pi)
    }
    c.font = '600 84px Georgia, serif'
    c.fillText('ЭНИГМА', 0, 9)
    c.font = '32px Georgia, serif'
    c.fillText('№  0 4 2 6', 0, 125)
    c.fillRect(-518, -2, 198, 4)
    c.fillRect(320, -2, 198, 4)
    for (const x of [-542, 542]) {
      c.save()
      c.translate(x, 0)
      c.rotate(pi / 4)
      c.fillRect(-11, -11, 22, 22)
      c.restore()
    }
    c.restore()
  })
  const m = printed(pattern, true, true)
  m.alphaTest = 0.09
  m.roughness = 0.36
  m.metalness = 0.45
  return m
}
function makeLid(parent, timber, sideWood) {
  const hinge = group(parent, 0, 2.08, back + 0.08)
  // Inner surface points down when shut, towards the operator when open.
  const g = group(hinge, 0, 0, 0)
  g.rotation.x = pi / 2
  const w = half * 2,
    h = 3.36
  box(g, timber, 0, h / 2, -0.28, w, h, 0.32, 0.115, 3)
  box(g, trim, 0, h / 2, -0.097, w - 0.24, h - 0.21, 0.12, 0.075)
  box(g, leather, 0, h / 2, -0.055, w - 0.54, h - 0.49, 0.1, 0.049)
  for (const s of [-1, 1]) {
    const x = (half - 0.16) * s
    box(g, sideWood, x, h / 2, -0.01, 0.31, h - 0.08, 0.49, 0.063)
    box(g, trim, (half - 0.31) * s, h / 2, 0.055, 0.033, h - 0.61, 0.18, 0.012)
    box(g, timber, 0, s === 1 ? h - 0.15 : 0.15, -0.012, w - 0.095, 0.3, 0.5, 0.06)
    const cap = group(g, x, h - 0.14, 0.035)
    box(cap, gold, 0, 0, 0, 0.336, 0.31, 0.52, 0.057)
    box(cap, brass, -0.235 * s, 0, 0.22, 0.46, 0.3, 0.065, 0.028)
    bolt(cap, -0.31 * s, 0, 0.256, 'z', 0.047, bronze)
    bolt(cap, 0, 0, 0.27, 'z', 0.05, bronze)
    box(g, brass, s * 2.35, 0.17, 0.265, 0.65, 0.29, 0.07, 0.027)
    cylinder(g, gold, s * 2.35, -0.014, 0.236, 0.103, 0.75, 'x')
    for (let k = -1; k <= 1; k++) {
      cylinder(g, bronze, s * 2.35 + k * 0.212, -0.014, 0.236, 0.107, 0.026, 'x', 20)
    }
    for (const k of [-1, 1]) bolt(g, s * 2.35 + k * 0.2, 0.177, 0.306, 'z', 0.041, bronze)
  }
  box(g, trim, 0, h / 2, 0.016, 5.63, 2.52, 0.092, 0.044)
  box(g, cream, 0, h / 2, 0.077, 5.45, 2.32, 0.058, 0.027)
  plane(g, printed(cardMap()), 0, h / 2, 0.107, 5.42, 2.27)
  for (const s of [-1, 1]) {
    const x = 3.14 * s
    box(g, bronze, x, h / 2, 0.058, 0.37, 1.8, 0.12, 0.045)
    box(g, gold, x, h / 2, 0.124, 0.28, 1.68, 0.083, 0.037)
    for (const k of [-1, 1]) bolt(g, x, h / 2 + k * 0.64, 0.168, 'z', 0.065, bronze)
    box(g, leather, x, h / 2, 0.2, 0.43, 0.65, 0.17, 0.068)
    box(g, brass, x, h / 2, 0.287, 0.28, 0.39, 0.033, 0.016)
    bolt(g, x, h / 2, 0.312, 'z', 0.066, bronze)
    for (const k of [-1, 1]) {
      bolt(g, s * 2.55, h / 2 + k * 0.985, 0.13, 'z', 0.047, gold)
      bolt(g, s * 3.65, h / 2 + k * 0.98, 0.247, 'z', 0.054, gold)
    }
  }
  box(g, brass, 0, h - 0.14, 0.244, 0.72, 0.28, 0.078, 0.037)
  box(g, bronze, 0, h - 0.13, 0.289, 0.38, 0.104, 0.02, 0.008)
  for (const s of [-1, 1]) bolt(g, s * 0.282, h - 0.14, 0.293, 'z', 0.04)
  const outer = group(g, 0, h / 2, -0.443)
  outer.rotation.y = pi
  outer.rotation.z = pi
  plane(outer, marquetry(), 0, 0, 0.001, w - 0.053, h - 0.016)
  for (const s of [-1, 1])
    for (const k of [-1, 1]) {
      const mount = group(outer, s * (half - 0.209), k * (h / 2 - 0.138), 0.018)
      box(mount, bronze, 0, 0, 0, 0.407, 0.274, 0.086, 0.029)
      box(mount, gold, -0.23 * s, 0.012 * k, 0.025, 0.842, 0.156, 0.064, 0.023)
      box(mount, gold, 0, -0.153 * k, 0.026, 0.267, 0.554, 0.061, 0.023)
      for (const [x, y] of [
        [-0.48, 0],
        [0, -0.319],
        [0, 0],
      ])
        bolt(mount, s * x, k * y, 0.062, 'z', 0.047, bronze)
    }
  batch(g)
  return hinge
}

function body(parent) {
  const w = half * 2,
    d = front - back
  const frame = group(parent)
  const timber = wood(0xfff8ec)
  const sideWood = wood(0xffebdc, true)
  const lid = makeLid(parent, timber, sideWood)
  box(frame, trim, 0, 0.22, 0, w - 0.045, 0.27, d - 0.045, 0.115, 3)
  box(frame, timber, 0, 0.295, 0, w + 0.022, 0.27, d + 0.022, 0.085, 3)
  box(frame, trim, 0, 0.443, 0, w - 0.08, 0.065, d - 0.076, 0.028)
  box(frame, timber, 0, 1.035, 0, w, 1.185, d, 0.068, 3)
  box(frame, lacquer, 0, 1.23, 0, w - 0.48, 0.95, d - 0.4, 0.11)
  box(frame, chassis, 0, 1.485, 0, w - 0.53, 0.54, d - 0.44, 0.105)
  box(frame, timber, 0, 1.73, back + 0.12, w, 0.7, 0.25, 0.056)
  box(frame, trim, 0, 1.56, front - 0.05, w - 0.13, 0.17, 0.12, 0.049)
  box(frame, timber, 0, 1.635, front - 0.106, w - 0.045, 0.162, 0.26, 0.043)
  for (const s of [-1, 1]) {
    const x = (half - 0.13) * s
    box(frame, timber, x, 1.458, 0, 0.264, 0.51, d - 0.06, 0.061)
    box(frame, timber, x, 1.812, -1.348, 0.268, 0.53, 2.62, 0.056)
    box(frame, trim, s * 3.51, 1.713, 1.25, 0.04, 0.055, 2.45, 0.011)
    box(frame, trim, s * 3.51, 2.007, -1.262, 0.043, 0.1, 2.39, 0.012)
    for (const k of [-1, 1]) {
      const z = 2.52 * k
      cylinder(frame, rubber, x * 0.88, 0.084, z * 0.87, 0.243, 0.168)
      box(frame, bronze, x, 0.284, z, 0.323, 0.32, 0.353, 0.04)
      box(frame, gold, x, 0.297, z, 0.34, 0.29, 0.366, 0.044)
      box(frame, gold, x - 0.14 * s, 0.297, z + 0.17 * k, 0.567, 0.282, 0.043, 0.021)
      box(frame, gold, x + 0.145 * s, 0.297, z - 0.142 * k, 0.06, 0.287, 0.57, 0.023)
      bolt(frame, x - 0.32 * s, 0.3, z + 0.202 * k, 'z', 0.047, bronze)
      bolt(frame, x - 0.17, 0.3, z - 0.275 * k, 'x', 0.05, bronze)
      box(frame, brass, x - 0.025 * s, k === 1 ? 1.622 : 2.014, z, 0.389, 0.2, 0.39, 0.041)
      bolt(frame, x, k === 1 ? 1.722 : 2.121, z, 'y', 0.043, bronze)
    }
    const bx = 3.43 * s
    box(frame, bronze, bx, 0.987, front + 0.037, 0.42, 0.9, 0.05, 0.024)
    box(frame, gold, bx, 0.971, front + 0.072, 0.36, 0.836, 0.044, 0.019)
    box(frame, bronze, bx, 1.062, front + 0.11, 0.207, 0.445, 0.077, 0.037)
    box(frame, brass, bx, 1.097, front + 0.148, 0.245, 0.384, 0.08, 0.033)
    cylinder(frame, brass, bx, 1.336, front + 0.144, 0.076, 0.364, 'x', 20)
    bolt(frame, bx, 0.716, front + 0.1, 'z', 0.055, bronze)
    for (const k of [-1, 1]) {
      const hx = 3.823 * s,
        z = 1.285 * k
      box(frame, bronze, hx, 1.04, z, 0.1, 0.576, 0.54, 0.044)
      box(frame, gold, hx + 0.036 * s, 1.04, z, 0.084, 0.517, 0.467, 0.04)
      cylinder(frame, brass, hx + 0.111 * s, 1.04, z, 0.121, 0.19, 'x', 18)
      for (const u of [-1, 1]) bolt(frame, hx - 0.084, 1.04 + 0.17 * u, z, 'x', 0.034, bronze)
    }
    const handle = [
      [-3.97, 1.04, -1.285],
      [-4.15, 1.04, -1.212],
      [-4.33, 1.025, -0.904],
      [-4.37, 0.99, 0],
      [-4.33, 1.025, 0.904],
      [-4.15, 1.04, 1.212],
      [-3.97, 1.04, 1.285],
    ].map(([x, y, z]) => [-x * s, y, z])
    pipe(frame, leather, handle, 0.118, 36)
    pipe(frame, mat(0x311e19, 0.62), handle.slice(2, 5), 0.149, 24)
    for (const k of [-1, 1]) cylinder(frame, gold, 4.344 * s, 1.014, 0.862 * k, 0.153, 0.081, 'z', 20)
  }
  batch(frame)
  const floorShadows = group(parent)
  shadow(floorShadows, 0.23, 0.012, -0.24, 11.3, 8.35, 0.27, 0x283256, 6)
  shadow(floorShadows, 0.02, 0.015, 0, 9.24, 6.6, 0.57, 0x3c2935, 8)
  shadow(floorShadows, 1.3, 0.011, -1.4, 12, 10, 0.18, 0x394375, 4)
  return { lid, floorShadows }
}

function patchPanel(parent) {
  const g = group(parent, 0, 0.987, front + 0.008)
  box(g, bronze, 0, 0, 0, 6.28, 1.18, 0.098, 0.048)
  box(g, ebony, 0, 0, 0.046, 6.18, 1.143, 0.09, 0.04)
  box(g, panel, 0, 0, 0.076, 6.06, 1.014, 0.047, 0.021)
  const sockets = {}
  const labels = texture(1510, 257, (c, w, h) => {
    c.fillStyle = '#24252b'
    c.fillRect(0, 0, w, h)
    c.font = 'bold 32px Arial'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = '#f6dcb1'
    keyboard.forEach((row, j) => {
      Array.from(row).forEach((ch, i) => {
        const x = (i - (row.length - 1) / 2) * 0.485,
          y = (1 - j) * 0.318
        sockets[ch] = V(x, y - 0.04, 0.133)
        c.fillText(ch, w * (0.5 + x / 6), h * (0.5 - y - 0.09))
        for (const s of [-1, 1]) {
          cylinder(g, bronze, x + 0.073 * s, y - 0.04, 0.103, 0.065, 0.043, 'z', 14)
          cylinder(g, black, x + 0.073 * s, y - 0.04, 0.127, 0.044, 0.012, 'z', 14)
        }
      })
    })
  })
  plane(g, printed(labels), 0, 0, 0.102, 6, 1)
  for (const s of [-1, 1]) for (const u of [-1, 1]) bolt(g, s * 2.936, u * 0.41, 0.12, 'z', 0.051, brass)
  batch(g)
  const plugs = group(g)
  const colors = [0x9e3923, 0x13343b, 0xb28a4c]
  cords.forEach((pair, i) => {
    const { x: ax, y: ay } = sockets[pair[0]],
      { x: bx, y: by } = sockets[pair[1]]
    const jacket = mat(colors[i], 0.29, 0.1)
    const z = [0.74, 0.51, 0.91][i],
      low = [-0.69, -0.54, -0.84][i]
    for (const ch of pair) {
      const { x, y } = sockets[ch]
      cylinder(plugs, black, x, y, 0.245, 0.115, 0.196, 'z', 20)
      cylinder(plugs, steel, x, y, 0.19, 0.108, 0.073, 'z', 18)
      cylinder(plugs, jacket, x, y, 0.338, 0.095, 0.154, 'z', 20, 0.094)
      for (const dz of [0, 0.038, 0.076]) ring(plugs, rubber, x, y, 0.275 + dz, 0.088, 0.015, 'z', 18, 6)
    }
    pipe(
      plugs,
      jacket,
      [
        [ax, ay, 0.387],
        [ax, ay - 0.053, z],
        [ax + (bx - ax) * 0.13, low + 0.09, z + 0.12],
        [(ax + bx) / 2, low, z + 0.11],
        [bx + (ax - bx) * 0.125, low + 0.12, z + 0.084],
        [bx, by - 0.056, z],
        [bx, by, 0.398],
      ],
      0.066,
      42,
      10,
    )
  })
  batch(plugs)
  return { sockets, plugs }
}

function makeKeys(parent) {
  const board = group(parent)
  box(board, ebony, 0, 1.741, 1.258, 7.011, 0.095, 2.343, 0.046)
  box(board, panel, 0, 1.78, 1.258, 6.955, 0.055, 2.228, 0.027)
  box(board, iron, 0, 1.884, -0.614, 7.01, 0.355, 1.484, 0.052)
  box(board, chassis, 0, 2.05, -0.621, 6.971, 0.078, 1.524, 0.027)
  box(board, gold, 0, 2.076, 0.13, 6.82, 0.019, 0.027, 0.009)
  const keyPositions = {},
    lampPositions = {},
    buttons = {},
    bulbs = {},
    caps = {},
    hits = []
  const shad = texture(1536, 508, (c, w, h) => {
    c.fillStyle = '#252b36'
    c.fillRect(0, 0, w, h)
    keyboard.forEach((row, j) => {
      Array.from(row).forEach((ch, i) => {
        const x = (i - (row.length - 1) / 2) * pitch
        const z = 0.582 + j * 0.724
        const lz = -1.102 + j * 0.476
        const cx = (0.5 + x / 6.913) * w,
          cy = (0.5 + (z - 1.258) / 2.21) * h
        const grad = c.createRadialGradient(cx + 11, cy - 7, 35, cx + 11, cy - 7, 108)
        grad.addColorStop(0, '#050611')
        grad.addColorStop(1, '#08061300')
        c.fillStyle = grad
        c.fillRect(cx - 102, cy - 120, 226, 228)

        // Mechanical stem, rolled brass bezel and enamel face
        cylinder(board, black, x, 1.828, z, 0.219, 0.045, 'y', 20)
        ring(board, bronze, x, 1.85, z, 0.185, 0.021, 'y', 20, 6)
        cylinder(board, steel, x, 1.92, z, 0.088, 0.188, 'y', 16)
        const button = group(parent, x, 2.148, z)
        button.scale.set(0.807, 1, 0.807)
        buttons[ch] = button
        keyPositions[ch] = button.position.clone()
        const cap = group(button)
        cylinder(cap, rubber, 0, -0.071, 0, 0.316, 0.101, 'y', 36, 0.291)
        cylinder(cap, gold, 0, -0.011, 0, 0.324, 0.099, 'y', 40, 0.327)
        ring(cap, brass, 0, 0.044, 0, 0.301, 0.027, 'y', 40)
        cylinder(cap, ebony, 0, 0.042, 0, 0.287, 0.044, 'y', 40)
        const key = disc(button, glyph(ch, '#191c24', '#fff5dc', 110), 0, 0.068, 0, 0.268, true)
        hits.push({ mesh: key, letter: ch })
        caps[ch] = key
        // Flush alphabet lamps with a recessed dark glass lens
        cylinder(board, ebony, x, 2.105, lz, 0.241, 0.067, 'y', 32)
        ring(board, bronze, x, 2.141, lz, 0.219, 0.021, 'y', 32, 6)
        ring(board, brass, x, 2.151, lz, 0.213, 0.012, 'y', 28, 5)
        const bulb = disc(parent, glyph(ch, '#333136', '#fae6b7', 104), x, 2.148, lz, 0.202, true)
        bulbs[ch] = bulb
        lampPositions[ch] = bulb.position.clone()
      })
    })
  })
  plane(board, printed(shad), 0, 1.81, 1.258, 6.913, 2.21, true)
  for (const s of [-1, 1]) {
    for (const z of [0.255, 2.247]) bolt(board, s * 3.351, 1.826, z)
    for (const z of [-1.251, 0.032]) bolt(board, s * 3.402, 2.109, z, 'y', 0.047, gold)
  }
  batch(board)
  const keyMark = group(parent)
  keyMark.scale.set(0.799, 1, 0.799)
  cylinder(keyMark, blue, 0, 0.018, 0, 0.34, 0.105)
  ring(keyMark, paint(0x96fff8), 0, 0.077, 0, 0.328, 0.026)
  const keyGlow = glow(keyMark, 0x00baba, 1.45, 0.7)
  const bulbMark = group(parent)
  bulbMark.scale.set(0.854, 1, 0.854)
  cylinder(bulbMark, yellow, 0, 0, 0, 0.267, 0.082)
  ring(bulbMark, paint(0xffec79), 0, 0.046, 0, 0.267, 0.035)
  const lampGlow = glow(bulbMark, 0xff9813, 2.14, 0.6)
  const lampLight = new T.PointLight(0xff9215, 1.32, 2.48, 1.56)
  bulbMark.add(lampLight)
  lampLight.position.y = 0.36
  const lampMark = disc(bulbMark, glyph('Ю', '#ffda39', '#442600'), 0, 0.06, 0, 0.245, true)
  const brightKey = disc(keyMark, glyph('П', '#009fae', '#ffffff'), 0, 0.084, 0, 0.309, true)
  keyGlow.position.y = 0.162
  lampGlow.position.y = 0.187
  function press(frame, amount, lit, pulse, hover) {
    for (const [ch, btn] of Object.entries(buttons)) {
      btn.position.y =
        keyPositions[ch].y - (ch === frame.input ? amount * 0.161 : ch === hover ? -0.06 : 0)
      caps[ch].material =
        ch === hover ? glyph(ch, '#4166a3', '#ffffff') : glyph(ch, '#191c24', '#fff5dc', 110)
    }
    const inp = frame.input,
      out = frame.output
    keyMark.position.copy(buttons[inp].position)
    keyMark.visible = amount > 0.05
    brightKey.material = glyph(inp, '#008d9f', '#ffffff', 108)
    keyGlow.material.opacity = 0.6 + pulse * 0.18
    bulbMark.position.copy(lampPositions[out])
    bulbMark.visible = lit > 0.001
    lampGlow.material.opacity = (0.74 + pulse * 0.13) * lit
    lampLight.intensity = (1.03 + pulse * 0.26) * lit
    lampMark.material = glyph(out, '#ffec82', '#231708', 118)
  }
  return { press, keyPositions, lampPositions, hits }
}

function rotorLid(parent) {
  const g = group(parent, 0, 2.095, -2.433)
  box(g, lacquer, 0, 0.021, 0.542, 6.958, 0.113, 1.1, 0.05)
  for (const s of [-1, 1]) {
    box(g, panel, 2.72 * s, 0.077, 0.56, 1.28, 0.069, 0.861, 0.031)
    bolt(g, s * 3.277, 0.112, 0.184)
    bolt(g, s * 3.277, 0.112, 0.924)
    for (let i = 0; i < 5; i++)
      box(g, black, s * 2.651, 0.114, 0.26 + i * 0.145, 0.734, 0.018, 0.063, 0.008)
  }
  const wheels = []
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 1.263
    box(g, black, x - 0.135, 0.091, 0.563, 0.697, 0.082, 0.86, 0.04)
    box(g, gold, x - 0.135, 0.14, 0.561, 0.641, 0.07, 0.792, 0.032)
    box(g, ebony, x - 0.135, 0.174, 0.558, 0.547, 0.042, 0.689, 0.019)
    box(g, ivory, x - 0.135, 0.199, 0.558, 0.456, 0.034, 0.598, 0.013)
    box(g, black, x + 0.382, 0.087, 0.552, 0.349, 0.045, 0.838, 0.021)
    cylinder(g, brass, x + 0.377, -0.084, 0.551, 0.401, 0.224, 'x', 48)
    for (let k = -5; k <= 5; k++) {
      const a = k * 0.191
      box(
        g,
        bronze,
        x + 0.377,
        -0.084 + Math.cos(a) * 0.401,
        0.551 + Math.sin(a) * 0.401,
        0.222,
        0.036,
        0.023,
        0.009,
        1,
      ).rotation.x = a
    }
    wheels.push(
      plane(parent, glyph('А', '#ffefcc', '#1b2029', 113), x - 0.135, 2.315, -1.873, 0.438, 0.49, true),
    )
  }
  batch(g)
  return { g, wheels }
}

export function makeMachine(scene) {
  const machine = group(scene)
  const { lid } = body(machine)
  const { sockets, plugs } = patchPanel(machine)
  const { keyPositions, lampPositions, hits, press } = makeKeys(machine)
  const { g: cover, wheels } = rotorLid(machine)
  const bay = group(machine)
  box(bay, black, 0, 1.76, -1.904, 6.91, 0.083, 1.21, 0.04)
  box(bay, bronze, 0, 1.885, -2.437, 6.95, 0.28, 0.131, 0.039)
  for (const s of [-1, 1]) {
    box(bay, brass, 2.66 * s, 2.002, -1.898, 0.218, 0.622, 0.927, 0.043)
    bolt(bay, 2.66 * s, 2.323, -1.898)
    for (let i = 0; i < 4; i++) {
      const y = 1.867 + i * 0.08
      pipe(
        bay,
        [0xbb3b2c, 0x1e6bbc, 0xd78d25, 0x0b1626][i],
        [
          [2.69 * s, y, -1.86],
          [2.97 * s, y + 0.08, -1.92],
          [3.16 * s, y, -1.64],
          [3.08 * s, 1.76, -1.31],
        ],
        0.059,
        12,
        8,
      )
    }
  }
  batch(bay)
  function update({ frame, amount, lit, pulse, hover, opening, depth, plugged, rotations }) {
    press(frame, amount, lit, pulse, hover)
    plugs.visible = plugged
    const inside = smooth(0, 0.95, depth)
    const hidden = smooth(0.3, 1, depth)
    lid.position.y = 2.174 - hidden * 4.12
    lid.visible = hidden < 0.999
    cover.visible = hidden < 0.999
    cover.position.y = 2.095 - hidden * 2.15
    lid.rotation.x = -mix(0, 1.859, opening) - inside * 1.14
    lid.scale.z = mix(1.563, 1, smooth(0.15, 0.83, opening))
    cover.rotation.x = -inside * 2.02
    for (let i = 0; i < 3; i++) {
      const el = wheels[i]
      el.visible = inside < 0.055
      el.material = glyph(letter(Math.round(rotations[i])), '#ffefcc', '#141723', 120)
      el.position.z = -1.873 + 0.45 * (rotations[i] - Math.round(rotations[i]))
    }
    bay.visible = inside > 0.04
    machine.visible = depth < 1.997
    machine.position.y = -smooth(1, 2, depth) * 12.55
  }
  return { machine, lid, cover, keyPositions, lampPositions, sockets, hits, update }
}
