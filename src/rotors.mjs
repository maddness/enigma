import * as T from 'three'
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
  ebony,
} from './shapes.mjs'
import { letter, alphabet, N } from './cipher.mjs'

const rodSteel = mat(0x899097, 0.32, 0.71)
const bezel = mat(0xb78a52, 0.36, 0.91)
const bakelite = mat(0x241d19, 0.51, 0.17)
const oxidized = mat(0x895034, 0.45, 0.69)
const ivory = mat(0xe9d299, 0.49, 0.11)
const tooth = mat(0x71624e, 0.46, 0.74)
const origin = -0.787
const angle = (i) => origin + (tau * i) / N

function gear(g, m, x, inner, outer, width, count = 2 * N) {
  const shape = new T.Shape()
  for (let i = 0; i < count; i++) {
    for (const [phase, rad] of [
      [-0.48, inner],
      [-0.29, outer],
      [0.29, outer],
      [0.48, inner],
    ]) {
      const t = ((i + phase) * tau) / count
      const x = Math.cos(t) * rad,
        y = Math.sin(t) * rad
      if (i === 0 && phase < -0.4) shape.moveTo(x, y)
      else shape.lineTo(x, y)
    }
  }
  shape.closePath()
  const geo = new T.ExtrudeGeometry(shape, {
    depth: width,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 1,
    curveSegments: 2,
  })
  const part = mesh(g, geo, m, x - width * 0.5, 0, 0)
  part.rotation.y = pi / 2
}

function letterBand(reflector) {
  return texture(4096, 226, (c, w, h) => {
    const rand = seed(338)
    c.fillStyle = reflector ? '#6a3422' : '#ecd6a5'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 38000; i++) {
      c.fillStyle = rand() > 0.5 ? '#3818041d' : '#fffde819'
      c.fillRect(rand() * w, rand() * h, rand() * 2 + 1, rand() + 1)
    }
    const ink = reflector ? '#ffe9b7' : '#25190e'
    c.fillStyle = ink
    c.fillRect(0, 5, w, 4)
    c.fillRect(0, h - 9, w, 4)
    for (let i = 0; i < N; i++) {
      const tx = ((i + 0.5) * w) / N
      c.save()
      c.translate(tx, h / 2)
      c.rotate(-pi / 2)
      c.fillStyle = ink
      c.font = 'bold 107px Georgia, serif'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillText(reflector ? '•' : letter(i), 0, 3, 155)
      c.fillRect(-82, w / (2 * N) - 1, 164, 1.8)
      c.restore()
    }
  })
}
function makeDrum(g, reflector, band) {
  const turn = group(g)
  const base = reflector ? oxidized : iron
  cylinder(turn, bakelite, 0, 0, 0, 0.931, 0.613, 'x', 64)
  for (const s of [-1, 1]) {
    cylinder(turn, base, s * 0.251, 0, 0, 0.974, 0.128, 'x', 64)
    ring(turn, gold, s * 0.297, 0, 0, 0.942, 0.036, 'x', 64)
    ring(turn, brass, s * 0.341, 0, 0, 0.895, 0.014, 'x', 64)
    ring(turn, rodSteel, s * 0.327, 0, 0, 0.711, 0.024, 'x', 64)
    cylinder(turn, bakelite, s * 0.32, 0, 0, 0.696, 0.033, 'x', 52)
    cylinder(turn, bezel, s * 0.34, 0, 0, 0.588, 0.027, 'x', 52)
    cylinder(turn, ebony, s * 0.359, 0, 0, 0.545, 0.031, 'x', 52)
    cylinder(turn, base, s * 0.383, 0, 0, 0.31, 0.073, 'x', 44)
    ring(turn, brass, s * 0.425, 0, 0, 0.291, 0.018, 'x')
    cylinder(turn, gold, s * 0.435, 0, 0, 0.227, 0.048, 'x', 32)
    cylinder(turn, black, s * 0.464, 0, 0, 0.153, 0.025, 'x', 26)
    for (let j = 0; j < N; j++) {
      const a = angle(j)
      const y = -Math.sin(a),
        z = Math.cos(a)
      cylinder(turn, black, s * 0.335, y * 0.803, z * 0.803, 0.062, 0.046, 'x', 14)
      cylinder(
        turn,
        s > 0 ? brass : gold,
        s * (s > 0 ? 0.392 : 0.354),
        y * 0.803,
        z * 0.803,
        0.05,
        s > 0 ? 0.132 : 0.029,
        'x',
        14,
      )
      if (s > 0) cylinder(turn, cream, 0.452, y * 0.803, z * 0.803, 0.04, 0.019, 'x', 12)
      if (j % 2 === 0) cylinder(turn, gold, s * 0.381, y * 0.449, z * 0.449, 0.048, 0.036, 'x', 12)
    }
    for (let j = 0; j < 6; j++) {
      const b = (j * pi) / 3
      box(
        turn,
        rodSteel,
        s * 0.391,
        -Math.sin(b) * 0.409,
        Math.cos(b) * 0.409,
        0.049,
        0.119,
        0.291,
        0.016,
        1,
      ).rotation.x = b
    }
  }
  gear(turn, reflector ? bronze : tooth, -0.231, 0.98, 1.038, 0.106)
  gear(turn, reflector ? gold : brass, 0.237, 0.961, 1.052, 0.085, N)
  ring(turn, gold, -0.15, 0, 0, 0.971, 0.026, 'x', 66)
  ring(turn, brass, 0.154, 0, 0, 0.976, 0.022, 'x', 64)
  const bandGeo = new T.CylinderGeometry(0.979, 0.979, 0.282, N * 4, 1, true, origin - pi / N, tau)
  mesh(turn, bandGeo, band).rotation.z = -pi / 2
  batch(turn)
  return turn
}

