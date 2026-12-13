import * as T from 'three'
import { studio, V, pi, smooth, clamp, mix } from './shapes.mjs'
import { makeMachine } from './machine.mjs'
import { makeDesk, loadMaps } from './desk.mjs'
import { makeRotors, makeSignal } from './rotors.mjs'
import { makeCache } from './cache.mjs'
import { makeLighting } from './lighting.mjs'

const byId = (id) => document.getElementById(id)
export const layout = () => {
  const box = byId('exhibit').getBoundingClientRect()
  const w = Math.round(box.width),
    h = Math.round(box.height)
  const header = byId('header').getBoundingClientRect()
  const foot = byId('controls').getBoundingClientRect()
  const rail = document.querySelector('.levels').getBoundingClientRect()
  const tools = byId('viewTools').getBoundingClientRect()
  const phone = w <= 760 && w < h
  const compact = h <= 609 || w <= 950
  const top = header.bottom - box.top,
    bottom = foot.top - box.top
  const left = rail.right + 6,
    right = tools.left - 6
  const tight = (right - left) / (bottom - top) < 1.32
  return { w, h, top, bottom, left, right, phone, compact, tight }
}

export function interpolatedPose(depth, screen) {
  const { w, h, top, bottom, left, right, phone, compact } = screen
  const width = right - left,
    height = Math.max(150, bottom - top)
  const center = (bottom + top) / 2
  const close = 1 - smooth(-1, 0, depth)
  const lessSpace = width < height * 1.6
  // yaw / elevation / world width / world height / target x,y,z / roll
  const arr = [
    [-0.494, 0.691, 14.58, 12.222, 0.01, 0.864, 0.04, 0],
    [-0.349, 0.769, 9.82, 10.46, 0.02, 2.6, 0.04, 0],
    [-0.176, 1.025, 10.44, 9.238, 0.057, 1.692, -0.145, 0],
    [0.563, 0.361, 14.33, 7.53, 0.77, 2.265, 0.088, 0],
    [0, 0.063, 14.86, 7.06, 0.286, 2.357, 0.055, 0],
  ]
  if (phone) {
    arr[3] = [0.563, 0.361, 13.21, 9.112, 0.77, 2.265, 0.088, -0.39]
    arr[4] = [0, 0.063, 7.4, 16.33, 0.286, 2.357, 0.055, -pi / 2]
  }
  const i = clamp(Math.floor(depth) + 1, 0, 3)
  const t = clamp(depth + 1 - i)
  const [yaw, phi, ww, hh, x, y, z, roll] = arr[i].map((n, j) => mix(n, arr[i + 1][j], t))
  const tableFocus = (1 - close) * (1 - smooth(1, 2, depth))
  const safeH = screen.tight ? mix(hh, 12.85, tableFocus) : hh
  const safeW = screen.tight ? ww : Math.max(ww, 13.8)
  const size = Math.max((safeH * h) / height, (safeW * h) / (width + (phone ? 13 : 0)))
  let cx = mix(w / 2, (left + right) / 2, lessSpace ? 1 : 0.14 + 0.86 * smooth(0.3, 1.97, depth))
  // Keep the entire print clear of the depth selector, including on 4:3 screens.
  if (!screen.tight && depth < 2) {
    const reach = depth < 0 ? mix(9.3, 8.48, depth + 1) : mix(8.48, 8.13, clamp(depth))
    cx = mix(Math.max(cx, left + (reach * h) / size), cx, smooth(1, 2, depth))
  }
  return {
    yaw,
    phi,
    size,
    x,
    y,
    z,
    roll,
    center,
    cx,
    cy:
      center +
      close * height * 0.008 -
      (screen.tight ? ((0.71 * tableFocus + 0.56 * close) * h) / size : 0),
  }
}

export function cameraPosition(camera, depth, screen, view) {
  const p = interpolatedPose(depth, screen)
  const { w, h } = screen
  const phi = clamp(p.phi + view.pitch, -0.08, 1.448)
  const yaw = p.yaw + view.yaw
  const size = p.size / view.zoom
  camera.userData.size = size
  const aim = V(p.x, p.y, p.z)
  const offset = 15.6 / (2 * Math.tan((camera.fov * pi) / 360))
  camera.zoom = 15.6 / size
  camera.position
    .copy(aim)
    .addScaledVector(
      V(Math.cos(phi) * Math.sin(yaw), Math.sin(phi), Math.cos(phi) * Math.cos(yaw)),
      offset,
    )
  camera.up.set(0, 1, 0)
  camera.lookAt(aim)
  camera.rotateZ(p.roll)
  camera.setViewOffset(w, h, w / 2 - p.cx, h / 2 - p.cy, w, h)
  camera.updateMatrixWorld()
  return p
}
export function geometryState(s) {
  const { frame, progress, depth } = s
  const opening = smooth(-0.906, -0.026, depth)
  const amount = smooth(0.018, 0.135, progress)
  const lit = smooth(0.782, 0.854, progress)
  const signal = clamp((progress - 0.218) / 0.601)
  const stepT = smooth(0.098, 0.234, progress)
  const rotations =
    s.rewind ?? frame.before.map((before, i) => before + (frame.pos[i] !== before ? stepT : 0))
  const delivery = s.delivery === undefined ? 1 - smooth(-1, -0.38, depth) : s.delivery
  return { ...s, rotations, opening, amount, lit, signal, delivery, pulse: 0.54 }
}