function cableBoard(scene) {
  const g = group(scene)
  box(g, bronze, 0, 0, 0, 0.975, 3.54, 0.642, 0.127)
  box(g, bakelite, 0, 0, 0.094, 0.864, 3.371, 0.587, 0.091)
  for (const k of [-1, 1]) {
    cylinder(g, gold, 0, k * 1.454, 0.42, 0.071, 0.049, 'z', 16)
    for (const s of [-1, 1]) {
      cylinder(g, brass, 0.203 * s, k * 0.881, 0.429, 0.117, 0.11, 'z', 20)
      cylinder(g, black, 0.203 * s, k * 0.881, 0.513, 0.081, 0.12, 'z', 16)
    }
  }
  const cords = group(g)
  const wires = group(g)
  for (const s of [-1, 1]) {
    pipe(
      cords,
      s > 0 ? 0xc4822d : 0x9b3118,
      [
        [s * 0.21, 0.882, 0.551],
        [s * 0.23, 0.614, 0.741],
        [s * 0.242, 0.239, 0.7],
        [s * 0.08, -0.126, 0.641],
        [s * 0.174, -0.487, 0.68],
        [s * 0.202, -0.882, 0.554],
      ],
      0.076,
      27,
    )
    for (const k of [-1, 1]) {
      cylinder(cords, iron, 0.203 * s, k * 0.881, 0.554, 0.091, 0.102, 'z', 16)
    }
    pipe(
      wires,
      steel,
      [
        [-0.21, s * 0.88, 0.579],
        [0, s * 0.88, 0.598],
        [0.21, s * 0.88, 0.579],
      ],
      0.048,
      8,
    )
  }
  batch(cords)
  return { g, cords, wires }
}

// Each ring is a rigid subassembly. Changing depth moves the same rotors out
// of their enclosure. Their contacts and alphabet do not turn independently.
export function makeRotors(scene) {
  const root = group(scene)
  const drumMaterial = printed(letterBand(false))
  const reflectorMaterial = printed(letterBand(true))
  const rotors = Array.from({ length: 4 }, (_, i) => {
    const pivot = group(root)
    const drum = makeDrum(pivot, i === 0, i === 0 ? reflectorMaterial : drumMaterial)
    return { pivot, drum }
  })
  const ax = cylinder(root, rodSteel, 0, 0, 0, 0.104, 1, 'x', 32)
  const endCap = group(root)
  cylinder(endCap, bronze, 0, 0, 0, 0.293, 0.156, 'x')
  cylinder(endCap, brass, 0.099, 0, 0, 0.231, 0.041, 'x')
  cylinder(endCap, iron, 0.141, 0, 0, 0.162, 0.09, 'x', 8)
  const panel = cableBoard(root)
  const reflection = group(root)
  for (const s of [-1, 1]) {
    const port = group(reflection, 0, s * 0.902, 0)
    cylinder(port, bronze, 0, 0, 0, 0.531, 0.212, 'z', 48)
    cylinder(port, ebony, 0, 0, 0.12, 0.476, 0.16, 'z', 48)
    ring(port, brass, 0, 0, 0.221, 0.455, 0.047, 'z', 48)
  }
  batch(reflection)
  const deck = group(root)
  box(deck, iron, 0, -0.664, 0, 5.51, 0.224, 1.25, 0.046)
  for (const x of [-2.641, 2.609]) {
    box(deck, bronze, x, -0.243, 0, 0.152, 1.104, 0.616, 0.059)
    cylinder(deck, gold, x, 0, 0, 0.311, 0.172, 'x')
    cylinder(deck, brass, x, 0, 0, 0.132, 0.209, 'x')
  }
  for (const x of [-1.12, 0.311, 1.68]) {
    pipe(
      deck,
      gold,
      [
        [x, -0.73, 0.135],
        [x, -0.727, 0.52],
        [x, -0.524, 0.79],
        [x, -0.184, 0.865],
      ],
      0.048,
      17,
    )
  }
  batch(deck)
  const data = { visible: false, centers: rotors.map((r) => r.pivot.position), panel: panel.g.position }
  function update({ depth, rotations, plugged }) {
    const rising = smooth(0.054, 0.93, depth),
      spread = smooth(1, 2, depth),
      flat = smooth(2, 3, depth)
    root.visible = depth > 0.134
    data.visible = root.visible
    if (!root.visible) return
    const radius = mix(mix(0.512, 0.879, rising), 1.656, spread)
    const y = mix(mix(1.658, 2.697, rising), 2.383, spread)
    const z = mix(mix(-1.888, -2.496, rising), 0, spread)
    const axisLength = mix(5.613, 10.43, spread)
    const offset = -flat * 1.623
    for (let i = 0; i < 4; i++) {
      const { pivot, drum } = rotors[i]
      const x = mix([-2.03, -0.74, 0.61, 1.92][i], (i - 1.5) * 2.819, spread) + offset
      pivot.position.set(x, y, z)
      pivot.scale.set(radius * mix(1.04, 0.845, flat), radius, radius)
      const rotorStep = i === 0 ? 0 : rotations[i - 1]
      drum.rotation.x = (-rotorStep * tau) / N
    }
    ax.position.set(offset, y, z)
    ax.scale.set(radius, axisLength, radius)
    endCap.position.set(offset + axisLength / 2, y, z)
    endCap.scale.setScalar(radius)
    deck.position.set(0, y - 0.541 * spread, z)
    deck.scale.setScalar(1 - spread)
    deck.visible = spread < 0.979
    reflection.visible = panel.g.visible = flat > 0.02
    panel.g.position.set(4.976, y, 0.77)
    panel.g.scale.setScalar(Math.max(0.001, flat))
    panel.cords.visible = plugged
    panel.wires.visible = !plugged
    reflection.position.set(6.86, y, 1.343)
    reflection.scale.setScalar(Math.max(0.001, flat))
    Object.assign(data, { radius, y, z, offset, spread, flat, axisLength })
  }
  return { root, rotors, data, update }
}

// Animated current follows a continuous collection of 3D splines. The first
// and last plugboard hops are present even when no cable is attached.
const times = [0, 0.142, 0.25, 0.337, 0.42, 0.58, 0.663, 0.75, 0.858, 1]
const forward = 0x44fff9,
  backward = 0xffc246