export async function makeView(canvas) {
  let context = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true,
  })
  if (context && !context.getExtension('EXT_color_buffer_float')) context = null
  const dbg = context?.getExtension('WEBGL_debug_renderer_info')
  const gpu = dbg ? context.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : ''
  const software = !context || /swiftshader|llvmpipe|software renderer|lavapipe/i.test(gpu)
  const renderer = context
    ? new T.WebGLRenderer({
        canvas,
        context,
        alpha: false,
        antialias: false,
        preserveDrawingBuffer: true,
      })
    : null
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(29, 1, 0.61, 159)
  const raycaster = new T.Raycaster()
  const pointer = new T.Vector2()
  let screen = layout()
  await loadMaps()
  const sun = studio(scene, renderer)
  const machine = makeMachine(scene)
  const desk = makeDesk(scene)
  const wheels = makeRotors(scene)
  const wire = makeSignal(scene, machine, wheels.data)
  const lighting = renderer ? makeLighting(renderer) : null
  const layer = byId('poster')
  const cache = software ? await makeCache(layer, wire, wheels, machine) : null
  if (renderer) {
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = T.PCFSoftShadowMap
  }
  sun.castShadow = true
  sun.shadow.mapSize.set(software ? 1024 : 2048, software ? 1024 : 2048)
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 0.1, far: 36 })
  sun.shadow.normalBias = 0.021
  sun.shadow.bias = -0.00015
  const metalParts = []
  scene.traverse((o) => {
    if (o.isMesh && o.material.isMeshStandardMaterial) {
      o.castShadow = !o.userData.floor && !o.userData.filmPrint
      o.receiveShadow = true
      metalParts.push(o)
    }
  })
  const hitmap = new Map(machine.hits.map(({ mesh, letter }) => [mesh, letter]))
  const clickKeys = Array.from(hitmap.keys())
  const project = (v) => {
    const clip = v.clone().project(camera)
    return { x: (1 + clip.x) * screen.w * 0.5, y: (1 - clip.y) * screen.h * 0.5 }
  }
  function resize() {
    screen = layout()
  }
  function at(x, y, level) {
    scene.updateMatrixWorld()
    const bounds = canvas.getBoundingClientRect()
    pointer.x = (2 * (x - bounds.left)) / bounds.width - 1
    pointer.y = 1 - (2 * (y - bounds.top)) / bounds.height
    raycaster.setFromCamera(pointer, camera)
    if (level <= 1 && desk.desk.visible) {
      const match = raycaster.intersectObject(desk.poster.face, false)[0]
      if (match) {
        const nearer = raycaster
          .intersectObject(machine.machine, true)
          .some((hit) => hit.object.material?.depthWrite && hit.distance < match.distance)
        if (!nearer) return 'film'
      }
    }
    if (level === -1) {
      return raycaster.intersectObject(machine.machine, true).length ? 'open' : null
    }
    if (level <= 1) {
      const match = raycaster.intersectObjects(clickKeys, false)[0]
      if (match) return hitmap.get(match.object)
      // Let the rim and a small touch margin trigger the nearest key too.
      let nearest = null,
        best = Infinity
      for (const [ch, c] of Object.entries(machine.keyPositions)) {
        const q = project(c)
        const ex = screen.h / camera.userData.size
        const score = Math.hypot(x - bounds.left - q.x, (y - bounds.top - q.y) * 1.235)
        if (score < best && score < Math.max(7, ex * 0.269)) {
          nearest = ch
          best = score
        }
      }
      if (nearest) return nearest
      if (level === 0 && raycaster.intersectObject(machine.cover, true).length) return 'inside'
      if (level === 0 && raycaster.intersectObject(machine.lid, true).length) return 'close'
      if (raycaster.intersectObject(desk.mail, true).length) return 'edit'
    }
    if (level >= 1) {
      for (let j = 0; j < wheels.rotors.length; j++) {
        if (raycaster.intersectObject(wheels.rotors[j].pivot, true).length)
          return j === 0 ? 'reflect' : 'rotor' + j
      }
    }
    return null
  }
  let fast = false
  const simple = new Map()
  function setFast(active) {
    if (fast === active) return
    fast = active
    for (const o of metalParts) {
      if (!active) {
        o.material = o.userData.original
        continue
      }
      const original = o.material
      o.userData.original = original
      if (!simple.has(original)) {
        const plain = new T.MeshPhongMaterial({
          color: original.color,
          map: original.map,
          transparent: original.transparent,
          opacity: original.opacity,
          side: original.side,
          shininess: original.metalness * 30 + 6,
          specular: new T.Color(0.039, 0.032, 0.024).multiplyScalar(1 + original.metalness * 4),
        })
        simple.set(original, plain)
      }
      o.material = simple.get(original)
    }
    renderer.shadowMap.enabled = !active
    scene.environment = active ? null : probe
  }
  const probe = scene.environment
  const overlays = {}
  function render(state) {
    const s = geometryState(state)
    const { w, h } = screen
    const { depth, frame, view } = s
    const neutral = Math.abs(view.yaw) < 0.00001 && Math.abs(view.pitch) < 0.00001
    const exact = Math.abs(depth - Math.round(depth)) < 0.0001
    const cached = !renderer || (!s.bake && software && neutral && (exact || s.intro || cache.running))
    if (!cached) {
      const fastRequested = software && !!s.moving && !s.bake
      setFast(fastRequested)
      const target = s.bake ? w * h : software ? (fast ? 410000 : 1860000) : s.moving ? 2480000 : 3960000
      const scale = Math.min(
        s.bake ? 1 : software ? (fast ? 0.77 : 1.26) : Math.max(1.13, window.devicePixelRatio),
        Math.sqrt(target / (w * h)),
      )
      if (
        renderer.getPixelRatio() !== scale ||
        canvas.width !== Math.floor(w * scale) ||
        canvas.height !== Math.floor(h * scale)
      ) {
        renderer.setPixelRatio(scale)
        renderer.setSize(w, h, false)
      }
    }
    const pose = cameraPosition(camera, depth, screen, view)
    if (s.bake) {
      pose.cx = w / 2
      pose.cy = h / 2
      camera.zoom = 1
      camera.userData.size = 15.6
      camera.clearViewOffset()
      camera.updateMatrixWorld()
    }
    const isolate = smooth(1.04, 1.84, depth)
    if (lighting) lighting.uniforms.isolate.value = isolate
    scene.background = isolate > 0.5 ? new T.Color(0x17130f) : new T.Color(0x0b0908)
    machine.update(s)
    desk.update(s)
    desk.poster.pose(camera, screen, s, cached)
    wheels.update(s)
    wire.update(s)
    if (s.bake) wire.root.visible = false
    if (!cached) {
      if (fast) renderer.render(scene, camera)
      else lighting.draw(scene, camera)
    }
    canvas.classList.toggle('cached', cached)
    canvas.classList.toggle('preview', !cached && fast)
    layer.hidden = !cached

    function setHalo(name, p, diameter, opacity) {
      const o = (overlays[name] ??= byId(name))
      const point = project(p)
      o.style.left = point.x + 'px'
      o.style.top = point.y + 'px'
      o.style.setProperty('--d', (diameter * h) / camera.userData.size + 'px')
      o.style.opacity = opacity
    }
    const visible = (1 - smooth(1, 1.27, depth)) * smooth(0.5, 1, s.opening)
    const lift = machine.machine.position.y
    const key = machine.keyPositions[frame.input].clone()
    key.y += 0.083 - s.amount * 0.16 + lift
    const bulb = machine.lampPositions[frame.output].clone()
    bulb.y += 0.06 + lift
    setHalo('lampAura', V(-6.46, 2.477 + desk.desk.position.y, -9.736), 6.86, (1 - isolate) * 0.956)
    setHalo('keyAura', key, 1.32, visible * s.amount)
    setHalo('bulbAura', bulb, 1.8, visible * s.lit)
    const result = {
      screen,
      pose,
      project,
      signal: s.signal,
      amount: s.amount,
      lit: s.lit,
      key: project(key),
      bulb: project(bulb),
      centers: wheels.data.centers.map((v) => project(v)),
      pins: wire.route.map((v) => project(v)),
      radius: wheels.data.radius || 1,
      board: project(wheels.data.panel),
      rightTop: project(V(2.295, 3.027, -2.496)),
      patch: project(V(-1.219, 1.12, 2.953)),
      cordPins: ['С', 'Ж'].map((c) => project(machine.sockets[c].clone().add(V(0, 0.987, 2.936)))),
      actualPositions: s.rotations.map((n) => Math.round(n)),
      camSize: camera.userData.size,
    }
    // A small repeat pulse can follow the frozen 3D path without continuously
    // redrawing the WebGL scene while the user is reading.
    if (wire.root.visible && !s.reduce && !s.playing && !s.touring && !s.moving && s.progress === 1) {
      result.pulsePath = wire.tracks.map((track) => {
        return Array.from({ length: 29 }, (_, i) => project(track.point(i / 28)))
      })
    }
    if (cached) cache.draw(s, result, camera)
    return result
  }
  return { render, at, resize, software, cache, orbit: !!renderer }
}