function wireMaterial(color, opacity = 1) {
  return paint(color, { transparent: true, opacity, depthWrite: false, depthTest: false })
}
function makeTrack(g, dir) {
  const color = dir ? backward : forward
  const faint = wireMaterial(dir ? 0xd99538 : 0x26cad6, 0.34)
  const shell = wireMaterial(dir ? 0xf08215 : 0x00baba, 0.3)
  const core = wireMaterial(color)
  const line = wireMaterial(dir ? 0xfff0a4 : 0xcbffff, 0.98)
  const layers = [faint, shell, core, line].map((m, i) => {
    const o = mesh(g, new T.BufferGeometry(), m)
    o.renderOrder = 10 + i
    return o
  })
  let path
  const longitudinal = 44,
    rings = 7
  function set(points, r) {
    const curve = new T.CatmullRomCurve3(points, false, 'catmullrom', 0.446)
    path = curve
    const geom = new T.TubeGeometry(curve, longitudinal, r, rings)
    const pos = geom.getAttribute('position'),
      nn = geom.getAttribute('normal')
    const radii = [0.723, 2.05, 1, 0.36]
    layers.forEach((obj, i) => {
      obj.geometry.dispose()
      obj.geometry = i === 2 ? geom : geom.clone()
      if (i === 2) return
      const pp = obj.geometry.getAttribute('position')
      const d = (radii[i] - 1) * r
      for (let j = 0; j < pos.count; j++) {
        pp.setXYZ(
          j,
          pos.getX(j) + nn.getX(j) * d,
          pos.getY(j) + nn.getY(j) * d,
          pos.getZ(j) + nn.getZ(j) * d,
        )
      }
    })
  }
  function show(t, opacity) {
    for (let i = 0; i < layers.length; i++) {
      const obj = layers[i]
      obj.visible = i === 0 || t > 0
      obj.material.opacity = opacity * [0.33, 0.26, 0.95, 0.99][i]
      const frac = i === 0 ? 1 : t
      obj.geometry.setDrawRange(0, Math.round(frac * longitudinal) * rings * 6)
    }
  }
  return { set, show, point: (t) => path.getPointAt(t) }
}

export function makeSignal(scene, keys, data) {
  const root = group(scene)
  const tracks = Array.from({ length: 9 }, (_, i) => makeTrack(root, i >= 5))
  const sparks = Array.from({ length: 10 }, (_, i) => {
    const obj = group(root)
    const spot = ball(obj, wireMaterial(i < 5 ? forward : backward), 0, 0, 0, 0.081, 0.081, 0.081, 14)
    spot.renderOrder = 14
    const halo = glow(obj, i < 5 ? forward : backward, 0.58, 1)
    halo.material.depthTest = false
    halo.renderOrder = 15
    return obj
  })
  const flash = group(root)
  const bead = ball(flash, wireMaterial(0xfffee4), 0, 0, 0, 0.105, 0.105, 0.105, 18)
  bead.renderOrder = 17
  const halo = glow(flash, forward, 1.407, 1)
  halo.renderOrder = 16
  halo.material.depthTest = false
  const route = Array.from({ length: 10 }, () => V())
  let prev
  function updatePath(frame, depth) {
    const { centers: C, radius: r, y, z, flat: f, spread: s } = data
    const { path, input, output } = frame
    const out = keys.lampPositions[output],
      key = keys.keyPositions[input]
    const plug = (ch) => keys.sockets[ch].clone().add(V(0, 0.987, 2.833))
    const center = (i) => C[i].x
    const mid = (i) => (center(i) + center(i + 1)) / 2
    const contact = (x, i, side) => {
      const a = angle(alphabet.indexOf(path[i]))
      const pin = V(x, y - Math.sin(a) * r * 0.803, z + Math.cos(a) * r * 0.803)
      const up = V(x, y + r * 0.49 * side, z + r * 0.879)
      const diagram = V(x, y + 0.902 * side, 1.572)
      return up.lerp(pin, s).lerp(diagram, f)
    }
    route[0] = key
      .clone()
      .lerp(V(6.566, y + 1.63, 0.697), s)
      .lerp(V(6.86, y + 0.902, 1.581), f)
    route[1] = plug(path[1])
      .lerp(V(5.478, y + 1.25, 0.781), s)
      .lerp(V(3.84, y + 0.902, 1.573), f)
    for (let i = 0; i < 3; i++) {
      route[i + 2] = contact(mid(2 - i), i + 2, 1)
      route[7 - i] = contact(mid(2 - i), 7 - i, -1)
    }
    route[8] = plug(path[8])
      .lerp(V(5.478, y - 1.25, 0.781), s)
      .lerp(V(3.84, y - 0.902, 1.573), f)
    route[9] = out
      .clone()
      .lerp(V(6.566, y - 1.558, 0.697), s)
      .lerp(V(6.86, y - 0.902, 1.581), f)
    const width = mix(0.036, 0.054, s)
    for (let i = 0; i < 9; i++) {
      const a = route[i],
        b = route[i + 1],
        anchors = [a]
      if (i === 0 || i === 8) {
        const first = i === 0
        const src = first ? key : out
        const socket = plug(first ? input : output)
        const lift = V(src.x, 2.348, src.z + 0.472)
        const turn = V((socket.x + src.x) * 0.5, 2.305, 2.795)
        const knot = V(socket.x, socket.y + 0.017, 3.075)
        const section = [lift, turn, knot]
        if (path[i] !== path[i + 1]) {
          const end = first ? b : a
          section.push(V((socket.x + end.x) * 0.5, 0.421, 3.42))
        }
        if (!first) section.reverse()
        for (let j = 0; j < section.length; j++) {
          anchors.push(section[j].lerp(a.clone().lerp(b, (j + 1) / (section.length + 1)), s))
        }
      } else if (i === 1 || i === 7) {
        const first = i === 1
        const right = first ? a : b
        const via = contact(center(3) + r * 0.489, first ? 1 : 8, first ? 1 : -1)
        const section = [
          V(right.x + 0.04, 0.613, 3.496),
          V(3.49, 0.914, 3.412),
          V(4.016, 1.803, 2.349),
          V(3.926, 2.19, -1.47),
          via,
        ]
        if (!first) {
          section.forEach((v, j) => {
            if (j < 4) {
              v.x += 0.287
              v.z += 0.283
              v.y -= 0.03
            }
          })
          section.reverse()
        }
        for (let j = 0; j < section.length; j++) {
          const linear = a.clone().lerp(b, (j + 1) / 6)
          const q = first ? j : 4 - j
          const focus = via.clone().lerp(right, (4 - q) / 4)
          anchors.push(section[j].lerp(focus, s).lerp(linear, f))
        }
      } else if (i === 4) {
        const pivot = center(0)
        anchors.push(
          V(pivot + 0.22 * r, y + r * 0.49, z + r * 0.88)
            .lerp(V(pivot + 0.35 * r, a.y, a.z), s)
            .lerp(V(pivot + 0.344, y + 0.901, 1.57), f),
          V(pivot - 0.344 * r, y, z + r * 1.016)
            .lerp(V(pivot - 0.157 * r, y, z + 0.907 * r), s)
            .lerp(V(pivot - 0.267, y, 1.57), f),
          V(pivot + 0.22 * r, y - r * 0.49, z + r * 0.88)
            .lerp(V(pivot + 0.35 * r, b.y, b.z), s)
            .lerp(V(pivot + 0.344, y - 0.901, 1.57), f),
        )
      } else {
        const p = a.clone().lerp(b, 0.31),
          q = a.clone().lerp(b, 0.69)
        p.y = mix(p.y, a.y, s)
        p.z = mix(p.z, a.z, s)
        q.y = mix(q.y, b.y, s)
        q.z = mix(q.z, b.z, s)
        anchors.push(p, q)
      }
      anchors.push(b)
      tracks[i].set(anchors, width)
    }
    for (let i = 0; i < 10; i++) {
      sparks[i].position.copy(route[i])
      sparks[i].scale.setScalar(i === 0 || i === 9 ? mix(0.209, 1.56, s) : mix(0.88, 1.561, s))
    }
    flash.scale.setScalar(mix(1, 1.49, s))
  }
  function update({ frame, depth, signal }) {
    root.visible = depth > 0.712 && data.visible
    if (!root.visible) {
      prev = null
      return
    }
    const id = frame.path.join('') + '|' + depth.toFixed(3)
    if (prev !== id) {
      updatePath(frame, depth)
      prev = id
    }
    const opacity = smooth(0.712, 1, depth)
    const t = signal
    for (let i = 0; i < 9; i++) {
      const a = times[i],
        b = times[i + 1]
      tracks[i].show(clamp((signal - a) / (b - a)), opacity)
      if (t >= a && t <= b) flash.position.copy(tracks[i].point((t - a) / (b - a)))
    }
    for (let i = 0; i < 10; i++) sparks[i].visible = signal >= times[i] && signal > 0.001
    halo.material.color.set(t < 0.5 ? forward : backward)
    flash.visible = t > 0.001 && t < 0.999
  }
  return { root, route, tracks, update }
}
export const contactTimes = times
